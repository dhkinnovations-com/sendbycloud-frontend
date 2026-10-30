import React from 'react';

/** Strip trailing punctuation accidentally captured in auto-detected URLs/emails. */
export function hrefForAutoLinkedToken(token) {
  return String(token ?? '').replace(/[.,;:!?)]+$/g, '');
}

const AUTO_LINK_REGEX =
  /((?:https?:\/\/[^\s]+)|(?:[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+))/g;

const linkClassName = 'text-[#2e3d8e] dark:text-blue-400 hover:underline font-semibold';

/**
 * Renders plain text with auto-linked URLs and emails (visible text unchanged).
 */
export function renderAutoLinkedText(text) {
  if (!text) return '';

  const defRegex = /^(“[^”]+”)( means| has the meaning)/;
  let formattedText = text;
  let termPrefix = null;

  if (defRegex.test(text)) {
    const match = text.match(defRegex);
    const term = match[1];
    formattedText = text.substring(term.length);
    termPrefix = <strong className="text-slate-900 dark:text-white font-semibold">{term}</strong>;
  }

  const parts = formattedText.split(AUTO_LINK_REGEX);

  return (
    <>
      {termPrefix}
      {parts.map((part, i) => {
        if (!part) return null;
        if (part.includes('@') && !part.startsWith('http')) {
          return (
            <a key={i} href={`mailto:${hrefForAutoLinkedToken(part)}`} className={linkClassName}>
              {part}
            </a>
          );
        }
        if (part.startsWith('http')) {
          return (
            <a
              key={i}
              href={hrefForAutoLinkedToken(part)}
              target="_blank"
              rel="noopener noreferrer"
              className={linkClassName}
            >
              {part}
            </a>
          );
        }
        return part;
      })}
    </>
  );
}
