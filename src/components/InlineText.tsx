import React, { useEffect, useRef } from 'react';

interface InlineTextProps {
  value: string;
  onChange: (next: string) => void;
  tag?: 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'p';
  style?: React.CSSProperties;
  className?: string;
  multiline?: boolean;
  placeholder?: string;
}

export const InlineText: React.FC<InlineTextProps> = ({
  value,
  onChange,
  tag = 'span',
  style,
  className = '',
  multiline = false,
  placeholder = 'Click to edit...',
}) => {
  const ref = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el && el.innerText !== value) {
      el.innerText = value;
    }
  }, [value]);

  const handleBlur = () => {
    const el = ref.current;
    if (!el) return;
    const raw = el.innerText.replace(/\r/g, '');
    const normalized = multiline ? raw : raw.replace(/\n+/g, ' ').trim();
    if (normalized !== value) {
      onChange(normalized);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (!multiline && e.key === 'Enter') {
      e.preventDefault();
      ref.current?.blur();
    }
    if (e.key === 'Escape') {
      if (ref.current) ref.current.innerText = value;
      ref.current?.blur();
    }
  };

  const Tag = tag as React.ElementType;

  return (
    <Tag
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      data-placeholder={placeholder}
      className={`inline-edit ${className}`}
      style={style}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      onClick={(e: React.MouseEvent) => e.stopPropagation()}
    >
      {value}
    </Tag>
  );
};
