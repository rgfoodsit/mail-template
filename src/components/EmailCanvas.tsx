import React from 'react';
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
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { EmailBlock, EmailTemplate, PreviewDevice } from '../schema/types';
import { resolveTheme } from '../themes/themeEngine';
import { CanvasBlock, ImagePickerRequest } from './CanvasBlock';

interface EmailCanvasProps {
  template: EmailTemplate;
  selectedBlockId: string | null;
  device: PreviewDevice;
  zoom: number;
  showHidden: boolean;
  onSelectBlock: (id: string | null) => void;
  onReorderBlocks: (activeId: string, overId: string) => void;
  onUpdateBlock: (next: EmailBlock) => void;
  onDuplicateBlock: (id: string) => void;
  onDeleteBlock: (id: string) => void;
  onToggleHideBlock: (id: string) => void;
  onToggleLockBlock: (id: string) => void;
  onOpenAssetPicker: (req: ImagePickerRequest) => void;
  onChangeZoom: (zoom: number) => void;
  onToggleShowHidden: () => void;
}

export const EmailCanvas: React.FC<EmailCanvasProps> = ({
  template,
  selectedBlockId,
  device,
  zoom,
  showHidden,
  onSelectBlock,
  onReorderBlocks,
  onUpdateBlock,
  onDuplicateBlock,
  onDeleteBlock,
  onToggleHideBlock,
  onToggleLockBlock,
  onOpenAssetPicker,
  onChangeZoom,
  onToggleShowHidden,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const theme = resolveTheme(template);
  const { emailWidth, outerPaddingX, outerPaddingY, contentRadius } = template.canvasSettings;
  const ordered = [...template.blocks].sort((a, b) => a.order - b.order);
  const visibleBlocks = showHidden ? ordered : ordered.filter((b) => !b.hidden);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorderBlocks(String(active.id), String(over.id));
    }
  };

  const containerWidth = device === 'mobile' ? 375 : emailWidth;
  const outerWidth =
    device === 'mobile' ? 391 : emailWidth + outerPaddingX * 2 + 2;

  return (
    <main className="canvas-stage" onClick={() => onSelectBlock(null)}>
      <div className="canvas-subbar" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span>
            <strong>{device === 'mobile' ? 'Mobile (375px)' : `Desktop (${emailWidth}px)`}</strong>{' '}
            · Click any text to edit inline or click an image slot to upload/replace
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
            <input type="checkbox" checked={showHidden} onChange={onToggleShowHidden} />
            Show hidden blocks
          </label>
          <select
            className="field-select"
            style={{ width: 74, padding: '2px 6px', fontSize: 11 }}
            value={zoom}
            onChange={(e) => onChangeZoom(Number(e.target.value))}
            aria-label="Canvas zoom"
          >
            <option value={0.75}>75%</option>
            <option value={0.9}>90%</option>
            <option value={1}>100%</option>
            <option value={1.1}>110%</option>
          </select>
        </div>
      </div>

      <div className="canvas-scroll">
        <div
          className="canvas-frame-wrapper"
          style={{ transform: `scale(${zoom})`, width: outerWidth }}
        >
          <div
            className="email-canvas-outer"
            style={{
              width: outerWidth,
              backgroundColor: theme.tokens.canvasBg,
              padding: device === 'mobile' ? '10px 8px' : `${outerPaddingY}px ${outerPaddingX}px`,
            }}
          >
            <div
              className="email-canvas-container"
              style={{
                width: containerWidth,
                backgroundColor: theme.tokens.contentBg,
                borderColor: theme.tokens.borderColor,
                borderRadius: device === 'mobile' ? 0 : contentRadius,
              }}
            >
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={visibleBlocks.map((b) => b.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {visibleBlocks.map((block) => (
                    <CanvasBlock
                      key={block.id}
                      block={block}
                      theme={theme}
                      device={device}
                      emailWidth={emailWidth}
                      selected={block.id === selectedBlockId}
                      onSelect={() => onSelectBlock(block.id)}
                      onUpdate={onUpdateBlock}
                      onDuplicate={() => onDuplicateBlock(block.id)}
                      onDelete={() => onDeleteBlock(block.id)}
                      onToggleHide={() => onToggleHideBlock(block.id)}
                      onToggleLock={() => onToggleLockBlock(block.id)}
                      onOpenAssetPicker={onOpenAssetPicker}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
