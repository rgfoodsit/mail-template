import { EmailBlock, ImageField, ThemeDefinition } from '../schema/types';
import { escapeAttribute, escapeHtml, isSafeLinkUrl } from '../schema/validators';
import { getBodyFontStack, getHeadingFontStack, resolveBlockStyle } from '../themes/themeEngine';

function renderImageOrPlaceholder(
  img: ImageField,
  options: {
    widthAttr: number | string;
    maxWidthPx?: number;
    borderRadius?: number;
    bgColor?: string;
    borderColor?: string;
    textColor?: string;
    fontStack: string;
    display?: string;
    forExport?: boolean;
  },
): string {
  const radius = options.borderRadius ?? 0;
  const maxWidth = options.maxWidthPx ? `max-width:${options.maxWidthPx}px;` : 'max-width:100%;';

  if (img.url && img.url.trim()) {
    const imgTag = `<img src="${escapeAttribute(img.url.trim())}" alt="${escapeAttribute(img.alt || img.placeholderLabel)}"${
      img.title ? ` title="${escapeAttribute(img.title)}"` : ''
    } width="${escapeAttribute(String(img.width))}" height="${escapeAttribute(String(img.height))}" style="display:${
      options.display ?? 'block'
    };width:100%;${maxWidth}height:auto;border:0;outline:none;text-decoration:none;border-radius:${radius}px;object-fit:${
      img.fit
    };" />`;

    if (img.href && isSafeLinkUrl(img.href)) {
      return `<a href="${escapeAttribute(img.href.trim())}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border:0;display:block;">${imgTag}</a>`;
    }
    return imgTag;
  }

  // Graceful table-based placeholder when no image URL has been supplied yet
  const bg = options.bgColor ?? '#F2EDF5';
  const border = options.borderColor ?? '#D8CCE3';
  const color = options.textColor ?? '#6E5F7A';
  const minH = Math.min(Math.max(img.height, 44), 180);
  const label = options.forExport
    ? `[Image needed: ${img.alt || img.placeholderLabel}]`
    : img.placeholderLabel;

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:separate;border-spacing:0;background-color:${bg};border:1px dashed ${border};border-radius:${radius}px;">
    <tr>
      <td align="center" valign="middle" height="${minH}" style="padding:10px 12px;font-family:${options.fontStack};font-size:11px;line-height:1.4;color:${color};text-align:center;">
        ${escapeHtml(label)}
      </td>
    </tr>
  </table>`;
}

function renderButton(
  label: string,
  url: string,
  bgColor: string,
  textColor: string,
  fontStack: string,
  borderRadius = 6,
  ariaLabel?: string,
): string {
  const safeHref = url && isSafeLinkUrl(url) ? escapeAttribute(url.trim()) : '#';
  const safeLabel = escapeHtml(label || 'Button');
  const aria = ariaLabel ? ` aria-label="${escapeAttribute(ariaLabel)}"` : '';

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">
    <tr>
      <td align="center" bgcolor="${escapeAttribute(bgColor)}" style="background-color:${escapeAttribute(
        bgColor,
      )};border-radius:${borderRadius}px;">
        <a href="${safeHref}"${aria} target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 24px;font-family:${fontStack};font-size:14px;font-weight:bold;line-height:1.2;color:${escapeAttribute(
          textColor,
        )};text-decoration:none;border-radius:${borderRadius}px;border:1px solid ${escapeAttribute(
          bgColor,
        )};">${safeLabel}</a>
      </td>
    </tr>
  </table>`;
}

function formatParagraphs(text: string): string {
  return escapeHtml(text).replace(/\n/g, '<br />');
}

