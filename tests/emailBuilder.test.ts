import { describe, expect, it } from 'vitest';
import { createRgFoodsReferenceTemplate } from '../src/templates/rgFoodsReference';
import {
  detectViewerPageUrl,
  isPersistentHttpsImageUrl,
  isSafeLinkUrl,
  validateTemplateSchema,
} from '../src/schema/validators';
import { renderEmailHtml } from '../src/emailRenderer/renderEmailHtml';
import { renderPlainText } from '../src/emailRenderer/renderPlainText';
import { validateTemplateForExport } from '../src/emailRenderer/validateTemplate';
import { applyThemeToTemplate } from '../src/themes/themeEngine';
import { BUILT_IN_THEMES } from '../src/themes/presets';
import { createBlock, duplicateBlock, normalizeBlockOrder } from '../src/templates/blockFactory';
import {
  importTemplateJson,
  serializeTemplateJson,
} from '../src/persistence/storage';
import {
  createUndoStack,
  pushUndoState,
  redoState,
  undoState,
} from '../src/persistence/history';
import { sanitizeSvgClient, validateImageFile } from '../src/assets/fileValidation';

describe('RG Foods Reference Template Schema & Order', () => {
  it('validates the default RG Foods reference template and preserves section order', () => {
    const tpl = createRgFoodsReferenceTemplate();
    const res = validateTemplateSchema(tpl);
    expect(res.success).toBe(true);

    const types = tpl.blocks.sort((a, b) => a.order - b.order).map((b) => b.type);
    expect(types).toEqual([
      'brandHeader',
      'intro',
      'paragraphs',
      'featureCards',
      'productList',
      'whatsappPanel',
      'signature',
      'promoBanner',
      'footer',
    ]);
  });

  it('round-trips JSON export and import without data loss', () => {
    const tpl = createRgFoodsReferenceTemplate();
    const json = serializeTemplateJson(tpl);
    const imported = importTemplateJson(json);
    expect(imported.success).toBe(true);
    expect(imported.template?.blocks.length).toBe(tpl.blocks.length);
    expect(imported.template?.activeThemeId).toBe('rg-foods-reference');
  });

  it('rejects malformed JSON imports gracefully', () => {
    const bad = importTemplateJson('{ not valid json');
    expect(bad.success).toBe(false);
    expect(bad.error).toMatch(/Malformed JSON/i);

    const badSchema = importTemplateJson('{"schemaVersion": 1, "blocks": "oops"}');
    expect(badSchema.success).toBe(false);
  });
});

describe('Block Operations & Undo/Redo', () => {
  it('supports adding, duplicating, and normalizing block order', () => {
    const tpl = createRgFoodsReferenceTemplate();
    const added = createBlock('heading', tpl.blocks.length);
    const dup = duplicateBlock(tpl.blocks[1], tpl.blocks.length + 1);
    const next = normalizeBlockOrder([...tpl.blocks, added, dup]);

    expect(next.length).toBe(tpl.blocks.length + 2);
    expect(next[next.length - 1].order).toBe(next.length - 1);
    expect(dup.id).not.toBe(tpl.blocks[1].id);
    expect(dup.locked).toBe(false);
  });

  it('supports undo and redo state transitions', () => {
    const initial = createRgFoodsReferenceTemplate();
    const edited = { ...initial, name: 'Canada Export Draft' };
    let stack = createUndoStack(initial);
    stack = pushUndoState(stack, edited);
    expect(stack.present.name).toBe('Canada Export Draft');

    stack = undoState(stack);
    expect(stack.present.name).toBe(initial.name);

    stack = redoState(stack);
    expect(stack.present.name).toBe('Canada Export Draft');
  });
});

describe('Theme Engine', () => {
  it('switches across all built-in themes without losing content or blocks', () => {
    const base = createRgFoodsReferenceTemplate();
    for (const theme of BUILT_IN_THEMES) {
      const next = applyThemeToTemplate(base, theme.id, { keepOverrides: true });
      expect(next.activeThemeId).toBe(theme.id);
      expect(next.blocks.length).toBe(base.blocks.length);
    }
  });
});

