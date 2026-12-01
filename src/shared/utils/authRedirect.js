const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'https://sendbycloud.com',
  'https://www.sendbycloud.com',
  'https://dev.sendbycloud.com',
  'https://creator.sendbycloud.com',
];

export function getAllowedAuthRedirectOrigins() {
  const fromEnv = (import.meta.env.VITE_AUTH_REDIRECT_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  const main = (import.meta.env.VITE_APP_URL || window.location?.origin || '')
    .trim()
    .replace(/\/+$/, '');
  const creator = (import.meta.env.VITE_CREATOR_STUDIO_URL || '')
    .trim()
    .replace(/\/+$/, '');

  return [...new Set([...DEFAULT_ALLOWED_ORIGINS, ...fromEnv, main, creator].filter(Boolean))];
}

/**
 * @returns {{ type: 'relative', url: string } | { type: 'absolute', url: string } | null}
 */
export function sanitizeAuthRedirect(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    if (trimmed.length > 512) return null;
    return { type: 'relative', url: trimmed };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) return null;
  const allowed = getAllowedAuthRedirectOrigins();
  if (!allowed.includes(parsed.origin)) return null;
  if (trimmed.length > 2048) return null;

  return { type: 'absolute', url: parsed.href };
}

export function buildLoginUrlWithNext(targetUrl) {
  const main =
    (import.meta.env.VITE_APP_URL || '').replace(/\/+$/, '') ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://sendbycloud.com');

  const redirect = sanitizeAuthRedirect(targetUrl) || { type: 'absolute', url: main };
  const next = redirect.type === 'relative' ? redirect.url : redirect.url;

  const params = new URLSearchParams();
  params.set('next', next);
  return `${main}/login?${params.toString()}`;
}
