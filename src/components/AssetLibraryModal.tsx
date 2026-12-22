import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { AssetRecord, AssetTag } from '../schema/types';
import {
  StorageHealth,
  checkStorageHealth,
  createExternalAssetRecord,
  uploadAssetToCloud,
} from '../assets/assetService';
import { formatBytes } from '../assets/fileValidation';

interface AssetLibraryModalProps {
  assets: AssetRecord[];
  initialTag?: AssetTag;
  selectingForLabel?: string;
  onClose: () => void;
  onAddAsset: (asset: AssetRecord) => void;
  onDeleteAsset: (id: string) => void;
  onApplyAsset?: (asset: AssetRecord) => void;
}

const TAG_OPTIONS: AssetTag[] = ['logo', 'banner', 'product', 'portrait', 'qr', 'social', 'general'];

export const AssetLibraryModal: React.FC<AssetLibraryModalProps> = ({
  assets,
  initialTag = 'general',
  selectingForLabel,
  onClose,
  onAddAsset,
  onDeleteAsset,
  onApplyAsset,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [health, setHealth] = useState<StorageHealth | null>(null);
  const [search, setSearch] = useState('');
  const [tagFilter, setTagFilter] = useState<'all' | AssetTag>('all');
  const [uploadTag, setUploadTag] = useState<AssetTag>(initialTag);
  const [altText, setAltText] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    checkStorageHealth().then(setHealth);
  }, []);

  const handleFiles = async (files: FileList | null) => {
    if (!files || !files.length) return;
    setError(null);
    setUploading(true);
    setProgress(5);
    try {
      const file = files[0];
      const record = await uploadAssetToCloud(file, {
        altText: altText.trim() || file.name.replace(/\.[^.]+$/, ''),
        tag: uploadTag,
        maxUploadBytes: health?.maxUploadBytes,
        onProgress: setProgress,
      });
      onAddAsset(record);
      setAltText('');
      if (onApplyAsset) {
        onApplyAsset(record);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddExternalUrl = () => {
    setError(null);
    try {
      const record = createExternalAssetRecord({
        publicUrl: externalUrl,
        altText: altText.trim() || 'Hosted image',
        tag: uploadTag,
      });
      onAddAsset(record);
      setExternalUrl('');
      setAltText('');
      if (onApplyAsset) {
        onApplyAsset(record);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid HTTPS URL.');
    }
  };

  const filtered = assets.filter((a) => {
    const matchesTag = tagFilter === 'all' || a.tags.includes(tagFilter);
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || a.filename.toLowerCase().includes(q) || a.altText.toLowerCase().includes(q);
    return matchesTag && matchesSearch;
  });

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">
              Asset Library {selectingForLabel ? `— Select for ${selectingForLabel}` : ''}
            </h2>
            <div style={{ fontSize: 11, color: 'var(--ui-text-muted)' }}>
              Persistent public HTTPS image hosting only. Temporary blob/data URLs are never saved.
            </div>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {health && (
            <div className={`status-box ${health.configured ? 'ok' : 'warn'}`}>
              {health.configured ? (
                <>
                  <strong>Cloud Storage Connected:</strong> {health.message}
                </>
              ) : (
                <>
                  <div>
                    <strong>No cloud storage account connected yet.</strong> This app requires a real
                    cloud bucket (Supabase Storage, Cloudinary, or S3/R2) to host uploaded images at
                    permanent <code>https://</code> URLs — it will never fake hosting with temporary
                    browser links.
                  </div>
                  <div style={{ marginTop: 6, fontSize: 11 }}>
                    <strong>Use right now:</strong> paste any public <code>https://</code> image URL
                    in the box below. &nbsp;|&nbsp; <strong>Enable direct uploads:</strong> copy{' '}
                    <code>.env.example</code> to <code>.env</code>, add your provider keys, and
                    restart <code>npm run dev:server</code>.
                  </div>
                </>
              )}
            </div>
          )}

          {error && (
            <div className="status-box err">
              <strong>Error:</strong> {error}
            </div>
          )}

          <div
            className={`asset-dropzone${dragging ? ' dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
          >
            <UploadCloud size={26} color="var(--ui-accent)" style={{ marginBottom: 6 }} />
            <div style={{ fontWeight: 700, marginBottom: 4 }}>
              Drag & drop an image or pick a file to upload to cloud storage
            </div>
            <div style={{ fontSize: 11, color: 'var(--ui-text-muted)', marginBottom: 10 }}>
              Supported: PNG, JPG, WebP, GIF, sanitized SVG · Max{' '}
              {formatBytes(health?.maxUploadBytes ?? 5 * 1024 * 1024)}
            </div>
            <div
              style={{
                display: 'flex',
                gap: 8,
                justifyContent: 'center',
                flexWrap: 'wrap',
                marginBottom: 8,
              }}
            >
              <input
                className="field-input"
                style={{ width: 220 }}
                placeholder="Alt text (accessibility)"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
              />
              <select
                className="field-select"
                style={{ width: 130 }}
                value={uploadTag}
                onChange={(e) => setUploadTag(e.target.value as AssetTag)}
              >
                {TAG_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    Tag: {t}
                  </option>
                ))}
              </select>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                style={{ display: 'none' }}
                onChange={(e) => handleFiles(e.target.files)}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                <UploadCloud size={14} />
                {uploading ? 'Uploading...' : 'Choose File'}
              </button>
            </div>
            {uploading && (
              <div className="progress-bar" style={{ maxWidth: 320, margin: '8px auto 0' }}>
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>

          <div
            className="subcard"
            style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
          >
            <Link2 size={15} color="var(--ui-text-muted)" style={{ flexShrink: 0 }} />
            <input
              className="field-input"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="Or register an already-hosted public HTTPS URL (https://...)"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary"
              style={{ flexShrink: 0 }}
              disabled={!externalUrl.trim()}
              onClick={handleAddExternalUrl}
            >
              Add URL
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={14}
                color="var(--ui-text-muted)"
                style={{ position: 'absolute', left: 9, top: 8 }}
              />
              <input
                className="field-input"
                style={{ paddingLeft: 28 }}
                placeholder="Search assets by filename or alt text..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className="field-select"
              style={{ width: 150 }}
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value as 'all' | AssetTag)}
            >
              <option value="all">All Tags ({assets.length})</option>
              {TAG_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 28, color: 'var(--ui-text-muted)' }}>
              No hosted assets yet. Upload an image above (with cloud storage configured) or add an
              existing HTTPS image URL.
            </div>
          ) : (
            <div className="asset-grid">
              {filtered.map((asset) => (
                <div key={asset.id} className="asset-card">
                  <div className="asset-thumb">
                    <img src={asset.publicUrl} alt={asset.altText || asset.filename} loading="lazy" />
                  </div>
                  <div className="asset-info">
                    <div className="asset-name" title={asset.filename}>
                      {asset.filename}
                    </div>
                    <div className="asset-meta">
                      {asset.width}×{asset.height}
                      {asset.size > 0 ? ` · ${formatBytes(asset.size)}` : ''} · {asset.provider}
                    </div>
                  </div>
                  <div className="asset-actions">
                    {onApplyAsset && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%' }}
                        onClick={() => {
                          onApplyAsset(asset);
                          onClose();
                        }}
                      >
                        Use Image
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={async () => {
                        await navigator.clipboard.writeText(asset.publicUrl).catch(() => {});
                        setCopiedId(asset.id);
                        setTimeout(() => setCopiedId(null), 1400);
                      }}
                    >
                      {copiedId === asset.id ? <Check size={11} /> : <Copy size={11} />}
                      URL
                    </button>
                    <a
                      href={asset.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-sm"
                      style={{ textDecoration: 'none' }}
                      title="Open public HTTPS image"
                    >
                      <ExternalLink size={11} />
                    </a>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => onDeleteAsset(asset.id)}
                      title="Remove from library"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
