import React, { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  GripVertical,
  Layers,
  LayoutTemplate,
  Lock,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import { BlockType, EmailBlock, EmailTemplate } from '../schema/types';
import { BLOCK_PALETTE } from '../templates/blockFactory';

interface SortableRowProps {
  block: EmailBlock;
  index: number;
  total: number;
  selected: boolean;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onToggleHide: () => void;
  onToggleLock: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const SortableSectionRow: React.FC<SortableRowProps> = ({
  block,
  index,
  total,
  selected,
  onSelect,
  onMoveUp,
  onMoveDown,
  onToggleHide,
  onToggleLock,
  onDuplicate,
  onDelete,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: block.id,
    disabled: block.locked,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`section-item${selected ? ' selected' : ''}${block.hidden ? ' hidden-block' : ''}`}
      onClick={onSelect}
    >
      <button
        type="button"
        className="drag-handle"
        disabled={block.locked}
        title={block.locked ? 'Locked section' : 'Drag to reorder'}
        aria-label={`Reorder ${block.label}`}
        onClick={(e) => e.stopPropagation()}
        {...attributes}
        {...listeners}
      >
        {block.locked ? <Lock size={12} /> : <GripVertical size={13} />}
      </button>
      <div className="section-item-meta">
        <div className="section-item-title">{block.label}</div>
        <div className="section-item-type">{block.type}</div>
      </div>
      <div className="section-item-actions" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="mini-btn"
          disabled={block.locked || index === 0}
          onClick={onMoveUp}
          title="Move up"
          aria-label="Move up"
        >
          <ArrowUp size={12} />
        </button>
        <button
          type="button"
          className="mini-btn"
          disabled={block.locked || index === total - 1}
          onClick={onMoveDown}
          title="Move down"
          aria-label="Move down"
        >
          <ArrowDown size={12} />
        </button>
        <button
          type="button"
          className="mini-btn"
          onClick={onToggleHide}
          title={block.hidden ? 'Show block' : 'Hide block'}
        >
          {block.hidden ? <EyeOff size={12} /> : <Eye size={12} />}
        </button>
        <button
          type="button"
          className="mini-btn"
          onClick={onToggleLock}
          title={block.locked ? 'Unlock block' : 'Lock block'}
        >
          {block.locked ? <Lock size={12} /> : <Unlock size={12} />}
        </button>
        <button type="button" className="mini-btn" onClick={onDuplicate} title="Duplicate block">
          <Copy size={12} />
        </button>
        <button
          type="button"
          className="mini-btn danger"
          disabled={block.locked}
          onClick={onDelete}
          title={block.locked ? 'Unlock before deleting' : 'Delete block'}
        >
          <Trash2 size={12} />
        </button>
      </div>
    </div>
  );
};

interface LeftSidebarProps {
  templates: EmailTemplate[];
  activeTemplate: EmailTemplate;
  selectedBlockId: string | null;
  onSelectBlock: (id: string) => void;
  onReorderBlocks: (activeId: string, overId: string) => void;
  onMoveBlock: (id: string, delta: -1 | 1) => void;
  onAddBlock: (type: BlockType) => void;
  onDuplicateBlock: (id: string) => void;
  onDeleteBlock: (id: string) => void;
  onToggleHideBlock: (id: string) => void;
  onToggleLockBlock: (id: string) => void;
  onSelectTemplate: (id: string) => void;
  onDuplicateTemplate: () => void;
  onDeleteTemplate: (id: string) => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  templates,
  activeTemplate,
  selectedBlockId,
  onSelectBlock,
  onReorderBlocks,
  onMoveBlock,
  onAddBlock,
  onDuplicateBlock,
  onDeleteBlock,
  onToggleHideBlock,
  onToggleLockBlock,
  onSelectTemplate,
  onDuplicateTemplate,
  onDeleteTemplate,
}) => {
  const [tab, setTab] = useState<'sections' | 'add' | 'templates'>('sections');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ordered = [...activeTemplate.blocks].sort((a, b) => a.order - b.order);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorderBlocks(String(active.id), String(over.id));
    }
  };

  const categories: Array<'Basic' | 'Layout' | 'RG Foods Sections'> = [
    'Basic',
    'Layout',
    'RG Foods Sections',
  ];

  return (
    <aside className="sidebar">
      <div className="panel-tabs">
        <button
          type="button"
          className={`panel-tab${tab === 'sections' ? ' active' : ''}`}
          onClick={() => setTab('sections')}
        >
          <Layers size={12} />
          Sections
        </button>
        <button
          type="button"
          className={`panel-tab${tab === 'add' ? ' active' : ''}`}
          onClick={() => setTab('add')}
        >
          <Plus size={12} />
          Add Block
        </button>
        <button
          type="button"
          className={`panel-tab${tab === 'templates' ? ' active' : ''}`}
          onClick={() => setTab('templates')}
        >
          <LayoutTemplate size={12} />
          Templates
        </button>
      </div>

      <div className="panel-scroll">
        {tab === 'sections' && (
          <>
            <p style={{ fontSize: 11, color: 'var(--ui-text-muted)', marginTop: 0 }}>
              RG Foods default order is preserved. Unlock structural blocks to move or remove them.
            </p>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={ordered.map((b) => b.id)}
                strategy={verticalListSortingStrategy}
              >
                {ordered.map((block, idx) => (
                  <SortableSectionRow
                    key={block.id}
                    block={block}
                    index={idx}
                    total={ordered.length}
                    selected={block.id === selectedBlockId}
                    onSelect={() => onSelectBlock(block.id)}
                    onMoveUp={() => onMoveBlock(block.id, -1)}
                    onMoveDown={() => onMoveBlock(block.id, 1)}
                    onToggleHide={() => onToggleHideBlock(block.id)}
                    onToggleLock={() => onToggleLockBlock(block.id)}
                    onDuplicate={() => onDuplicateBlock(block.id)}
                    onDelete={() => onDeleteBlock(block.id)}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </>
        )}

        {tab === 'add' && (
          <>
            {categories.map((cat) => (
              <div key={cat}>
                <div className="palette-group-title">{cat}</div>
                <div className="palette-grid">
                  {BLOCK_PALETTE.filter((item) => item.category === cat).map((item) => (
                    <button
                      key={item.type}
                      type="button"
                      className="palette-card"
                      onClick={() => {
                        onAddBlock(item.type);
                        setTab('sections');
                      }}
                    >
                      <div className="palette-card-title">+ {item.label}</div>
                      <div className="palette-card-desc">{item.description}</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </>
        )}

        {tab === 'templates' && (
          <>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', marginBottom: 12 }}
              onClick={onDuplicateTemplate}
            >
              <FilePlus2 size={14} />
              Duplicate Current Template
            </button>
            {templates.map((tpl) => (
              <div
                key={tpl.id}
                className={`theme-card${tpl.id === activeTemplate.id ? ' active' : ''}`}
                onClick={() => onSelectTemplate(tpl.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <div style={{ fontWeight: 700, fontSize: 12 }}>{tpl.name}</div>
                  {templates.length > 1 && (
                    <button
                      type="button"
                      className="mini-btn danger"
                      title="Delete template"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteTemplate(tpl.id);
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 10, color: 'var(--ui-text-muted)', marginTop: 4 }}>
                  {tpl.blocks.length} sections · Updated{' '}
                  {new Date(tpl.updatedAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </aside>
  );
};
