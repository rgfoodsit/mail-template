export const SCHEMA_VERSION = 1;

export type BlockType =
  | 'brandHeader'
  | 'intro'
  | 'paragraphs'
  | 'featureCards'
  | 'productList'
  | 'cta'
  | 'whatsappPanel'
  | 'signature'
  | 'promoBanner'
  | 'footer'
  | 'heading'
  | 'text'
  | 'button'
  | 'image'
  | 'divider'
  | 'spacer'
  | 'list'
  | 'qr'
  | 'columns';

export type TextAlign = 'left' | 'center' | 'right';
export type ImageFit = 'contain' | 'cover' | 'fill';
export type FontFamilyKey = 'sans' | 'serif' | 'editorial' | 'clean' | 'humanist';
export type AssetTag =
  | 'logo'
  | 'banner'
  | 'product'
  | 'portrait'
  | 'qr'
  | 'social'
  | 'general';

export interface ImageField {
  url: string;
  alt: string;
  title?: string;
  href?: string;
  width: number;
  height: number;
  fit: ImageFit;
  assetId?: string;
  placeholderLabel: string;
}

export interface StyleOverrides {
  backgroundColor?: string;
  textColor?: string;
  headingColor?: string;
  accentColor?: string;
  buttonBackground?: string;
  buttonTextColor?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  marginTop?: number;
  marginBottom?: number;
  align?: TextAlign;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  lineHeight?: number;
  widthPercent?: number;
}

export interface ResponsiveSettings {
  hideOnMobile?: boolean;
  hideOnDesktop?: boolean;
  stackOnMobile?: boolean;
}

export interface BaseBlock {
  id: string;
  type: BlockType;
  label: string;
  order: number;
  locked: boolean;
  hidden: boolean;
  styleOverrides: StyleOverrides;
  responsive: ResponsiveSettings;
}

export interface BrandHeaderContent {
  accentStripEnabled: boolean;
  accentPrimaryColor?: string;
  accentSecondaryColor?: string;
  stripText: string;
  showLogo?: boolean;
  logo: ImageField;
  banner: ImageField;
  logoWidthPercent: number;
  showTagline: boolean;
  tagline: string;
}

export interface IntroContent {
  eyebrow: string;
  heading: string;
  greeting: string;
  body: string;
  subjectSuggestion: string;
}

export interface ParagraphItem {
  id: string;
  text: string;
}

export interface ParagraphsContent {
  items: ParagraphItem[];
}

export interface FeatureCardItem {
  id: string;
  title: string;
  description: string;
  iconUrl?: string;
  iconAlt?: string;
}

export interface FeatureCardsContent {
  heading: string;
  cards: FeatureCardItem[];
}

export interface ProductCategoryItem {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  imageAlt?: string;
}

export interface ProductListContent {
  heading: string;
  introText: string;
  items: ProductCategoryItem[];
  showCta: boolean;
  ctaLabel: string;
  ctaUrl: string;
  ctaAriaLabel?: string;
}

export interface CtaContent {
  label: string;
  url: string;
  helperText: string;
  variant: 'primary' | 'secondary' | 'whatsapp';
}

export interface WhatsappPanelContent {
  heading: string;
  prompt: string;
  ctaLabel: string;
  whatsappUrl: string;
  phonePlaceholder: string;
  prefillMessage: string;
  qrLabel: string;
  qrImage: ImageField;
}

export interface SocialIconItem {
  id: string;
  platform: string;
  url: string;
  iconUrl: string;
  alt: string;
}

export interface SignatureContent {
  signOff: string;
  portrait: ImageField;
  name: string;
  designation: string;
  company: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  socialLinks: SocialIconItem[];
  showBrandMark: boolean;
  brandMark: ImageField;
}

export interface PromoBannerContent {
  image: ImageField;
  caption: string;
}

export interface FooterLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface FooterContent {
  companyName: string;
  addressLine: string;
  contactLine: string;
  links: FooterLinkItem[];
  disclaimer: string;
  unsubscribeLabel: string;
  unsubscribeUrl: string;
}

export interface HeadingContent {
  text: string;
  level: 1 | 2 | 3;
}

