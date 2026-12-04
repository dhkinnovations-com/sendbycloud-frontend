import { isSensitiveAuthPath } from './robotsPolicy.js';

/**
 * SEC-19: Centralized cache policy for middleware-generated responses.
 *
 * Rules:
 * - Known harmless cookies (consent, analytics) do NOT trigger private caching.
 * - Transfer-access cookies (sbc_xfer_*) and Authorization headers trigger private.
 * - Any unknown cookie is treated conservatively: private.
 * - CDN-Cache-Control and Vercel-CDN-Cache-Control are set explicitly to prevent
 *   CDN-layer overrides of private caching decisions.
 *
 * The backend authenticates via Authorization: Bearer <JWT> — not cookies.
 * Cookie names confirmed from source:
 *   sbc_cookie_consent  — analytics consent flag (harmless)
 *   sbc_xfer_<shortId>  — HttpOnly transfer access grant (sensitive)
 *   _ga, _gid, _fbp     — Google/Meta analytics (harmless)
 *   __utma, __utmb …    — Legacy Google Analytics (harmless)
 */

// Cookie name prefixes/names that are harmless analytics or consent signals.
// Source: sbc-frontend/src/shared/components/PrivacyBanner.jsx,
//         common analytics SDKs referenced in vercel.json CSP.
const HARMLESS_COOKIE_PREFIXES = [
  'sbc_cookie_consent',  // exact name
  '_ga',                 // Google Analytics (_ga, _gai, _gac_*)
  '_gid',
  '_gat',
  '_fbp',                // Meta pixel
  '_fbc',
  '__utma',              // Legacy GA
  '__utmb',
  '__utmc',
  '__utmz',
  '__utmt',
];

// Cookie name prefixes that indicate authentication or sensitive session state.
// Source: sbc-backend/utils/transferAccess.js (TRANSFER_ACCESS_COOKIE_PREFIX = 'sbc_xfer_')
const SENSITIVE_COOKIE_PREFIXES = [
  'sbc_xfer_',   // transfer access grant (HttpOnly, per-transfer JWT)
];

/**
 * Parse a raw Cookie header string into an array of cookie names.
 * @param {string|null} cookieHeader
 * @returns {string[]}
 */
function parseCookieNames(cookieHeader) {
  if (!cookieHeader) return [];
  return cookieHeader
    .split(';')
    .map(c => c.trim().split('=')[0].trim())
    .filter(Boolean);
}

/**
 * Returns true when a cookie name is a known harmless analytics/consent cookie.
 * @param {string} name
 */
function isHarmlessCookie(name) {
  return HARMLESS_COOKIE_PREFIXES.some(p => name === p || name.startsWith(p));
}

/**
 * Returns true when a cookie name indicates authentication or transfer access.
 * @param {string} name
 */
function isSensitiveCookie(name) {
  return SENSITIVE_COOKIE_PREFIXES.some(p => name.startsWith(p));
}

/**
 * Determine whether a request carries authentication or sensitive session state.
 *
 * Returns 'private' when:
 *   - An Authorization header is present (Bearer JWT auth used by the backend).
 *   - A transfer-access cookie (sbc_xfer_*) is present.
 *   - Any cookie of unknown type is present (conservative default).
 *
 * Returns 'public' when:
 *   - No cookies and no Authorization header.
 *   - Only known-harmless analytics/consent cookies are present.
 *
 * @param {Request} request
 * @returns {'public' | 'private'}
 */
export function requestCacheScope(request) {
  if (request.headers.get('authorization')) return 'private';

  const cookieNames = parseCookieNames(request.headers.get('cookie'));
  if (cookieNames.length === 0) return 'public';

  for (const name of cookieNames) {
    if (isSensitiveCookie(name)) return 'private';
    if (!isHarmlessCookie(name)) return 'private'; // unknown → conservative
  }
  return 'public';
}

/**
 * Returns the Cache-Control value appropriate for a given scope and default.
 *
 * @param {'public' | 'private'} scope
 * @param {string} [publicValue] - Cache-Control for public responses.
 * @returns {string}
 */
export function cacheControlForScope(scope, publicValue = 'public, max-age=0, must-revalidate') {
  return scope === 'private' ? 'private, no-store' : publicValue;
}

/**
 * Apply cache headers to a Headers object.
 * When private: also sets CDN-Cache-Control and Vercel-CDN-Cache-Control to no-store
 * so CDN layers cannot override the private directive with a cached entry.
 *
 * @param {Headers} headers - Mutable Headers instance to modify in place.
 * @param {'public' | 'private'} scope
 * @param {string} [publicValue]
 */
export function applyCacheHeaders(headers, scope, publicValue) {
  const cc = cacheControlForScope(scope, publicValue);
  headers.set('Cache-Control', cc);
  if (scope === 'private') {
    headers.set('CDN-Cache-Control', 'no-store');
    headers.set('Vercel-CDN-Cache-Control', 'no-store');
  }
}

/**
 * Cache scope for middleware responses: auth/token paths are always private;
 * transfer slugs and marketing pages still use request-based scoping.
 *
 * @param {Request} request
 * @param {string} pathname — resolved HTML pathname (not .md twin)
 */
export function middlewareCacheScope(request, pathname) {
  const url = new URL(request.url);
  if (url.searchParams.has('token')) return 'private';
  if (isSensitiveAuthPath(pathname)) return 'private';
  return requestCacheScope(request);
}
