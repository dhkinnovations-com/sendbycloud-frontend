/** True Safari / iOS WebKit (not Chrome/Firefox/Edge on iOS branding). */
export function isSafariLike() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafariUa = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|EdgiOS|FxiOS|OPiOS|Android/i.test(ua);
    return isSafariUa || (isIOS && isSafariUa);
}
