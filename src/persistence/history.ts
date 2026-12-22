import { EmailTemplate, TemplateVersion } from '../schema/types';
import { createId } from '../templates/blockFactory';

const VERSIONS_KEY = 'rg_foods_template_versions_v1';
const MAX_UNDO_STEPS = 50;
const MAX_VERSIONS_PER_TEMPLATE = 30;

export interface UndoStack<T> {
  past: T[];
  present: T;
  future: T[];
}

export function createUndoStack<T>(initial: T): UndoStack<T> {
  return { past: [], present: initial, future: [] };
}

export function pushUndoState<T>(stack: UndoStack<T>, next: T): UndoStack<T> {
  const past = [...stack.past, stack.present].slice(-MAX_UNDO_STEPS);
  return { past, present: next, future: [] };
}

export function undoState<T>(stack: UndoStack<T>): UndoStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  return {
    past: stack.past.slice(0, -1),
    present: previous,
    future: [stack.present, ...stack.future].slice(0, MAX_UNDO_STEPS),
  };
}

export function redoState<T>(stack: UndoStack<T>): UndoStack<T> {
  if (stack.future.length === 0) return stack;
  const next = stack.future[0];
  return {
    past: [...stack.past, stack.present].slice(-MAX_UNDO_STEPS),
    present: next,
    future: stack.future.slice(1),
  };
}

export function loadAllVersions(): TemplateVersion[] {
  try {
    const raw = localStorage.getItem(VERSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TemplateVersion[]) : [];
  } catch {
    return [];
  }
}

export function saveAllVersions(versions: TemplateVersion[]): void {
  try {
    localStorage.setItem(VERSIONS_KEY, JSON.stringify(versions));
  } catch {
    // ignore storage quota errors
  }
}

export function createVersionSnapshot(
  template: EmailTemplate,
  existing: TemplateVersion[],
  label?: string,
  createdBy = 'Local Editor',
): TemplateVersion[] {
  const sameTemplate = existing.filter((v) => v.templateId === template.id);
  const others = existing.filter((v) => v.templateId !== template.id);
  const nextNum = sameTemplate.reduce((max, v) => Math.max(max, v.versionNumber), 0) + 1;

  const entry: TemplateVersion = {
    id: createId('ver'),
    templateId: template.id,
    versionNumber: nextNum,
    label: label?.trim() || `Snapshot v${nextNum}`,
    snapshot: structuredClone(template),
    createdAt: new Date().toISOString(),
    createdBy,
  };

  const trimmed = [entry, ...sameTemplate].slice(0, MAX_VERSIONS_PER_TEMPLATE);
  const merged = [...trimmed, ...others];
  saveAllVersions(merged);
  return merged;
}

export function deleteVersionSnapshot(
  versionId: string,
  existing: TemplateVersion[],
): TemplateVersion[] {
  const next = existing.filter((v) => v.id !== versionId);
  saveAllVersions(next);
  return next;
}
