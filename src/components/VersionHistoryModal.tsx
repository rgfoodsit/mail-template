import React, { useState } from 'react';
import { History, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { TemplateVersion } from '../schema/types';

interface VersionHistoryModalProps {
  versions: TemplateVersion[];
  onClose: () => void;
  onCreateSnapshot: (label: string) => void;
  onRestoreVersion: (version: TemplateVersion) => void;
  onDeleteVersion: (versionId: string) => void;
}

export const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({
  versions,
  onClose,
  onCreateSnapshot,
  onRestoreVersion,
  onDeleteVersion,
}) => {
  const [label, setLabel] = useState('');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={16} color="var(--ui-accent)" />
            <h2 className="modal-title">Version History</h2>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              className="field-input"
              placeholder="Optional snapshot label (e.g. Canada buyer draft v2)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                onCreateSnapshot(label);
                setLabel('');
              }}
            >
              <Plus size={14} />
              Save Snapshot
            </button>
          </div>

          {versions.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--ui-text-muted)' }}>
              No saved snapshots yet. Click “Save Snapshot” or “Save” in the top toolbar to record a
              restorable version.
            </div>
          ) : (
            versions.map((ver) => (
              <div
                key={ver.id}
                className="subcard"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>
                    v{ver.versionNumber} — {ver.label}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ui-text-muted)', marginTop: 2 }}>
                    {new Date(ver.createdAt).toLocaleString()} · {ver.snapshot.blocks.length}{' '}
                    sections · Theme: {ver.snapshot.activeThemeId}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      onRestoreVersion(ver);
                      onClose();
                    }}
                  >
                    <RotateCcw size={12} />
                    Restore
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onDeleteVersion(ver.id)}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))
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
