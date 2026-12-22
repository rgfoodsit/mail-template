import { EmailTemplate } from '../schema/types';
import { validateTemplateSchema } from '../schema/validators';
import { createRgFoodsReferenceTemplate } from '../templates/rgFoodsReference';
import { createId } from '../templates/blockFactory';

const TEMPLATES_KEY = 'rg_foods_templates_v1';
const ACTIVE_TEMPLATE_KEY = 'rg_foods_active_template_v1';
const DRAFT_RECOVERY_KEY = 'rg_foods_unsaved_draft_v1';

export function loadTemplates(): EmailTemplate[] {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY);
    if (!raw) {
      return [createRgFoodsReferenceTemplate()];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [createRgFoodsReferenceTemplate()];
    }
    const valid: EmailTemplate[] = [];
    for (const item of parsed) {
      const check = validateTemplateSchema(item);
      if (check.success && check.data) {
        valid.push(check.data);
      }
    }
    return valid.length > 0 ? valid : [createRgFoodsReferenceTemplate()];
  } catch {
    return [createRgFoodsReferenceTemplate()];
  }
}

export function saveTemplates(templates: EmailTemplate[]): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save to browser storage.',
    };
  }
}

export function loadActiveTemplateId(templates: EmailTemplate[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_TEMPLATE_KEY);
    if (saved && templates.some((t) => t.id === saved)) return saved;
  } catch {
    // ignore
  }
  return templates[0]?.id ?? 'tpl-rg-foods-default';
}

export function saveActiveTemplateId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_TEMPLATE_KEY, id);
  } catch {
    // ignore
  }
}

export function saveRecoveryDraft(template: EmailTemplate): void {
  try {
    localStorage.setItem(
      DRAFT_RECOVERY_KEY,
      JSON.stringify({ template, savedAt: new Date().toISOString() }),
    );
  } catch {
    // ignore
  }
}

export function loadRecoveryDraft(): { template: EmailTemplate; savedAt: string } | null {
  try {
    const raw = localStorage.getItem(DRAFT_RECOVERY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { template?: unknown; savedAt?: string };
    const validated = validateTemplateSchema(parsed.template);
    if (!validated.success || !validated.data || !parsed.savedAt) return null;
    return { template: validated.data, savedAt: parsed.savedAt };
  } catch {
    return null;
  }
}

export function clearRecoveryDraft(): void {
  try {
    localStorage.removeItem(DRAFT_RECOVERY_KEY);
  } catch {
    // ignore
  }
}

export function duplicateTemplate(source: EmailTemplate): EmailTemplate {
  const now = new Date().toISOString();
  const clone = structuredClone(source);
  clone.id = createId('tpl');
  clone.name = `${source.name} (Copy)`;
  clone.status = 'draft';
  clone.createdAt = now;
  clone.updatedAt = now;
  return clone;
}

export function serializeTemplateJson(template: EmailTemplate): string {
  return JSON.stringify(template, null, 2);
}

export function importTemplateJson(jsonString: string): {
  success: boolean;
  template?: EmailTemplate;
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return { success: false, error: 'Malformed JSON file: could not parse syntax.' };
  }

  const check = validateTemplateSchema(parsed);
  if (!check.success || !check.data) {
    return { success: false, error: check.error ?? 'Template JSON failed schema validation.' };
  }

  const now = new Date().toISOString();
  return {
    success: true,
    template: {
      ...check.data,
      id: check.data.id || createId('tpl'),
      updatedAt: now,
    },
  };
}
