import { AssetRecord, AssetTag } from '../schema/types';
import { detectViewerPageUrl, isPersistentHttpsImageUrl } from '../schema/validators';
import { createId } from '../templates/blockFactory';
import { sanitizeSvgClient, validateImageFile } from './fileValidation';

const ASSETS_STORAGE_KEY = 'rg_foods_asset_library_v1';

export interface StorageHealth {
  configured: boolean;
  provider: 'supabase' | 'cloudinary' | 's3' | null;
  maxUploadBytes: number;
  message: string;
}

const API_BASE = (import.meta.env.VITE_UPLOAD_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export async function checkStorageHealth(): Promise<StorageHealth> {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as Partial<StorageHealth>;
    return {
      configured: Boolean(data.configured),
      provider: data.provider ?? null,
      maxUploadBytes: data.maxUploadBytes ?? 5 * 1024 * 1024,
      message:
        data.message ??
        (data.configured
          ? `Connected to ${data.provider} storage.`
          : 'Cloud storage is not configured yet.'),
    };
  } catch {
    return {
      configured: false,
      provider: null,
      maxUploadBytes: 5 * 1024 * 1024,
      message:
        'Upload API server is not running. Start it with "npm run dev:server" after configuring .env, or paste verified public HTTPS image URLs directly.',
    };
  }
}

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const dims = { width: img.naturalWidth || 600, height: img.naturalHeight || 400 };
      URL.revokeObjectURL(url);
      resolve(dims);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ width: 600, height: 400 });
    };
    img.src = url;
  });
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read file bytes.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadAssetToCloud(
  file: File,
  options: {
    altText: string;
    tag: AssetTag;
    onProgress?: (pct: number) => void;
    maxUploadBytes?: number;
  },
): Promise<AssetRecord> {
  const check = validateImageFile(file, options.maxUploadBytes);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid image file.');
  }

  options.onProgress?.(15);

  let uploadContentType = file.type;
  let base64Data: string;

  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    const rawSvg = await file.text();
    const cleaned = sanitizeSvgClient(rawSvg);
    const blob = new Blob([cleaned], { type: 'image/svg+xml' });
    base64Data = await fileToBase64(new File([blob], file.name, { type: 'image/svg+xml' }));
    uploadContentType = 'image/svg+xml';
  } else {
    base64Data = await fileToBase64(file);
  }

  const dimensions = await readImageDimensions(file);
  options.onProgress?.(45);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/assets/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        mimeType: uploadContentType || 'application/octet-stream',
        size: file.size,
        width: dimensions.width,
        height: dimensions.height,
        altText: options.altText || file.name.replace(/\.[^.]+$/, ''),
        tag: options.tag,
        dataBase64: base64Data,
      }),
    });
  } catch {
    throw new Error(
      'Could not reach the upload API server (/api/assets/upload). Run "npm run dev:server" with cloud storage credentials in .env — temporary blob URLs are never used as permanent hosting.',
    );
  }

  options.onProgress?.(85);

  const payload = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
    asset?: {
      id: string;
      filename: string;
      mimeType: string;
      size: number;
      width: number;
      height: number;
      storageKey: string;
      publicUrl: string;
      provider: 'supabase' | 'cloudinary' | 's3';
    };
  };

  if (!res.ok || !payload.asset) {
    throw new Error(
      payload.error ||
      `Upload failed (HTTP ${res.status}). Configure STORAGE_PROVIDER in .env and restart the upload server.`,
    );
  }

  if (!isPersistentHttpsImageUrl(payload.asset.publicUrl)) {
    throw new Error(
      'Storage provider did not return a valid public https:// URL. Refusing to save a non-persistent URL.',
    );
  }

  options.onProgress?.(100);

  const record: AssetRecord = {
    ...payload.asset,
    altText: options.altText || file.name.replace(/\.[^.]+$/, ''),
    tags: [options.tag],
    createdAt: new Date().toISOString(),
  };
  return record;
}

export function createExternalAssetRecord(input: {
  publicUrl: string;
  filename?: string;
  altText: string;
  tag: AssetTag;
  width?: number;
  height?: number;
}): AssetRecord {
  const url = input.publicUrl.trim();
  if (!isPersistentHttpsImageUrl(url)) {
    throw new Error('External image URL must be a valid public https:// URL (blob: and data: URLs are not permitted).');
  }
  const viewerError = detectViewerPageUrl(url);
  if (viewerError) {
    throw new Error(viewerError);
  }
  const derivedName =
    input.filename?.trim() ||
    url.split('/').pop()?.split('?')[0] ||
    'external-image';
  return {
    id: createId('asset'),
    filename: derivedName,
    mimeType: 'image/unknown',
    size: 0,
    width: input.width ?? 600,
    height: input.height ?? 300,
    storageKey: url,
    publicUrl: url,
    provider: 'external',
    altText: input.altText || derivedName,
    tags: [input.tag],
    createdAt: new Date().toISOString(),
  };
}

export function loadAssetLibrary(): AssetRecord[] {
  try {
    const raw = localStorage.getItem(ASSETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AssetRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveAssetLibrary(assets: AssetRecord[]): void {
  try {
    localStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(assets));
  } catch {
    // Quota exceeded or private mode — handled gracefully by caller
  }
}
