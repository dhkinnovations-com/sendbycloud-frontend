/** Stored in player `error` state when progressive MOV cannot play. */
export const MOV_UNSUPPORTED_ERROR = 'MOV_UNSUPPORTED';

export const MOV_UNSUPPORTED_UI = {
    title: "Can't play MOV in this browser",
    description:
        'QuickTime (.mov) files are not supported for in-browser playback here. Download the file to watch it on your device.',
};

export function isMovUnsupportedError(error) {
    return error === MOV_UNSUPPORTED_ERROR;
}

export const isHlsSource = (url) => {
    if (!url) return false;
    const s = String(url);
    if (s.includes('.m3u8')) return true;
    try {
        const parsed = new URL(s, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
        const key = parsed.searchParams.get('key') || '';
        if (key.includes('.m3u8')) return true;
        return /\.m3u8(\?|$)/i.test(parsed.pathname);
    } catch {
        return /\.m3u8(\?|$)/i.test(s);
    }
};

export function isMovFileName(name) {
    if (!name || typeof name !== 'string') return false;
    const base = name.split('?')[0].split('#')[0].trim();
    return /\.mov$/i.test(base);
}

export function extractNameFromPlaybackUrl(url) {
    if (!url) return '';
    try {
        const parsed = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
        const key = parsed.searchParams.get('key');
        if (key) {
            const decoded = decodeURIComponent(key);
            return decoded.split('/').pop() || decoded;
        }
        const pathLeaf = parsed.pathname.split('/').pop() || '';
        return decodeURIComponent(pathLeaf);
    } catch {
        return '';
    }
}

/** True when playback uses the original QuickTime file (not HLS/transcoded). */
export function isProgressiveMovSource(src, title) {
    if (!src || isHlsSource(src)) return false;
    if (isMovFileName(title)) return true;
    const fromUrl = extractNameFromPlaybackUrl(src);
    if (isMovFileName(fromUrl)) return true;
    return /\.mov(\?|$)/i.test(String(src));
}

export function canBrowserPlayMovProgressive() {
    if (typeof document === 'undefined') return false;
    const video = document.createElement('video');
    const quicktime = video.canPlayType('video/quicktime');
    return quicktime === 'probably' || quicktime === 'maybe';
}

/** Non-null => block progressive load and show this message. */
export function getProgressiveMovPlaybackBlockReason(src, title) {
    if (!isProgressiveMovSource(src, title)) return null;
    if (canBrowserPlayMovProgressive()) return null;
    return MOV_UNSUPPORTED_ERROR;
}

export function messageForVideoElementError({ src, title, isHls = false }) {
    if (isHls) return 'Failed to load video stream.';
    if (isProgressiveMovSource(src, title)) {
        if (!canBrowserPlayMovProgressive()) {
            return MOV_UNSUPPORTED_ERROR;
        }
        return MOV_UNSUPPORTED_ERROR;
    }
    return 'Failed to load video source.';
}
