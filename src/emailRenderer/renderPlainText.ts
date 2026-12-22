import { EmailTemplate } from '../schema/types';

/**
 * Generates a clean plain-text email fallback matching the template content order.
 */
export function renderPlainText(template: EmailTemplate): string {
  const lines: string[] = [];
  const ordered = [...template.blocks].sort((a, b) => a.order - b.order);

  for (const block of ordered) {
    if (block.hidden) continue;

    switch (block.type) {
      case 'brandHeader':
        if (block.content.stripText) lines.push(block.content.stripText.toUpperCase());
        if (block.content.showTagline && block.content.tagline) lines.push(block.content.tagline);
        lines.push('---');
        break;
      case 'intro':
        if (block.content.eyebrow) lines.push(block.content.eyebrow.toUpperCase());
        if (block.content.heading) lines.push(block.content.heading);
        if (block.content.greeting) lines.push('', block.content.greeting);
        if (block.content.body) lines.push('', block.content.body);
        lines.push('');
        break;
      case 'paragraphs':
        for (const p of block.content.items) {
          lines.push(p.text, '');
        }
        break;
      case 'featureCards':
        if (block.content.heading) lines.push(block.content.heading);
        for (const card of block.content.cards) {
          lines.push(`* ${card.title}: ${card.description}`);
        }
        lines.push('');
        break;
      case 'productList':
        lines.push(block.content.heading);
        if (block.content.introText) lines.push(block.content.introText);
        for (const item of block.content.items) {
          lines.push(`- ${item.title}${item.description ? `: ${item.description}` : ''}`);
        }
        if (block.content.showCta) {
          lines.push('', `${block.content.ctaLabel}: ${block.content.ctaUrl || '[URL missing]'}`);
        }
        lines.push('');
        break;
      case 'cta':
      case 'button':
        lines.push(`${block.content.label}: ${block.content.url || '[URL missing]'}`, '');
        break;
      case 'whatsappPanel':
        lines.push(block.content.heading);
        lines.push(block.content.prompt);
        if (block.content.phonePlaceholder) lines.push(`WhatsApp: ${block.content.phonePlaceholder}`);
        lines.push(`${block.content.ctaLabel}: ${block.content.whatsappUrl || '[URL missing]'}`, '');
        break;
      case 'signature':
        lines.push('---');
        lines.push(block.content.signOff);
        lines.push(block.content.name);
        lines.push(`${block.content.designation}${block.content.company ? ` | ${block.content.company}` : ''}`);
        if (block.content.phone) lines.push(`Tel: ${block.content.phone}`);
        if (block.content.email) lines.push(`Email: ${block.content.email}`);
        if (block.content.website) lines.push(`Web: ${block.content.website}`);
        if (block.content.address) lines.push(block.content.address);
        lines.push('');
        break;
      case 'footer':
        lines.push('---');
        lines.push(block.content.companyName);
        if (block.content.addressLine) lines.push(block.content.addressLine);
        if (block.content.contactLine) lines.push(block.content.contactLine);
        if (block.content.links.length) {
          lines.push(
            block.content.links.map((l) => `${l.label} (${l.url || 'URL missing'})`).join(' | '),
          );
        }
        if (block.content.disclaimer) lines.push(block.content.disclaimer);
        if (block.content.unsubscribeLabel) {
          lines.push(
            `${block.content.unsubscribeLabel}: ${block.content.unsubscribeUrl || '[URL missing]'}`,
          );
        }
        break;
      case 'heading':
        lines.push(block.content.text, '');
        break;
      case 'text':
        lines.push(block.content.text, '');
        break;
      case 'list':
        if (block.content.heading) lines.push(block.content.heading);
        block.content.items.forEach((item, idx) => {
          lines.push(`${block.content.ordered ? `${idx + 1}.` : '-'} ${item.text}`);
        });
        lines.push('');
        break;
      case 'columns':
        for (const col of block.content.columns) {
          lines.push(`${col.heading}: ${col.body}`);
        }
        lines.push('');
        break;
      case 'divider':
        lines.push('---');
        break;
      case 'promoBanner':
        if (block.content.caption) lines.push(block.content.caption, '');
        break;
      case 'qr':
        if (block.content.heading) lines.push(block.content.heading);
        if (block.content.caption) lines.push(block.content.caption, '');
        break;
      case 'image':
        if (block.content.caption) lines.push(block.content.caption, '');
        break;
      case 'spacer':
        break;
    }
  }

  return lines.join('\n').trim();
}
