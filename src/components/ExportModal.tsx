import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  Info,
  Monitor,
  Smartphone,
  X,
} from 'lucide-react';
import { EmailTemplate, ValidationIssue } from '../schema/types';
import { renderEmailHtml } from '../emailRenderer/renderEmailHtml';
import { renderPlainText } from '../emailRenderer/renderPlainText';

interface ExportModalProps {
  template: EmailTemplate;
  issues: ValidationIssue[];
  onClose: () => void;
  onJumpToBlock: (blockId: string) => void;
  onDownloadHtml: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  template,
  issues,
  onClose,
  onJumpToBlock,
  onDownloadHtml,
}) => {
  const [tab, setTab] = useState<'preview' | 'html' | 'text' | 'checks'>('preview');
  const [previewWidth, setPreviewWidth] = useState<'desktop' | 'mobile'>('desktop');
  const [copied, setCopied] = useState<null | 'html' | 'text'>(null);

  const html = useMemo(() => renderEmailHtml(template, { forExport: true }), [template]);
  const plainText = useMemo(() => renderPlainText(template), [template]);

  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  const handleCopy = async (kind: 'html' | 'text') => {
    await navigator.clipboard.writeText(kind === 'html' ? html : plainText).catch(() => {});
    setCopied(kind);
    setTimeout(() => setCopied(null), 1600);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Export & Email Compatibility Check</h2>
            <div style={{ fontSize: 11, color: 'var(--ui-text-muted)' }}>
              Table-based HTML with inline CSS &amp; responsive mobile stacking · Previews approximate
              major clients; always send a test email before launching.
            </div>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="panel-tabs" style={{ padding: '0 14px' }}>
          <button
            type="button"
            className={`panel-tab${tab === 'preview' ? ' active' : ''}`}
            onClick={() => setTab('preview')}
          >
            <Monitor size={12} />
            Live HTML Preview
          </button>
          <button
            type="button"
            className={`panel-tab${tab === 'checks' ? ' active' : ''}`}
            onClick={() => setTab('checks')}
          >
            <AlertTriangle size={12} />
            Validation ({errors.length} errors, {warnings.length} warnings)
          </button>
          <button
            type="button"
            className={`panel-tab${tab === 'html' ? ' active' : ''}`}
            onClick={() => setTab('html')}
          >
            <Code2 size={12} />
            HTML Source ({Math.round(html.length / 1024)} KB)
          </button>
          <button
            type="button"
            className={`panel-tab${tab === 'text' ? ' active' : ''}`}
            onClick={() => setTab('text')}
          >
            <FileText size={12} />
            Plain-Text Fallback
          </button>
        </div>

        <div className="modal-body" style={{ background: tab === 'preview' ? '#e9e4ee' : '#fff' }}>
          {tab === 'preview' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                <div className="segmented">
                  <button
                    type="button"
                    className={previewWidth === 'desktop' ? 'active' : ''}
                    onClick={() => setPreviewWidth('desktop')}
                  >
                    <Monitor size={12} /> Desktop (680px)
                  </button>
                  <button
                    type="button"
                    className={previewWidth === 'mobile' ? 'active' : ''}
                    onClick={() => setPreviewWidth('mobile')}
                  >
                    <Smartphone size={12} /> Mobile (375px)
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <iframe
                  title="Exported email preview"
                  srcDoc={html}
                  sandbox=""
                  style={{
                    width: previewWidth === 'mobile' ? 375 : 680,
                    maxWidth: '100%',
                    height: 520,
                    border: '1px solid #d1c7dc',
                    borderRadius: 8,
                    background: '#fff',
                  }}
                />
              </div>
            </div>
          )}

          {tab === 'checks' && (
            <div>
              {issues.length === 0 ? (
                <div className="status-box ok">All automated checks passed.</div>
              ) : (
                issues.map((issue) => (
                  <div key={issue.id} className={`issue-item ${issue.severity}`}>
                    {issue.severity === 'error' ? (
                      <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                    ) : issue.severity === 'warning' ? (
                      <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                    ) : (
                      <Info size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                    )}
                    <div style={{ flex: 1 }}>
                      <div>{issue.message}</div>
                      {issue.blockId && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ marginTop: 5 }}
                          onClick={() => {
                            onJumpToBlock(issue.blockId!);
                            onClose();
                          }}
                        >
                          Jump to section
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'html' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                <button type="button" className="btn btn-sm" onClick={() => handleCopy('html')}>
                  {copied === 'html' ? <Check size={12} /> : <Copy size={12} />}
                  {copied === 'html' ? 'Copied HTML' : 'Copy HTML'}
                </button>
              </div>
              <pre className="code-viewer">{html}</pre>
            </div>
          )}

          {tab === 'text' && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 8 }}>
                <button type="button" className="btn btn-sm" onClick={() => handleCopy('text')}>
                  {copied === 'text' ? <Check size={12} /> : <Copy size={12} />}
                  {copied === 'text' ? 'Copied Plain Text' : 'Copy Plain Text'}
                </button>
              </div>
              <pre className="code-viewer" style={{ whiteSpace: 'pre-wrap' }}>
                {plainText}
              </pre>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={() => handleCopy('html')}>
            {copied === 'html' ? <Check size={13} /> : <Copy size={13} />}
            {copied === 'html' ? 'Copied!' : 'Copy HTML'}
          </button>
          <button type="button" className="btn btn-primary" onClick={onDownloadHtml}>
            <Download size={13} />
            Download .html
          </button>
        </div>
      </div>
    </div>
  );
};
