import { z } from 'zod';
import { EmailTemplate, SCHEMA_VERSION } from './types';

const hexColorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Expected a hex colour like #5B2C82');

const imageFieldSchema = z.object({
  url: z.string(),
  alt: z.string(),
  title: z.string().optional(),
  href: z.string().optional(),
  width: z.number().finite().positive().max(2400),
  height: z.number().finite().positive().max(2400),
  fit: z.enum(['contain', 'cover', 'fill']),
  assetId: z.string().optional(),
  placeholderLabel: z.string(),
});

const styleOverridesSchema = z.object({
  backgroundColor: z.string().optional(),
  textColor: z.string().optional(),
  headingColor: z.string().optional(),
  accentColor: z.string().optional(),
  buttonBackground: z.string().optional(),
  buttonTextColor: z.string().optional(),
  borderColor: z.string().optional(),
  borderWidth: z.number().min(0).max(12).optional(),
  borderRadius: z.number().min(0).max(64).optional(),
  paddingTop: z.number().min(0).max(120).optional(),
  paddingRight: z.number().min(0).max(120).optional(),
  paddingBottom: z.number().min(0).max(120).optional(),
  paddingLeft: z.number().min(0).max(120).optional(),
  marginTop: z.number().min(0).max(120).optional(),
  marginBottom: z.number().min(0).max(120).optional(),
  align: z.enum(['left', 'center', 'right']).optional(),
  fontSize: z.number().min(10).max(48).optional(),
  fontWeight: z.enum(['normal', 'bold']).optional(),
  lineHeight: z.number().min(1).max(2.5).optional(),
  widthPercent: z.number().min(20).max(100).optional(),
});

const responsiveSchema = z.object({
  hideOnMobile: z.boolean().optional(),
  hideOnDesktop: z.boolean().optional(),
  stackOnMobile: z.boolean().optional(),
});

const baseBlockShape = {
  id: z.string().min(1),
  label: z.string().min(1),
  order: z.number().int().min(0),
  locked: z.boolean(),
  hidden: z.boolean(),
  styleOverrides: styleOverridesSchema,
  responsive: responsiveSchema,
};

