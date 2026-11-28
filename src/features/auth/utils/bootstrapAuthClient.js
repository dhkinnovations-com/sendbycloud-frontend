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
        window.localStorage.removeItem('token');
        window.localStorage.removeItem('name');
        window.localStorage.removeItem('profileImage');
        window.localStorage.removeItem('profilePicture');
        window.localStorage.removeItem('senderEmail');
        delete window.document.documentElement.dataset.sbcAuth;
        window.document.documentElement.classList.remove('sbc-has-session');
        delete window.document.documentElement.dataset.sbcReactReady;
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

/** Hide prerendered guest navbar chrome before React replaces the tree. */
export function applyPrerenderAuthNavPatch() {
    if (typeof document === 'undefined' || !hasAuthStorageHint()) return;

    document.documentElement.classList.add('sbc-has-session');
    document.documentElement.dataset.sbcAuth = 'user';
    document.getElementById('sbc-auth-boot-shim')?.remove();

    document
        .querySelectorAll('.global-navbar div:has(> a[href="/secure-file-sharing"])')
        .forEach((pill) => {
            pill.style.setProperty('display', 'none', 'important');
        });

    document.querySelectorAll(
        '.global-navbar a[href="/login"], .global-navbar a[href="/register"]',
    ).forEach((link) => {
        link.style.setProperty('display', 'none', 'important');
        let pill = link.parentElement;
        while (pill && pill !== document.body) {
            if (
                pill.classList?.contains('sbc-nav-guest') ||
                (pill.className && String(pill.className).includes('rounded-full'))
            ) {
                pill.style.setProperty('display', 'none', 'important');
                break;
            }
            pill = pill.parentElement;
        }
    });
}
