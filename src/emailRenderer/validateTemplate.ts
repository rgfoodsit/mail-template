import { EmailTemplate, ImageField, ValidationIssue } from '../schema/types';
import {
  detectViewerPageUrl,
  isPersistentHttpsImageUrl,
  isPlaceholderValue,
  isSafeLinkUrl,
} from '../schema/validators';
import { hasContrastRisk, resolveTheme } from '../themes/themeEngine';

export function validateTemplateForExport(template: EmailTemplate): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const theme = resolveTheme(template);

  let idx = 0;
  const push = (issue: Omit<ValidationIssue, 'id'>) => {
    issues.push({ ...issue, id: `val-${++idx}` });
  };

  if (hasContrastRisk(theme.tokens.buttonText, theme.tokens.buttonBg)) {
    push({
      severity: 'warning',
      code: 'LOW_BUTTON_CONTRAST',
      message: 'Primary button text and background have low contrast ratio (< 3:1).',
      field: 'theme.buttonBg',
    });
  }

  const checkImage = (img: ImageField, blockId: string, label: string) => {
    const url = img.url.trim();
    if (!url) {
      push({
        severity: 'warning',
        code: 'MISSING_IMAGE_URL',
        message: `${label}: no hosted HTTPS image URL set yet (placeholder will be shown).`,
        blockId,
        field: label,
      });
    } else if (url.startsWith('blob:') || url.startsWith('data:')) {
      push({
        severity: 'error',
        code: 'TEMPORARY_IMAGE_URL',
        message: `${label}: uses a temporary blob/data URL. Upload to persistent cloud storage for a public HTTPS URL.`,
        blockId,
        field: label,
      });
    } else if (!isPersistentHttpsImageUrl(url)) {
      push({
        severity: 'error',
        code: 'INVALID_IMAGE_URL',
        message: `${label}: image URL must be a valid public https:// URL.`,
        blockId,
        field: label,
      });
    } else {
      const viewerMsg = detectViewerPageUrl(url);
      if (viewerMsg) {
        push({
          severity: 'error',
          code: 'VIEWER_PAGE_URL',
          message: `${label}: ${viewerMsg}`,
          blockId,
          field: label,
        });
      }
    }

    if (url && !img.alt.trim()) {
      push({
        severity: 'warning',
        code: 'MISSING_ALT_TEXT',
        message: `${label}: missing alt text for accessibility and blocked-image fallback.`,
        blockId,
        field: `${label} alt`,
      });
    }

    if (img.width > 1200) {
      push({
        severity: 'warning',
        code: 'OVERSIZED_IMAGE',
        message: `${label}: width (${img.width}px) is large for email; recommend <= 1200px (600px @2x).`,
        blockId,
        field: `${label} width`,
      });
    }

    if (img.href && !isSafeLinkUrl(img.href)) {
      push({
        severity: 'error',
        code: 'INVALID_IMAGE_LINK',
        message: `${label}: click-through link "${img.href}" is invalid or unsafe.`,
        blockId,
        field: `${label} href`,
      });
    }
  };

  const checkLink = (url: string, blockId: string, label: string, required = false) => {
    const trimmed = url.trim();
    if (!trimmed) {
      if (required) {
        push({
          severity: 'warning',
          code: 'EMPTY_LINK',
          message: `${label}: link URL is empty.`,
          blockId,
          field: label,
        });
      }
      return;
    }
    if (!isSafeLinkUrl(trimmed)) {
      push({
        severity: 'error',
        code: 'INVALID_LINK',
        message: `${label}: "${trimmed}" is not a valid https://, http://, mailto:, or tel: URL.`,
        blockId,
        field: label,
      });
    }
  };

  for (const block of template.blocks) {
    if (block.hidden) continue;

    switch (block.type) {
      case 'brandHeader':
        if (block.content.showLogo) {
          checkImage(block.content.logo, block.id, 'Brand Header Logo');
        }
        checkImage(block.content.banner, block.id, 'Hero Banner Artwork');
        break;
      case 'intro':
        if (!block.content.heading.trim()) {
          push({
            severity: 'error',
            code: 'MISSING_HEADING',
            message: 'Intro block is missing a heading.',
            blockId: block.id,
          });
        } else if (isPlaceholderValue(block.content.heading)) {
          push({
            severity: 'info',
            code: 'PLACEHOLDER_COPY',
            message: 'Intro heading still contains placeholder text.',
            blockId: block.id,
          });
        }
        break;
      case 'paragraphs':
        if (block.content.items.some((p) => isPlaceholderValue(p.text))) {
          push({
            severity: 'info',
            code: 'PLACEHOLDER_COPY',
            message: 'Main Editorial Message contains placeholder copy to replace before sending.',
            blockId: block.id,
          });
        }
        break;
      case 'productList':
        if (block.content.showCta) {
          checkLink(block.content.ctaUrl, block.id, 'Product Catalogue CTA', true);
        }
        for (const item of block.content.items) {
          if (item.imageUrl && !isPersistentHttpsImageUrl(item.imageUrl)) {
            push({
              severity: 'error',
              code: 'INVALID_IMAGE_URL',
              message: `Product row "${item.title}": image URL must be HTTPS.`,
              blockId: block.id,
            });
          }
        }
        break;
      case 'cta':
      case 'button':
        checkLink(block.content.url, block.id, `${block.label} URL`, true);
        break;
      case 'whatsappPanel':
        checkLink(block.content.whatsappUrl, block.id, 'WhatsApp CTA URL', true);
        checkImage(block.content.qrImage, block.id, 'WhatsApp QR Code');
        break;
      case 'signature':
        checkImage(block.content.portrait, block.id, 'Signature Portrait');
        if (block.content.showBrandMark) {
          checkImage(block.content.brandMark, block.id, 'Signature Brand Mark');
        }
        if (isPlaceholderValue(block.content.name) || isPlaceholderValue(block.content.email)) {
          push({
            severity: 'info',
            code: 'PLACEHOLDER_COPY',
            message: 'Signature still contains placeholder representative details.',
            blockId: block.id,
          });
        }
        for (const soc of block.content.socialLinks) {
          if (soc.url) checkLink(soc.url, block.id, `Social link (${soc.platform})`);
        }
        break;
      case 'promoBanner':
        checkImage(block.content.image, block.id, 'Bottom Promotional Banner');
        break;
      case 'footer':
        for (const link of block.content.links) {
          if (link.url) checkLink(link.url, block.id, `Footer link (${link.label})`);
        }
        checkLink(block.content.unsubscribeUrl, block.id, 'Unsubscribe URL', true);
        break;
      case 'image':
        checkImage(block.content.image, block.id, block.label);
        break;
      case 'qr':
        checkImage(block.content.qrImage, block.id, block.label);
        break;
      default:
        break;
    }
  }

  return issues;
}
