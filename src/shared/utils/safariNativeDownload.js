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
 * Open a blank tab synchronously inside the click handler.
 * Safari drops user-gesture after awaits, so blob/<a>.click downloads fail;
 * a gesture-backed window.location assign still works.
 */
export function openDownloadPlaceholder() {
    if (typeof window === 'undefined' || !isSafariLike()) return null;
    try {
        return window.open('about:blank', '_blank');
    } catch {
        return null;
    }
}

export function navigateDownloadWindow(win, href) {
    if (!win || win.closed || !href) return false;
    try {
        win.location.replace(href);
        return true;
    } catch {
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
}

export function closeDownloadPlaceholder(win) {
    if (!win || win.closed) return;
    try {
        win.close();
    } catch {
        /* ignore */
    }
}
