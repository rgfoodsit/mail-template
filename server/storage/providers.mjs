import crypto from 'node:crypto';

const DEFAULT_MAX_BYTES = Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024);

export function getStorageConfig() {
  const provider = (process.env.STORAGE_PROVIDER || '').trim().toLowerCase();

  if (provider === 'supabase') {
    const ok = Boolean(
      process.env.SUPABASE_URL &&
        process.env.SUPABASE_SERVICE_ROLE_KEY &&
        process.env.SUPABASE_STORAGE_BUCKET,
    );
    return {
      configured: ok,
      provider: ok ? 'supabase' : null,
      maxUploadBytes: DEFAULT_MAX_BYTES,
      message: ok
        ? `Supabase Storage connected (bucket: ${process.env.SUPABASE_STORAGE_BUCKET}).`
        : 'STORAGE_PROVIDER=supabase requires SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_STORAGE_BUCKET.',
    };
  }

  if (provider === 'cloudinary') {
    const ok = Boolean(
      process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET,
    );
    return {
      configured: ok,
      provider: ok ? 'cloudinary' : null,
      maxUploadBytes: DEFAULT_MAX_BYTES,
      message: ok
        ? `Cloudinary connected (cloud: ${process.env.CLOUDINARY_CLOUD_NAME}).`
        : 'STORAGE_PROVIDER=cloudinary requires CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
    };
  }

  if (provider === 's3') {
    const ok = Boolean(
      process.env.S3_ENDPOINT &&
        process.env.S3_BUCKET &&
        process.env.S3_ACCESS_KEY_ID &&
        process.env.S3_SECRET_ACCESS_KEY &&
        process.env.S3_PUBLIC_BASE_URL,
    );
    return {
      configured: ok,
      provider: ok ? 's3' : null,
      maxUploadBytes: DEFAULT_MAX_BYTES,
      message: ok
        ? `S3-compatible storage connected (bucket: ${process.env.S3_BUCKET}).`
        : 'STORAGE_PROVIDER=s3 requires S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, and S3_PUBLIC_BASE_URL.',
    };
  }

  return {
    configured: false,
    provider: null,
    maxUploadBytes: DEFAULT_MAX_BYTES,
    message:
      'No cloud storage provider configured. Set STORAGE_PROVIDER=supabase, cloudinary, or s3 in .env with provider credentials.',
  };
}

function safeFileSegment(filename) {
  const base = String(filename || 'image')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  const stamp = Date.now().toString(36);
  const rand = crypto.randomBytes(4).toString('hex');
  return `${stamp}-${rand}-${base}`;
}

export async function uploadToSupabase({ buffer, filename, mimeType, tag }) {
  const baseUrl = process.env.SUPABASE_URL.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET;
  const key = `${tag || 'general'}/${safeFileSegment(filename)}`;

  const res = await fetch(`${baseUrl}/storage/v1/object/${bucket}/${key}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': mimeType,
      'x-upsert': 'false',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
    body: buffer,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Supabase Storage upload failed (${res.status}): ${errText}`);
  }

  const publicBase = (
    process.env.SUPABASE_PUBLIC_BASE_URL || `${baseUrl}/storage/v1/object/public/${bucket}`
  ).replace(/\/$/, '');

  return {
    storageKey: key,
    publicUrl: `${publicBase}/${key}`,
    provider: 'supabase',
  };
}

export async function uploadToCloudinary({ buffer, filename, mimeType, tag }) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  const folder = process.env.CLOUDINARY_FOLDER || 'rg-foods-email-assets';
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = safeFileSegment(filename).replace(/\.[^.]+$/, '');
  const fullFolder = `${folder}/${tag || 'general'}`;

  const signaturePayload = `folder=${fullFolder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(signaturePayload).digest('hex');

  const form = new FormData();
  form.append('file', `data:${mimeType};base64,${buffer.toString('base64')}`);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', fullFolder);
  form.append('public_id', publicId);
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.secure_url) {
    throw new Error(
      `Cloudinary upload failed (${res.status}): ${data.error?.message || 'Missing secure_url'}`,
    );
  }

  return {
    storageKey: data.public_id,
    publicUrl: data.secure_url,
    provider: 'cloudinary',
  };
}

function hmac(key, data) {
  return crypto.createHmac('sha256', key).update(data).digest();
}

function sha256Hex(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

export async function uploadToS3({ buffer, filename, mimeType, tag }) {
  const endpoint = new URL(process.env.S3_ENDPOINT);
  const region = process.env.S3_REGION || 'auto';
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  const prefix = (process.env.S3_KEY_PREFIX || 'email-assets').replace(/^\/|\/$/g, '');
  const publicBase = process.env.S3_PUBLIC_BASE_URL.replace(/\/$/, '');
  const key = `${prefix}/${tag || 'general'}/${safeFileSegment(filename)}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256Hex(buffer);

  const canonicalUri = `/${bucket}/${key}`;
  const canonicalHeaders = [
    `content-type:${mimeType}`,
    `host:${endpoint.host}`,
    `x-amz-content-sha256:${payloadHash}`,
    `x-amz-date:${amzDate}`,
  ].join('\n');
  const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    '',
    `${canonicalHeaders}\n`,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, 's3');
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  const authorization = `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const putUrl = `${endpoint.origin}${canonicalUri}`;
  const res = await fetch(putUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': mimeType,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authorization,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
    body: buffer,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`S3 upload failed (${res.status}): ${errText}`);
  }

  return {
    storageKey: key,
    publicUrl: `${publicBase}/${key}`,
    provider: 's3',
  };
}
