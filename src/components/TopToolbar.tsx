import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Copy,
  Download,
  FolderOpen,
  History,
  Image as ImageIcon,
  Monitor,
  Redo2,
  RotateCcw,
  Save,
  Smartphone,
  Undo2,
  Upload,
} from 'lucide-react';
import { EditorMode, PreviewDevice, SaveStatus } from '../schema/types';

interface TopToolbarProps {
  templateName: string;
  saveStatus: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  device: PreviewDevice;
  editorMode: EditorMode;
  errorCount: number;
  warningCount: number;
  onChangeName: (name: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSaveNow: () => void;
  onSetDevice: (device: PreviewDevice) => void;
  onSetMode: (mode: EditorMode) => void;
  onOpenAssets: () => void;
  onOpenVersions: () => void;
  onOpenExport: () => void;
  onCopyHtml: () => void;
  onDownloadHtml: () => void;
  onImportJson: () => void;
  onExportJson: () => void;
  onReset: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  templateName,
  saveStatus,
  canUndo,
  canRedo,
  device,
  editorMode,
  errorCount,
  warningCount,
  onChangeName,
  onUndo,
  onRedo,
  onSaveNow,
  onSetDevice,
  onSetMode,
  onOpenAssets,
  onOpenVersions,
  onOpenExport,
  onCopyHtml,
  onDownloadHtml,
  onImportJson,
  onExportJson,
  onReset,
}) => {
  const saveLabel =
    saveStatus === 'saving'
      ? 'Saving...'
      : saveStatus === 'dirty'
        ? 'Unsaved'
        : saveStatus === 'error'
          ? 'Save Error'
          : 'Saved';

  return (
    <header className="toolbar">
      <div className="toolbar-group">
        <div className="brand-badge">
          <span className="brand-dot">RG</span>
          <span>Email Builder</span>
        </div>
        <div className="divider-v" />
        <input
          className="template-name-input"
          value={templateName}
          onChange={(e) => onChangeName(e.target.value)}
          aria-label="Template name"
          title="Rename template"
        />
        <span className={`save-pill ${saveStatus === 'idle' ? 'saved' : saveStatus}`}>
          {saveStatus === 'error' ? <AlertTriangle size={11} /> : <CheckCircle2 size={11} />}
          {saveLabel}
        </span>
      </div>

      <div className="toolbar-group">
        <button
          type="button"
          className="btn btn-icon"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <Undo2 size={14} />
        </button>
        <button
          type="button"
          className="btn btn-icon"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo"
        >
          <Redo2 size={14} />
        </button>
        <button type="button" className="btn btn-sm" onClick={onSaveNow} title="Save snapshot">
          <Save size={13} />
          Save
        </button>

        <div className="divider-v" />

        <div className="segmented" role="group" aria-label="Preview viewport">
          <button
            type="button"
            className={device === 'desktop' ? 'active' : ''}
            onClick={() => onSetDevice('desktop')}
          >
            <Monitor size={12} />
            Desktop
          </button>
          <button
            type="button"
            className={device === 'mobile' ? 'active' : ''}
            onClick={() => onSetDevice('mobile')}
          >
            <Smartphone size={12} />
            Mobile
          </button>
        </div>

        <div className="segmented" role="group" aria-label="Editor mode">
          <button
            type="button"
            className={editorMode === 'staff' ? 'active' : ''}
            onClick={() => onSetMode('staff')}
            title="Simplified editing controls for staff"
          >
            Staff
          </button>
          <button
            type="button"
            className={editorMode === 'advanced' ? 'active' : ''}
            onClick={() => onSetMode('advanced')}
            title="Full spacing, CSS overrides, and JSON controls"
          >
            Advanced
          </button>
        </div>
      </div>

      <div className="toolbar-group">
        <button type="button" className="btn btn-sm" onClick={onOpenAssets} title="Asset library">
          <ImageIcon size={13} />
          Assets
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={onOpenVersions}
          title="Version history"
        >
          <History size={13} />
          History
        </button>
        {editorMode === 'advanced' && (
          <>
            <button type="button" className="btn btn-sm" onClick={onImportJson} title="Import JSON">
              <Upload size={13} />
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={onExportJson}
              title="Export template JSON"
            >
              <FolderOpen size={13} />
              JSON
            </button>
          </>
        )}
        <button
          type="button"
          className="btn btn-sm"
          onClick={onOpenExport}
          title="Preview rendered HTML & validation report"
        >
          <Code2 size={13} />
          Export
          {(errorCount > 0 || warningCount > 0) && (
            <span
              style={{
                padding: '1px 5px',
                borderRadius: 999,
                fontSize: 10,
                background: errorCount > 0 ? '#fee2e2' : '#fef3c7',
                color: errorCount > 0 ? '#b91c1c' : '#92400e',
              }}
            >
              {errorCount > 0 ? `${errorCount}!` : warningCount}
            </span>
          )}
        </button>
        <button type="button" className="btn btn-sm" onClick={onCopyHtml} title="Copy email HTML">
          <Copy size={13} />
          Copy
        </button>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onDownloadHtml}
          title="Download standalone .html"
        >
          <Download size={13} />
          HTML
        </button>
        <button
          type="button"
          className="btn btn-icon btn-danger"
          onClick={onReset}
          title="Reset to RG Foods reference starter"
          aria-label="Reset template"
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </header>
  );
};
