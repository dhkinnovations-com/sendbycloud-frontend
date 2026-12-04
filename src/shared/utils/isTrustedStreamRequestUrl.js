import { BASE_URL } from '../../app/constant';

/** Exact pathname prefix for HLS / progressive stream controller. */
export const TRUSTED_STREAM_PATH_PREFIX = '/api/transfer/stream/';

const LOCAL_DEV_HOSTS = new Set(['localhost', '127.0.0.1']);

function defaultPortForProtocol(protocol) {
    if (protocol === 'https:') return '443';
    if (protocol === 'http:') return '80';
    return '';
}

function normalizePort(parsedUrl) {
    return parsedUrl.port || defaultPortForProtocol(parsedUrl.protocol);
}

/**
 * Trusted API origin derived from application BASE_URL (build-time configuration).
 * @returns {{ protocol: string, hostname: string, port: string } | null}
 */
export function getTrustedApiOrigin() {
    try {
        const parsed = new URL(BASE_URL);
        return {
            protocol: parsed.protocol,
            hostname: parsed.hostname.toLowerCase(),
            port: normalizePort(parsed),
        };
    } catch {
        return null;
    }
}

function isLocalDevelopmentOrigin(origin) {
    return origin && LOCAL_DEV_HOSTS.has(origin.hostname);
}

/**
 * Parse a request URL the same way the browser resolves relative stream URLs.
 */
export function parseStreamRequestUrl(rawUrl, baseUrl = BASE_URL) {
    if (rawUrl == null || typeof rawUrl !== 'string') return null;
    const trimmed = rawUrl.trim();
    if (!trimmed || trimmed.startsWith('blob:') || trimmed.startsWith('data:')) return null;

    const trusted = getTrustedApiOrigin();
    if (!trusted) return null;

    try {
        if (trimmed.startsWith('/')) {
            return new URL(trimmed, baseUrl);
        }
        if (trimmed.startsWith('//')) {
            return new URL(`${trusted.protocol}${trimmed}`);
        }
        return new URL(trimmed);
    } catch {
        return null;
    }
}

function originMatchesTrusted(parsed, trusted) {
    if (parsed.username || parsed.password) return false;
    if (parsed.hostname.toLowerCase() !== trusted.hostname) return false;
    if (parsed.protocol !== trusted.protocol) return false;
    if (normalizePort(parsed) !== trusted.port) return false;

    if (parsed.protocol === 'http:' && !isLocalDevelopmentOrigin(trusted)) {
        return false;
    }

    return true;
}

/**
 * True only for exact trusted API origin + /api/transfer/stream/… path.
 */
export function isTrustedStreamRequestUrl(rawUrl, options = {}) {
    const trusted = getTrustedApiOrigin();
    if (!trusted) return false;

    const parsed = parseStreamRequestUrl(rawUrl, options.baseUrl);
    if (!parsed) return false;
    if (!originMatchesTrusted(parsed, trusted)) return false;

    const pathname = parsed.pathname.endsWith('/')
        ? parsed.pathname
        : parsed.pathname;

    if (!pathname.startsWith(TRUSTED_STREAM_PATH_PREFIX)) return false;

    return true;
}

/** Transfer API paths that may use credentialed fetches (download + stream), same origin rules. */
const TRUSTED_TRANSFER_BACKEND_PREFIXES = [
    TRUSTED_STREAM_PATH_PREFIX,
    '/api/transfer/stream-image/',
    '/api/download/',
];

export function isTrustedTransferBackendRequestUrl(rawUrl, options = {}) {
    const trusted = getTrustedApiOrigin();
    if (!trusted) return false;

    const parsed = parseStreamRequestUrl(rawUrl, options.baseUrl);
    if (!parsed) return false;
    if (!originMatchesTrusted(parsed, trusted)) return false;

    return TRUSTED_TRANSFER_BACKEND_PREFIXES.some((prefix) =>
        parsed.pathname.startsWith(prefix),
    );
}

/**
 * Apply SBC stream authentication headers for HLS.js XHR (fail closed).
 */
export function applyTrustedStreamXhrAuth(xhr, url, authToken) {
    if (!isTrustedStreamRequestUrl(url)) return;

    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Sbc-Stream-Auth', 'true');

    if (authToken == null || authToken === '') return;

    let clean = String(authToken).replace(/^["']|["']$/g, '');
    if (clean.toLowerCase().startsWith('bearer ')) {
        clean = clean.slice(7).trim();
    }
    if (clean && clean !== 'undefined' && clean !== 'null') {
        xhr.setRequestHeader('Authorization', `Bearer ${clean}`);
    }
}