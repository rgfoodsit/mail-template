import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error ESM server helper without separate .d.ts
import { getMaxUploadBytes, getStorageConfig, parseEnvFile } from '../server/storage/providers.mjs';

declare const process: { env: Record<string, string | undefined> };

const ENV_KEYS = [
  'STORAGE_PROVIDER',
  'MAX_UPLOAD_BYTES',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'SUPABASE_STORAGE_BUCKET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'S3_ENDPOINT',
  'S3_BUCKET',
  'S3_ACCESS_KEY_ID',
  'S3_SECRET_ACCESS_KEY',
  'S3_PUBLIC_BASE_URL',
];

function clearCloudEnv() {
  for (const key of ENV_KEYS) {
    delete process.env[key];
  }
}

describe('Cloud Storage Setup & Env Validation', () => {
  afterEach(() => {
    clearCloudEnv();
  });

  it('strips single and double quotes and ignores comments when parsing .env', () => {
    const parsed = parseEnvFile(`
      # comment line
      STORAGE_PROVIDER="supabase"
      SUPABASE_URL='https://proj.supabase.co'
      MAX_UPLOAD_BYTES=2097152
      EMPTY_VAL=
    `);
    expect(parsed.STORAGE_PROVIDER).toBe('supabase');
    expect(parsed.SUPABASE_URL).toBe('https://proj.supabase.co');
    expect(parsed.MAX_UPLOAD_BYTES).toBe('2097152');
    expect(parsed.EMPTY_VAL).toBe('');
  });

  it('reads MAX_UPLOAD_BYTES dynamically after .env loads', () => {
    process.env.MAX_UPLOAD_BYTES = '1048576';
    expect(getMaxUploadBytes()).toBe(1048576);
    expect(getStorageConfig().maxUploadBytes).toBe(1048576);
  });

  it('reports exact missing env vars for Supabase, Cloudinary, and S3', () => {
    process.env.STORAGE_PROVIDER = 'supabase';
    process.env.SUPABASE_URL = 'https://proj.supabase.co';
    const sup = getStorageConfig();
    expect(sup.configured).toBe(false);
    expect(sup.message).toContain('SUPABASE_SERVICE_ROLE_KEY');
    expect(sup.message).toContain('SUPABASE_STORAGE_BUCKET');

    clearCloudEnv();
    process.env.STORAGE_PROVIDER = 'cloudinary';
    const cld = getStorageConfig();
    expect(cld.configured).toBe(false);
    expect(cld.message).toContain('CLOUDINARY_CLOUD_NAME');

    clearCloudEnv();
    process.env.STORAGE_PROVIDER = 's3';
    process.env.S3_ENDPOINT = 'https://acct.r2.cloudflarestorage.com';
    process.env.S3_BUCKET = 'email-assets';
    process.env.S3_ACCESS_KEY_ID = 'key';
    process.env.S3_SECRET_ACCESS_KEY = 'secret';
    process.env.S3_PUBLIC_BASE_URL = 'http://insecure.example.com';
    const s3 = getStorageConfig();
    expect(s3.configured).toBe(false);
    expect(s3.message).toContain('https://');
  });

  it('marks each provider configured when valid credentials are present', () => {
    process.env.STORAGE_PROVIDER = 'supabase';
    process.env.SUPABASE_URL = 'https://proj.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'srv-key';
    process.env.SUPABASE_STORAGE_BUCKET = 'email-assets';
    expect(getStorageConfig()).toMatchObject({ configured: true, provider: 'supabase' });

    clearCloudEnv();
    process.env.STORAGE_PROVIDER = 'cloudinary';
    process.env.CLOUDINARY_CLOUD_NAME = 'demo';
    process.env.CLOUDINARY_API_KEY = '123';
    process.env.CLOUDINARY_API_SECRET = 'sec';
    expect(getStorageConfig()).toMatchObject({ configured: true, provider: 'cloudinary' });

    clearCloudEnv();
    process.env.STORAGE_PROVIDER = 's3';
    process.env.S3_ENDPOINT = 'https://acct.r2.cloudflarestorage.com';
    process.env.S3_BUCKET = 'email-assets';
    process.env.S3_ACCESS_KEY_ID = 'key';
    process.env.S3_SECRET_ACCESS_KEY = 'secret';
    process.env.S3_PUBLIC_BASE_URL = 'https://cdn.rgfoods.example';
    expect(getStorageConfig()).toMatchObject({ configured: true, provider: 's3' });
  });
});
