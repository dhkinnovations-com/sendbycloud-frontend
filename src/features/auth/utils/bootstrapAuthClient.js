import { setCredentials } from '../../../store/authSlice';
import {
    hasAuthStorageHint,
    isTokenExpired,
    normalizeAuthToken,
    readPersistedAuthSlice,
} from './authSession';

export const SBC_LOGGED_IN_KEY = 'sbc_logged_in';

export function markLoggedInClient() {
    if (typeof window !== 'undefined') {
        window.localStorage.setItem(SBC_LOGGED_IN_KEY, '1');
        window.document.documentElement.dataset.sbcAuth = 'user';
    }
}

export function clearLoggedInClient() {
    if (typeof window !== 'undefined') {
        window.localStorage.removeItem(SBC_LOGGED_IN_KEY);
        delete window.document.documentElement.dataset.sbcAuth;
    }
}

/** Apply persisted auth to Redux before the first React paint (prerender + refresh). */
export function bootstrapAuthStoreFromStorage(store) {
    if (typeof window === 'undefined' || !store) return;

    const persisted = readPersistedAuthSlice();
    if (!persisted?.isAuthenticated) return;

    const token = normalizeAuthToken(persisted.token);
    if (!token || isTokenExpired(token)) return;

    const current = store.getState()?.auth;
    if (current?.isAuthenticated && normalizeAuthToken(current.token) === token) return;

    store.dispatch(
        setCredentials({
            token,
            user: persisted.user || null,
        }),
    );
}

/** Reserved for prerender hooks (no DOM hiding — React owns the auth slot). */
export function applyPrerenderAuthNavPatch() {
    if (typeof document === 'undefined' || !hasAuthStorageHint()) return;
    document.documentElement.dataset.sbcAuth = 'user';
}
