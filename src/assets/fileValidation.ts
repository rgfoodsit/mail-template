export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] as const;

export const DEFAULT_MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

export function validateImageFile(
  file: Pick<File, 'name' | 'type' | 'size'>,
  maxBytes = DEFAULT_MAX_UPLOAD_BYTES,
): FileValidationResult {
  if (!file.name.trim()) {
    return { valid: false, error: 'File has no name.' };
  }
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext as (typeof ALLOWED_IMAGE_EXTENSIONS)[number])) {
    return {
      valid: false,
      error: `Unsupported file extension ".${ext}". Allowed: PNG, JPG, WebP, GIF, SVG.`,
    };
  }
  if (
    file.type &&
    !ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])
  ) {
    return {
      valid: false,
      error: `Unsupported MIME type "${file.type}". Allowed: PNG, JPEG, WebP, GIF, SVG.`,
    };
  }
  if (file.size <= 0) {
    return { valid: false, error: 'File is empty.' };
  }
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File size (${formatBytes(file.size)}) exceeds the ${formatBytes(maxBytes)} limit.`,
    };
  }
  return { valid: true };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function sanitizeSvgClient(svgText: string): string {
  return svgText
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<(?:iframe|object|embed)[\s\S]*?(?:<\/(?:iframe|object|embed)>|\/>)/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:xlink:)?href\s*=\s*(?:"(?:javascript|data:text\/html):[^"]*"|'(?:javascript|data:text\/html):[^']*')/gi, '');
}