export const emailBlockSchema = z.discriminatedUnion('type', [
  z.object({
    ...baseBlockShape,
    type: z.literal('brandHeader'),
    content: z.object({
      accentStripEnabled: z.boolean(),
      accentPrimaryColor: z.string().optional(),
      accentSecondaryColor: z.string().optional(),
      stripText: z.string(),
      showLogo: z.boolean().optional(),
      logo: imageFieldSchema,
      banner: imageFieldSchema,
      logoWidthPercent: z.number().min(20).max(60),
      showTagline: z.boolean(),
      tagline: z.string(),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('intro'),
    content: z.object({
      eyebrow: z.string(),
      heading: z.string(),
      greeting: z.string(),
      body: z.string(),
      subjectSuggestion: z.string(),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('paragraphs'),
    content: z.object({
      items: z.array(z.object({ id: z.string(), text: z.string() })),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('featureCards'),
    content: z.object({
      heading: z.string(),
      cards: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          iconUrl: z.string().optional(),
          iconAlt: z.string().optional(),
        }),
      ),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('productList'),
    content: z.object({
      heading: z.string(),
      introText: z.string(),
      items: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          description: z.string(),
          imageUrl: z.string().optional(),
          imageAlt: z.string().optional(),
        }),
      ),
      showCta: z.boolean(),
      ctaLabel: z.string(),
      ctaUrl: z.string(),
      ctaAriaLabel: z.string().optional(),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('cta'),
    content: z.object({
      label: z.string(),
      url: z.string(),
      helperText: z.string(),
      variant: z.enum(['primary', 'secondary', 'whatsapp']),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('whatsappPanel'),
    content: z.object({
      heading: z.string(),
      prompt: z.string(),
      ctaLabel: z.string(),
      whatsappUrl: z.string(),
      phonePlaceholder: z.string(),
      prefillMessage: z.string(),
      qrLabel: z.string(),
      qrImage: imageFieldSchema,
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('signature'),
    content: z.object({
      signOff: z.string(),
      portrait: imageFieldSchema,
      name: z.string(),
      designation: z.string(),
      company: z.string(),
      phone: z.string(),
      email: z.string(),
      website: z.string(),
      address: z.string(),
      socialLinks: z.array(
        z.object({
          id: z.string(),
          platform: z.string(),
          url: z.string(),
          iconUrl: z.string(),
          alt: z.string(),
        }),
      ),
      showBrandMark: z.boolean(),
      brandMark: imageFieldSchema,
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('promoBanner'),
    content: z.object({
      image: imageFieldSchema,
      caption: z.string(),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('footer'),
    content: z.object({
      companyName: z.string(),
      addressLine: z.string(),
      contactLine: z.string(),
      links: z.array(
        z.object({ id: z.string(), label: z.string(), url: z.string() }),
      ),
      disclaimer: z.string(),
      unsubscribeLabel: z.string(),
      unsubscribeUrl: z.string(),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('heading'),
    content: z.object({ text: z.string(), level: z.union([z.literal(1), z.literal(2), z.literal(3)]) }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('text'),
    content: z.object({ text: z.string() }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('button'),
    content: z.object({
      label: z.string(),
      url: z.string(),
      helperText: z.string(),
      variant: z.enum(['primary', 'secondary', 'whatsapp']),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('image'),
    content: z.object({ image: imageFieldSchema, caption: z.string() }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('divider'),
    content: z.object({
      thickness: z.number().min(1).max(10),
      style: z.enum(['solid', 'dashed', 'dotted']),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('spacer'),
    content: z.object({ height: z.number().min(4).max(120) }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('list'),
    content: z.object({
      heading: z.string(),
      items: z.array(z.object({ id: z.string(), text: z.string() })),
      ordered: z.boolean(),
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('qr'),
    content: z.object({
      heading: z.string(),
      caption: z.string(),
      qrImage: imageFieldSchema,
    }),
  }),
  z.object({
    ...baseBlockShape,
    type: z.literal('columns'),
    content: z.object({
      columns: z.array(z.object({ id: z.string(), heading: z.string(), body: z.string() })),
    }),
  }),
]);

export const themeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  isBuiltIn: z.boolean(),
  tokens: z.object({
    primary: hexColorSchema,
    secondary: hexColorSchema,
    accent: hexColorSchema,
    canvasBg: hexColorSchema,
    contentBg: hexColorSchema,
    cardBg: hexColorSchema,
    panelBg: hexColorSchema,
    panelBorder: hexColorSchema,
    headingColor: hexColorSchema,
    textColor: hexColorSchema,
    mutedTextColor: hexColorSchema,
    buttonBg: hexColorSchema,
    buttonText: hexColorSchema,
    whatsappBg: hexColorSchema,
    whatsappText: hexColorSchema,
    borderColor: hexColorSchema,
    footerBg: hexColorSchema,
    footerText: hexColorSchema,
    linkColor: hexColorSchema,
  }),
  typography: z.object({
    headingFont: z.enum(['sans', 'serif', 'editorial', 'clean', 'humanist']),
    bodyFont: z.enum(['sans', 'serif', 'editorial', 'clean', 'humanist']),
    baseFontSize: z.number().min(12).max(20),
    headingScale: z.number().min(1).max(1.6),
    lineHeight: z.number().min(1.2).max(2),
  }),
  logoAssetId: z.string().optional(),
});

export const emailTemplateSchema = z.object({
  schemaVersion: z.number().int().min(1),
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  status: z.enum(['draft', 'ready', 'archived']),
  activeThemeId: z.string().min(1),
  customTheme: themeSchema.optional(),
  canvasSettings: z.object({
    emailWidth: z.number().min(480).max(720),
    outerPaddingX: z.number().min(0).max(60),
    outerPaddingY: z.number().min(0).max(60),
    contentRadius: z.number().min(0).max(24),
    sectionGap: z.number().min(0).max(40),
    preheaderText: z.string(),
    pageTitle: z.string(),
  }),
  blocks: z.array(emailBlockSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export function validateTemplateSchema(raw: unknown): {
  success: boolean;
  data?: EmailTemplate;
  error?: string;
} {
  const migrated = migrateTemplateJson(raw);
  const parsed = emailTemplateSchema.safeParse(migrated);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      success: false,
      error: `Invalid template JSON at "${first.path.join('.')}": ${first.message}`,
    };
  }
  return { success: true, data: parsed.data as EmailTemplate };
}

export function migrateTemplateJson(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const obj = raw as Record<string, unknown>;
  const version = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 0;

  if (version < 1) {
    return {
      ...obj,
      schemaVersion: SCHEMA_VERSION,
      status: obj.status ?? 'draft',
      activeThemeId: obj.activeThemeId ?? 'rg-foods-reference',
      description: obj.description ?? '',
      createdAt: obj.createdAt ?? new Date().toISOString(),
      updatedAt: obj.updatedAt ?? new Date().toISOString(),
    };
  }
  return raw;
}

export function isSafeLinkUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith('#')) return true;
  if (value.startsWith('mailto:') || value.startsWith('tel:')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isPersistentHttpsImageUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith('blob:') || value.startsWith('data:')) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function detectViewerPageUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    if ((host === 'ibb.co' || host === 'www.ibb.co') && !/\.(png|jpe?g|webp|gif|svg)$/i.test(path)) {
      return 'This is an ImgBB viewer web page, not a direct image file. Email clients cannot render viewer pages (and ibb.co is often blocked by ISPs). Open/re-host the actual image file or use a direct CDN URL.';
    }
    if (host === 'imgur.com' || host === 'www.imgur.com') {
      return 'This is an Imgur web page, not a direct image URL (direct images come from i.imgur.com/...).';
    }
    if (host === 'drive.google.com' && path.includes('/file/')) {
      return 'Google Drive share links are viewer pages, not reliable direct image URLs for email.';
    }
    if (host === 'www.dropbox.com' && parsed.searchParams.get('raw') !== '1') {
      return 'Dropbox viewer links do not render directly in email images. Upload to cloud storage instead.';
    }
    if (host === 'photos.app.goo.gl' || host === 'photos.google.com') {
      return 'Google Photos links are viewer pages and cannot be embedded directly in email HTML.';
    }
    return null;
  } catch {
    return null;
  }
}

export function isPlaceholderValue(value: string): boolean {
  return /\[[^\]]+\]|YOUR_NUMBER|example\.com/i.test(value);
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeAttribute(input: string): string {
  return escapeHtml(input).replace(/`/g, '&#96;');
}

export function sanitizePlainText(input: string): string {
  return input.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, '');
}
