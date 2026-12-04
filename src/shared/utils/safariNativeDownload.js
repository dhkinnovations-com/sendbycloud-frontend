import { logBlockedUrl, resolveDownloadNavigateUrl } from './safeUrlPolicy';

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
 * Start a download without opening a new tab.
 *
 * Navigates the current tab to a URL that returns Content-Disposition: attachment.
 * Safari should save the file and keep this page open (no about:blank tab).
 */
export function triggerSameTabDownload(href) {
    if (!href || typeof window === 'undefined') return false;
    const safeHref = resolveDownloadNavigateUrl(href);
    if (!safeHref) {
        logBlockedUrl('safari-download', href);
        return false;
    }
    try {
        // Prefer <a> click in this tab (no target). Falls back to location.assign.
        const a = document.createElement('a');
        a.href = safeHref;
        a.style.cssText = 'display:none';
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        return true;
    } catch {
        try {
            window.location.assign(safeHref);
            return true;
        } catch {
            return false;
        }
    }
}
