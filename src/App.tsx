import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { arrayMove } from '@dnd-kit/sortable';
import {
  AssetRecord,
  BlockType,
  EditorMode,
  EmailBlock,
  EmailTemplate,
  ImageField,
  PreviewDevice,
  SaveStatus,
  TemplateVersion,
  ThemeDefinition,
} from './schema/types';
import { createRgFoodsReferenceTemplate } from './templates/rgFoodsReference';
import { createBlock, duplicateBlock, normalizeBlockOrder } from './templates/blockFactory';
import { applyThemeToTemplate } from './themes/themeEngine';
import { renderEmailHtml } from './emailRenderer/renderEmailHtml';
import { validateTemplateForExport } from './emailRenderer/validateTemplate';
import { loadAssetLibrary, saveAssetLibrary } from './assets/assetService';
import {
  clearRecoveryDraft,
  duplicateTemplate,
  importTemplateJson,
  loadActiveTemplateId,
  loadRecoveryDraft,
  loadTemplates,
  saveActiveTemplateId,
  saveRecoveryDraft,
  saveTemplates,
  serializeTemplateJson,
} from './persistence/storage';
import {
  UndoStack,
  createUndoStack,
  createVersionSnapshot,
  deleteVersionSnapshot,
  loadAllVersions,
  pushUndoState,
  redoState,
  undoState,
} from './persistence/history';
import { pushTemplateToRemote } from './persistence/remoteSync';
import { TopToolbar } from './components/TopToolbar';
import { LeftSidebar } from './components/LeftSidebar';
import { EmailCanvas } from './components/EmailCanvas';
import { RightInspector } from './components/RightInspector';
import { ImagePickerRequest } from './components/CanvasBlock';
import { AssetLibraryModal } from './components/AssetLibraryModal';
import { VersionHistoryModal } from './components/VersionHistoryModal';
import { ExportModal } from './components/ExportModal';

function updateImageSlot(block: EmailBlock, slotKey: string, nextImg: ImageField): EmailBlock {
  switch (block.type) {
    case 'brandHeader':
      if (slotKey === 'logo') return { ...block, content: { ...block.content, logo: nextImg } };
      if (slotKey === 'banner') return { ...block, content: { ...block.content, banner: nextImg } };
      return block;
    case 'whatsappPanel':
      return { ...block, content: { ...block.content, qrImage: nextImg } };
    case 'signature':
      if (slotKey === 'portrait') {
        return { ...block, content: { ...block.content, portrait: nextImg } };
      }
      if (slotKey === 'brandMark') {
        return { ...block, content: { ...block.content, brandMark: nextImg } };
      }
      return block;
    case 'promoBanner':
      return { ...block, content: { ...block.content, image: nextImg } };
    case 'image':
      return { ...block, content: { ...block.content, image: nextImg } };
    case 'qr':
      return { ...block, content: { ...block.content, qrImage: nextImg } };
    default:
      return block;
  }
}

