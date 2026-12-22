import React, { useState } from 'react';
import { Check, Copy, ExternalLink, ImagePlus, Trash2 } from 'lucide-react';
import { AssetTag, ImageField } from '../schema/types';
import { detectViewerPageUrl, isPersistentHttpsImageUrl } from '../schema/validators';

interface ImageFieldEditorProps {
  label: string;
  value: ImageField;
  tag: AssetTag;
  showAdvanced: boolean;
  onChange: (next: ImageField) => void;
  onOpenAssetPicker: () => void;
}

export const ImageFieldEditor: React.FC<ImageFieldEditorProps> = ({
  label,
  value,
  showAdvanced,
  onChange,
  onOpenAssetPicker,
}) => {
  const [copied, setCopied] = useState(false);

  const hasUrl = Boolean(value.url.trim());
  const isTemp = value.url.startsWith('blob:') || value.url.startsWith('data:');
  const isValidHttps = hasUrl && isPersistentHttpsImageUrl(value.url);
  const viewerWarning = isValidHttps ? detectViewerPageUrl(value.url) : null;

  const handleCopy = async () => {
    if (!hasUrl) return;
    await navigator.clipboard.writeText(value.url).catch(() => { });
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="subcard">
      <div className="subcard-head">
        <span>{label}</span>
        <button type="button" className="btn btn-sm btn-primary" onClick={onOpenAssetPicker}>
          <ImagePlus size={12} />
          {hasUrl ? 'Replace' : 'Upload / Library'}
        </button>
      </div>

      {hasUrl && (
        <div
          style={{
            marginBottom: 8,
            padding: 6,
            background: '#fff',
            border: '1px solid var(--ui-border)',
            borderRadius: 6,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <img
            src={value.url}
            alt={value.alt || label}
            style={{ width: 52, height: 42, objectFit: 'contain', borderRadius: 4, flexShrink: 0 }}
          />
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm" onClick={handleCopy} title="Copy image URL">
              {copied ? <Check size={11} /> : <Copy size={11} />}
              {copied ? 'Copied' : 'Copy URL'}
            </button>
            {isValidHttps && (
              <a
                href={value.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={11} />
                Open
              </a>
            )}
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => onChange({ ...value, url: '', assetId: undefined })}
              title="Remove image"
            >
              <Trash2 size={11} />
            </button>
          </div>
        </div>
      )}

      <div className="field-group">
        <label className="field-label">
          <span>Hosted HTTPS Image URL</span>
        </label>
        <input
          className="field-input"
          placeholder="https://cdn.your-domain.com/image.png"
          value={value.url}
          onChange={(e) => onChange({ ...value, url: e.target.value })}
        />
        {isTemp && (
          <div style={{ color: 'var(--ui-danger)', fontSize: 10, marginTop: 3 }}>
            Temporary blob/data URLs are not allowed for email export. Upload to cloud storage or
            paste a public HTTPS URL.
          </div>
        )}
        {hasUrl && !isTemp && !isValidHttps && (
          <div style={{ color: 'var(--ui-danger)', fontSize: 10, marginTop: 3 }}>
            Must be a valid https:// URL.
          </div>
        )}
        {viewerWarning && (
          <div style={{ color: 'var(--ui-warning)', fontSize: 10, marginTop: 3 }}>
            {viewerWarning}
          </div>
        )}
      </div>

      <div className="field-group">
        <label className="field-label">Alt Text (accessibility)</label>
        <input
          className="field-input"
          value={value.alt}
          onChange={(e) => onChange({ ...value, alt: e.target.value })}
          placeholder="Describe image for screen readers"
        />
      </div>

      <div className="field-group">
        <label className="field-label">Click-through Link (optional)</label>
        <input
          className="field-input"
          value={value.href ?? ''}
          onChange={(e) => onChange({ ...value, href: e.target.value })}
          placeholder="https://..."
        />
      </div>

      {showAdvanced && (
        <>
          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Width (px)</label>
              <input
                type="number"
                className="field-input"
                min={20}
                max={1200}
                value={value.width}
                onChange={(e) => onChange({ ...value, width: Number(e.target.value) || value.width })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Height (px)</label>
              <input
                type="number"
                className="field-input"
                min={20}
                max={1200}
                value={value.height}
                onChange={(e) =>
                  onChange({ ...value, height: Number(e.target.value) || value.height })
                }
              />
            </div>
          </div>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">Image Fit</label>
            <select
              className="field-select"
              value={value.fit}
              onChange={(e) =>
                onChange({ ...value, fit: e.target.value as 'contain' | 'cover' | 'fill' })
              }
            >
              <option value="contain">Contain (no crop)</option>
              <option value="cover">Cover (fill & crop)</option>
              <option value="fill">Stretch to fit</option>
            </select>
          </div>
        </>
      )}
    </div>
  );
};
