import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  getStorageConfig,
  parseEnvFile,
  uploadToCloudinary,
  uploadToS3,
  uploadToSupabase,
} from './storage/providers.mjs';

// Load local .env if present (strips surrounding quotes, no extra dependency required)
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const parsed = parseEnvFile(fs.readFileSync(envPath, 'utf8'));
  for (const [key, val] of Object.entries(parsed)) {
    if (!process.env[key]) process.env[key] = val;
  }
}

const PORT = Number(process.env.PORT || 8787);
const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);
const ALLOWED_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);
const ALLOWED_TAGS = new Set(['logo', 'banner', 'product', 'portrait', 'qr', 'social', 'general']);

function resolveCorsOrigin(req) {
  const reqOrigin = (req?.headers?.origin || '').replace(/\/$/, '');
  if (ALLOWED_ORIGINS.includes('*')) return '*';
  if (reqOrigin && ALLOWED_ORIGINS.includes(reqOrigin)) return reqOrigin;
  return ALLOWED_ORIGINS[0] || 'http://localhost:5173';
}

function sendJson(req, res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': resolveCorsOrigin(req),
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  });
  res.end(JSON.stringify(data));
}

function sanitizeSvgServer(svg) {
  return svg
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<(?:iframe|object|embed)[\s\S]*?(?:<\/(?:iframe|object|embed)>|\/>)/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:xlink:)?href\s*=\s*(?:"(?:javascript|data:text\/html):[^"]*"|'(?:javascript|data:text\/html):[^']*')/gi, '');
}

function verifyMagicBytes(buffer, mimeType) {
  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/gif') {
    const header = buffer.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'image/svg+xml') {
    const text = buffer
      .toString('utf8')
      .replace(/^\uFEFF/, '')
      .trimStart()
      .replace(/^(?:<!--[\s\S]*?-->\s*)+/, '');
    return text.startsWith('<svg') || text.startsWith('<?xml');
  }
  return false;
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Request payload exceeds allowed limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': resolveCorsOrigin(req),
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    });
    res.end();
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    sendJson(req, res, 200, getStorageConfig());
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/assets/upload') {
    const config = getStorageConfig();
    if (!config.configured || !config.provider) {
      sendJson(req, res, 503, {
        code: 'STORAGE_NOT_CONFIGURED',
        error: config.message,
      });
      return;
    }

    try {
      const raw = await readBody(req, Math.ceil(config.maxUploadBytes * 1.5));
      const body = JSON.parse(raw);

      const filename = String(body.filename || '').trim();
      const mimeType = String(body.mimeType || '').trim().toLowerCase();
      const tag = ALLOWED_TAGS.has(body.tag) ? body.tag : 'general';
      const dataBase64 = String(body.dataBase64 || '');

      if (!filename || !dataBase64) {
        sendJson(req, res, 400, { error: 'filename and dataBase64 are required.' });
        return;
      }
      if (!ALLOWED_MIME.has(mimeType)) {
        sendJson(req, res, 415, { error: `Unsupported MIME type "${mimeType}".` });
        return;
      }

      let buffer = Buffer.from(dataBase64, 'base64');
      if (buffer.length === 0 || buffer.length > config.maxUploadBytes) {
        sendJson(req, res, 413, {
          error: `Image size exceeds maximum allowed (${config.maxUploadBytes} bytes).`,
        });
        return;
      }

      if (!verifyMagicBytes(buffer, mimeType)) {
        sendJson(req, res, 400, {
          error: 'File signature does not match the declared image MIME type.',
        });
        return;
      }

      if (mimeType === 'image/svg+xml') {
        const sanitized = sanitizeSvgServer(buffer.toString('utf8'));
        buffer = Buffer.from(sanitized, 'utf8');
      }

      let uploaded;
      if (config.provider === 'supabase') {
        uploaded = await uploadToSupabase({ buffer, filename, mimeType, tag });
      } else if (config.provider === 'cloudinary') {
        uploaded = await uploadToCloudinary({ buffer, filename, mimeType, tag });
      } else {
        uploaded = await uploadToS3({ buffer, filename, mimeType, tag });
      }

      if (!uploaded.publicUrl.startsWith('https://')) {
        throw new Error('Storage provider did not return a public HTTPS URL.');
      }

      sendJson(req, res, 201, {
        asset: {
          id: `asset-${crypto.randomUUID()}`,
          filename,
          mimeType,
          size: buffer.length,
          width: Number(body.width) || 600,
          height: Number(body.height) || 400,
          storageKey: uploaded.storageKey,
          publicUrl: uploaded.publicUrl,
          provider: uploaded.provider,
        },
      });
    } catch (err) {
      sendJson(req, res, 500, {
        error: err instanceof Error ? err.message : 'Unexpected upload error.',
      });
    }
    return;
  }

  sendJson(req, res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  const cfg = getStorageConfig();
  console.log(`[RG Foods Upload API] Listening on http://localhost:${PORT}`);
  console.log(`[RG Foods Upload API] ${cfg.message}`);
});
