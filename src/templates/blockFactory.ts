import { BlockType, EmailBlock } from '../schema/types';

export interface BlockPaletteItem {
  type: BlockType;
  label: string;
  description: string;
  category: 'Basic' | 'Layout' | 'RG Foods Sections';
}

export const BLOCK_PALETTE: BlockPaletteItem[] = [
  { type: 'heading', label: 'Heading', description: 'Section title or subheading', category: 'Basic' },
  { type: 'text', label: 'Text Block', description: 'Editable body paragraph', category: 'Basic' },
  { type: 'button', label: 'CTA Button', description: 'Email-safe link button', category: 'Basic' },
  { type: 'image', label: 'Image', description: 'Full-width or sized image slot', category: 'Basic' },
  { type: 'list', label: 'Bullet List', description: 'Ordered or bulleted list items', category: 'Basic' },
  { type: 'divider', label: 'Divider', description: 'Horizontal rule separator', category: 'Layout' },
  { type: 'spacer', label: 'Spacer', description: 'Vertical whitespace block', category: 'Layout' },
  { type: 'columns', label: 'Two Columns', description: 'Side-by-side responsive columns', category: 'Layout' },
  { type: 'qr', label: 'QR Code', description: 'Standalone scannable QR block', category: 'Layout' },
  { type: 'brandHeader', label: 'Brand Header', description: 'Accent strip, logo & banner', category: 'RG Foods Sections' },
  { type: 'intro', label: 'Intro Block', description: 'Eyebrow, heading & greeting', category: 'RG Foods Sections' },
  { type: 'paragraphs', label: 'Paragraphs', description: 'Stacked editorial copy blocks', category: 'RG Foods Sections' },
  { type: 'featureCards', label: '3 Value Cards', description: 'Three horizontal value cards', category: 'RG Foods Sections' },
  { type: 'productList', label: 'Product List', description: 'Portfolio rows + CTA button', category: 'RG Foods Sections' },
  { type: 'whatsappPanel', label: 'WhatsApp Panel', description: 'Green CTA + QR code panel', category: 'RG Foods Sections' },
  { type: 'signature', label: 'Signature Card', description: 'Portrait, contact & social links', category: 'RG Foods Sections' },
  { type: 'promoBanner', label: 'Promo Banner', description: 'Full-width campaign artwork', category: 'RG Foods Sections' },
  { type: 'footer', label: 'Footer', description: 'Company details, links & legal', category: 'RG Foods Sections' },
];

