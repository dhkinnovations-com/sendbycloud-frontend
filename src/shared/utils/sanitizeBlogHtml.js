import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'p', 'br', 'div', 'section',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup',
  'ul', 'ol', 'li',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'blockquote', 'pre', 'code', 'span', 'a', 'img',
  'details', 'summary',
];

const ALLOWED_ATTR = [
  'href', 'title', 'rel', 'target',
  'src', 'alt', 'width', 'height', 'loading',
  'colspan', 'rowspan',
  'class', 'id',
];

const ALLOWED_IMAGE_HOSTS = new Set([
  'cdn.sendbycloud.com',
  'www.sendbycloud.com',
  'sendbycloud.com',
]);

const BLOCKED_PROTOCOL_PATTERN = /^\s*(javascript|vbscript|file|data)\s*:/i;

function isInternalAnchor(href) {
  const trimmed = (href || '').trim();
  return trimmed.startsWith('#') && !trimmed.startsWith('#/');
}

function isAllowedHttpUrl(href) {
  try {
    const url = new URL(href);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isAllowedBlogHyperlinkHref(href) {
  if (href == null || href === '') return false;
  const raw = String(href).trim();
  if (isInternalAnchor(raw)) return true;
  if (raw.startsWith('/')) return !raw.startsWith('//');
  if (BLOCKED_PROTOCOL_PATTERN.test(raw)) return false;
  if (/^\s*mailto:/i.test(raw)) return true;
  return isAllowedHttpUrl(raw);
}

export function isAllowedBlogImageSrc(src) {
  if (src == null || src === '') return false;
  const raw = String(src).trim();
  if (raw.startsWith('/assets/blog/')) return true;
  if (!/^https?:\/\//i.test(raw)) return false;
  try {
    const url = new URL(raw);
    return ALLOWED_IMAGE_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

let hooksConfigured = false;

function configureBlogDomPurifyHooks() {
  if (hooksConfigured) return;
  if (typeof DOMPurify.isSupported !== 'undefined' && !DOMPurify.isSupported) {
    return;
  }

  DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
    if (data.attrName === 'href' && node.tagName === 'A') {
      if (!isAllowedBlogHyperlinkHref(data.attrValue)) {
        data.keepAttr = false;
      }
    }
    if (data.attrName === 'src' && node.tagName === 'IMG') {
      if (!isAllowedBlogImageSrc(data.attrValue)) {
        data.keepAttr = false;
      }
    }
  });

  hooksConfigured = true;
}

export function sanitizeBlogHtml(unsafeHtml) {
  if (unsafeHtml == null || typeof unsafeHtml !== 'string') {
    return '';
  }

  configureBlogDomPurifyHooks();

  const sanitized = DOMPurify.sanitize(unsafeHtml, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    WHOLE_DOCUMENT: false,
  });

  return typeof sanitized === 'string' ? sanitized : '';
}