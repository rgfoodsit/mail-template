import { EmailTemplate } from '../schema/types';
import { escapeHtml } from '../schema/validators';
import { getBodyFontStack, resolveTheme } from '../themes/themeEngine';
import { renderBlockHtml } from './renderBlockHtml';

export interface RenderEmailOptions {
  forExport?: boolean;
}

/**
 * Generates a standalone, email-client-compatible HTML document using nested tables
 * and inline CSS. Avoids JavaScript, external stylesheets, CSS grid, and flexbox.
 */
export function renderEmailHtml(
  template: EmailTemplate,
  options: RenderEmailOptions = {},
): string {
  const forExport = options.forExport ?? true;
  const theme = resolveTheme(template);
  const t = theme.tokens;
  const { emailWidth, outerPaddingX, outerPaddingY, contentRadius, preheaderText, pageTitle } =
    template.canvasSettings;
  const bodyFont = getBodyFontStack(theme);

  const orderedBlocks = [...template.blocks].sort((a, b) => a.order - b.order);
  const rowsHtml = orderedBlocks
    .filter((block) => !block.hidden)
    .map((block) => renderBlockHtml(block, theme, emailWidth, forExport))
    .join('\n');

  const preheaderHtml = preheaderText.trim()
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;font-size:1px;line-height:1px;color:${t.canvasBg};">${escapeHtml(
        preheaderText,
      )}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`
    : '';

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="format-detection" content="telephone=no, date=no, address=no, email=no" />
  <title>${escapeHtml(pageTitle || template.name)}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: ${t.canvasBg}; }
    .rg-hide-desktop { display: none !important; max-height: 0 !important; overflow: hidden !important; }
    @media only screen and (max-width: 620px) {
      .rg-container { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
      .rg-outer-pad { padding: 8px 6px !important; }
      .rg-stack { display: block !important; width: 100% !important; box-sizing: border-box !important; text-align: left !important; padding-left: 16px !important; padding-right: 16px !important; }
      .rg-card-cell { display: block !important; width: 100% !important; padding: 0 0 10px 0 !important; box-sizing: border-box !important; }
      .rg-hide-mobile { display: none !important; max-height: 0 !important; overflow: hidden !important; }
      .rg-hide-desktop { display: table-row !important; max-height: none !important; overflow: visible !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${t.canvasBg};font-family:${bodyFont};">
  ${preheaderHtml}
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="${t.canvasBg}" style="background-color:${t.canvasBg};border-collapse:collapse;">
    <tr>
      <td class="rg-outer-pad" align="center" valign="top" style="padding:${outerPaddingY}px ${outerPaddingX}px;">
        <!--[if (gte mso 9)|(IE)]>
        <table align="center" border="0" cellspacing="0" cellpadding="0" width="${emailWidth}">
        <tr>
        <td align="center" valign="top" width="${emailWidth}">
        <![endif]-->
        <table role="presentation" class="rg-container" cellpadding="0" cellspacing="0" border="0" width="${emailWidth}" bgcolor="${t.contentBg}" style="width:100%;max-width:${emailWidth}px;background-color:${t.contentBg};border-collapse:collapse;border:1px solid ${t.borderColor};border-radius:${contentRadius}px;overflow:hidden;">
          ${rowsHtml}
        </table>
        <!--[if (gte mso 9)|(IE)]>
        </td>
        </tr>
        </table>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;
}
