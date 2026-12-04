/** SEC-22 Phase B: safe password-protection indicator (never rely on plaintext password field). */
export function isTransferPasswordProtected(entry) {
    if (!entry) return false;
    if (entry.hasPassword === true || entry.isProtected === true) return true;
    return !!(entry.password && String(entry.password).length > 0);
}