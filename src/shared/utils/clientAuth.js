/** Read JWT from redux-persist or legacy localStorage key. */
export function getClientAuthToken() {
    if (typeof window === 'undefined') return null;

    try {
        const raw = localStorage.getItem('persist:root');
        if (raw) {
            const root = JSON.parse(raw);
            const auth = JSON.parse(root.auth || '{}');
            const token = auth.token;
            if (token && token !== 'null' && token !== 'undefined') {
                return token;
            }
        }
    } catch {
        /* ignore corrupt persist payload */
    }

    const legacy = localStorage.getItem('token');
    if (legacy && legacy !== 'null' && legacy !== 'undefined') {
        return legacy.replace(/^["']|["']$/g, '');
    }

    return null;
}

export function hasClientAuthSession(isAuthenticated, rehydrated) {
    if (isAuthenticated) return true;
    if (rehydrated === false) return false;
    if (rehydrated !== true) return null;
    return Boolean(getClientAuthToken());
}
