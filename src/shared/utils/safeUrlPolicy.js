/**
 * SEC-23: Central URL validation — purpose-specific policies (fail closed).
 */
import {
  getTrustedApiOrigin,
  isTrustedTransferBackendRequestUrl,
  parseStreamRequestUrl,
} from './isTrustedStreamRequestUrl';
import { sanitizeUrlString } from '../monitoring/sentrySanitize';

export class SafeUrlError extends Error {
  constructor(message = 'URL is not allowed', code = 'UNSAFE_URL') {
    super(message);
    this.name = 'SafeUrlError';
    this.code = code;
  }
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const STORAGE_HOST_SUFFIXES = [
  'r2.cloudflarestorage.com',
  'cloudflarestorage.com',
  'backblazeb2.com',
  'aliyuncs.com',
];

const CDN_HOST_SUFFIXES = ['cdn.sendbycloud.com'];

function readExtraStorageHosts() {
  const raw = import.meta.env?.VITE_ALLOWED_STORAGE_HOST_SUFFIXES || '';
  return raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

function allStorageSuffixes() {
  return [...STORAGE_HOST_SUFFIXES, ...readExtraStorageHosts()];
}

function decodeForInspection(raw) {
  if (typeof raw !== 'string') return '';
  let value = raw.trim();
  for (let i = 0; i < 4; i++) {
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

function blockedDangerousScheme(inspected) {
  return /^(javascript|vbscript|file|data)(:|%3a)/i.test(inspected);
}

function parseHttpUrl(raw, baseUrl) {
  if (raw == null || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:')) return null;

  const inspected = decodeForInspection(trimmed);
  if (blockedDangerousScheme(inspected)) return null;

  try {
    if (trimmed.startsWith('//')) {
      const trusted = getTrustedApiOrigin();
      const protocol = trusted?.protocol || 'https:';
      return new URL(`${protocol}${trimmed}`);
    }
    const base = baseUrl || (typeof window !== 'undefined' ? window.location.origin : 'https://localhost');
    if (trimmed.startsWith('/')) {
      return new URL(trimmed, base);
    }
    return new URL(trimmed);
  } catch {
    return null;
  }
}

function hasEmbeddedCredentials(parsed) {
  return Boolean(parsed?.username || parsed?.password);
}

function hostnameMatchesSuffix(hostname, suffix) {
  const h = String(hostname || '').toLowerCase();
  const s = String(suffix || '').toLowerCase();
  return h === s || h.endsWith(`.${s}`);
}

export function isAllowedStorageHostname(hostname) {
  if (!hostname) return false;
  return allStorageSuffixes().some((s) => hostnameMatchesSuffix(hostname, s));
}

export function isTrustedAppBackendUrl(raw) {
  return isTrustedTransferBackendRequestUrl(raw);
}

export function isAppGeneratedBlobUrl(raw) {
  return typeof raw === 'string' && raw.startsWith('blob:');
}

const ALLOWED_RASTER_DATA_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/webp',
]);

/** Approved raster data: URLs for inline previews (not navigation). */
export function resolveRasterDataImageUrl(raw) {
  if (raw == null || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = /^data:([^;,]+)(?:;[^,]*)?;base64,/i.exec(trimmed);
  if (!match) return null;
  const mime = match[1].trim().toLowerCase();
  if (!ALLOWED_RASTER_DATA_MIME.has(mime)) return null;
  if (mime.includes('svg') || mime.includes('html')) return null;
  return trimmed;
}

/** Normalize bare domains to https:// for external CTAs (after safety checks). */
export function normalizeBareDomainToHttps(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || /^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.toLowerCase().startsWith('mailto:')) return trimmed;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

/**
 * External navigation (CTA overlays): https, http on localhost only, mailto.
 */
export function resolveNavigationUrl(raw, baseUrl) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;

  const inspected = decodeForInspection(trimmed);
  if (blockedDangerousScheme(inspected)) return null;

  if (/^mailto:/i.test(trimmed)) {
    const emailPart = trimmed.slice(7).split('?')[0].trim();
    if (!emailPart || emailPart.includes('\0')) return null;
    return trimmed;
  }

  const normalized = normalizeBareDomainToHttps(trimmed);
  const parsed = parseHttpUrl(normalized, baseUrl);
  if (!parsed) return null;
  if (hasEmbeddedCredentials(parsed)) return null;

  if (parsed.protocol === 'https:') return parsed.toString();
  if (parsed.protocol === 'http:' && LOCAL_HOSTS.has(parsed.hostname.toLowerCase())) {
    return parsed.toString();
  }
  return null;
}

function isRelativeAppPath(raw) {
  return typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//');
}

/**
 * Storage object download hosts (hostname allowlist — not query-string heuristics).
 */
export function isStorageDownloadUrl(raw, baseUrl) {
  const parsed = parseHttpUrl(raw, baseUrl);
  if (!parsed || parsed.protocol !== 'https:') return false;
  if (hasEmbeddedCredentials(parsed)) return false;
  return isAllowedStorageHostname(parsed.hostname);
}

/**
 * Remote Internet-shortcut style links: https only, no credentials.
 */
export function resolveRemoteFileUrl(raw, baseUrl) {
  const parsed = parseHttpUrl(raw, baseUrl);
  if (!parsed || parsed.protocol !== 'https:') return null;
  if (hasEmbeddedCredentials(parsed)) return null;
  return parsed.toString();
}

/**
 * Browser download / iframe / Safari assign / fetch (non-credentialed) targets.
 */
export function resolveDownloadNavigateUrl(raw, baseUrl, { allowRemoteHttps = true } = {}) {
  if (isAppGeneratedBlobUrl(raw)) return raw;

  const dataImg = resolveRasterDataImageUrl(raw);
  if (dataImg) return null;

  if (isTrustedAppBackendUrl(raw)) return parseStreamRequestUrl(raw, baseUrl)?.toString() || null;

  if (isRelativeAppPath(raw)) {
    const trusted = getTrustedApiOrigin();
    const apiBase = baseUrl || (trusted ? `${trusted.protocol}//${trusted.hostname}${trusted.port && !['80', '443'].includes(trusted.port) ? `:${trusted.port}` : ''}` : '');
    if (!apiBase) return null;
    const parsed = parseHttpUrl(raw, apiBase);
    if (!parsed) return null;
    if (isTrustedAppBackendUrl(parsed.toString())) return parsed.toString();
    return null;
  }

  const parsed = parseHttpUrl(raw, baseUrl);
  if (!parsed) return null;
  if (hasEmbeddedCredentials(parsed)) return null;

  if (isTrustedAppBackendUrl(parsed.toString())) return parsed.toString();
  if (isStorageDownloadUrl(parsed.toString(), baseUrl)) return parsed.toString();

  if (allowRemoteHttps && parsed.protocol === 'https:') return parsed.toString();

  if (parsed.protocol === 'http:' && LOCAL_HOSTS.has(parsed.hostname.toLowerCase())) {
    return parsed.toString();
  }

  return null;
}

/**
 * Credentialed fetch / preview blob resolution (SEC-04 + SEC-21).
 */
export function resolvePreviewFetchUrl(raw, baseUrl) {
  if (isAppGeneratedBlobUrl(raw)) return raw;
  const dataImg = resolveRasterDataImageUrl(raw);
  if (dataImg) return dataImg;
  if (!raw) return null;

  if (isTrustedAppBackendUrl(raw)) {
    return parseStreamRequestUrl(raw, baseUrl)?.toString() || null;
  }

  const remote = resolveRemoteFileUrl(raw, baseUrl);
  if (remote) return remote;

  if (isStorageDownloadUrl(raw, baseUrl)) return parseHttpUrl(raw, baseUrl)?.toString() || null;

  return null;
}

/** HLS manifest / progressive media element src (trusted API or storage only). */
export function resolveMediaPlaybackUrl(raw, baseUrl) {
  if (isAppGeneratedBlobUrl(raw)) return raw;
  if (!raw) return null;

  if (isTrustedAppBackendUrl(raw)) {
    return parseStreamRequestUrl(raw, baseUrl)?.toString() || null;
  }

  if (isStorageDownloadUrl(raw, baseUrl)) {
    return parseHttpUrl(raw, baseUrl)?.toString() || null;
  }

  const parsed = parseHttpUrl(raw, baseUrl);
  if (parsed?.protocol === 'http:' && LOCAL_HOSTS.has(parsed.hostname.toLowerCase())) {
    return parsed.toString();
  }

  return null;
}

/** OAuth / account linking redirects from trusted backend responses. */
export function resolveOAuthRedirectUrl(raw) {
  const parsed = parseHttpUrl(raw);
  if (!parsed) return null;
  if (parsed.protocol !== 'https:') return null;
  if (hasEmbeddedCredentials(parsed)) return null;
  return parsed.toString();
}

export function isAllowedDeepLink(raw) {
  const s = String(raw || '').trim();
  return /^sbc:\/\//i.test(s);
}

export function assertDownloadNavigationUrl(raw, options = {}) {
  const resolved = resolveDownloadNavigateUrl(raw, options.baseUrl, options);
  if (!resolved) {
    throw new SafeUrlError('This download link is not allowed', 'DOWNLOAD_URL_BLOCKED');
  }
  return resolved;
}

export function logBlockedUrl(context, raw) {
  console.warn(`[SEC-23] Blocked URL (${context}):`, sanitizeUrlString(String(raw || '')));
}