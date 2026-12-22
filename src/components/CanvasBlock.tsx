import React, { useEffect, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  AlertTriangle,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  ImagePlus,
  Lock,
  Trash2,
  Unlock,
} from 'lucide-react';
import { AssetTag, EmailBlock, ImageField, PreviewDevice, ThemeDefinition } from '../schema/types';
import { detectViewerPageUrl } from '../schema/validators';
import { getBodyFontStack, getHeadingFontStack, resolveBlockStyle } from '../themes/themeEngine';
import { InlineText } from './InlineText';

const SafeCanvasImage: React.FC<{
  img: ImageField;
  height?: number;
  borderRadius?: number;
  maxWidth?: number;
  preserveAspect?: boolean;
  onReplace: () => void;
}> = ({ img, height, borderRadius = 0, maxWidth, preserveAspect, onReplace }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [img.url]);

  const viewerIssue = detectViewerPageUrl(img.url);

  if (failed || viewerIssue) {
    return (
      <div
        className="img-placeholder-box"
        style={{
          minHeight: Math.min(Math.max(height ?? 110, 76), 170),
          maxWidth: maxWidth ?? '100%',
          width: '100%',
          borderRadius,
          backgroundColor: '#fef2f2',
          borderColor: '#f3c4c4',
          color: '#b91c1c',
          padding: 12,
        }}
        onClick={(e) => {
          e.stopPropagation();
          onReplace();
        }}
      >
        <AlertTriangle size={16} />
        <strong style={{ fontSize: 11 }}>Image could not load</strong>
        <span style={{ fontSize: 10, maxWidth: 440, wordBreak: 'break-all' }}>
          {viewerIssue || `Failed to fetch: ${img.url}`}
        </span>
        <span style={{ fontSize: 10, textDecoration: 'underline', marginTop: 2 }}>
          Click to replace with a working direct HTTPS URL
        </span>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        maxWidth: maxWidth ?? '100%',
        width: '100%',
        borderRadius,
        overflow: 'hidden',
        cursor: 'pointer',
      }}
      title="Click to replace image"
      onClick={(e) => {
        e.stopPropagation();
        onReplace();
      }}
    >
      <img
        src={img.url}
        alt={img.alt || img.placeholderLabel}
        onError={() => setFailed(true)}
        style={{
          display: 'block',
          width: '100%',
          height: preserveAspect ? 'auto' : height ? height : 'auto',
          objectFit: img.fit,
          borderRadius,
        }}
      />
    </div>
  );
};

export interface ImagePickerRequest {
  blockId: string;
  slotKey: string;
  tag: AssetTag;
  current: ImageField;
}

interface CanvasBlockProps {
  block: EmailBlock;
  theme: ThemeDefinition;
  device: PreviewDevice;
  emailWidth: number;
  selected: boolean;
  onSelect: () => void;
  onUpdate: (next: EmailBlock) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleHide: () => void;
  onToggleLock: () => void;
  onOpenAssetPicker: (req: ImagePickerRequest) => void;
}

