import { BASE_URL, home_url } from '../../app/constant';

const VIDEO_EXT = /\.(mp4|mov|avi|wmv|flv|webm|mkv|m4v)$/i;

/** Hosts that must not be used for browser `<a download>` (public CDN often blocks/resets). */
const UNRELIABLE_DOWNLOAD_HOSTS = ['cdn.sendbycloud.com'];

export function isPresignedStorageDownloadUrl(url) {
    if (!url || isUnreliableDirectDownloadUrl(url)) return false;
    try {
        const parsed = new URL(absolutizeTransferApiUrl(url));
        const host = parsed.hostname.toLowerCase();
        return (
            host.includes('r2.cloudflarestorage.com') ||
            host.includes('cloudflarestorage.com') ||
            parsed.search.includes('X-Amz-Algorithm=')
        );
    } catch {
        return false;
    }
}

export function isUnreliableDirectDownloadUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
        const host = new URL(absolutizeTransferApiUrl(url)).hostname.toLowerCase();
        return UNRELIABLE_DOWNLOAD_HOSTS.some(
            (h) => host === h || host.endsWith(`.${h}`)
        );
    } catch {
        return false;
    }
}

/** Prefer shortId for stream/preview APIs (works even when the URL bar uses Mongo _id). */
export function resolveStreamTransferId(routeId, transferDetails) {
    return (
        transferDetails?.shortId ||
        transferDetails?.transferDetails?.shortId ||
        routeId ||
        ''
    );
}

/** API paths must always hit transfer.sendbycloud.com, not the www SPA origin. */
export function absolutizeTransferApiUrl(url) {
    if (!url || typeof url !== 'string') return url;
    if (/^https?:\/\//i.test(url)) return url;
    if (url.startsWith('/')) return `${BASE_URL}${url}`;
    return url;
}

export function buildTransferStreamDownloadUrl({ transferId, objectKey, password, token }) {
    if (!transferId || !objectKey) return null;
    const params = new URLSearchParams();
    params.set('key', objectKey);
    if (password) params.set('password', password);
    if (token) params.set('token', token);
    return `${BASE_URL}${home_url}/stream/${encodeURIComponent(transferId)}?${params.toString()}`;
}

export function buildTransferStreamImageUrl({
    transferId,
    objectKey,
    password,
    width = 1200,
}) {
    if (!transferId || !objectKey) return null;
    const params = new URLSearchParams();
    params.set('key', objectKey);
    params.set('w', String(width));
    if (password) params.set('password', password);
    return `${BASE_URL}${home_url}/stream-image/${encodeURIComponent(transferId)}?${params.toString()}`;
}

export function buildDownloadApiUrl(path, { password, key } = {}) {
    const params = new URLSearchParams();
    if (key) params.set('key', key);
    if (password) params.set('password', password);
    const qs = params.toString();
    return `${BASE_URL}${path}${qs ? `?${qs}` : ''}`;
}

function isVideoFileName(name, storageKey) {
    const label = name || storageKey || '';
    return VIDEO_EXT.test(label);
}

function shouldProxyViaStream({ url, storageKey, fileName, transferId }) {
    if (!transferId || !storageKey) return false;
    if (isUnreliableDirectDownloadUrl(url)) return true;
    if (!url) return isVideoFileName(fileName, storageKey);
    if (url.startsWith('/')) return true;
    try {
        const parsed = new URL(absolutizeTransferApiUrl(url));
        if (parsed.pathname.includes('/api/transfer/stream/')) return true;
    } catch {
        return isVideoFileName(fileName, storageKey);
    }
    return false;
}

/**
 * URL safe for triggering a browser download (API host + encoded key query).
 */
export function resolveBrowserDownloadUrl({
    url,
    streamUrl,
    objectKey,
    key,
    fileName,
    transferId,
    password,
}) {
    const storageKey = objectKey || key;

    const absoluteEarly = absolutizeTransferApiUrl(url);
    if (isPresignedStorageDownloadUrl(absoluteEarly)) {
        return absoluteEarly;
    }

    if (shouldProxyViaStream({ url, storageKey, fileName, transferId })) {
        const streamDownload = buildTransferStreamDownloadUrl({
            transferId,
            objectKey: storageKey,
            password,
        });
        if (streamDownload) return streamDownload;
    }

    const absoluteUrl = absolutizeTransferApiUrl(url);
    if (absoluteUrl && !isUnreliableDirectDownloadUrl(absoluteUrl)) {
        return absoluteUrl;
    }

    const absoluteStream = absolutizeTransferApiUrl(streamUrl);
    const streamIsHls = absoluteStream && /\.m3u8(\?|$)/i.test(absoluteStream);
    if (
        absoluteStream &&
        !streamIsHls &&
        !isUnreliableDirectDownloadUrl(absoluteStream) &&
        !absoluteStream.startsWith(`${BASE_URL}${home_url}/stream/`)
    ) {
        return absoluteStream;
    }

    if (transferId && storageKey) {
        return buildTransferStreamDownloadUrl({
            transferId,
            objectKey: storageKey,
            password,
        });
    }

    return absoluteUrl || absoluteStream || null;
}

/** Final pass before assigning to `<a href>` (encode key, force API origin). */
export function prepareDownloadNavigateUrl(url, { transferId, objectKey, key, password } = {}) {
    const storageKey = objectKey || key;
    const resolved = resolveBrowserDownloadUrl({
        url,
        objectKey: storageKey,
        key: storageKey,
        transferId,
        password,
    });
    return resolved || absolutizeTransferApiUrl(url);
}
