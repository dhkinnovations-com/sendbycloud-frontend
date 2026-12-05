/**
 * SEC-18: Centralized route indexing policy for SendByCloud V1 frontend.
 *
 * Used by middleware.js (Vercel Edge Runtime) and tests.
 * No Node.js APIs — safe for the Edge Runtime.
 *
 * When adding a new public marketing page at a root-level path, add its slug
 * to STATIC_SLUGS so it is never misidentified as a file transfer short ID.
 */

/**
 * Root-level slugs that resolve to static pages, never to transfer short IDs.
 * Exported so middleware.js can use this single source of truth.
 */
export const STATIC_SLUGS = new Set([
  'about',
  'contact',
  'terms',
  'privacy',
  'login',
  'register',
  'forgot-password',
  'verify-email',
  'reset-password',
  'my-account',
  'downloads',
  'cookie-policy',
  'acceptable-use',
  'send-large-files',
  'secure-file-sharing',
  'send-large-video-files',
  'audio-file-sharing',
  'solutions',
  'file-sharing-for-video-editors',
  'file-sharing-for-photographers',
  'file-sharing-for-agencies',
  'video-file-sharing',
  'password-protected-file-sharing',
  'expire-and-one-time-download',
  'blog',
  'not-found',
  'transfer',
  // SEC-18: utility/error pages that must not be treated as transfer slugs
  'file-preview',
  '404-not-found',
]);

// Exact pathnames that must never appear in search engine results.
const NOINDEX_EXACT = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/downloads',
  '/file-preview',
  '/404-not-found',
]);

// Path prefixes whose pages must not be indexed (prefix or exact match).
// Trailing slash is stripped before comparison so both '/transfer/' and
// '/my-account' work consistently when checking startsWith.
const NOINDEX_PREFIXES = ['/my-account', '/transfer/'];

/** Auth flows and account area: must not be stored on shared CDNs (SEC-19). */
const SENSITIVE_AUTH_EXACT = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]);

function normalizePathname(pathname) {
  if (pathname !== '/' && pathname.endsWith('/')) {
    return pathname.replace(/\/+$/, '') || '/';
  }
  return pathname;
}

/**
 * Returns true for login/register/reset/verify and account paths (not transfer slugs).
 * Used for private, no-store caching on middleware-generated responses.
 *
 * @param {string} pathname
 */
export function isSensitiveAuthPath(pathname) {
  if (!pathname) return false;
  const norm = normalizePathname(pathname);
  if (SENSITIVE_AUTH_EXACT.has(norm)) return true;
  if (norm === '/my-account' || norm.startsWith('/my-account/')) return true;
  return false;
}

/**
 * Returns true when the given root-level slug is a file transfer short ID.
 * @param {string} slug - bare slug without a leading slash
 */
export function isTransferSlug(slug) {
  if (!slug || slug.includes('.') || slug.includes('/')) return false;
  if (STATIC_SLUGS.has(slug.toLowerCase())) return false;
  return /^[A-Za-z0-9_-]{4,16}$/.test(slug);
}

/**
 * Returns true when the given pathname must carry noindex/nofollow directives.
 * Covers exact paths, path prefixes (/my-account/*, /transfer/*), and
 * transfer short-ID slugs at the root (/:slug).
 *
 * Does NOT resolve .md markdown twins — callers should pass the resolved HTML
 * pathname when available (e.g. resolveMarkdownDocumentPath(pathname) ?? pathname).
 *
 * @param {string} pathname
 */
export function isNoindexPath(pathname) {
  if (!pathname) return false;
  if (NOINDEX_EXACT.has(pathname)) return true;
  for (const prefix of NOINDEX_PREFIXES) {
    const p = prefix.replace(/\/$/, '');
    if (pathname === p || pathname.startsWith(p + '/')) return true;
  }
  const bare = pathname.startsWith('/') ? pathname.slice(1) : pathname;
  return isTransferSlug(bare);
}
