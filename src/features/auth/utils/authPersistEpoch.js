export const SBC_AUTH_PERSIST_EPOCH_KEY = 'sbc_auth_persist_epoch';

export function bumpAuthPersistEpoch() {
    if (typeof window === 'undefined') {
        return `ssr-${Date.now()}`;
    }
    const value =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    try {
        window.localStorage.setItem(SBC_AUTH_PERSIST_EPOCH_KEY, value);
    } catch {
        // ignore
    }
    return value;
}

export function readAuthPersistEpoch() {
    if (typeof window === 'undefined') return null;
    try {
        return window.localStorage.getItem(SBC_AUTH_PERSIST_EPOCH_KEY);
    } catch {
        return null;
    }
}

export function clearAuthPersistEpoch() {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.removeItem(SBC_AUTH_PERSIST_EPOCH_KEY);
    } catch {
        // ignore
    }
}