/** True Safari / iOS WebKit (not Chrome/Firefox/Edge on iOS branding). */
export function isSafariLike() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafariUa = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|EdgiOS|FxiOS|OPiOS|Android/i.test(ua);
    return isSafariUa || (isIOS && isSafariUa);
}

/**
 * Open a blank tab synchronously inside the click handler so Safari keeps
 * the user-gesture context across later awaits (API / presign resolution).
 */
export function openDownloadPlaceholder() {
    if (typeof window === 'undefined' || !isSafariLike()) return null;
    try {
        const win = window.open('about:blank', '_blank');
        if (!win) return null;
        try {
            win.document.write(
                '<!doctype html><html><head><meta charset="utf-8"><title>Downloading…</title></head>' +
                '<body style="font-family:system-ui,sans-serif;padding:24px;color:#334155">' +
                'Starting download…</body></html>'
            );
            win.document.close();
        } catch {
            /* cross-origin / opaque about:blank — still usable via location */
        }
        return win;
    } catch {
        return null;
    }
}

export function navigateDownloadWindow(win, href) {
    if (!win || win.closed || !href) return false;
    try {
        win.location.href = href;
        return true;
    } catch {
        try {
            win.close();
        } catch {
            /* ignore */
        }
        return false;
    }
}

export function closeDownloadPlaceholder(win) {
    if (!win || win.closed) return;
    try {
        win.close();
    } catch {
        /* ignore */
    }
}