export default function App() {
  const initialTemplates = useMemo(() => loadTemplates(), []);
  const initialActiveId = useMemo(
    () => loadActiveTemplateId(initialTemplates),
    [initialTemplates],
  );
  const initialActive =
    initialTemplates.find((t) => t.id === initialActiveId) ?? initialTemplates[0];

  const [templates, setTemplates] = useState<EmailTemplate[]>(initialTemplates);
  const [undoStack, setUndoStack] = useState<UndoStack<EmailTemplate>>(() =>
    createUndoStack(initialActive),
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(
    initialActive.blocks[1]?.id ?? initialActive.blocks[0]?.id ?? null,
  );
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [editorMode, setEditorMode] = useState<EditorMode>('staff');
  const [zoom, setZoom] = useState(1);
  const [showHidden, setShowHidden] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [toast, setToast] = useState<string | null>(null);

  const [assets, setAssets] = useState<AssetRecord[]>(() => loadAssetLibrary());
  const [versions, setVersions] = useState<TemplateVersion[]>(() => loadAllVersions());
  const [assetModal, setAssetModal] = useState<{ open: boolean; request?: ImagePickerRequest }>({
    open: false,
  });
  const [versionsModalOpen, setVersionsModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [recoveryDraft, setRecoveryDraft] = useState<{
    template: EmailTemplate;
    savedAt: string;
  } | null>(() => {
    const draft = loadRecoveryDraft();
    if (!draft) return null;
    if (draft.template.updatedAt <= initialActive.updatedAt) return null;
    return draft;
  });

  const importFileRef = useRef<HTMLInputElement | null>(null);
  const autosaveTimerRef = useRef<number | null>(null);

  const activeTemplate = undoStack.present;
  const activeVersions = useMemo(
    () => versions.filter((v) => v.templateId === activeTemplate.id),
    [versions, activeTemplate.id],
  );
  const selectedBlock = useMemo(
    () => activeTemplate.blocks.find((b) => b.id === selectedBlockId) ?? null,
    [activeTemplate.blocks, selectedBlockId],
  );
  const validationIssues = useMemo(
    () => validateTemplateForExport(activeTemplate),
    [activeTemplate],
  );
  const errorCount = validationIssues.filter((i) => i.severity === 'error').length;
  const warningCount = validationIssues.filter((i) => i.severity === 'warning').length;

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((curr) => (curr === message ? null : curr)), 2600);
  }, []);

  const commitTemplate = useCallback(
    (updater: (current: EmailTemplate) => EmailTemplate, recordUndo = true) => {
      setUndoStack((prev) => {
        const nextRaw = updater(prev.present);
        const next: EmailTemplate = {
          ...nextRaw,
          updatedAt: new Date().toISOString(),
        };
        saveRecoveryDraft(next);
        return recordUndo ? pushUndoState(prev, next) : { ...prev, present: next };
      });
      setSaveStatus('dirty');
    },
    [],
  );

  // Debounced autosave to localStorage (+ optional Supabase remote sync)
  useEffect(() => {
    if (saveStatus !== 'dirty') return;
    if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);

    autosaveTimerRef.current = window.setTimeout(async () => {
      setSaveStatus('saving');
      setTemplates((prevList) => {
        const exists = prevList.some((t) => t.id === activeTemplate.id);
        const nextList = exists
          ? prevList.map((t) => (t.id === activeTemplate.id ? activeTemplate : t))
          : [activeTemplate, ...prevList];
        const saved = saveTemplates(nextList);
        saveActiveTemplateId(activeTemplate.id);
        if (saved.ok) {
          clearRecoveryDraft();
          setSaveStatus('saved');
        } else {
          setSaveStatus('error');
          showToast(saved.error ?? 'Autosave failed.');
        }
        return nextList;
      });
      const syncResult = await pushTemplateToRemote(activeTemplate);
      if (!syncResult.ok) {
        showToast(syncResult.error ?? 'Cloud sync failed (saved locally).');
      }
    }, 650);

    return () => {
      if (autosaveTimerRef.current) window.clearTimeout(autosaveTimerRef.current);
    };
  }, [activeTemplate, saveStatus, showToast]);

  // Persist asset library whenever it changes
  useEffect(() => {
    saveAssetLibrary(assets);
  }, [assets]);

  // Keyboard shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Y or Shift+Z redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        setUndoStack((s) => undoState(s));
        setSaveStatus('dirty');
      } else if ((mod && e.key.toLowerCase() === 'y') || (mod && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        setUndoStack((s) => redoState(s));
        setSaveStatus('dirty');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleUpdateBlock = (nextBlock: EmailBlock) => {
    commitTemplate((curr) => ({
      ...curr,
      blocks: curr.blocks.map((b) => (b.id === nextBlock.id ? nextBlock : b)),
    }));
  };

  const handleAddBlock = (type: BlockType) => {
    commitTemplate((curr) => {
      const ordered = [...curr.blocks].sort((a, b) => a.order - b.order);
      const footerIdx = ordered.findIndex((b) => b.type === 'footer');
      const insertAt = footerIdx >= 0 ? footerIdx : ordered.length;
      const newBlock = createBlock(type, insertAt);
      const nextBlocks = [...ordered.slice(0, insertAt), newBlock, ...ordered.slice(insertAt)];
      setSelectedBlockId(newBlock.id);
      return { ...curr, blocks: normalizeBlockOrder(nextBlocks) };
    });
    showToast(`Added ${type} block`);
  };

  const handleReorderBlocks = (activeId: string, overId: string) => {
    commitTemplate((curr) => {
      const ordered = [...curr.blocks].sort((a, b) => a.order - b.order);
      const oldIdx = ordered.findIndex((b) => b.id === activeId);
      const newIdx = ordered.findIndex((b) => b.id === overId);
      if (oldIdx < 0 || newIdx < 0) return curr;
      if (ordered[oldIdx].locked) return curr;
      return { ...curr, blocks: normalizeBlockOrder(arrayMove(ordered, oldIdx, newIdx)) };
    });
  };

  const handleMoveBlock = (id: string, delta: -1 | 1) => {
    commitTemplate((curr) => {
      const ordered = [...curr.blocks].sort((a, b) => a.order - b.order);
      const idx = ordered.findIndex((b) => b.id === id);
      const nextIdx = idx + delta;
      if (idx < 0 || nextIdx < 0 || nextIdx >= ordered.length) return curr;
      if (ordered[idx].locked) return curr;
      return { ...curr, blocks: normalizeBlockOrder(arrayMove(ordered, idx, nextIdx)) };
    });
  };

  const handleDuplicateBlock = (id: string) => {
    commitTemplate((curr) => {
      const ordered = [...curr.blocks].sort((a, b) => a.order - b.order);
      const idx = ordered.findIndex((b) => b.id === id);
      if (idx < 0) return curr;
      const copy = duplicateBlock(ordered[idx], idx + 1);
      const next = [...ordered.slice(0, idx + 1), copy, ...ordered.slice(idx + 1)];
      setSelectedBlockId(copy.id);
      return { ...curr, blocks: normalizeBlockOrder(next) };
    });
    showToast('Block duplicated');
  };

  const handleDeleteBlock = (id: string) => {
    const target = activeTemplate.blocks.find((b) => b.id === id);
    if (!target || target.locked) return;
    if (!window.confirm(`Delete section "${target.label}"? You can undo with Ctrl+Z.`)) return;
    commitTemplate((curr) => {
      const remaining = curr.blocks.filter((b) => b.id !== id);
      return { ...curr, blocks: normalizeBlockOrder(remaining) };
    });
    if (selectedBlockId === id) setSelectedBlockId(null);
  };

  const handleToggleHide = (id: string) => {
    commitTemplate((curr) => ({
      ...curr,
      blocks: curr.blocks.map((b) => (b.id === id ? { ...b, hidden: !b.hidden } : b)),
    }));
  };

  const handleToggleLock = (id: string) => {
    commitTemplate((curr) => ({
      ...curr,
      blocks: curr.blocks.map((b) => (b.id === id ? { ...b, locked: !b.locked } : b)),
    }));
  };

  const handleSaveSnapshot = (label?: string) => {
    setTemplates((prevList) => {
      const exists = prevList.some((t) => t.id === activeTemplate.id);
      const nextList = exists
        ? prevList.map((t) => (t.id === activeTemplate.id ? activeTemplate : t))
        : [activeTemplate, ...prevList];
      saveTemplates(nextList);
      saveActiveTemplateId(activeTemplate.id);
      return nextList;
    });
    clearRecoveryDraft();
    setVersions((prev) => createVersionSnapshot(activeTemplate, prev, label));
    setSaveStatus('saved');
    showToast('Saved snapshot to Version History');
  };

  const handleSelectTemplate = (id: string) => {
    const found = templates.find((t) => t.id === id);
    if (!found) return;
    setUndoStack(createUndoStack(found));
    setSelectedBlockId(found.blocks[0]?.id ?? null);
    saveActiveTemplateId(found.id);
    setSaveStatus('saved');
  };

  const handleDuplicateTemplate = () => {
    const copy = duplicateTemplate(activeTemplate);
    const nextList = [copy, ...templates];
    setTemplates(nextList);
    saveTemplates(nextList);
    saveActiveTemplateId(copy.id);
    setUndoStack(createUndoStack(copy));
    setSaveStatus('saved');
    showToast(`Created copy: ${copy.name}`);
  };

  const handleDeleteTemplate = (id: string) => {
    if (templates.length <= 1) return;
    const target = templates.find((t) => t.id === id);
    if (!target) return;
    if (!window.confirm(`Delete template "${target.name}"?`)) return;
    const nextList = templates.filter((t) => t.id !== id);
    setTemplates(nextList);
    saveTemplates(nextList);
    if (activeTemplate.id === id) {
      setUndoStack(createUndoStack(nextList[0]));
      saveActiveTemplateId(nextList[0].id);
    }
  };

  const handleSelectTheme = (themeId: string, keepOverrides: boolean) => {
    commitTemplate((curr) => applyThemeToTemplate(curr, themeId, { keepOverrides }));
    showToast(`Applied theme: ${themeId}`);
  };

  const handleUpdateCustomTheme = (nextTheme: ThemeDefinition) => {
    commitTemplate((curr) => ({
      ...curr,
      activeThemeId: 'custom-brand',
      customTheme: nextTheme,
    }));
  };

  const handleCopyHtml = async () => {
    const html = renderEmailHtml(activeTemplate, { forExport: true });
    try {
      await navigator.clipboard.writeText(html);
      showToast('Copied email HTML to clipboard');
    } catch {
      setExportModalOpen(true);
    }
  };

  const handleDownloadHtml = () => {
    const html = renderEmailHtml(activeTemplate, { forExport: true });
    const slug = activeTemplate.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rg-foods-email';
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${slug}.html`);
  };

  const handleExportJson = () => {
    const json = serializeTemplateJson(activeTemplate);
    const slug = activeTemplate.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rg-foods-template';
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported template JSON');
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importTemplateJson(text);
    if (!res.success || !res.template) {
      window.alert(res.error ?? 'Could not import template JSON.');
    } else {
      const next = res.template;
      setTemplates((prev) => {
        const list = [next, ...prev.filter((t) => t.id !== next.id)];
        saveTemplates(list);
        return list;
      });
      setUndoStack(createUndoStack(next));
      setSelectedBlockId(next.blocks[0]?.id ?? null);
      saveActiveTemplateId(next.id);
      setSaveStatus('saved');
      showToast(`Imported "${next.name}"`);
    }
    e.target.value = '';
  };

  const handleReset = () => {
    if (
      !window.confirm(
        'Reset the current template back to the default RG Foods reference layout? Your saved snapshots in History remain available.',
      )
    ) {
      return;
    }
    const fresh = createRgFoodsReferenceTemplate({
      id: activeTemplate.id,
      name: activeTemplate.name,
    });
    commitTemplate(() => fresh);
    setSelectedBlockId(fresh.blocks[1]?.id ?? null);
    showToast('Reset to RG Foods reference starter');
  };

  const handleApplyAssetToSlot = (asset: AssetRecord) => {
    const req = assetModal.request;
    if (!req) return;
    commitTemplate((curr) => ({
      ...curr,
      blocks: curr.blocks.map((b) => {
        if (b.id !== req.blockId) return b;
        const nextImg: ImageField = {
          ...req.current,
          url: asset.publicUrl,
          alt: req.current.alt || asset.altText,
          assetId: asset.id,
        };
        return updateImageSlot(b, req.slotKey, nextImg);
      }),
    }));
    showToast(`Applied ${asset.filename}`);
  };

  return (
    <div className="app-shell">
      <input
        ref={importFileRef}
        type="file"
        accept="application/json"
        style={{ display: 'none' }}
        onChange={handleImportJsonFile}
      />

      <TopToolbar
        templateName={activeTemplate.name}
        saveStatus={saveStatus}
        canUndo={undoStack.past.length > 0}
        canRedo={undoStack.future.length > 0}
        device={device}
        editorMode={editorMode}
        errorCount={errorCount}
        warningCount={warningCount}
        onChangeName={(name) => commitTemplate((curr) => ({ ...curr, name }))}
        onUndo={() => {
          setUndoStack((s) => undoState(s));
          setSaveStatus('dirty');
        }}
        onRedo={() => {
          setUndoStack((s) => redoState(s));
          setSaveStatus('dirty');
        }}
        onSaveNow={() => handleSaveSnapshot('Manual save')}
        onSetDevice={setDevice}
        onSetMode={setEditorMode}
        onOpenAssets={() => setAssetModal({ open: true })}
        onOpenVersions={() => setVersionsModalOpen(true)}
        onOpenExport={() => setExportModalOpen(true)}
        onCopyHtml={handleCopyHtml}
        onDownloadHtml={handleDownloadHtml}
        onImportJson={() => importFileRef.current?.click()}
        onExportJson={handleExportJson}
        onReset={handleReset}
      />

      {recoveryDraft && (
        <div className="recovery-banner">
          <span>
            Unsaved draft recovered from{' '}
            <strong>{new Date(recoveryDraft.savedAt).toLocaleString()}</strong>. Would you like to
            restore it?
          </span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setUndoStack(createUndoStack(recoveryDraft.template));
                setRecoveryDraft(null);
                setSaveStatus('dirty');
              }}
            >
              Restore Draft
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                clearRecoveryDraft();
                setRecoveryDraft(null);
              }}
            >
              Discard
            </button>
          </div>
        </div>
      )}

      <div className="workspace">
        <LeftSidebar
          templates={templates}
          activeTemplate={activeTemplate}
          selectedBlockId={selectedBlockId}
          onSelectBlock={setSelectedBlockId}
          onReorderBlocks={handleReorderBlocks}
          onMoveBlock={handleMoveBlock}
          onAddBlock={handleAddBlock}
          onDuplicateBlock={handleDuplicateBlock}
          onDeleteBlock={handleDeleteBlock}
          onToggleHideBlock={handleToggleHide}
          onToggleLockBlock={handleToggleLock}
          onSelectTemplate={handleSelectTemplate}
          onDuplicateTemplate={handleDuplicateTemplate}
          onDeleteTemplate={handleDeleteTemplate}
        />

        <EmailCanvas
          template={activeTemplate}
          selectedBlockId={selectedBlockId}
          device={device}
          zoom={zoom}
          showHidden={showHidden}
          onSelectBlock={setSelectedBlockId}
          onReorderBlocks={handleReorderBlocks}
          onUpdateBlock={handleUpdateBlock}
          onDuplicateBlock={handleDuplicateBlock}
          onDeleteBlock={handleDeleteBlock}
          onToggleHideBlock={handleToggleHide}
          onToggleLockBlock={handleToggleLock}
          onOpenAssetPicker={(request) => setAssetModal({ open: true, request })}
          onChangeZoom={setZoom}
          onToggleShowHidden={() => setShowHidden((v) => !v)}
        />

        <RightInspector
          template={activeTemplate}
          selectedBlock={selectedBlock}
          editorMode={editorMode}
          onUpdateBlock={handleUpdateBlock}
          onUpdateCanvas={(patch) =>
            commitTemplate((curr) => ({
              ...curr,
              canvasSettings: { ...curr.canvasSettings, ...patch },
            }))
          }
          onSelectTheme={handleSelectTheme}
          onUpdateCustomTheme={handleUpdateCustomTheme}
          onResetBlockStyles={(blockId) =>
            commitTemplate((curr) => ({
              ...curr,
              blocks: curr.blocks.map((b) =>
                b.id === blockId ? { ...b, styleOverrides: {} } : b,
              ),
            }))
          }
          onOpenAssetPicker={(request) => setAssetModal({ open: true, request })}
        />
      </div>

      {assetModal.open && (
        <AssetLibraryModal
          assets={assets}
          initialTag={assetModal.request?.tag ?? 'general'}
          selectingForLabel={
            assetModal.request?.slotKey === 'banner'
              ? 'Hero Banner Artwork'
              : assetModal.request?.current.placeholderLabel
          }
          onClose={() => setAssetModal({ open: false })}
          onAddAsset={(asset) => setAssets((prev) => [asset, ...prev])}
          onDeleteAsset={(id) => setAssets((prev) => prev.filter((a) => a.id !== id))}
          onApplyAsset={assetModal.request ? handleApplyAssetToSlot : undefined}
        />
      )}

      {versionsModalOpen && (
        <VersionHistoryModal
          versions={activeVersions}
          onClose={() => setVersionsModalOpen(false)}
          onCreateSnapshot={(label) => handleSaveSnapshot(label)}
          onRestoreVersion={(ver) => {
            commitTemplate(() => structuredClone(ver.snapshot));
            showToast(`Restored version v${ver.versionNumber}`);
          }}
          onDeleteVersion={(id) => setVersions((prev) => deleteVersionSnapshot(id, prev))}
        />
      )}

      {exportModalOpen && (
        <ExportModal
          template={activeTemplate}
          issues={validationIssues}
          onClose={() => setExportModalOpen(false)}
          onJumpToBlock={(id) => setSelectedBlockId(id)}
          onDownloadHtml={handleDownloadHtml}
        />
      )}

      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 18,
            left: '50%',
            transform: 'translateX(-50%)',
            background: '#221d28',
            color: '#fff',
            padding: '8px 16px',
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 600,
            boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
            zIndex: 200,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