export interface TextContent {
  text: string;
}

export interface ListContent {
  heading: string;
  items: Array<{ id: string; text: string }>;
  ordered: boolean;
}

export interface DividerContent {
  thickness: number;
  style: 'solid' | 'dashed' | 'dotted';
}

export interface SpacerContent {
  height: number;
}

export interface QrContent {
  heading: string;
  caption: string;
  qrImage: ImageField;
}

export interface ColumnCell {
  id: string;
  heading: string;
  body: string;
}

export interface ColumnsContent {
  columns: ColumnCell[];
}

export type EmailBlock =
  | (BaseBlock & { type: 'brandHeader'; content: BrandHeaderContent })
  | (BaseBlock & { type: 'intro'; content: IntroContent })
  | (BaseBlock & { type: 'paragraphs'; content: ParagraphsContent })
  | (BaseBlock & { type: 'featureCards'; content: FeatureCardsContent })
  | (BaseBlock & { type: 'productList'; content: ProductListContent })
  | (BaseBlock & { type: 'cta'; content: CtaContent })
  | (BaseBlock & { type: 'whatsappPanel'; content: WhatsappPanelContent })
  | (BaseBlock & { type: 'signature'; content: SignatureContent })
  | (BaseBlock & { type: 'promoBanner'; content: PromoBannerContent })
  | (BaseBlock & { type: 'footer'; content: FooterContent })
  | (BaseBlock & { type: 'heading'; content: HeadingContent })
  | (BaseBlock & { type: 'text'; content: TextContent })
  | (BaseBlock & { type: 'button'; content: CtaContent })
  | (BaseBlock & { type: 'image'; content: { image: ImageField; caption: string } })
  | (BaseBlock & { type: 'divider'; content: DividerContent })
  | (BaseBlock & { type: 'spacer'; content: SpacerContent })
  | (BaseBlock & { type: 'list'; content: ListContent })
  | (BaseBlock & { type: 'qr'; content: QrContent })
  | (BaseBlock & { type: 'columns'; content: ColumnsContent });

export interface ThemeTokens {
  primary: string;
  secondary: string;
  accent: string;
  canvasBg: string;
  contentBg: string;
  cardBg: string;
  panelBg: string;
  panelBorder: string;
  headingColor: string;
  textColor: string;
  mutedTextColor: string;
  buttonBg: string;
  buttonText: string;
  whatsappBg: string;
  whatsappText: string;
  borderColor: string;
  footerBg: string;
  footerText: string;
  linkColor: string;
}

export interface ThemeTypography {
  headingFont: FontFamilyKey;
  bodyFont: FontFamilyKey;
  baseFontSize: number;
  headingScale: number;
  lineHeight: number;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  isBuiltIn: boolean;
  tokens: ThemeTokens;
  typography: ThemeTypography;
  logoAssetId?: string;
}

export interface CanvasSettings {
  emailWidth: number;
  outerPaddingX: number;
  outerPaddingY: number;
  contentRadius: number;
  sectionGap: number;
  preheaderText: string;
  pageTitle: string;
}

export interface EmailTemplate {
  schemaVersion: number;
  id: string;
  name: string;
  description: string;
  status: 'draft' | 'ready' | 'archived';
  activeThemeId: string;
  customTheme?: ThemeDefinition;
  canvasSettings: CanvasSettings;
  blocks: EmailBlock[];
  createdAt: string;
  updatedAt: string;
}

export interface AssetRecord {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
  storageKey: string;
  publicUrl: string;
  provider: 'supabase' | 'cloudinary' | 's3' | 'external';
  altText: string;
  tags: AssetTag[];
  createdAt: string;
}

export interface TemplateVersion {
  id: string;
  templateId: string;
  versionNumber: number;
  label: string;
  snapshot: EmailTemplate;
  createdAt: string;
  createdBy: string;
}

export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  id: string;
  severity: ValidationSeverity;
  code: string;
  message: string;
  blockId?: string;
  field?: string;
}

export type SaveStatus = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export type EditorMode = 'staff' | 'advanced';

export type PreviewDevice = 'desktop' | 'mobile';