export function renderBlockHtml(
  block: EmailBlock,
  theme: ThemeDefinition,
  emailWidth: number,
  forExport = true,
): string {
  if (block.hidden) return '';

  const s = resolveBlockStyle(block, theme);
  const t = theme.tokens;
  const headingFont = getHeadingFontStack(theme);
  const bodyFont = getBodyFontStack(theme);
  const scale = theme.typography.headingScale;
  const pad = `${s.paddingTop}px ${s.paddingRight}px ${s.paddingBottom}px ${s.paddingLeft}px`;
  const borderCss =
    s.borderWidth > 0 ? `border:${s.borderWidth}px solid ${escapeAttribute(s.borderColor)};` : '';
  const radiusCss = s.borderRadius > 0 ? `border-radius:${s.borderRadius}px;` : '';

  const responsiveClass = [
    block.responsive.hideOnMobile ? 'rg-hide-mobile' : '',
    block.responsive.hideOnDesktop ? 'rg-hide-desktop' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const wrapRow = (inner: string, customPad = pad, customBg = s.backgroundColor): string => `
    <tr${responsiveClass ? ` class="${responsiveClass}"` : ''}>
      <td align="${s.align}" bgcolor="${escapeAttribute(customBg)}" style="background-color:${escapeAttribute(
        customBg,
      )};padding:${customPad};${borderCss}${radiusCss}font-family:${bodyFont};font-size:${
        s.fontSize
      }px;line-height:${s.lineHeight};color:${escapeAttribute(s.textColor)};text-align:${s.align};">
        ${inner}
      </td>
    </tr>`;

  switch (block.type) {
    case 'brandHeader': {
      const c = block.content;
      const stripPrimary = c.accentPrimaryColor ?? t.primary;
      const stripSecondary = c.accentSecondaryColor ?? t.accent;
      const logoPct = c.logoWidthPercent;
      const bannerPct = 100 - logoPct;
      const stripHtml = c.accentStripEnabled
        ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
            <tr>
              <td width="60%" height="6" bgcolor="${escapeAttribute(stripPrimary)}" style="background-color:${escapeAttribute(
                stripPrimary,
              )};font-size:0;line-height:0;">&nbsp;</td>
              <td width="25%" height="6" bgcolor="${escapeAttribute(stripSecondary)}" style="background-color:${escapeAttribute(
                stripSecondary,
              )};font-size:0;line-height:0;">&nbsp;</td>
              <td width="15%" height="6" bgcolor="${escapeAttribute(t.secondary)}" style="background-color:${escapeAttribute(
                t.secondary,
              )};font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            ${
              c.stripText.trim()
                ? `<tr>
                    <td colspan="3" align="center" bgcolor="${escapeAttribute(stripPrimary)}" style="background-color:${escapeAttribute(
                      stripPrimary,
                    )};padding:5px 16px;font-family:${bodyFont};font-size:11px;letter-spacing:0.6px;color:#FFFFFF;text-transform:uppercase;">
                      ${escapeHtml(c.stripText)}
                    </td>
                  </tr>`
                : ''
            }
          </table>`
        : '';

      const showLogo = c.showLogo === true;
      const logoHtml = showLogo
        ? renderImageOrPlaceholder(c.logo, {
            widthAttr: Math.round((emailWidth * logoPct) / 100),
            maxWidthPx: Math.round((emailWidth * logoPct) / 100) - 16,
            borderRadius: 4,
            bgColor: t.cardBg,
            borderColor: t.borderColor,
            textColor: t.primary,
            fontStack: bodyFont,
            forExport,
          })
        : '';

      const bannerHtml = renderImageOrPlaceholder(c.banner, {
        widthAttr: showLogo ? Math.round((emailWidth * bannerPct) / 100) : emailWidth,
        maxWidthPx: showLogo ? Math.round((emailWidth * bannerPct) / 100) : emailWidth,
        borderRadius: 0,
        bgColor: t.cardBg,
        borderColor: t.borderColor,
        textColor: t.mutedTextColor,
        fontStack: bodyFont,
        forExport,
      });

      const bodyRows = showLogo
        ? `<tr>
            <td class="rg-stack" width="${logoPct}%" valign="middle" align="left" style="padding:14px 12px 14px 20px;vertical-align:middle;">
              ${logoHtml}
              ${
                c.showTagline && c.tagline.trim()
                  ? `<div style="margin-top:6px;font-family:${bodyFont};font-size:11px;color:${escapeAttribute(
                      t.mutedTextColor,
                    )};">${escapeHtml(c.tagline)}</div>`
                  : ''
              }
            </td>
            <td class="rg-stack" width="${bannerPct}%" valign="middle" align="right" style="padding:10px 16px 10px 8px;vertical-align:middle;">
              ${bannerHtml}
            </td>
          </tr>`
        : `<tr>
            <td width="100%" valign="top" align="center" style="padding:0;">
              ${bannerHtml}
              ${
                c.showTagline && c.tagline.trim()
                  ? `<div style="padding:8px 20px;font-family:${bodyFont};font-size:12px;color:${escapeAttribute(
                      t.mutedTextColor,
                    )};text-align:center;">${escapeHtml(c.tagline)}</div>`
                  : ''
              }
            </td>
          </tr>`;

      return wrapRow(
        `${stripHtml}
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;border-bottom:1px solid ${escapeAttribute(
          t.borderColor,
        )};">
          ${bodyRows}
        </table>`,
        '0px 0px 0px 0px',
      );
    }

    case 'intro': {
      const c = block.content;
      const hSize = Math.round(24 * scale);
      return wrapRow(
        `${
          c.eyebrow.trim()
            ? `<div style="font-family:${bodyFont};font-size:11px;font-weight:bold;letter-spacing:0.8px;text-transform:uppercase;color:${escapeAttribute(
                t.accent,
              )};margin:0 0 8px 0;">${escapeHtml(c.eyebrow)}</div>`
            : ''
        }
        <h1 style="margin:0 0 14px 0;font-family:${headingFont};font-size:${hSize}px;font-weight:bold;line-height:1.25;color:${escapeAttribute(
          s.headingColor,
        )};">${escapeHtml(c.heading)}</h1>
        ${
          c.greeting.trim()
            ? `<p style="margin:0 0 10px 0;font-family:${bodyFont};font-size:${s.fontSize}px;font-weight:bold;line-height:${s.lineHeight};color:${escapeAttribute(
                s.textColor,
              )};">${escapeHtml(c.greeting)}</p>`
            : ''
        }
        ${
          c.body.trim()
            ? `<p style="margin:0;font-family:${bodyFont};font-size:${s.fontSize}px;line-height:${s.lineHeight};color:${escapeAttribute(
                s.textColor,
              )};">${formatParagraphs(c.body)}</p>`
            : ''
        }`,
      );
    }

    case 'paragraphs': {
      const paras = block.content.items
        .map(
          (p, i) =>
            `<p style="margin:0 0 ${i === block.content.items.length - 1 ? 0 : 12}px 0;font-family:${bodyFont};font-size:${
              s.fontSize
            }px;line-height:${s.lineHeight};color:${escapeAttribute(
              s.textColor,
            )};">${formatParagraphs(p.text)}</p>`,
        )
        .join('');
      return wrapRow(paras);
    }

    case 'featureCards': {
      const c = block.content;
      const count = Math.max(c.cards.length, 1);
      const colPct = Math.floor(100 / Math.min(count, 3));
      const cells = c.cards
        .map(
          (card, idx) => `
          <td class="rg-card-cell" width="${colPct}%" valign="top" style="padding:0 ${
            idx === c.cards.length - 1 ? 0 : 6
          }px 0 ${idx === 0 ? 0 : 6}px;vertical-align:top;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:separate;border-spacing:0;background-color:${escapeAttribute(
              t.cardBg,
            )};border:1px solid ${escapeAttribute(t.borderColor)};border-top:3px solid ${escapeAttribute(
              t.primary,
            )};border-radius:6px;">
              <tr>
                <td valign="top" style="padding:14px 12px;font-family:${bodyFont};text-align:left;">
                  ${
                    card.iconUrl
                      ? `<img src="${escapeAttribute(card.iconUrl)}" alt="${escapeAttribute(
                          card.iconAlt || card.title,
                        )}" width="28" height="28" style="display:block;width:28px;height:28px;margin-bottom:8px;border:0;" />`
                      : ''
                  }
                  <div style="font-family:${headingFont};font-size:${Math.round(
                    13 * scale,
                  )}px;font-weight:bold;line-height:1.3;color:${escapeAttribute(
                    s.headingColor,
                  )};margin:0 0 6px 0;">${escapeHtml(card.title)}</div>
                  <div style="font-family:${bodyFont};font-size:12px;line-height:1.5;color:${escapeAttribute(
                    t.mutedTextColor,
                  )};margin:0;">${formatParagraphs(card.description)}</div>
                </td>
              </tr>
            </table>
          </td>`,
        )
        .join('');

      return wrapRow(
        `${
          c.heading.trim()
            ? `<h2 style="margin:0 0 12px 0;font-family:${headingFont};font-size:${Math.round(
                18 * scale,
              )}px;font-weight:bold;line-height:1.3;color:${escapeAttribute(
                s.headingColor,
              )};">${escapeHtml(c.heading)}</h2>`
            : ''
        }
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
          <tr>${cells}</tr>
        </table>`,
      );
    }

    case 'productList': {
      const c = block.content;
      const rows = c.items
        .map(
          (item) => `
          <tr>
            <td valign="top" style="padding:8px 0;border-bottom:1px solid ${escapeAttribute(
              t.borderColor,
            )};font-family:${bodyFont};font-size:${s.fontSize}px;line-height:1.5;color:${escapeAttribute(
              s.textColor,
            )};">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td width="16" valign="top" style="color:${escapeAttribute(
                    t.accent,
                  )};font-size:15px;font-weight:bold;line-height:1.3;padding-right:6px;">&#8226;</td>
                  ${
                    item.imageUrl
                      ? `<td width="48" valign="top" style="padding-right:10px;">
                          <img src="${escapeAttribute(item.imageUrl)}" alt="${escapeAttribute(
                            item.imageAlt || item.title,
                          )}" width="40" height="40" style="display:block;width:40px;height:40px;object-fit:cover;border-radius:4px;border:1px solid ${escapeAttribute(
                            t.borderColor,
                          )};" />
                        </td>`
                      : ''
                  }
                  <td valign="top" style="font-family:${bodyFont};font-size:${s.fontSize}px;line-height:1.5;color:${escapeAttribute(
                    s.textColor,
                  )};">
                    <strong style="color:${escapeAttribute(s.headingColor)};">${escapeHtml(
                      item.title,
                    )}</strong>${
                      item.description.trim()
                        ? ` &mdash; <span style="color:${escapeAttribute(
                            s.textColor,
                          )};">${escapeHtml(item.description)}</span>`
                        : ''
                    }
                  </td>
                </tr>
              </table>
            </td>
          </tr>`,
        )
        .join('');

      return wrapRow(
        `<h2 style="margin:0 0 8px 0;font-family:${headingFont};font-size:${Math.round(
          18 * scale,
        )}px;font-weight:bold;line-height:1.3;color:${escapeAttribute(
          s.headingColor,
        )};">${escapeHtml(c.heading)}</h2>
        ${
          c.introText.trim()
            ? `<p style="margin:0 0 10px 0;font-family:${bodyFont};font-size:13px;line-height:1.5;color:${escapeAttribute(
                t.mutedTextColor,
              )};">${formatParagraphs(c.introText)}</p>`
            : ''
        }
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin:0 0 18px 0;">
          ${rows}
        </table>
        ${
          c.showCta
            ? `<div style="margin-top:8px;">${renderButton(
                c.ctaLabel,
                c.ctaUrl,
                s.buttonBackground,
                s.buttonTextColor,
                bodyFont,
                6,
                c.ctaAriaLabel,
              )}</div>`
            : ''
        }`,
      );
    }

    case 'cta':
    case 'button': {
      const c = block.content;
      const bg =
        c.variant === 'whatsapp'
          ? t.whatsappBg
          : c.variant === 'secondary'
            ? t.secondary
            : s.buttonBackground;
      const fg = c.variant === 'whatsapp' ? t.whatsappText : s.buttonTextColor;
      return wrapRow(
        `<div align="${s.align}">
          ${renderButton(c.label, c.url, bg, fg, bodyFont, s.borderRadius || 6)}
          ${
            c.helperText.trim()
              ? `<p style="margin:8px 0 0 0;font-family:${bodyFont};font-size:12px;color:${escapeAttribute(
                  t.mutedTextColor,
                )};">${escapeHtml(c.helperText)}</p>`
              : ''
          }
        </div>`,
      );
    }

    case 'whatsappPanel': {
      const c = block.content;
      const qrHtml = renderImageOrPlaceholder(c.qrImage, {
        widthAttr: c.qrImage.width || 112,
        maxWidthPx: 112,
        borderRadius: 6,
        bgColor: '#FFFFFF',
        borderColor: t.panelBorder,
        textColor: t.whatsappBg,
        fontStack: bodyFont,
        forExport,
      });

      return wrapRow(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:separate;border-spacing:0;background-color:${escapeAttribute(
          t.panelBg,
        )};border:1px solid ${escapeAttribute(t.panelBorder)};border-radius:8px;">
          <tr>
            <td class="rg-stack" valign="middle" style="padding:18px 18px 18px 20px;vertical-align:middle;font-family:${bodyFont};">
              <div style="font-family:${headingFont};font-size:${Math.round(
                16 * scale,
              )}px;font-weight:bold;line-height:1.3;color:${escapeAttribute(
                t.whatsappBg,
              )};margin:0 0 6px 0;">${escapeHtml(c.heading)}</div>
              <p style="margin:0 0 12px 0;font-family:${bodyFont};font-size:13px;line-height:1.5;color:${escapeAttribute(
                s.textColor,
              )};">${formatParagraphs(c.prompt)}</p>
              ${
                c.phonePlaceholder.trim()
                  ? `<div style="margin:0 0 12px 0;font-family:${bodyFont};font-size:12px;color:${escapeAttribute(
                      t.mutedTextColor,
                    )};">WhatsApp: <strong>${escapeHtml(c.phonePlaceholder)}</strong></div>`
                  : ''
              }
              ${renderButton(c.ctaLabel, c.whatsappUrl, t.whatsappBg, t.whatsappText, bodyFont, 20)}
            </td>
            <td class="rg-stack" width="144" align="center" valign="middle" style="padding:16px 18px 16px 8px;vertical-align:middle;text-align:center;">
              <div style="width:112px;margin:0 auto;">${qrHtml}</div>
              ${
                c.qrLabel.trim()
                  ? `<div style="margin-top:6px;font-family:${bodyFont};font-size:11px;color:${escapeAttribute(
                      t.mutedTextColor,
                    )};text-align:center;">${escapeHtml(c.qrLabel)}</div>`
                  : ''
              }
            </td>
          </tr>
        </table>`,
      );
    }

    case 'signature': {
      const c = block.content;
      const portraitHtml = renderImageOrPlaceholder(c.portrait, {
        widthAttr: c.portrait.width || 84,
        maxWidthPx: 84,
        borderRadius: 42,
        bgColor: t.cardBg,
        borderColor: t.borderColor,
        textColor: t.primary,
        fontStack: bodyFont,
        forExport,
      });

      const brandMarkHtml = c.showBrandMark
        ? `<div style="width:96px;margin:0 0 8px auto;">${renderImageOrPlaceholder(c.brandMark, {
            widthAttr: 96,
            maxWidthPx: 96,
            borderRadius: 4,
            bgColor: t.cardBg,
            borderColor: t.borderColor,
            textColor: t.primary,
            fontStack: bodyFont,
            forExport,
          })}</div>`
        : '';

      const socialsHtml = c.socialLinks.length
        ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="right" style="margin-top:6px;">
            <tr>
              ${c.socialLinks
                .map((soc) => {
                  const href = soc.url && isSafeLinkUrl(soc.url) ? escapeAttribute(soc.url.trim()) : '#';
                  const content = soc.iconUrl
                    ? `<img src="${escapeAttribute(soc.iconUrl)}" alt="${escapeAttribute(
                        soc.alt || soc.platform,
                      )}" width="24" height="24" style="display:block;width:24px;height:24px;border:0;" />`
                    : `<span style="display:inline-block;padding:3px 7px;background-color:${escapeAttribute(
                        t.cardBg,
                      )};border:1px solid ${escapeAttribute(
                        t.borderColor,
                      )};border-radius:4px;font-family:${bodyFont};font-size:10px;color:${escapeAttribute(
                        t.primary,
                      )};">${escapeHtml(soc.platform)}</span>`;
                  return `<td style="padding-left:6px;"><a href="${href}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">${content}</a></td>`;
                })
                .join('')}
            </tr>
          </table>`
        : '';

      const contactLines = [
        c.phone ? `Tel: ${escapeHtml(c.phone)}` : '',
        c.email
          ? `Email: ${
              c.email.includes('@') && !c.email.includes('[')
                ? `<a href="mailto:${escapeAttribute(c.email)}" style="color:${escapeAttribute(
                    t.linkColor,
                  )};text-decoration:none;">${escapeHtml(c.email)}</a>`
                : escapeHtml(c.email)
            }`
          : '',
        c.website
          ? `Web: ${
              isSafeLinkUrl(c.website)
                ? `<a href="${escapeAttribute(c.website)}" target="_blank" rel="noopener noreferrer" style="color:${escapeAttribute(
                    t.linkColor,
                  )};text-decoration:none;">${escapeHtml(c.website)}</a>`
                : escapeHtml(c.website)
            }`
          : '',
        c.address ? escapeHtml(c.address) : '',
      ]
        .filter(Boolean)
        .join('<br />');

      return wrapRow(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;border-top:1px solid ${escapeAttribute(
          t.borderColor,
        )};">
          <tr>
            <td colspan="3" style="padding:14px 0 12px 0;font-family:${bodyFont};font-size:${
              s.fontSize
            }px;color:${escapeAttribute(s.textColor)};">${escapeHtml(c.signOff)}</td>
          </tr>
          <tr>
            <td class="rg-stack" width="96" valign="top" style="padding-right:14px;vertical-align:top;">
              <div style="width:84px;">${portraitHtml}</div>
            </td>
            <td class="rg-stack" valign="top" style="padding-right:12px;vertical-align:top;font-family:${bodyFont};line-height:1.45;">
              <div style="font-family:${headingFont};font-size:15px;font-weight:bold;color:${escapeAttribute(
                s.headingColor,
              )};">${escapeHtml(c.name)}</div>
              <div style="font-size:12px;font-weight:bold;color:${escapeAttribute(
                t.textColor,
              )};margin-top:2px;">${escapeHtml(c.designation)}${
                c.company ? ` &middot; ${escapeHtml(c.company)}` : ''
              }</div>
              <div style="font-size:12px;color:${escapeAttribute(
                t.mutedTextColor,
              )};margin-top:6px;">${contactLines}</div>
            </td>
            <td class="rg-stack" width="140" valign="top" align="right" style="vertical-align:top;text-align:right;">
              ${brandMarkHtml}
              ${socialsHtml}
            </td>
          </tr>
        </table>`,
      );
    }

    case 'promoBanner': {
      const c = block.content;
      const imgHtml = renderImageOrPlaceholder(c.image, {
        widthAttr: emailWidth,
        maxWidthPx: emailWidth,
        borderRadius: 0,
        bgColor: t.cardBg,
        borderColor: t.borderColor,
        textColor: t.primary,
        fontStack: bodyFont,
        forExport,
      });
      return wrapRow(
        `${imgHtml}${
          c.caption.trim()
            ? `<div style="padding:8px 20px;font-family:${bodyFont};font-size:12px;color:${escapeAttribute(
                t.mutedTextColor,
              )};text-align:center;">${escapeHtml(c.caption)}</div>`
            : ''
        }`,
        pad,
      );
    }

    case 'footer': {
      const c = block.content;
      const linksHtml = c.links.length
        ? `<div style="margin:10px 0;">
            ${c.links
              .map((l) => {
                const href = l.url && isSafeLinkUrl(l.url) ? escapeAttribute(l.url.trim()) : '#';
                return `<a href="${href}" target="_blank" rel="noopener noreferrer" style="color:${escapeAttribute(
                  t.linkColor,
                )};text-decoration:underline;font-size:12px;margin:0 8px;">${escapeHtml(l.label)}</a>`;
              })
              .join('')}
          </div>`
        : '';

      const unsubHref =
        c.unsubscribeUrl && isSafeLinkUrl(c.unsubscribeUrl)
          ? escapeAttribute(c.unsubscribeUrl.trim())
          : '#';

      return wrapRow(
        `<div style="font-family:${headingFont};font-size:13px;font-weight:bold;color:${escapeAttribute(
          t.primary,
        )};margin-bottom:4px;">${escapeHtml(c.companyName)}</div>
        ${
          c.addressLine.trim()
            ? `<div style="font-size:12px;color:${escapeAttribute(
                s.textColor,
              )};margin-bottom:2px;">${escapeHtml(c.addressLine)}</div>`
            : ''
        }
        ${
          c.contactLine.trim()
            ? `<div style="font-size:12px;color:${escapeAttribute(
                s.textColor,
              )};margin-bottom:4px;">${escapeHtml(c.contactLine)}</div>`
            : ''
        }
        ${linksHtml}
        ${
          c.disclaimer.trim()
            ? `<p style="margin:10px auto 8px auto;max-width:500px;font-size:11px;line-height:1.5;color:${escapeAttribute(
                t.mutedTextColor,
              )};">${escapeHtml(c.disclaimer)}</p>`
            : ''
        }
        ${
          c.unsubscribeLabel.trim()
            ? `<div style="font-size:11px;color:${escapeAttribute(
                t.mutedTextColor,
              )};"><a href="${unsubHref}" target="_blank" rel="noopener noreferrer" style="color:${escapeAttribute(
                t.mutedTextColor,
              )};text-decoration:underline;">${escapeHtml(c.unsubscribeLabel)}</a></div>`
            : ''
        }`,
      );
    }

    case 'heading': {
      const c = block.content;
      const tag = `h${c.level}`;
      const size = Math.round((c.level === 1 ? 24 : c.level === 2 ? 19 : 15) * scale);
      return wrapRow(
        `<${tag} style="margin:0;font-family:${headingFont};font-size:${size}px;font-weight:bold;line-height:1.3;color:${escapeAttribute(
          s.headingColor,
        )};">${escapeHtml(c.text)}</${tag}>`,
      );
    }

    case 'text':
      return wrapRow(
        `<p style="margin:0;font-family:${bodyFont};font-size:${s.fontSize}px;line-height:${
          s.lineHeight
        };color:${escapeAttribute(s.textColor)};">${formatParagraphs(block.content.text)}</p>`,
      );

    case 'image':
      return wrapRow(
        `${renderImageOrPlaceholder(block.content.image, {
          widthAttr: block.content.image.width || emailWidth - 56,
          maxWidthPx: emailWidth - 56,
          borderRadius: s.borderRadius,
          bgColor: t.cardBg,
          borderColor: t.borderColor,
          textColor: t.mutedTextColor,
          fontStack: bodyFont,
          forExport,
        })}
        ${
          block.content.caption.trim()
            ? `<div style="margin-top:6px;font-size:12px;color:${escapeAttribute(
                t.mutedTextColor,
              )};text-align:center;">${escapeHtml(block.content.caption)}</div>`
            : ''
        }`,
      );

    case 'divider':
      return wrapRow(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
          <tr>
            <td style="border-top:${block.content.thickness}px ${block.content.style} ${escapeAttribute(
              s.borderColor,
            )};font-size:0;line-height:0;height:1px;">&nbsp;</td>
          </tr>
        </table>`,
      );

    case 'spacer':
      return `<tr><td height="${block.content.height}" style="height:${block.content.height}px;font-size:0;line-height:0;">&nbsp;</td></tr>`;

    case 'list': {
      const c = block.content;
      const listTag = c.ordered ? 'ol' : 'ul';
      const itemsHtml = c.items
        .map(
          (i) =>
            `<li style="margin:0 0 6px 0;font-family:${bodyFont};font-size:${s.fontSize}px;line-height:${
              s.lineHeight
            };color:${escapeAttribute(s.textColor)};">${escapeHtml(i.text)}</li>`,
        )
        .join('');
      return wrapRow(
        `${
          c.heading.trim()
            ? `<h3 style="margin:0 0 8px 0;font-family:${headingFont};font-size:${Math.round(
                16 * scale,
              )}px;color:${escapeAttribute(s.headingColor)};">${escapeHtml(c.heading)}</h3>`
            : ''
        }<${listTag} style="margin:0;padding-left:20px;">${itemsHtml}</${listTag}>`,
      );
    }

    case 'qr': {
      const c = block.content;
      const qrHtml = renderImageOrPlaceholder(c.qrImage, {
        widthAttr: c.qrImage.width || 120,
        maxWidthPx: 140,
        borderRadius: 6,
        bgColor: '#FFFFFF',
        borderColor: t.borderColor,
        textColor: t.primary,
        fontStack: bodyFont,
        forExport,
      });
      return wrapRow(
        `<div style="text-align:center;">
          ${
            c.heading.trim()
              ? `<div style="font-family:${headingFont};font-size:14px;font-weight:bold;color:${escapeAttribute(
                  s.headingColor,
                )};margin-bottom:8px;">${escapeHtml(c.heading)}</div>`
              : ''
          }
          <div style="width:${c.qrImage.width || 120}px;margin:0 auto;">${qrHtml}</div>
          ${
            c.caption.trim()
              ? `<div style="margin-top:6px;font-size:12px;color:${escapeAttribute(
                  t.mutedTextColor,
                )};">${escapeHtml(c.caption)}</div>`
              : ''
          }
        </div>`,
      );
    }

    case 'columns': {
      const c = block.content;
      const pct = Math.floor(100 / Math.max(c.columns.length, 1));
      const tds = c.columns
        .map(
          (col, idx) => `
          <td class="rg-card-cell" width="${pct}%" valign="top" style="padding:0 ${
            idx === c.columns.length - 1 ? 0 : 8
          }px 0 ${idx === 0 ? 0 : 8}px;vertical-align:top;font-family:${bodyFont};">
            <div style="font-family:${headingFont};font-size:14px;font-weight:bold;color:${escapeAttribute(
              s.headingColor,
            )};margin-bottom:6px;">${escapeHtml(col.heading)}</div>
            <div style="font-size:${s.fontSize}px;line-height:${
              s.lineHeight
            };color:${escapeAttribute(s.textColor)};">${formatParagraphs(col.body)}</div>
          </td>`,
        )
        .join('');
      return wrapRow(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;"><tr>${tds}</tr></table>`,
      );
    }
  }
}