describe('Email HTML Renderer & Compatibility', () => {
  it('outputs table-based responsive HTML with no scripts, grid, or flexbox', () => {
    const tpl = createRgFoodsReferenceTemplate();
    const html = renderEmailHtml(tpl, { forExport: true });

    expect(html).toContain('<!DOCTYPE html');
    expect(html).toContain('role="presentation"');
    expect(html).toContain('@media only screen and (max-width: 620px)');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('display:grid');
    expect(html).not.toContain('display:flex');
    expect(html).toContain('Export-Ready Product Portfolio');
    expect(html).toContain('Connect with us on WhatsApp');
    expect(html).toContain('Warm regards,');
  });

  it('omits hidden blocks from both HTML and plain-text export', () => {
    const tpl = createRgFoodsReferenceTemplate();
    const updated = {
      ...tpl,
      blocks: tpl.blocks.map((b) =>
        b.type === 'whatsappPanel' ? { ...b, hidden: true } : b,
      ),
    };
    const html = renderEmailHtml(updated, { forExport: true });
    const txt = renderPlainText(updated);

    expect(html).not.toContain('Connect with us on WhatsApp');
    expect(txt).not.toContain('Connect with us on WhatsApp');
  });
});

describe('Validation & Asset Security', () => {
  it('blocks blob:, data:, and javascript: URLs', () => {
    expect(isPersistentHttpsImageUrl('https://cdn.rgfoods.example/logo.png')).toBe(true);
    expect(isPersistentHttpsImageUrl('blob:http://localhost:5173/abc')).toBe(false);
    expect(isPersistentHttpsImageUrl('data:image/png;base64,AAA')).toBe(false);
    expect(isPersistentHttpsImageUrl('http://insecure.example/logo.png')).toBe(false);

    expect(isSafeLinkUrl('https://rgfoods.example/catalogue')).toBe(true);
    expect(isSafeLinkUrl('mailto:export@rgfoods.example')).toBe(true);
    expect(isSafeLinkUrl('javascript:alert(1)')).toBe(false);
  });

  it('renders only the hero banner by default without a separate logo slot', () => {
    const tpl = createRgFoodsReferenceTemplate();
    const html = renderEmailHtml(tpl, { forExport: true });
    expect(html).toContain('RG Foods hero banner artwork');
    expect(html).not.toContain('RG Foods Logo');
    expect(html).not.toContain('Image needed: RG Foods logo');
  });

  it('flags temporary blob URLs as export errors', () => {
    const tpl = createRgFoodsReferenceTemplate();
    const badTpl = {
      ...tpl,
      blocks: tpl.blocks.map((b) =>
        b.type === 'brandHeader'
          ? {
            ...b,
            content: {
              ...b.content,
              banner: { ...b.content.banner, url: 'blob:http://localhost:5173/temp-id' },
            },
          }
          : b,
      ),
    };
    const issues = validateTemplateForExport(badTpl);
    expect(issues.some((i) => i.severity === 'error' && i.code === 'TEMPORARY_IMAGE_URL')).toBe(true);
  });

  it('detects viewer web page URLs like ibb.co and blocks them on export', () => {
    expect(detectViewerPageUrl('https://ibb.co/Wp33GKc7')).toMatch(/ImgBB viewer/i);
    expect(detectViewerPageUrl('https://drive.google.com/file/d/123/view')).toMatch(/Google Drive/i);
    expect(detectViewerPageUrl('https://i.ibb.co/abc/banner.png')).toBeNull();
    expect(detectViewerPageUrl('https://cdn.rgfoods.example/banner.png')).toBeNull();

    const tpl = createRgFoodsReferenceTemplate();
    const badTpl = {
      ...tpl,
      blocks: tpl.blocks.map((b) =>
        b.type === 'brandHeader'
          ? {
              ...b,
              content: {
                ...b.content,
                banner: { ...b.content.banner, url: 'https://ibb.co/Wp33GKc7' },
              },
            }
          : b,
      ),
    };
    const issues = validateTemplateForExport(badTpl);
    expect(issues.some((i) => i.severity === 'error' && i.code === 'VIEWER_PAGE_URL')).toBe(true);
  });

  it('validates image file extensions, MIME types, and sanitizes SVG scripts', () => {
    expect(validateImageFile({ name: 'logo.png', type: 'image/png', size: 1024 }).valid).toBe(true);
    expect(validateImageFile({ name: 'bad.exe', type: 'application/octet-stream', size: 512 }).valid).toBe(false);
    expect(validateImageFile({ name: 'huge.png', type: 'image/png', size: 10 * 1024 * 1024 }).valid).toBe(false);

    const dirtySvg = '<svg onload="alert(1)"><script>alert(2)</script><rect width="10" height="10"/></svg>';
    const cleanSvg = sanitizeSvgClient(dirtySvg);
    expect(cleanSvg).not.toContain('<script');
    expect(cleanSvg).not.toContain('onload');
  });
});