export function createId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createBlock(type: BlockType, order: number): EmailBlock {
  const base = {
    id: createId('blk'),
    order,
    locked: false,
    hidden: false,
    styleOverrides: {},
    responsive: {},
  };

  switch (type) {
    case 'heading':
      return {
        ...base,
        type: 'heading',
        label: 'Heading',
        content: { text: '[New Section Heading]', level: 2 },
      };
    case 'text':
      return {
        ...base,
        type: 'text',
        label: 'Text Block',
        content: { text: '[Click to edit this paragraph text directly on the canvas or in the properties panel.]' },
      };
    case 'button':
      return {
        ...base,
        type: 'button',
        label: 'CTA Button',
        content: {
          label: 'Learn More',
          url: '',
          helperText: '',
          variant: 'primary',
        },
      };
    case 'image':
      return {
        ...base,
        type: 'image',
        label: 'Image',
        content: {
          image: {
            url: '',
            alt: 'Image description',
            title: '',
            href: '',
            width: 544,
            height: 220,
            fit: 'cover',
            placeholderLabel: 'Image Slot (Upload or paste HTTPS URL)',
          },
          caption: '',
        },
      };
    case 'divider':
      return {
        ...base,
        type: 'divider',
        label: 'Divider',
        content: { thickness: 1, style: 'solid' },
      };
    case 'spacer':
      return {
        ...base,
        type: 'spacer',
        label: 'Spacer',
        content: { height: 24 },
      };
    case 'list':
      return {
        ...base,
        type: 'list',
        label: 'Bullet List',
        content: {
          heading: '[List Heading]',
          ordered: false,
          items: [
            { id: createId('li'), text: '[First bullet point]' },
            { id: createId('li'), text: '[Second bullet point]' },
          ],
        },
      };
    case 'qr':
      return {
        ...base,
        type: 'qr',
        label: 'QR Code',
        content: {
          heading: 'Scan QR Code',
          caption: '[Add destination description]',
          qrImage: {
            url: '',
            alt: 'QR code',
            href: '',
            width: 120,
            height: 120,
            fit: 'contain',
            placeholderLabel: 'QR Code Image',
          },
        },
      };
    case 'columns':
      return {
        ...base,
        type: 'columns',
        label: 'Two Columns',
        responsive: { stackOnMobile: true },
        content: {
          columns: [
            { id: createId('col'), heading: '[Column 1]', body: '[Editable column content.]' },
            { id: createId('col'), heading: '[Column 2]', body: '[Editable column content.]' },
          ],
        },
      };
    case 'brandHeader':
      return {
        ...base,
        type: 'brandHeader',
        label: 'Hero Header',
        content: {
          accentStripEnabled: true,
          stripText: '',
          showLogo: false,
          logo: {
            url: '',
            alt: 'Brand logo',
            width: 190,
            height: 88,
            fit: 'contain',
            placeholderLabel: 'Logo Image',
          },
          banner: {
            url: '',
            alt: 'Hero banner artwork',
            width: 600,
            height: 180,
            fit: 'cover',
            placeholderLabel: 'Hero Banner Artwork (Upload or paste HTTPS URL)',
          },
          logoWidthPercent: 34,
          showTagline: false,
          tagline: '[Tagline]',
        },
      };
    case 'intro':
      return {
        ...base,
        type: 'intro',
        label: 'Intro Block',
        content: {
          subjectSuggestion: '',
          eyebrow: '[Eyebrow]',
          heading: '[Intro Heading]',
          greeting: 'Dear [Name],',
          body: '[Short introduction copy.]',
        },
      };
    case 'paragraphs':
      return {
        ...base,
        type: 'paragraphs',
        label: 'Paragraphs',
        content: {
          items: [{ id: createId('p'), text: '[Editable paragraph.]' }],
        },
      };
    case 'featureCards':
      return {
        ...base,
        type: 'featureCards',
        label: 'Three Feature Cards',
        responsive: { stackOnMobile: true },
        content: {
          heading: '',
          cards: [
            { id: createId('card'), title: '[Card 1]', description: '[Card summary.]' },
            { id: createId('card'), title: '[Card 2]', description: '[Card summary.]' },
            { id: createId('card'), title: '[Card 3]', description: '[Card summary.]' },
          ],
        },
      };
    case 'productList':
      return {
        ...base,
        type: 'productList',
        label: 'Product List',
        content: {
          heading: '[Product Categories]',
          introText: '',
          items: [{ id: createId('prod'), title: '[Category 1]', description: '[Summary.]' }],
          showCta: true,
          ctaLabel: 'View Catalogue',
          ctaUrl: '',
        },
      };
    case 'cta':
      return {
        ...base,
        type: 'cta',
        label: 'CTA Block',
        content: {
          label: 'Call to Action',
          url: '',
          helperText: '',
          variant: 'primary',
        },
      };
    case 'whatsappPanel':
      return {
        ...base,
        type: 'whatsappPanel',
        label: 'WhatsApp Panel',
        responsive: { stackOnMobile: true },
        content: {
          heading: 'Chat on WhatsApp',
          prompt: '[Editable WhatsApp prompt.]',
          ctaLabel: 'Chat on WhatsApp',
          whatsappUrl: '',
          phonePlaceholder: '[+Country Code Number]',
          prefillMessage: '',
          qrLabel: 'Scan QR',
          qrImage: {
            url: '',
            alt: 'WhatsApp QR code',
            width: 112,
            height: 112,
            fit: 'contain',
            placeholderLabel: 'QR Code Image',
          },
        },
      };
    case 'signature':
      return {
        ...base,
        type: 'signature',
        label: 'Signature',
        responsive: { stackOnMobile: true },
        content: {
          signOff: 'Warm regards,',
          portrait: {
            url: '',
            alt: 'Representative portrait',
            width: 84,
            height: 84,
            fit: 'cover',
            placeholderLabel: 'Portrait',
          },
          name: '[Representative Name]',
          designation: '[Designation]',
          company: 'RG Foods',
          phone: '[Phone]',
          email: '[email@domain.com]',
          website: '[https://your-website.com]',
          address: '[City, Country]',
          showBrandMark: true,
          brandMark: {
            url: '',
            alt: 'Brand mark',
            width: 96,
            height: 44,
            fit: 'contain',
            placeholderLabel: 'Brand Mark',
          },
          socialLinks: [],
        },
      };
    case 'promoBanner':
      return {
        ...base,
        type: 'promoBanner',
        label: 'Promo Banner',
        content: {
          image: {
            url: '',
            alt: 'Promotional banner',
            width: 600,
            height: 180,
            fit: 'cover',
            placeholderLabel: 'Promotional Banner',
          },
          caption: '',
        },
      };
    case 'footer':
      return {
        ...base,
        type: 'footer',
        label: 'Footer',
        content: {
          companyName: 'RG Foods',
          addressLine: '[Company Address]',
          contactLine: '[Contact Email]',
          links: [],
          disclaimer: '[Optional disclaimer.]',
          unsubscribeLabel: 'Unsubscribe',
          unsubscribeUrl: '',
        },
      };
  }
}

export function duplicateBlock(block: EmailBlock, order: number): EmailBlock {
  const clone = structuredClone(block);
  clone.id = createId('blk');
  clone.order = order;
  clone.locked = false;
  clone.label = `${block.label} (Copy)`;
  return clone;
}

export function normalizeBlockOrder(blocks: EmailBlock[]): EmailBlock[] {
  return blocks.map((block, index) => ({ ...block, order: index }));
}
