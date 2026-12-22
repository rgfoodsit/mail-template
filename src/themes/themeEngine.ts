import { EmailBlock, EmailTemplate, ThemeDefinition } from '../schema/types';
import { BUILT_IN_THEMES, DEFAULT_THEME_ID, FONT_STACKS } from './presets';

export function resolveTheme(template: EmailTemplate): ThemeDefinition {
  if (template.activeThemeId === 'custom-brand' && template.customTheme) {
    return template.customTheme;
  }
  return (
    BUILT_IN_THEMES.find((t) => t.id === template.activeThemeId) ??
    BUILT_IN_THEMES.find((t) => t.id === DEFAULT_THEME_ID) ??
    BUILT_IN_THEMES[0]
  );
}

export function getHeadingFontStack(theme: ThemeDefinition): string {
  return FONT_STACKS[theme.typography.headingFont]?.stack ?? FONT_STACKS.sans.stack;
}

export function getBodyFontStack(theme: ThemeDefinition): string {
  return FONT_STACKS[theme.typography.bodyFont]?.stack ?? FONT_STACKS.sans.stack;
}

export interface ResolvedBlockStyle {
  backgroundColor: string;
  textColor: string;
  headingColor: string;
  accentColor: string;
  buttonBackground: string;
  buttonTextColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  marginTop: number;
  marginBottom: number;
  align: 'left' | 'center' | 'right';
  fontSize: number;
  lineHeight: number;
}

export function resolveBlockStyle(
  block: EmailBlock,
  theme: ThemeDefinition,
): ResolvedBlockStyle {
  const o = block.styleOverrides;
  const t = theme.tokens;

  const isHeaderOrBanner = block.type === 'brandHeader' || block.type === 'promoBanner';
  const isFooter = block.type === 'footer';

  const defaultBg = isFooter ? t.footerBg : t.contentBg;
  const defaultPadX = isHeaderOrBanner ? 0 : 28;
  const defaultPadY = isHeaderOrBanner ? 0 : isFooter ? 22 : 16;

  return {
    backgroundColor: o.backgroundColor ?? defaultBg,
    textColor: o.textColor ?? (isFooter ? t.footerText : t.textColor),
    headingColor: o.headingColor ?? t.headingColor,
    accentColor: o.accentColor ?? t.accent,
    buttonBackground: o.buttonBackground ?? t.buttonBg,
    buttonTextColor: o.buttonTextColor ?? t.buttonText,
    borderColor: o.borderColor ?? t.borderColor,
    borderWidth: o.borderWidth ?? 0,
    borderRadius: o.borderRadius ?? 0,
    paddingTop: o.paddingTop ?? defaultPadY,
    paddingRight: o.paddingRight ?? defaultPadX,
    paddingBottom: o.paddingBottom ?? defaultPadY,
    paddingLeft: o.paddingLeft ?? defaultPadX,
    marginTop: o.marginTop ?? 0,
    marginBottom: o.marginBottom ?? 0,
    align: o.align ?? (isFooter ? 'center' : 'left'),
    fontSize: o.fontSize ?? theme.typography.baseFontSize,
    lineHeight: o.lineHeight ?? theme.typography.lineHeight,
  };
}

export function applyThemeToTemplate(
  template: EmailTemplate,
  themeId: string,
  options: { keepOverrides: boolean; customTheme?: ThemeDefinition },
): EmailTemplate {
  const nextCustomTheme =
    themeId === 'custom-brand'
      ? options.customTheme ??
        template.customTheme ??
        structuredClone(
          BUILT_IN_THEMES.find((t) => t.id === 'custom-brand') ?? BUILT_IN_THEMES[0],
        )
      : template.customTheme;

  const nextBlocks = options.keepOverrides
    ? template.blocks
    : template.blocks.map((block) => ({
        ...block,
        styleOverrides: {},
      }));

  return {
    ...template,
    activeThemeId: themeId,
    customTheme: nextCustomTheme,
    blocks: nextBlocks,
    updatedAt: new Date().toISOString(),
  };
}

export function hasContrastRisk(fgHex: string, bgHex: string): boolean {
  const lum = (hex: string): number => {
    const clean = hex.replace('#', '');
    const full =
      clean.length === 3
        ? clean
            .split('')
            .map((c) => c + c)
            .join('')
        : clean;
    if (full.length !== 6) return 0.5;
    const rgb = [0, 2, 4].map((i) => {
      const c = parseInt(full.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = lum(fgHex);
  const l2 = lum(bgHex);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return ratio < 3.0;
}
