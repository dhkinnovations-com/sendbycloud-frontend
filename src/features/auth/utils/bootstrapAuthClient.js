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

/** Hide SSR/prerender guest auth pills before React replaces the tree. */
export function applyPrerenderAuthNavPatch() {
    if (typeof document === 'undefined' || !hasAuthStorageHint()) return;

    document.documentElement.dataset.sbcAuth = 'user';

    const name = (window.localStorage.getItem('name') || '').trim();
    if (name) {
        document.documentElement.dataset.sbcUserName = name;
    }

    const root = document.getElementById('root');
    if (!root || !root.hasChildNodes()) return;

    root.querySelectorAll('.global-navbar a[href="/login"], .global-navbar a[href="/register"]').forEach((el) => {
        const pill = el.closest('[class*="rounded-full"]');
        if (pill) {
            pill.style.setProperty('visibility', 'hidden', 'important');
        } else {
            el.style.setProperty('display', 'none', 'important');
        }
    });
}