export const CanvasBlock: React.FC<CanvasBlockProps> = ({
  block,
  theme,
  device,
  selected,
  onSelect,
  onUpdate,
  onDuplicate,
  onDelete,
  onToggleHide,
  onToggleLock,
  onOpenAssetPicker,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: block.id,
    disabled: block.locked,
  });

  const sortableStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : block.hidden ? 0.42 : 1,
  };

  const s = resolveBlockStyle(block, theme);
  const t = theme.tokens;
  const headingFont = getHeadingFontStack(theme);
  const bodyFont = getBodyFontStack(theme);
  const scale = theme.typography.headingScale;
  const isMobile = device === 'mobile';

  const padStyle: React.CSSProperties = {
    backgroundColor: s.backgroundColor,
    paddingTop: s.paddingTop,
    paddingRight: isMobile && s.paddingRight > 16 ? 16 : s.paddingRight,
    paddingBottom: s.paddingBottom,
    paddingLeft: isMobile && s.paddingLeft > 16 ? 16 : s.paddingLeft,
    border: s.borderWidth > 0 ? `${s.borderWidth}px solid ${s.borderColor}` : undefined,
    borderRadius: s.borderRadius || undefined,
    color: s.textColor,
    fontFamily: bodyFont,
    fontSize: s.fontSize,
    lineHeight: s.lineHeight,
    textAlign: s.align,
  };

  const renderImgSlot = (
    img: ImageField,
    slotKey: string,
    tag: AssetTag,
    opts?: { height?: number; borderRadius?: number; maxWidth?: number; bg?: string; preserveAspect?: boolean },
  ) => {
    const r = opts?.borderRadius ?? 0;
    const h = opts?.height ?? Math.min(Math.max(img.height, 44), 180);
    if (img.url) {
      return (
        <SafeCanvasImage
          img={img}
          height={opts?.height}
          borderRadius={r}
          maxWidth={opts?.maxWidth}
          preserveAspect={opts?.preserveAspect}
          onReplace={() => {
            onSelect();
            onOpenAssetPicker({ blockId: block.id, slotKey, tag, current: img });
          }}
        />
      );
    }

    return (
      <div
        className="img-placeholder-box"
        style={{
          minHeight: h,
          maxWidth: opts?.maxWidth ?? '100%',
          width: '100%',
          borderRadius: r,
          backgroundColor: opts?.bg ?? t.cardBg,
          borderColor: t.borderColor,
          color: t.mutedTextColor,
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
          onOpenAssetPicker({ blockId: block.id, slotKey, tag, current: img });
        }}
      >
        <ImagePlus size={16} />
        <span>{img.placeholderLabel}</span>
      </div>
    );
  };

  const renderInner = () => {
    switch (block.type) {
      case 'brandHeader': {
        const c = block.content;
        const stripPrimary = c.accentPrimaryColor ?? t.primary;
        const stripSecondary = c.accentSecondaryColor ?? t.accent;
        return (
          <div style={{ backgroundColor: s.backgroundColor }}>
            {c.accentStripEnabled && (
              <div>
                <div style={{ display: 'flex', height: 6 }}>
                  <div style={{ width: '60%', backgroundColor: stripPrimary }} />
                  <div style={{ width: '25%', backgroundColor: stripSecondary }} />
                  <div style={{ width: '15%', backgroundColor: t.secondary }} />
                </div>
                {c.stripText.trim() && (
                  <div
                    style={{
                      backgroundColor: stripPrimary,
                      color: '#fff',
                      textAlign: 'center',
                      fontSize: 11,
                      letterSpacing: '0.6px',
                      textTransform: 'uppercase',
                      padding: '5px 16px',
                    }}
                  >
                    <InlineText
                      value={c.stripText}
                      onChange={(stripText) =>
                        onUpdate({ ...block, content: { ...c, stripText } })
                      }
                    />
                  </div>
                )}
              </div>
            )}
            {c.showLogo ? (
              <div
                style={{
                  display: isMobile ? 'block' : 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: isMobile ? '12px 16px' : '12px 16px 12px 20px',
                  borderBottom: `1px solid ${t.borderColor}`,
                }}
              >
                <div
                  style={{
                    width: isMobile ? '100%' : `${c.logoWidthPercent}%`,
                    flexShrink: 0,
                    marginBottom: isMobile ? 10 : 0,
                  }}
                >
                  {renderImgSlot(c.logo, 'logo', 'logo', { height: 78, borderRadius: 4 })}
                  {c.showTagline && (
                    <InlineText
                      tag="div"
                      value={c.tagline}
                      onChange={(tagline) => onUpdate({ ...block, content: { ...c, tagline } })}
                      style={{ fontSize: 11, color: t.mutedTextColor, marginTop: 6 }}
                    />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {renderImgSlot(c.banner, 'banner', 'banner', { height: 96, borderRadius: 4 })}
                </div>
              </div>
            ) : (
              <div
                style={{
                  borderBottom: `1px solid ${t.borderColor}`,
                }}
              >
                {renderImgSlot(
                  !c.showLogo && c.banner.placeholderLabel === 'Top Header Product Banner Artwork (Right)'
                    ? { ...c.banner, placeholderLabel: 'Hero Banner Artwork (Upload or paste HTTPS URL)' }
                    : c.banner,
                  'banner',
                  'banner',
                  { height: 156, borderRadius: 0, preserveAspect: true },
                )}
                {c.showTagline && (
                  <div style={{ padding: '8px 20px', textAlign: 'center' }}>
                    <InlineText
                      tag="div"
                      value={c.tagline}
                      onChange={(tagline) => onUpdate({ ...block, content: { ...c, tagline } })}
                      style={{ fontSize: 12, color: t.mutedTextColor }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        );
      }

      case 'intro': {
        const c = block.content;
        return (
          <div style={padStyle}>
            <InlineText
              tag="div"
              value={c.eyebrow}
              onChange={(eyebrow) => onUpdate({ ...block, content: { ...c, eyebrow } })}
              style={{
                fontSize: 11,
                fontWeight: 'bold',
                letterSpacing: '0.8px',
                textTransform: 'uppercase',
                color: t.accent,
                marginBottom: 8,
              }}
              placeholder="Optional eyebrow..."
            />
            <InlineText
              tag="h1"
              value={c.heading}
              onChange={(heading) => onUpdate({ ...block, content: { ...c, heading } })}
              style={{
                margin: '0 0 14px 0',
                fontFamily: headingFont,
                fontSize: Math.round(24 * scale),
                fontWeight: 'bold',
                lineHeight: 1.25,
                color: s.headingColor,
              }}
            />
            <InlineText
              tag="p"
              value={c.greeting}
              onChange={(greeting) => onUpdate({ ...block, content: { ...c, greeting } })}
              style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}
            />
            <InlineText
              tag="p"
              multiline
              value={c.body}
              onChange={(body) => onUpdate({ ...block, content: { ...c, body } })}
              style={{ margin: 0 }}
            />
          </div>
        );
      }

      case 'paragraphs': {
        const c = block.content;
        return (
          <div style={padStyle}>
            {c.items.map((p, idx) => (
              <InlineText
                key={p.id}
                tag="p"
                multiline
                value={p.text}
                onChange={(text) => {
                  const items = c.items.map((it) => (it.id === p.id ? { ...it, text } : it));
                  onUpdate({ ...block, content: { items } });
                }}
                style={{ margin: idx === c.items.length - 1 ? 0 : '0 0 12px 0' }}
              />
            ))}
          </div>
        );
      }

      case 'featureCards': {
        const c = block.content;
        return (
          <div style={padStyle}>
            {c.heading && (
              <InlineText
                tag="h2"
                value={c.heading}
                onChange={(heading) => onUpdate({ ...block, content: { ...c, heading } })}
                style={{
                  margin: '0 0 12px 0',
                  fontFamily: headingFont,
                  fontSize: Math.round(18 * scale),
                  color: s.headingColor,
                }}
              />
            )}
            <div
              style={{
                display: isMobile ? 'block' : 'grid',
                gridTemplateColumns: `repeat(${Math.min(Math.max(c.cards.length, 1), 3)}, 1fr)`,
                gap: 10,
              }}
            >
              {c.cards.map((card) => (
                <div
                  key={card.id}
                  style={{
                    backgroundColor: t.cardBg,
                    border: `1px solid ${t.borderColor}`,
                    borderTop: `3px solid ${t.primary}`,
                    borderRadius: 6,
                    padding: '14px 12px',
                    textAlign: 'left',
                    marginBottom: isMobile ? 10 : 0,
                  }}
                >
                  {card.iconUrl && (
                    <img
                      src={card.iconUrl}
                      alt={card.iconAlt || card.title}
                      style={{ width: 28, height: 28, display: 'block', marginBottom: 8 }}
                    />
                  )}
                  <InlineText
                    tag="div"
                    value={card.title}
                    onChange={(title) => {
                      const cards = c.cards.map((it) => (it.id === card.id ? { ...it, title } : it));
                      onUpdate({ ...block, content: { ...c, cards } });
                    }}
                    style={{
                      fontFamily: headingFont,
                      fontSize: Math.round(13 * scale),
                      fontWeight: 'bold',
                      color: s.headingColor,
                      marginBottom: 6,
                    }}
                  />
                  <InlineText
                    tag="div"
                    multiline
                    value={card.description}
                    onChange={(description) => {
                      const cards = c.cards.map((it) =>
                        it.id === card.id ? { ...it, description } : it,
                      );
                      onUpdate({ ...block, content: { ...c, cards } });
                    }}
                    style={{ fontSize: 12, lineHeight: 1.5, color: t.mutedTextColor }}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'productList': {
        const c = block.content;
        return (
          <div style={padStyle}>
            <InlineText
              tag="h2"
              value={c.heading}
              onChange={(heading) => onUpdate({ ...block, content: { ...c, heading } })}
              style={{
                margin: '0 0 8px 0',
                fontFamily: headingFont,
                fontSize: Math.round(18 * scale),
                color: s.headingColor,
              }}
            />
            {c.introText && (
              <InlineText
                tag="p"
                multiline
                value={c.introText}
                onChange={(introText) => onUpdate({ ...block, content: { ...c, introText } })}
                style={{ margin: '0 0 10px 0', fontSize: 13, color: t.mutedTextColor }}
              />
            )}
            <div style={{ marginBottom: 16 }}>
              {c.items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    padding: '8px 0',
                    borderBottom: `1px solid ${t.borderColor}`,
                  }}
                >
                  <span style={{ color: t.accent, fontWeight: 'bold', fontSize: 16, lineHeight: 1.2 }}>
                    •
                  </span>
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.imageAlt || item.title}
                      style={{
                        width: 40,
                        height: 40,
                        objectFit: 'cover',
                        borderRadius: 4,
                        border: `1px solid ${t.borderColor}`,
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <div style={{ flex: 1 }}>
                    <InlineText
                      value={item.title}
                      onChange={(title) => {
                        const items = c.items.map((it) =>
                          it.id === item.id ? { ...it, title } : it,
                        );
                        onUpdate({ ...block, content: { ...c, items } });
                      }}
                      style={{ fontWeight: 'bold', color: s.headingColor }}
                    />
                    {' — '}
                    <InlineText
                      value={item.description}
                      onChange={(description) => {
                        const items = c.items.map((it) =>
                          it.id === item.id ? { ...it, description } : it,
                        );
                        onUpdate({ ...block, content: { ...c, items } });
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            {c.showCta && (
              <span
                style={{
                  display: 'inline-block',
                  padding: '12px 24px',
                  borderRadius: 6,
                  backgroundColor: s.buttonBackground,
                  color: s.buttonTextColor,
                  fontWeight: 'bold',
                  fontSize: 14,
                }}
              >
                <InlineText
                  value={c.ctaLabel}
                  onChange={(ctaLabel) => onUpdate({ ...block, content: { ...c, ctaLabel } })}
                  style={{ color: s.buttonTextColor }}
                />
              </span>
            )}
          </div>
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
        return (
          <div style={padStyle}>
            <span
              style={{
                display: 'inline-block',
                padding: '12px 24px',
                borderRadius: s.borderRadius || 6,
                backgroundColor: bg,
                color: fg,
                fontWeight: 'bold',
              }}
            >
              <InlineText
                value={c.label}
                onChange={(label) => onUpdate({ ...block, content: { ...c, label } })}
                style={{ color: fg }}
              />
            </span>
            {c.helperText && (
              <InlineText
                tag="p"
                value={c.helperText}
                onChange={(helperText) => onUpdate({ ...block, content: { ...c, helperText } })}
                style={{ margin: '8px 0 0 0', fontSize: 12, color: t.mutedTextColor }}
              />
            )}
          </div>
        );
      }

      case 'whatsappPanel': {
        const c = block.content;
        return (
          <div style={padStyle}>
            <div
              style={{
                backgroundColor: t.panelBg,
                border: `1px solid ${t.panelBorder}`,
                borderRadius: 8,
                padding: '16px 18px',
                display: isMobile ? 'block' : 'flex',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <div style={{ flex: 1, marginBottom: isMobile ? 14 : 0 }}>
                <InlineText
                  tag="div"
                  value={c.heading}
                  onChange={(heading) => onUpdate({ ...block, content: { ...c, heading } })}
                  style={{
                    fontFamily: headingFont,
                    fontSize: Math.round(16 * scale),
                    fontWeight: 'bold',
                    color: t.whatsappBg,
                    marginBottom: 6,
                  }}
                />
                <InlineText
                  tag="p"
                  multiline
                  value={c.prompt}
                  onChange={(prompt) => onUpdate({ ...block, content: { ...c, prompt } })}
                  style={{ margin: '0 0 10px 0', fontSize: 13 }}
                />
                <div style={{ fontSize: 12, color: t.mutedTextColor, marginBottom: 12 }}>
                  WhatsApp:{' '}
                  <InlineText
                    value={c.phonePlaceholder}
                    onChange={(phonePlaceholder) =>
                      onUpdate({ ...block, content: { ...c, phonePlaceholder } })
                    }
                    style={{ fontWeight: 'bold' }}
                  />
                </div>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '10px 20px',
                    borderRadius: 20,
                    backgroundColor: t.whatsappBg,
                    color: t.whatsappText,
                    fontWeight: 'bold',
                    fontSize: 13,
                  }}
                >
                  <InlineText
                    value={c.ctaLabel}
                    onChange={(ctaLabel) => onUpdate({ ...block, content: { ...c, ctaLabel } })}
                    style={{ color: t.whatsappText }}
                  />
                </span>
              </div>
              <div style={{ width: isMobile ? '100%' : 116, textAlign: 'center', flexShrink: 0 }}>
                <div style={{ width: 112, margin: '0 auto' }}>
                  {renderImgSlot(c.qrImage, 'qrImage', 'qr', {
                    height: 112,
                    borderRadius: 6,
                    bg: '#FFFFFF',
                  })}
                </div>
                <InlineText
                  tag="div"
                  value={c.qrLabel}
                  onChange={(qrLabel) => onUpdate({ ...block, content: { ...c, qrLabel } })}
                  style={{ fontSize: 11, color: t.mutedTextColor, marginTop: 6 }}
                />
              </div>
            </div>
          </div>
        );
      }

      case 'signature': {
        const c = block.content;
        return (
          <div style={padStyle}>
            <div style={{ borderTop: `1px solid ${t.borderColor}`, paddingTop: 14 }}>
              <InlineText
                tag="div"
                value={c.signOff}
                onChange={(signOff) => onUpdate({ ...block, content: { ...c, signOff } })}
                style={{ marginBottom: 12 }}
              />
              <div
                style={{
                  display: isMobile ? 'block' : 'flex',
                  alignItems: 'flex-start',
                  gap: 14,
                }}
              >
                <div style={{ width: 84, flexShrink: 0, marginBottom: isMobile ? 10 : 0 }}>
                  {renderImgSlot(c.portrait, 'portrait', 'portrait', {
                    height: 84,
                    borderRadius: 42,
                    maxWidth: 84,
                  })}
                </div>
                <div style={{ flex: 1, minWidth: 0, lineHeight: 1.45 }}>
                  <InlineText
                    tag="div"
                    value={c.name}
                    onChange={(name) => onUpdate({ ...block, content: { ...c, name } })}
                    style={{
                      fontFamily: headingFont,
                      fontSize: 15,
                      fontWeight: 'bold',
                      color: s.headingColor,
                    }}
                  />
                  <div style={{ fontSize: 12, fontWeight: 'bold', marginTop: 2 }}>
                    <InlineText
                      value={c.designation}
                      onChange={(designation) =>
                        onUpdate({ ...block, content: { ...c, designation } })
                      }
                    />
                    {' · '}
                    <InlineText
                      value={c.company}
                      onChange={(company) => onUpdate({ ...block, content: { ...c, company } })}
                    />
                  </div>
                  <div style={{ fontSize: 12, color: t.mutedTextColor, marginTop: 6 }}>
                    <div>
                      Tel:{' '}
                      <InlineText
                        value={c.phone}
                        onChange={(phone) => onUpdate({ ...block, content: { ...c, phone } })}
                      />
                    </div>
                    <div>
                      Email:{' '}
                      <InlineText
                        value={c.email}
                        onChange={(email) => onUpdate({ ...block, content: { ...c, email } })}
                      />
                    </div>
                    <div>
                      Web:{' '}
                      <InlineText
                        value={c.website}
                        onChange={(website) => onUpdate({ ...block, content: { ...c, website } })}
                      />
                    </div>
                    <div>
                      <InlineText
                        value={c.address}
                        onChange={(address) => onUpdate({ ...block, content: { ...c, address } })}
                      />
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    width: isMobile ? '100%' : 128,
                    flexShrink: 0,
                    textAlign: isMobile ? 'left' : 'right',
                    marginTop: isMobile ? 12 : 0,
                  }}
                >
                  {c.showBrandMark && (
                    <div style={{ width: 96, marginLeft: isMobile ? 0 : 'auto', marginBottom: 8 }}>
                      {renderImgSlot(c.brandMark, 'brandMark', 'logo', {
                        height: 44,
                        borderRadius: 4,
                        maxWidth: 96,
                      })}
                    </div>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      gap: 5,
                      justifyContent: isMobile ? 'flex-start' : 'flex-end',
                      flexWrap: 'wrap',
                    }}
                  >
                    {c.socialLinks.map((soc) => (
                      <span
                        key={soc.id}
                        style={{
                          padding: '3px 7px',
                          backgroundColor: t.cardBg,
                          border: `1px solid ${t.borderColor}`,
                          borderRadius: 4,
                          fontSize: 10,
                          color: t.primary,
                        }}
                      >
                        {soc.iconUrl ? (
                          <img
                            src={soc.iconUrl}
                            alt={soc.alt || soc.platform}
                            style={{ width: 18, height: 18, display: 'block' }}
                          />
                        ) : (
                          soc.platform
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      }

      case 'promoBanner': {
        const c = block.content;
        return (
          <div style={padStyle}>
            {renderImgSlot(c.image, 'image', 'banner', { height: 150, borderRadius: 0 })}
            {c.caption && (
              <InlineText
                tag="div"
                value={c.caption}
                onChange={(caption) => onUpdate({ ...block, content: { ...c, caption } })}
                style={{ padding: '8px 20px', fontSize: 12, color: t.mutedTextColor, textAlign: 'center' }}
              />
            )}
          </div>
        );
      }

      case 'footer': {
        const c = block.content;
        return (
          <div style={padStyle}>
            <InlineText
              tag="div"
              value={c.companyName}
              onChange={(companyName) => onUpdate({ ...block, content: { ...c, companyName } })}
              style={{ fontWeight: 'bold', fontSize: 13, color: t.primary, marginBottom: 4 }}
            />
            <InlineText
              tag="div"
              value={c.addressLine}
              onChange={(addressLine) => onUpdate({ ...block, content: { ...c, addressLine } })}
              style={{ fontSize: 12, marginBottom: 2 }}
            />
            <InlineText
              tag="div"
              value={c.contactLine}
              onChange={(contactLine) => onUpdate({ ...block, content: { ...c, contactLine } })}
              style={{ fontSize: 12, marginBottom: 8 }}
            />
            {c.links.length > 0 && (
              <div style={{ margin: '8px 0', display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                {c.links.map((l) => (
                  <span
                    key={l.id}
                    style={{ fontSize: 12, color: t.linkColor, textDecoration: 'underline' }}
                  >
                    {l.label}
                  </span>
                ))}
              </div>
            )}
            <InlineText
              tag="p"
              multiline
              value={c.disclaimer}
              onChange={(disclaimer) => onUpdate({ ...block, content: { ...c, disclaimer } })}
              style={{
                fontSize: 11,
                color: t.mutedTextColor,
                maxWidth: 500,
                margin: '10px auto 8px',
              }}
            />
            <div style={{ fontSize: 11, color: t.mutedTextColor, textDecoration: 'underline' }}>
              <InlineText
                value={c.unsubscribeLabel}
                onChange={(unsubscribeLabel) =>
                  onUpdate({ ...block, content: { ...c, unsubscribeLabel } })
                }
              />
            </div>
          </div>
        );
      }

      case 'heading': {
        const c = block.content;
        const size = Math.round((c.level === 1 ? 24 : c.level === 2 ? 19 : 15) * scale);
        return (
          <div style={padStyle}>
            <InlineText
              tag={`h${c.level}` as 'h1' | 'h2' | 'h3'}
              value={c.text}
              onChange={(text) => onUpdate({ ...block, content: { ...c, text } })}
              style={{ margin: 0, fontFamily: headingFont, fontSize: size, color: s.headingColor }}
            />
          </div>
        );
      }

      case 'text':
        return (
          <div style={padStyle}>
            <InlineText
              tag="p"
              multiline
              value={block.content.text}
              onChange={(text) => onUpdate({ ...block, content: { text } })}
              style={{ margin: 0 }}
            />
          </div>
        );

      case 'image':
        return (
          <div style={padStyle}>
            {renderImgSlot(block.content.image, 'image', 'product', {
              height: 160,
              borderRadius: s.borderRadius,
            })}
            {block.content.caption && (
              <InlineText
                tag="div"
                value={block.content.caption}
                onChange={(caption) =>
                  onUpdate({ ...block, content: { ...block.content, caption } })
                }
                style={{ fontSize: 12, color: t.mutedTextColor, textAlign: 'center', marginTop: 6 }}
              />
            )}
          </div>
        );

      case 'divider':
        return (
          <div style={padStyle}>
            <hr
              style={{
                border: 0,
                borderTop: `${block.content.thickness}px ${block.content.style} ${s.borderColor}`,
                margin: 0,
              }}
            />
          </div>
        );

      case 'spacer':
        return (
          <div
            style={{
              height: block.content.height,
              backgroundColor: s.backgroundColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10,
              color: '#a399ad',
            }}
          >
            {selected ? `Spacer (${block.content.height}px)` : ''}
          </div>
        );

      case 'list': {
        const c = block.content;
        const Tag = c.ordered ? 'ol' : 'ul';
        return (
          <div style={padStyle}>
            {c.heading && (
              <InlineText
                tag="h3"
                value={c.heading}
                onChange={(heading) => onUpdate({ ...block, content: { ...c, heading } })}
                style={{ margin: '0 0 8px 0', fontFamily: headingFont, color: s.headingColor }}
              />
            )}
            <Tag style={{ margin: 0, paddingLeft: 20 }}>
              {c.items.map((item) => (
                <li key={item.id} style={{ marginBottom: 6 }}>
                  <InlineText
                    value={item.text}
                    onChange={(text) => {
                      const items = c.items.map((it) => (it.id === item.id ? { ...it, text } : it));
                      onUpdate({ ...block, content: { ...c, items } });
                    }}
                  />
                </li>
              ))}
            </Tag>
          </div>
        );
      }

      case 'qr': {
        const c = block.content;
        return (
          <div style={{ ...padStyle, textAlign: 'center' }}>
            {c.heading && (
              <InlineText
                tag="div"
                value={c.heading}
                onChange={(heading) => onUpdate({ ...block, content: { ...c, heading } })}
                style={{ fontWeight: 'bold', color: s.headingColor, marginBottom: 8 }}
              />
            )}
            <div style={{ width: c.qrImage.width || 120, margin: '0 auto' }}>
              {renderImgSlot(c.qrImage, 'qrImage', 'qr', {
                height: c.qrImage.height || 120,
                borderRadius: 6,
                bg: '#FFFFFF',
              })}
            </div>
            {c.caption && (
              <InlineText
                tag="div"
                value={c.caption}
                onChange={(caption) => onUpdate({ ...block, content: { ...c, caption } })}
                style={{ fontSize: 12, color: t.mutedTextColor, marginTop: 6 }}
              />
            )}
          </div>
        );
      }

      case 'columns': {
        const c = block.content;
        return (
          <div style={padStyle}>
            <div
              style={{
                display: isMobile ? 'block' : 'grid',
                gridTemplateColumns: `repeat(${Math.max(c.columns.length, 1)}, 1fr)`,
                gap: 14,
              }}
            >
              {c.columns.map((col) => (
                <div key={col.id} style={{ marginBottom: isMobile ? 12 : 0 }}>
                  <InlineText
                    tag="div"
                    value={col.heading}
                    onChange={(heading) => {
                      const columns = c.columns.map((it) =>
                        it.id === col.id ? { ...it, heading } : it,
                      );
                      onUpdate({ ...block, content: { columns } });
                    }}
                    style={{
                      fontFamily: headingFont,
                      fontWeight: 'bold',
                      color: s.headingColor,
                      marginBottom: 4,
                    }}
                  />
                  <InlineText
                    tag="div"
                    multiline
                    value={col.body}
                    onChange={(body) => {
                      const columns = c.columns.map((it) =>
                        it.id === col.id ? { ...it, body } : it,
                      );
                      onUpdate({ ...block, content: { columns } });
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={sortableStyle}
      className={`canvas-block${selected ? ' selected' : ''}${block.hidden ? ' hidden-preview' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <div className="block-chip-bar" onClick={(e) => e.stopPropagation()}>
        {!block.locked && (
          <button
            type="button"
            className="chip-btn"
            title="Drag to reorder"
            {...attributes}
            {...listeners}
          >
            <GripVertical size={12} />
          </button>
        )}
        <span style={{ padding: '0 4px' }}>{block.label}</span>
        <button
          type="button"
          className="chip-btn"
          title={block.locked ? 'Unlock block' : 'Lock block'}
          onClick={onToggleLock}
        >
          {block.locked ? <Lock size={11} /> : <Unlock size={11} />}
        </button>
        <button
          type="button"
          className="chip-btn"
          title={block.hidden ? 'Show block' : 'Hide block'}
          onClick={onToggleHide}
        >
          {block.hidden ? <EyeOff size={11} /> : <Eye size={11} />}
        </button>
        <button type="button" className="chip-btn" title="Duplicate block" onClick={onDuplicate}>
          <Copy size={11} />
        </button>
        {!block.locked && (
          <button type="button" className="chip-btn" title="Delete block" onClick={onDelete}>
            <Trash2 size={11} />
          </button>
        )}
      </div>
      {renderInner()}
    </div>
  );
};
