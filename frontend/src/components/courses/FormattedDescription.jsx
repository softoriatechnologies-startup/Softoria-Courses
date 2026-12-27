import React from 'react';

function renderInline(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-brand-text">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-brand-surface px-1.5 py-0.5 text-[0.9em] text-brand-gold"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function isHeadingLine(line, nextLine) {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (/^#{1,3}\s+/.test(trimmed)) return true;
  if (trimmed.length > 80) return false;
  if (/[.!?]$/.test(trimmed)) return false;
  if (/^([-*•]|\d+\.)\s+/.test(trimmed)) return false;
  const nextTrimmed = (nextLine || '').trim();
  const nextStartsList = /^([-*•]|\d+\.)\s+/.test(nextTrimmed);
  return trimmed.endsWith(':') || (nextStartsList && trimmed.length <= 60) || (
    trimmed.length <= 60 &&
    !trimmed.includes(',') &&
    /^[A-Z]/.test(trimmed) &&
    nextTrimmed.length > 0
  );
}

export default function FormattedDescription({ text }) {
  if (!text) return null;

  const lines = String(text).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Markdown headings
    const mdHeading = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (mdHeading) {
      const level = mdHeading[1].length;
      blocks.push({ type: `h${level}`, content: mdHeading[2].trim() });
      i += 1;
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Standalone heading-like line (e.g., "Course Overview", "What You Will Learn")
    const prevBlank = i === 0 || !lines[i - 1].trim();
    const nextLine = lines[i + 1] || '';
    if (prevBlank && isHeadingLine(trimmed, nextLine)) {
      blocks.push({ type: 'h2', content: trimmed.replace(/:$/, '') });
      i += 1;
      continue;
    }

    // Paragraph (join consecutive non-blank, non-list, non-heading lines)
    const paraLines = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next || /^#{1,3}\s+/.test(next) || /^([-*•]|\d+\.)\s+/.test(next)) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'p', content: paraLines.join(' ') });
  }

  return (
    <div className="space-y-4 text-base leading-relaxed text-brand-muted">
      {blocks.map((block, idx) => {
        if (block.type === 'h1') {
          return (
            <h2 key={idx} className="pt-2 text-2xl font-bold text-brand-text">
              {renderInline(block.content)}
            </h2>
          );
        }
        if (block.type === 'h2') {
          return (
            <h3 key={idx} className="pt-2 text-lg font-bold text-brand-text">
              {renderInline(block.content)}
            </h3>
          );
        }
        if (block.type === 'h3') {
          return (
            <h4 key={idx} className="pt-1 text-base font-semibold text-brand-text">
              {renderInline(block.content)}
            </h4>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc space-y-1.5 pl-5 text-brand-muted">
              {block.items.map((item, j) => (
                <li key={j} className="marker:text-brand-gold">
                  {renderInline(item)}
                </li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={idx} className="list-decimal space-y-1.5 pl-5 text-brand-muted">
              {block.items.map((item, j) => (
                <li key={j} className="marker:text-brand-gold">
                  {renderInline(item)}
                </li>
              ))}
            </ol>
          );
        }
        return <p key={idx}>{renderInline(block.content)}</p>;
      })}
    </div>
  );
}
