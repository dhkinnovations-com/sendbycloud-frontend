import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
    'p', 'br',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup',
    'ul', 'ol', 'li',
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'blockquote', 'pre', 'code', 'span', 'a', 'img',
];

const ALLOWED_ATTR = [
    'href', 'title', 'rel',
    'src', 'alt', 'width', 'height',
    'colspan', 'rowspan',
];

const ALLOWED_IMAGE_MIME = new Set([
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/gif',
    'image/webp',
]);

const BLOCKED_PROTOCOL_PATTERN = /^\s*(javascript|vbscript|file|data)\s*:/i;

function decodeHrefForInspection(raw) {
    if (typeof raw !== 'string') return '';
    let value = raw.trim();
    for (let i = 0; i < 3; i++) {
        try {
            const decoded = decodeURIComponent(value);
            if (decoded === value) break;
            value = decoded.trim();
        } catch {
            break;
        }
    }
    return value.replace(/\s+/g, '').toLowerCase();
}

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

export function isAllowedHyperlinkHref(href) {
    if (href == null || href === '') return false;
    const raw = String(href).trim();
    if (isInternalAnchor(raw)) return true;

    const normalized = decodeHrefForInspection(raw);
    if (BLOCKED_PROTOCOL_PATTERN.test(normalized)) {
        if (/^\s*data\s*:/i.test(normalized)) {
            return false;
        }
        return false;
    }
    if (/^\s*javascript\s*:/i.test(raw) || /^\s*vbscript\s*:/i.test(raw) || /^\s*file\s*:/i.test(raw)) {
        return false;
    }

    if (raw.toLowerCase().startsWith('mailto:')) {
        const emailPart = raw.slice(7).split('?')[0].trim();
        return emailPart.length > 0 && !emailPart.includes('\0');
    }

    return isAllowedHttpUrl(raw);
}

export function isAllowedImageSrc(src) {
    if (src == null || src === '') return false;
    const raw = String(src).trim();
    const lower = raw.toLowerCase();

    if (lower.startsWith('http://') || lower.startsWith('https://')) {
        return false;
    }

    const dataMatch = /^data:([^;,]+)(?:;[^,]*)?;base64,/i.exec(raw);
    if (!dataMatch) return false;

    const mime = dataMatch[1].trim().toLowerCase();
    if (!ALLOWED_IMAGE_MIME.has(mime)) return false;
    if (mime === 'image/svg+xml' || mime.includes('html')) return false;

    return true;
}

function configureDomPurifyHooks() {
    if (typeof DOMPurify.isSupported !== 'undefined' && !DOMPurify.isSupported) {
        return;
    }

    DOMPurify.removeAllHooks?.();

    DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
        const attr = data.attrName?.toLowerCase();
        if (!attr) return;

        if (attr.startsWith('on')) {
            data.keepAttr = false;
            return;
        }

        if (attr === 'style') {
            data.keepAttr = false;
            return;
        }

        if (attr === 'href' && node.tagName === 'A') {
            if (!isAllowedHyperlinkHref(data.attrValue)) {
                data.keepAttr = false;
            }
            return;
        }

        if (attr === 'src' && node.tagName === 'IMG') {
            if (!isAllowedImageSrc(data.attrValue)) {
                data.keepAttr = false;
            }
        }
    });

    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
        if (node.tagName !== 'A' || !node.hasAttribute('href')) return;
        const href = node.getAttribute('href') || '';
        if (isAllowedHttpUrl(href)) {
            node.setAttribute('rel', 'noopener noreferrer');
        }
    });
}

let hooksConfigured = false;

function ensureHooks() {
    if (!hooksConfigured) {
        configureDomPurifyHooks();
        hooksConfigured = true;
    }
}

export const DOCX_PREVIEW_SAFE_ERROR_HTML =
    '<p>Document preview could not be displayed safely. Try downloading the file instead.</p>';

/**
 * Sanitize Mammoth / document HTML for dangerouslySetInnerHTML.
 * Fails closed: throws are caught by callers; empty malicious input becomes empty string.
 */
export function sanitizePreviewHtml(unsafeHtml) {
    if (unsafeHtml == null || typeof unsafeHtml !== 'string') {
        return '';
    }

    ensureHooks();

    const sanitized = DOMPurify.sanitize(unsafeHtml, {
        ALLOWED_TAGS,
        ALLOWED_ATTR,
        ALLOW_DATA_ATTR: false,
        ALLOW_UNKNOWN_PROTOCOLS: false,
        ALLOW_SELF_CLOSE_IN_ATTR: false,
        SAFE_FOR_TEMPLATES: true,
        WHOLE_DOCUMENT: false,
        RETURN_DOM: false,
        RETURN_DOM_FRAGMENT: false,
    });

    return typeof sanitized === 'string' ? sanitized : '';
}

export function sanitizeDocxPreviewHtml(unsafeHtml) {
    const trimmed = (unsafeHtml || '').trim();
    if (!trimmed) return '';

    try {
        const sanitized = sanitizePreviewHtml(trimmed);
        if (!sanitized.trim()) {
            return '';
        }
        return sanitized;
    } catch {
        return '';
    }
}