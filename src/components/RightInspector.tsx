import React, { useState } from 'react';
import { Palette, Plus, RotateCcw, Settings2, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  EditorMode,
  EmailBlock,
  EmailTemplate,
  FontFamilyKey,
  ThemeDefinition,
  ThemeTokens,
} from '../schema/types';
import { BUILT_IN_THEMES, FONT_STACKS } from '../themes/presets';
import { resolveTheme } from '../themes/themeEngine';
import { createId } from '../templates/blockFactory';
import { ImagePickerRequest } from './CanvasBlock';
import { ImageFieldEditor } from './ImageFieldEditor';

interface RightInspectorProps {
  template: EmailTemplate;
  selectedBlock: EmailBlock | null;
  editorMode: EditorMode;
  onUpdateBlock: (next: EmailBlock) => void;
  onUpdateCanvas: (patch: Partial<EmailTemplate['canvasSettings']>) => void;
  onSelectTheme: (themeId: string, keepOverrides: boolean) => void;
  onUpdateCustomTheme: (next: ThemeDefinition) => void;
  onResetBlockStyles: (blockId: string) => void;
  onOpenAssetPicker: (req: ImagePickerRequest) => void;
}

const ColorRow: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => (
  <div className="field-group">
    <label className="field-label">{label}</label>
    <div className="color-input-row">
      <input
        type="color"
        value={/^#([0-9a-fA-F]{6})$/.test(value) ? value : '#5B2C82'}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        className="field-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="#5B2C82"
      />
    </div>
  </div>
);

export const RightInspector: React.FC<RightInspectorProps> = ({
  template,
  selectedBlock,
  editorMode,
  onUpdateBlock,
  onUpdateCanvas,
  onSelectTheme,
  onUpdateCustomTheme,
  onResetBlockStyles,
  onOpenAssetPicker,
}) => {
  const [tab, setTab] = useState<'block' | 'theme' | 'global'>('block');
  const [keepOverrides, setKeepOverrides] = useState(true);
  const showAdvanced = editorMode === 'advanced';
  const activeTheme = resolveTheme(template);

  const editableCustomTheme: ThemeDefinition =
    template.customTheme ??
    structuredClone(BUILT_IN_THEMES.find((t) => t.id === 'custom-brand') ?? BUILT_IN_THEMES[0]);

  const updateCustomToken = (key: keyof ThemeTokens, val: string) => {
    const next: ThemeDefinition = {
      ...editableCustomTheme,
      id: 'custom-brand',
      isBuiltIn: false,
      tokens: { ...editableCustomTheme.tokens, [key]: val },
    };
    onUpdateCustomTheme(next);
  };

  const renderBlockContentFields = (block: EmailBlock) => {
    const openPicker = (
      slotKey: string,
      tag: ImagePickerRequest['tag'],
      current: ImagePickerRequest['current'],
    ) => onOpenAssetPicker({ blockId: block.id, slotKey, tag, current });

    switch (block.type) {
      case 'brandHeader': {
        const c = block.content;
        return (
          <>
            <div className="field-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={c.accentStripEnabled}
                  onChange={(e) =>
                    onUpdateBlock({
                      ...block,
                      content: { ...c, accentStripEnabled: e.target.checked },
                    })
                  }
                />
                Show top multicolour accent strip
              </label>
            </div>
            <div className="field-group">
              <label className="field-label">Category Strip Text (optional)</label>
              <input
                className="field-input"
                value={c.stripText}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, stripText: e.target.value } })}
                placeholder="e.g. Export Division"
              />
            </div>
            <ImageFieldEditor
              label="Hero Banner Artwork"
              value={c.banner}
              tag="banner"
              showAdvanced={showAdvanced}
              onChange={(banner) => onUpdateBlock({ ...block, content: { ...c, banner } })}
              onOpenAssetPicker={() => openPicker('banner', 'banner', c.banner)}
            />
            <div className="field-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={c.showLogo === true}
                  onChange={(e) =>
                    onUpdateBlock({ ...block, content: { ...c, showLogo: e.target.checked } })
                  }
                />
                Show separate left logo slot
              </label>
            </div>
            {c.showLogo && (
              <>
                <ImageFieldEditor
                  label="Left: Brand Logo"
                  value={c.logo}
                  tag="logo"
                  showAdvanced={showAdvanced}
                  onChange={(logo) => onUpdateBlock({ ...block, content: { ...c, logo } })}
                  onOpenAssetPicker={() => openPicker('logo', 'logo', c.logo)}
                />
                <div className="field-group">
                  <label className="field-label">
                    <span>Logo Column Width</span>
                    <span>{c.logoWidthPercent}%</span>
                  </label>
                  <input
                    type="range"
                    min={22}
                    max={55}
                    value={c.logoWidthPercent}
                    style={{ width: '100%' }}
                    onChange={(e) =>
                      onUpdateBlock({
                        ...block,
                        content: { ...c, logoWidthPercent: Number(e.target.value) },
                      })
                    }
                  />
                </div>
              </>
            )}
            <div className="field-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={c.showTagline}
                  onChange={(e) =>
                    onUpdateBlock({ ...block, content: { ...c, showTagline: e.target.checked } })
                  }
                />
                Show tagline below logo
              </label>
            </div>
            {c.showTagline && (
              <div className="field-group">
                <label className="field-label">Tagline</label>
                <input
                  className="field-input"
                  value={c.tagline}
                  onChange={(e) => onUpdateBlock({ ...block, content: { ...c, tagline: e.target.value } })}
                />
              </div>
            )}
          </>
        );
      }

      case 'intro': {
        const c = block.content;
        return (
          <>
            <div className="field-group">
              <label className="field-label">Suggested Email Subject</label>
              <input
                className="field-input"
                value={c.subjectSuggestion}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...c, subjectSuggestion: e.target.value } })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">Eyebrow Label</label>
              <input
                className="field-input"
                value={c.eyebrow}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, eyebrow: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Headline</label>
              <input
                className="field-input"
                value={c.heading}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, heading: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Greeting</label>
              <input
                className="field-input"
                value={c.greeting}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, greeting: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Intro Body</label>
              <textarea
                className="field-textarea"
                value={c.body}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, body: e.target.value } })}
              />
            </div>
          </>
        );
      }

      case 'paragraphs': {
        const c = block.content;
        return (
          <>
            {c.items.map((p, i) => (
              <div key={p.id} className="subcard">
                <div className="subcard-head">
                  <span>Paragraph {i + 1}</span>
                  <button
                    type="button"
                    className="mini-btn danger"
                    onClick={() =>
                      onUpdateBlock({
                        ...block,
                        content: { items: c.items.filter((it) => it.id !== p.id) },
                      })
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <textarea
                  className="field-textarea"
                  value={p.text}
                  onChange={(e) => {
                    const items = c.items.map((it) =>
                      it.id === p.id ? { ...it, text: e.target.value } : it,
                    );
                    onUpdateBlock({ ...block, content: { items } });
                  }}
                />
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: '100%' }}
              onClick={() =>
                onUpdateBlock({
                  ...block,
                  content: {
                    items: [...c.items, { id: createId('p'), text: '[New editable paragraph.]' }],
                  },
                })
              }
            >
              <Plus size={12} /> Add Paragraph
            </button>
          </>
        );
      }

      case 'featureCards': {
        const c = block.content;
        return (
          <>
            <div className="field-group">
              <label className="field-label">Section Heading (optional)</label>
              <input
                className="field-input"
                value={c.heading}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, heading: e.target.value } })}
              />
            </div>
            {c.cards.map((card, i) => (
              <div key={card.id} className="subcard">
                <div className="subcard-head">
                  <span>Card {i + 1}</span>
                  <button
                    type="button"
                    className="mini-btn danger"
                    disabled={c.cards.length <= 1}
                    onClick={() =>
                      onUpdateBlock({
                        ...block,
                        content: { ...c, cards: c.cards.filter((it) => it.id !== card.id) },
                      })
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="field-group">
                  <label className="field-label">Title</label>
                  <input
                    className="field-input"
                    value={card.title}
                    onChange={(e) => {
                      const cards = c.cards.map((it) =>
                        it.id === card.id ? { ...it, title: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, cards } });
                    }}
                  />
                </div>
                <div className="field-group" style={{ marginBottom: 0 }}>
                  <label className="field-label">Description</label>
                  <textarea
                    className="field-textarea"
                    style={{ minHeight: 52 }}
                    value={card.description}
                    onChange={(e) => {
                      const cards = c.cards.map((it) =>
                        it.id === card.id ? { ...it, description: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, cards } });
                    }}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: '100%' }}
              onClick={() =>
                onUpdateBlock({
                  ...block,
                  content: {
                    ...c,
                    cards: [
                      ...c.cards,
                      {
                        id: createId('card'),
                        title: '[New Card]',
                        description: '[Editable card summary.]',
                      },
                    ],
                  },
                })
              }
            >
              <Plus size={12} /> Add Card
            </button>
          </>
        );
      }

      case 'productList': {
        const c = block.content;
        return (
          <>
            <div className="field-group">
              <label className="field-label">Section Heading</label>
              <input
                className="field-input"
                value={c.heading}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, heading: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Intro Line</label>
              <input
                className="field-input"
                value={c.introText}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, introText: e.target.value } })}
              />
            </div>
            {c.items.map((item, i) => (
              <div key={item.id} className="subcard">
                <div className="subcard-head">
                  <span>Category {i + 1}</span>
                  <button
                    type="button"
                    className="mini-btn danger"
                    onClick={() =>
                      onUpdateBlock({
                        ...block,
                        content: { ...c, items: c.items.filter((it) => it.id !== item.id) },
                      })
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="field-group">
                  <input
                    className="field-input"
                    placeholder="Category title"
                    value={item.title}
                    onChange={(e) => {
                      const items = c.items.map((it) =>
                        it.id === item.id ? { ...it, title: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, items } });
                    }}
                  />
                </div>
                <div className="field-group">
                  <textarea
                    className="field-textarea"
                    style={{ minHeight: 46 }}
                    placeholder="Description / pack formats"
                    value={item.description}
                    onChange={(e) => {
                      const items = c.items.map((it) =>
                        it.id === item.id ? { ...it, description: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, items } });
                    }}
                  />
                </div>
                <div className="field-group" style={{ marginBottom: 0 }}>
                  <input
                    className="field-input"
                    placeholder="Optional thumbnail HTTPS URL"
                    value={item.imageUrl ?? ''}
                    onChange={(e) => {
                      const items = c.items.map((it) =>
                        it.id === item.id ? { ...it, imageUrl: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, items } });
                    }}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: '100%', marginBottom: 12 }}
              onClick={() =>
                onUpdateBlock({
                  ...block,
                  content: {
                    ...c,
                    items: [
                      ...c.items,
                      {
                        id: createId('prod'),
                        title: '[New Category]',
                        description: '[Add category summary.]',
                      },
                    ],
                  },
                })
              }
            >
              <Plus size={12} /> Add Product Category
            </button>

            <div className="section-heading-sm">Catalogue CTA Button</div>
            <div className="field-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={c.showCta}
                  onChange={(e) =>
                    onUpdateBlock({ ...block, content: { ...c, showCta: e.target.checked } })
                  }
                />
                Show CTA button
              </label>
            </div>
            {c.showCta && (
              <>
                <div className="field-group">
                  <label className="field-label">Button Label</label>
                  <input
                    className="field-input"
                    value={c.ctaLabel}
                    onChange={(e) =>
                      onUpdateBlock({ ...block, content: { ...c, ctaLabel: e.target.value } })
                    }
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Button Destination URL</label>
                  <input
                    className="field-input"
                    placeholder="https://..."
                    value={c.ctaUrl}
                    onChange={(e) =>
                      onUpdateBlock({ ...block, content: { ...c, ctaUrl: e.target.value } })
                    }
                  />
                </div>
              </>
            )}
          </>
        );
      }

      case 'cta':
      case 'button': {
        const c = block.content;
        return (
          <>
            <div className="field-group">
              <label className="field-label">Button Label</label>
              <input
                className="field-input"
                value={c.label}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, label: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Destination URL</label>
              <input
                className="field-input"
                placeholder="https://..."
                value={c.url}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, url: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Helper Text</label>
              <input
                className="field-input"
                value={c.helperText}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...c, helperText: e.target.value } })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">Style Variant</label>
              <select
                className="field-select"
                value={c.variant}
                onChange={(e) =>
                  onUpdateBlock({
                    ...block,
                    content: {
                      ...c,
                      variant: e.target.value as 'primary' | 'secondary' | 'whatsapp',
                    },
                  })
                }
              >
                <option value="primary">Primary Brand</option>
                <option value="secondary">Secondary</option>
                <option value="whatsapp">WhatsApp Green</option>
              </select>
            </div>
          </>
        );
      }

      case 'whatsappPanel': {
        const c = block.content;
        return (
          <>
            <div className="field-group">
              <label className="field-label">Panel Heading</label>
              <input
                className="field-input"
                value={c.heading}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, heading: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Prompt Copy</label>
              <textarea
                className="field-textarea"
                value={c.prompt}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, prompt: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Display Phone Number</label>
              <input
                className="field-input"
                value={c.phonePlaceholder}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...c, phonePlaceholder: e.target.value } })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">Button Label</label>
              <input
                className="field-input"
                value={c.ctaLabel}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, ctaLabel: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">WhatsApp Click-to-Chat URL</label>
              <input
                className="field-input"
                placeholder="https://wa.me/..."
                value={c.whatsappUrl}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...c, whatsappUrl: e.target.value } })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">QR Label</label>
              <input
                className="field-input"
                value={c.qrLabel}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, qrLabel: e.target.value } })}
              />
            </div>
            <ImageFieldEditor
              label="WhatsApp QR Code"
              value={c.qrImage}
              tag="qr"
              showAdvanced={showAdvanced}
              onChange={(qrImage) => onUpdateBlock({ ...block, content: { ...c, qrImage } })}
              onOpenAssetPicker={() => openPicker('qrImage', 'qr', c.qrImage)}
            />
          </>
        );
      }

      case 'signature': {
        const c = block.content;
        return (
          <>
            <div className="field-group">
              <label className="field-label">Sign-off Line</label>
              <input
                className="field-input"
                value={c.signOff}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, signOff: e.target.value } })}
              />
            </div>
            <ImageFieldEditor
              label="Representative Portrait"
              value={c.portrait}
              tag="portrait"
              showAdvanced={showAdvanced}
              onChange={(portrait) => onUpdateBlock({ ...block, content: { ...c, portrait } })}
              onOpenAssetPicker={() => openPicker('portrait', 'portrait', c.portrait)}
            />
            <div className="field-group">
              <label className="field-label">Name</label>
              <input
                className="field-input"
                value={c.name}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, name: e.target.value } })}
              />
            </div>
            <div className="field-row-2">
              <div className="field-group">
                <label className="field-label">Designation</label>
                <input
                  className="field-input"
                  value={c.designation}
                  onChange={(e) =>
                    onUpdateBlock({ ...block, content: { ...c, designation: e.target.value } })
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label">Company</label>
                <input
                  className="field-input"
                  value={c.company}
                  onChange={(e) => onUpdateBlock({ ...block, content: { ...c, company: e.target.value } })}
                />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Phone</label>
              <input
                className="field-input"
                value={c.phone}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, phone: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Email</label>
              <input
                className="field-input"
                value={c.email}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, email: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Website</label>
              <input
                className="field-input"
                value={c.website}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, website: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Address / City</label>
              <input
                className="field-input"
                value={c.address}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, address: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={c.showBrandMark}
                  onChange={(e) =>
                    onUpdateBlock({ ...block, content: { ...c, showBrandMark: e.target.checked } })
                  }
                />
                Show brand mark on right
              </label>
            </div>
            {c.showBrandMark && (
              <ImageFieldEditor
                label="Secondary Brand Mark"
                value={c.brandMark}
                tag="logo"
                showAdvanced={showAdvanced}
                onChange={(brandMark) => onUpdateBlock({ ...block, content: { ...c, brandMark } })}
                onOpenAssetPicker={() => openPicker('brandMark', 'logo', c.brandMark)}
              />
            )}
            <div className="section-heading-sm">Social Icons / Links</div>
            {c.socialLinks.map((soc) => (
              <div key={soc.id} className="subcard">
                <div className="subcard-head">
                  <span>{soc.platform}</span>
                  <button
                    type="button"
                    className="mini-btn danger"
                    onClick={() =>
                      onUpdateBlock({
                        ...block,
                        content: {
                          ...c,
                          socialLinks: c.socialLinks.filter((it) => it.id !== soc.id),
                        },
                      })
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="field-group">
                  <input
                    className="field-input"
                    placeholder="Platform name"
                    value={soc.platform}
                    onChange={(e) => {
                      const socialLinks = c.socialLinks.map((it) =>
                        it.id === soc.id ? { ...it, platform: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, socialLinks } });
                    }}
                  />
                </div>
                <div className="field-group">
                  <input
                    className="field-input"
                    placeholder="Profile URL (https://...)"
                    value={soc.url}
                    onChange={(e) => {
                      const socialLinks = c.socialLinks.map((it) =>
                        it.id === soc.id ? { ...it, url: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, socialLinks } });
                    }}
                  />
                </div>
                <div className="field-group" style={{ marginBottom: 0 }}>
                  <input
                    className="field-input"
                    placeholder="Optional icon HTTPS URL"
                    value={soc.iconUrl}
                    onChange={(e) => {
                      const socialLinks = c.socialLinks.map((it) =>
                        it.id === soc.id ? { ...it, iconUrl: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, socialLinks } });
                    }}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: '100%' }}
              onClick={() =>
                onUpdateBlock({
                  ...block,
                  content: {
                    ...c,
                    socialLinks: [
                      ...c.socialLinks,
                      { id: createId('soc'), platform: 'Social', url: '', iconUrl: '', alt: 'Social' },
                    ],
                  },
                })
              }
            >
              <Plus size={12} /> Add Social Link
            </button>
          </>
        );
      }

      case 'promoBanner': {
        const c = block.content;
        return (
          <>
            <ImageFieldEditor
              label="Campaign Banner Artwork"
              value={c.image}
              tag="banner"
              showAdvanced={showAdvanced}
              onChange={(image) => onUpdateBlock({ ...block, content: { ...c, image } })}
              onOpenAssetPicker={() => openPicker('image', 'banner', c.image)}
            />
            <div className="field-group">
              <label className="field-label">Optional Caption</label>
              <input
                className="field-input"
                value={c.caption}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, caption: e.target.value } })}
              />
            </div>
          </>
        );
      }

      case 'footer': {
        const c = block.content;
        return (
          <>
            <div className="field-group">
              <label className="field-label">Company Name</label>
              <input
                className="field-input"
                value={c.companyName}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...c, companyName: e.target.value } })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">Address Line</label>
              <input
                className="field-input"
                value={c.addressLine}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...c, addressLine: e.target.value } })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">Contact Line</label>
              <input
                className="field-input"
                value={c.contactLine}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...c, contactLine: e.target.value } })
                }
              />
            </div>
            <div className="section-heading-sm">Footer Links</div>
            {c.links.map((link) => (
              <div key={link.id} className="subcard">
                <div className="subcard-head">
                  <span>{link.label || 'Link'}</span>
                  <button
                    type="button"
                    className="mini-btn danger"
                    onClick={() =>
                      onUpdateBlock({
                        ...block,
                        content: { ...c, links: c.links.filter((it) => it.id !== link.id) },
                      })
                    }
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
                <div className="field-row-2">
                  <input
                    className="field-input"
                    placeholder="Label"
                    value={link.label}
                    onChange={(e) => {
                      const links = c.links.map((it) =>
                        it.id === link.id ? { ...it, label: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, links } });
                    }}
                  />
                  <input
                    className="field-input"
                    placeholder="https://..."
                    value={link.url}
                    onChange={(e) => {
                      const links = c.links.map((it) =>
                        it.id === link.id ? { ...it, url: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { ...c, links } });
                    }}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: '100%', marginBottom: 12 }}
              onClick={() =>
                onUpdateBlock({
                  ...block,
                  content: {
                    ...c,
                    links: [...c.links, { id: createId('fl'), label: 'New Link', url: '' }],
                  },
                })
              }
            >
              <Plus size={12} /> Add Footer Link
            </button>
            <div className="field-group">
              <label className="field-label">Legal / Disclaimer</label>
              <textarea
                className="field-textarea"
                value={c.disclaimer}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...c, disclaimer: e.target.value } })
                }
              />
            </div>
            <div className="field-row-2">
              <div className="field-group">
                <label className="field-label">Unsubscribe Label</label>
                <input
                  className="field-input"
                  value={c.unsubscribeLabel}
                  onChange={(e) =>
                    onUpdateBlock({ ...block, content: { ...c, unsubscribeLabel: e.target.value } })
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label">Unsubscribe URL</label>
                <input
                  className="field-input"
                  placeholder="https://..."
                  value={c.unsubscribeUrl}
                  onChange={(e) =>
                    onUpdateBlock({ ...block, content: { ...c, unsubscribeUrl: e.target.value } })
                  }
                />
              </div>
            </div>
          </>
        );
      }

      case 'heading':
        return (
          <>
            <div className="field-group">
              <label className="field-label">Heading Text</label>
              <input
                className="field-input"
                value={block.content.text}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...block.content, text: e.target.value } })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">Level</label>
              <select
                className="field-select"
                value={block.content.level}
                onChange={(e) =>
                  onUpdateBlock({
                    ...block,
                    content: {
                      ...block.content,
                      level: Number(e.target.value) as 1 | 2 | 3,
                    },
                  })
                }
              >
                <option value={1}>H1 (Main Title)</option>
                <option value={2}>H2 (Section)</option>
                <option value={3}>H3 (Subheading)</option>
              </select>
            </div>
          </>
        );

      case 'text':
        return (
          <div className="field-group">
            <label className="field-label">Text Content</label>
            <textarea
              className="field-textarea"
              style={{ minHeight: 110 }}
              value={block.content.text}
              onChange={(e) => onUpdateBlock({ ...block, content: { text: e.target.value } })}
            />
          </div>
        );

      case 'image':
        return (
          <>
            <ImageFieldEditor
              label="Image"
              value={block.content.image}
              tag="product"
              showAdvanced={showAdvanced}
              onChange={(image) =>
                onUpdateBlock({ ...block, content: { ...block.content, image } })
              }
              onOpenAssetPicker={() => openPicker('image', 'product', block.content.image)}
            />
            <div className="field-group">
              <label className="field-label">Caption (optional)</label>
              <input
                className="field-input"
                value={block.content.caption}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...block.content, caption: e.target.value } })
                }
              />
            </div>
          </>
        );

      case 'divider':
        return (
          <div className="field-row-2">
            <div className="field-group">
              <label className="field-label">Thickness (px)</label>
              <input
                type="number"
                className="field-input"
                min={1}
                max={8}
                value={block.content.thickness}
                onChange={(e) =>
                  onUpdateBlock({
                    ...block,
                    content: { ...block.content, thickness: Number(e.target.value) || 1 },
                  })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">Style</label>
              <select
                className="field-select"
                value={block.content.style}
                onChange={(e) =>
                  onUpdateBlock({
                    ...block,
                    content: {
                      ...block.content,
                      style: e.target.value as 'solid' | 'dashed' | 'dotted',
                    },
                  })
                }
              >
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
              </select>
            </div>
          </div>
        );

      case 'spacer':
        return (
          <div className="field-group">
            <label className="field-label">
              <span>Height</span>
              <span>{block.content.height}px</span>
            </label>
            <input
              type="range"
              min={8}
              max={96}
              value={block.content.height}
              style={{ width: '100%' }}
              onChange={(e) =>
                onUpdateBlock({
                  ...block,
                  content: { height: Number(e.target.value) },
                })
              }
            />
          </div>
        );

      case 'list': {
        const c = block.content;
        return (
          <>
            <div className="field-group">
              <label className="field-label">Heading</label>
              <input
                className="field-input"
                value={c.heading}
                onChange={(e) => onUpdateBlock({ ...block, content: { ...c, heading: e.target.value } })}
              />
            </div>
            <div className="field-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="checkbox"
                  checked={c.ordered}
                  onChange={(e) =>
                    onUpdateBlock({ ...block, content: { ...c, ordered: e.target.checked } })
                  }
                />
                Numbered list
              </label>
            </div>
            {c.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                <input
                  className="field-input"
                  value={item.text}
                  onChange={(e) => {
                    const items = c.items.map((it) =>
                      it.id === item.id ? { ...it, text: e.target.value } : it,
                    );
                    onUpdateBlock({ ...block, content: { ...c, items } });
                  }}
                />
                <button
                  type="button"
                  className="mini-btn danger"
                  onClick={() =>
                    onUpdateBlock({
                      ...block,
                      content: { ...c, items: c.items.filter((it) => it.id !== item.id) },
                    })
                  }
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-sm"
              style={{ width: '100%' }}
              onClick={() =>
                onUpdateBlock({
                  ...block,
                  content: {
                    ...c,
                    items: [...c.items, { id: createId('li'), text: '[New item]' }],
                  },
                })
              }
            >
              <Plus size={12} /> Add List Item
            </button>
          </>
        );
      }

      case 'qr':
        return (
          <>
            <div className="field-group">
              <label className="field-label">Heading</label>
              <input
                className="field-input"
                value={block.content.heading}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...block.content, heading: e.target.value } })
                }
              />
            </div>
            <ImageFieldEditor
              label="QR Code Image"
              value={block.content.qrImage}
              tag="qr"
              showAdvanced={showAdvanced}
              onChange={(qrImage) =>
                onUpdateBlock({ ...block, content: { ...block.content, qrImage } })
              }
              onOpenAssetPicker={() => openPicker('qrImage', 'qr', block.content.qrImage)}
            />
            <div className="field-group">
              <label className="field-label">Caption</label>
              <input
                className="field-input"
                value={block.content.caption}
                onChange={(e) =>
                  onUpdateBlock({ ...block, content: { ...block.content, caption: e.target.value } })
                }
              />
            </div>
          </>
        );

      case 'columns': {
        const c = block.content;
        return (
          <>
            {c.columns.map((col, idx) => (
              <div key={col.id} className="subcard">
                <div className="subcard-head">
                  <span>Column {idx + 1}</span>
                </div>
                <div className="field-group">
                  <input
                    className="field-input"
                    value={col.heading}
                    onChange={(e) => {
                      const columns = c.columns.map((it) =>
                        it.id === col.id ? { ...it, heading: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { columns } });
                    }}
                  />
                </div>
                <div className="field-group" style={{ marginBottom: 0 }}>
                  <textarea
                    className="field-textarea"
                    value={col.body}
                    onChange={(e) => {
                      const columns = c.columns.map((it) =>
                        it.id === col.id ? { ...it, body: e.target.value } : it,
                      );
                      onUpdateBlock({ ...block, content: { columns } });
                    }}
                  />
                </div>
              </div>
            ))}
          </>
        );
      }
    }
  };

  return (
    <aside className="sidebar sidebar-right">
      <div className="panel-tabs">
        <button
          type="button"
          className={`panel-tab${tab === 'block' ? ' active' : ''}`}
          onClick={() => setTab('block')}
        >
          <SlidersHorizontal size={12} />
          Properties
        </button>
        <button
          type="button"
          className={`panel-tab${tab === 'theme' ? ' active' : ''}`}
          onClick={() => setTab('theme')}
        >
          <Palette size={12} />
          Themes
        </button>
        <button
          type="button"
          className={`panel-tab${tab === 'global' ? ' active' : ''}`}
          onClick={() => setTab('global')}
        >
          <Settings2 size={12} />
          Global
        </button>
      </div>

      <div className="panel-scroll">
        {tab === 'block' && (
          <>
            {!selectedBlock ? (
              <div className="status-box" style={{ background: 'var(--ui-surface-alt)', border: '1px solid var(--ui-border)' }}>
                Select any section on the canvas or from the left panel to edit its content, images, and styling.
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{selectedBlock.label}</div>
                    <div style={{ fontSize: 10, color: 'var(--ui-text-muted)', textTransform: 'uppercase' }}>
                      {selectedBlock.type} {selectedBlock.locked ? '· Locked' : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onResetBlockStyles(selectedBlock.id)}
                    title="Reset per-block style overrides back to active theme"
                  >
                    <RotateCcw size={11} />
                    Theme Reset
                  </button>
                </div>

                {renderBlockContentFields(selectedBlock)}

                {showAdvanced && (
                  <>
                    <div className="section-heading-sm">Style Overrides</div>
                    <div className="field-row-2">
                      <ColorRow
                        label="Background"
                        value={selectedBlock.styleOverrides.backgroundColor ?? activeTheme.tokens.contentBg}
                        onChange={(backgroundColor) =>
                          onUpdateBlock({
                            ...selectedBlock,
                            styleOverrides: { ...selectedBlock.styleOverrides, backgroundColor },
                          })
                        }
                      />
                      <ColorRow
                        label="Text Colour"
                        value={selectedBlock.styleOverrides.textColor ?? activeTheme.tokens.textColor}
                        onChange={(textColor) =>
                          onUpdateBlock({
                            ...selectedBlock,
                            styleOverrides: { ...selectedBlock.styleOverrides, textColor },
                          })
                        }
                      />
                    </div>
                    <div className="field-row-2">
                      <ColorRow
                        label="Heading Colour"
                        value={selectedBlock.styleOverrides.headingColor ?? activeTheme.tokens.headingColor}
                        onChange={(headingColor) =>
                          onUpdateBlock({
                            ...selectedBlock,
                            styleOverrides: { ...selectedBlock.styleOverrides, headingColor },
                          })
                        }
                      />
                      <ColorRow
                        label="Button BG"
                        value={selectedBlock.styleOverrides.buttonBackground ?? activeTheme.tokens.buttonBg}
                        onChange={(buttonBackground) =>
                          onUpdateBlock({
                            ...selectedBlock,
                            styleOverrides: { ...selectedBlock.styleOverrides, buttonBackground },
                          })
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Alignment</label>
                      <select
                        className="field-select"
                        value={selectedBlock.styleOverrides.align ?? 'left'}
                        onChange={(e) =>
                          onUpdateBlock({
                            ...selectedBlock,
                            styleOverrides: {
                              ...selectedBlock.styleOverrides,
                              align: e.target.value as 'left' | 'center' | 'right',
                            },
                          })
                        }
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>
                    <div className="field-group">
                      <label className="field-label">Padding (Top / Right / Bottom / Left px)</label>
                      <div className="field-row-4">
                        {(['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'] as const).map(
                          (k) => (
                            <input
                              key={k}
                              type="number"
                              className="field-input"
                              placeholder={k.slice(7, 8)}
                              value={selectedBlock.styleOverrides[k] ?? ''}
                              onChange={(e) =>
                                onUpdateBlock({
                                  ...selectedBlock,
                                  styleOverrides: {
                                    ...selectedBlock.styleOverrides,
                                    [k]: e.target.value === '' ? undefined : Number(e.target.value),
                                  },
                                })
                              }
                            />
                          ),
                        )}
                      </div>
                    </div>
                    <div className="field-row-2">
                      <div className="field-group">
                        <label className="field-label">Border Width (px)</label>
                        <input
                          type="number"
                          className="field-input"
                          min={0}
                          max={8}
                          value={selectedBlock.styleOverrides.borderWidth ?? 0}
                          onChange={(e) =>
                            onUpdateBlock({
                              ...selectedBlock,
                              styleOverrides: {
                                ...selectedBlock.styleOverrides,
                                borderWidth: Number(e.target.value) || 0,
                              },
                            })
                          }
                        />
                      </div>
                      <div className="field-group">
                        <label className="field-label">Border Radius (px)</label>
                        <input
                          type="number"
                          className="field-input"
                          min={0}
                          max={32}
                          value={selectedBlock.styleOverrides.borderRadius ?? 0}
                          onChange={(e) =>
                            onUpdateBlock({
                              ...selectedBlock,
                              styleOverrides: {
                                ...selectedBlock.styleOverrides,
                                borderRadius: Number(e.target.value) || 0,
                              },
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className="section-heading-sm">Responsive Visibility</div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedBlock.responsive.hideOnMobile)}
                        onChange={(e) =>
                          onUpdateBlock({
                            ...selectedBlock,
                            responsive: { ...selectedBlock.responsive, hideOnMobile: e.target.checked },
                          })
                        }
                      />
                      Hide on mobile email clients
                    </label>
                  </>
                )}
              </>
            )}
          </>
        )}

        {tab === 'theme' && (
          <>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                marginBottom: 12,
                padding: '7px 9px',
                borderRadius: 6,
                background: 'var(--ui-surface-alt)',
                border: '1px solid var(--ui-border)',
                fontSize: 11,
              }}
            >
              <input
                type="checkbox"
                checked={keepOverrides}
                onChange={(e) => setKeepOverrides(e.target.checked)}
              />
              Keep manual per-block style overrides when switching
            </label>

            {BUILT_IN_THEMES.map((preset) => (
              <div
                key={preset.id}
                className={`theme-card${template.activeThemeId === preset.id ? ' active' : ''}`}
                onClick={() => onSelectTheme(preset.id, keepOverrides)}
              >
                <div className="theme-swatches">
                  {[preset.tokens.primary, preset.tokens.secondary, preset.tokens.accent, preset.tokens.canvasBg, preset.tokens.cardBg].map(
                    (hex, i) => (
                      <span key={i} className="swatch" style={{ backgroundColor: hex }} />
                    ),
                  )}
                </div>
                <div style={{ fontWeight: 700, fontSize: 12 }}>{preset.name}</div>
                <div style={{ fontSize: 11, color: 'var(--ui-text-muted)', marginTop: 2 }}>
                  {preset.description}
                </div>
              </div>
            ))}

            {template.activeThemeId === 'custom-brand' && (
              <>
                <div className="section-heading-sm">Custom Brand Tokens</div>
                <div className="field-row-2">
                  <ColorRow
                    label="Primary"
                    value={editableCustomTheme.tokens.primary}
                    onChange={(v) => updateCustomToken('primary', v)}
                  />
                  <ColorRow
                    label="Secondary"
                    value={editableCustomTheme.tokens.secondary}
                    onChange={(v) => updateCustomToken('secondary', v)}
                  />
                </div>
                <div className="field-row-2">
                  <ColorRow
                    label="Accent"
                    value={editableCustomTheme.tokens.accent}
                    onChange={(v) => updateCustomToken('accent', v)}
                  />
                  <ColorRow
                    label="Canvas BG"
                    value={editableCustomTheme.tokens.canvasBg}
                    onChange={(v) => updateCustomToken('canvasBg', v)}
                  />
                </div>
                <div className="field-row-2">
                  <ColorRow
                    label="Heading Text"
                    value={editableCustomTheme.tokens.headingColor}
                    onChange={(v) => updateCustomToken('headingColor', v)}
                  />
                  <ColorRow
                    label="Body Text"
                    value={editableCustomTheme.tokens.textColor}
                    onChange={(v) => updateCustomToken('textColor', v)}
                  />
                </div>
                <div className="field-row-2">
                  <ColorRow
                    label="Button BG"
                    value={editableCustomTheme.tokens.buttonBg}
                    onChange={(v) => updateCustomToken('buttonBg', v)}
                  />
                  <ColorRow
                    label="Button Text"
                    value={editableCustomTheme.tokens.buttonText}
                    onChange={(v) => updateCustomToken('buttonText', v)}
                  />
                </div>
                <div className="field-row-2">
                  <ColorRow
                    label="Card BG"
                    value={editableCustomTheme.tokens.cardBg}
                    onChange={(v) => updateCustomToken('cardBg', v)}
                  />
                  <ColorRow
                    label="Border"
                    value={editableCustomTheme.tokens.borderColor}
                    onChange={(v) => updateCustomToken('borderColor', v)}
                  />
                </div>

                <div className="section-heading-sm">Typography</div>
                <div className="field-group">
                  <label className="field-label">Heading Font</label>
                  <select
                    className="field-select"
                    value={editableCustomTheme.typography.headingFont}
                    onChange={(e) =>
                      onUpdateCustomTheme({
                        ...editableCustomTheme,
                        typography: {
                          ...editableCustomTheme.typography,
                          headingFont: e.target.value as FontFamilyKey,
                        },
                      })
                    }
                  >
                    {Object.entries(FONT_STACKS).map(([key, item]) => (
                      <option key={key} value={key}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field-group">
                  <label className="field-label">Body Font</label>
                  <select
                    className="field-select"
                    value={editableCustomTheme.typography.bodyFont}
                    onChange={(e) =>
                      onUpdateCustomTheme({
                        ...editableCustomTheme,
                        typography: {
                          ...editableCustomTheme.typography,
                          bodyFont: e.target.value as FontFamilyKey,
                        },
                      })
                    }
                  >
                    {Object.entries(FONT_STACKS).map(([key, item]) => (
                      <option key={key} value={key}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field-row-2">
                  <div className="field-group">
                    <label className="field-label">Base Font (px)</label>
                    <input
                      type="number"
                      className="field-input"
                      min={12}
                      max={18}
                      value={editableCustomTheme.typography.baseFontSize}
                      onChange={(e) =>
                        onUpdateCustomTheme({
                          ...editableCustomTheme,
                          typography: {
                            ...editableCustomTheme.typography,
                            baseFontSize: Number(e.target.value) || 14,
                          },
                        })
                      }
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Heading Scale</label>
                    <input
                      type="number"
                      step={0.05}
                      className="field-input"
                      min={0.9}
                      max={1.4}
                      value={editableCustomTheme.typography.headingScale}
                      onChange={(e) =>
                        onUpdateCustomTheme({
                          ...editableCustomTheme,
                          typography: {
                            ...editableCustomTheme.typography,
                            headingScale: Number(e.target.value) || 1,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {tab === 'global' && (
          <>
            <div className="field-group">
              <label className="field-label">HTML Document Title</label>
              <input
                className="field-input"
                value={template.canvasSettings.pageTitle}
                onChange={(e) => onUpdateCanvas({ pageTitle: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">Inbox Preheader Text</label>
              <textarea
                className="field-textarea"
                value={template.canvasSettings.preheaderText}
                onChange={(e) => onUpdateCanvas({ preheaderText: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label className="field-label">
                <span>Email Content Width</span>
                <span>{template.canvasSettings.emailWidth}px</span>
              </label>
              <input
                type="range"
                min={520}
                max={680}
                step={10}
                style={{ width: '100%' }}
                value={template.canvasSettings.emailWidth}
                onChange={(e) => onUpdateCanvas({ emailWidth: Number(e.target.value) })}
              />
            </div>
            <div className="field-row-2">
              <div className="field-group">
                <label className="field-label">Outer Pad X</label>
                <input
                  type="number"
                  className="field-input"
                  min={0}
                  max={48}
                  value={template.canvasSettings.outerPaddingX}
                  onChange={(e) => onUpdateCanvas({ outerPaddingX: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Outer Pad Y</label>
                <input
                  type="number"
                  className="field-input"
                  min={0}
                  max={48}
                  value={template.canvasSettings.outerPaddingY}
                  onChange={(e) => onUpdateCanvas({ outerPaddingY: Number(e.target.value) || 0 })}
                />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Container Corner Radius (px)</label>
              <input
                type="number"
                className="field-input"
                min={0}
                max={20}
                value={template.canvasSettings.contentRadius}
                onChange={(e) => onUpdateCanvas({ contentRadius: Number(e.target.value) || 0 })}
              />
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
