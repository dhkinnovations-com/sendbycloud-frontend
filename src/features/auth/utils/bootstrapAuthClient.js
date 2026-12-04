import { restoreSession } from '../../../store/authSlice';
import { sanitizeAuthForRestore } from './authPersistConsistency';
import { validateRestoredAuthSession } from './applyColdStartAuthValidation';
import {
    authDebugLog,
    snapshotFromAuthState,
    snapshotFromPersistedStorage,
} from './authDebug';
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
        window.localStorage.removeItem('sbc_auth_persist_epoch');
        delete window.document.documentElement.dataset.sbcAuth;
        window.document.documentElement.classList.remove('sbc-has-session');
        delete window.document.documentElement.dataset.sbcReactReady;
    }
}

/**
 * Apply persisted auth to Redux before the first React paint (prerender + hard refresh).
 *
 * Account-switch hardening: never overwrite a session that is already authenticated
 * in Redux with a different user identity from persisted storage. This prevents the
 * redux-persist rehydration race where a page refresh during account switch restores
 * Account A's persisted session on top of Account B's freshly-committed session.
 *
 * Rules applied in order:
 * 1. No persisted state → no-op.
 * 2. Persisted token expired → no-op (existing behaviour).
 * 3. Redux already has an authenticated session:
 *    a. Same token + valid sessionGenId → no-op (already bootstrapped, SEC-14).
 *    b. Different token → check identity: if persisted user ID differs from live
 *       Redux user ID, the persisted state belongs to a different account — skip it.
 *    c. Same token, missing sessionGenId → allow re-dispatch to generate a fresh ID.
 * 4. Redux has no authenticated session → apply persisted state normally.
 */
export function bootstrapAuthStoreFromStorage(store) {
    if (typeof window === 'undefined' || !store) return;

    authDebugLog('bootstrap.before', {
        persisted: snapshotFromPersistedStorage('bootstrap-before'),
        redux: snapshotFromAuthState(store.getState()?.auth, 'redux-bootstrap-before'),
    });

    const persistedRaw = readPersistedAuthSlice();
    const persisted = sanitizeAuthForRestore(persistedRaw);
    if (!persisted?.isAuthenticated) {
        authDebugLog('bootstrap.after', { skipped: true, reason: 'not_authenticated' });
        return;
    }

    const persistedToken = normalizeAuthToken(persisted.token);
    if (!persistedToken || isTokenExpired(persistedToken)) {
        authDebugLog('bootstrap.after', { skipped: true, reason: 'missing_or_expired_token' });
        return;
    }

    const current = store.getState()?.auth;

    if (current?.isAuthenticated) {
        const liveToken = normalizeAuthToken(current.token);

        // SEC-14: same token already in Redux with a valid session ID → nothing to do.
        if (liveToken === persistedToken && current.sessionGenId != null) return;

        // Account-switch guard: if the live Redux session has a known user and the
        // persisted user identity is different, the persisted state belongs to a
        // prior account. Do not overwrite the current session.
        const liveUserId = String(current.user?._id || current.user?.id || '');
        const persistedUserId = String(persisted.user?._id || persisted.user?.id || '');
        if (liveUserId && persistedUserId && liveUserId !== persistedUserId) {
            console.warn('[Auth] bootstrapAuthStoreFromStorage: persisted identity differs from live session — skipping rehydration to prevent account cross-contamination.');
            return;
        }

        // Different tokens but same (or unknown) user identity — allow re-dispatch so
        // a fresh sessionGenId is generated for the existing session (legacy upgrade path).
    }

    store.dispatch(
        restoreSession({
            token: persistedToken,
            user: persisted.user || null,
            sessionGenId: persisted.sessionGenId,
            persistEpoch: persisted.persistEpoch,
            loginTimestamp: persisted.loginTimestamp,
            tokenSequence: persisted.tokenSequence,
        }),
    );

    if (typeof window !== 'undefined') {
        try {
            window.localStorage.setItem('token', persistedToken);
        } catch {
            /* ignore */
        }
    }

    validateRestoredAuthSession(store, null);

    authDebugLog('bootstrap.after', {
        persisted: snapshotFromPersistedStorage('bootstrap-after'),
        redux: snapshotFromAuthState(store.getState()?.auth, 'redux-bootstrap-after'),
    });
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
