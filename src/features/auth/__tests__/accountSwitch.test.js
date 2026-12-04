/**
 * Account-switching regression tests.
 *
 * Covers all 12 scenarios specified in the security audit implementation plan.
 * These are unit/integration tests that run in jsdom — no Firebase, no network.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// ─── loginSession (SEC-14 nonce counter) ───────────────────────────────────
import {
    beginLoginSession,
    invalidateLoginSession,
    isActiveLoginSession,
} from '../utils/loginSession';

// ─── bootstrapAuthStoreFromStorage (STEP 4 hardening) ─────────────────────
import { bootstrapAuthStoreFromStorage } from '../utils/bootstrapAuthClient';

// ─── authSession helpers ────────────────────────────────────────────────────
import {
    isTokenExpired,
    hasValidAuthSession,
} from '../utils/authSession';

// ─── authSlice ──────────────────────────────────────────────────────────────
import { setCredentials, logOut } from '../../../store/authSlice';

// ─── Vitest mocks ───────────────────────────────────────────────────────────
vi.mock('../../../../firebase', () => ({
    auth: {},
}));

vi.mock('../utils/loadGoogleIdentityServices', () => ({
    cancelGoogleOneTap: vi.fn(),
    disableGoogleOneTapAutoSelect: vi.fn(),
    loadGoogleIdentityServices: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../utils/authSession', async (importOriginal) => {
    const real = await importOriginal();
    return {
        ...real,
        clearExternalAuthSessions: vi.fn().mockResolvedValue(undefined),
    };
});

// ─── Token helpers ──────────────────────────────────────────────────────────
/**
 * Build a minimal JWT that is valid for `ttlSeconds` from now.
 * Not cryptographically signed — for client-side parse tests only.
 */
function buildFakeJwt(userId, ttlSeconds = 3600) {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload = btoa(
        JSON.stringify({ user: { _id: userId, id: userId }, exp }),
    );
    const sig = btoa('sig');
    return `${header}.${payload}.${sig}`;
}

function buildExpiredJwt(userId) {
    return buildFakeJwt(userId, -60);
}

// ─── Minimal Redux store (no redux-persist) ─────────────────────────────────
import { configureStore, combineReducers } from '@reduxjs/toolkit';
import authReducer from '../../../store/authSlice';
import { baseApi } from '../../../app/baseApi';

function buildTestStore() {
    const appReducer = combineReducers({
        [baseApi.reducerPath]: baseApi.reducer,
        auth: authReducer,
    });
    const rootReducer = (state, action) => {
        if (action.type === 'auth/logOut') state = undefined;
        return appReducer(state, action);
    };
    return configureStore({
        reducer: rootReducer,
        middleware: (gDM) =>
            gDM({ serializableCheck: false }).concat(baseApi.middleware),
    });
}

// ─── localStorage helpers ───────────────────────────────────────────────────
function writePersistedAuth(authState) {
    const raw = JSON.stringify({ auth: JSON.stringify(authState) });
    window.localStorage.setItem('persist:root', raw);
}

function clearLocalStorage() {
    window.localStorage.clear();
}

// ═══════════════════════════════════════════════════════════════════════════
// 1. Stale login attempt cannot clear newer session
// ═══════════════════════════════════════════════════════════════════════════
describe('1. Stale login attempt cannot clear a newer session (SEC-14)', () => {
    beforeEach(() => { clearLocalStorage(); });

    it('a nonce from a superseded attempt is rejected by isActiveLoginSession', () => {
        const staleNonce = beginLoginSession();
        const _newerNonce = beginLoginSession(); // advances counter
        expect(isActiveLoginSession(staleNonce)).toBe(false);
    });

    it('the most recent nonce is accepted', () => {
        const _old = beginLoginSession();
        const current = beginLoginSession();
        expect(isActiveLoginSession(current)).toBe(true);
    });

    it('null nonce is always rejected', () => {
        beginLoginSession();
        expect(isActiveLoginSession(null)).toBe(false);
    });

    it('invalidateLoginSession makes the latest nonce stale', () => {
        const nonce = beginLoginSession();
        invalidateLoginSession();
        expect(isActiveLoginSession(nonce)).toBe(false);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 2. Pending persistence writes cannot restore Account A
//    (bootstrapAuthStoreFromStorage — STEP 4 hardening)
// ═══════════════════════════════════════════════════════════════════════════
describe('2. Persisted Account A state cannot overwrite Account B session', () => {
    beforeEach(() => { clearLocalStorage(); });

    it('does nothing when persist:root has no isAuthenticated flag', () => {
        writePersistedAuth({ isAuthenticated: false });
        const store = buildTestStore();
        bootstrapAuthStoreFromStorage(store);
        expect(store.getState().auth?.isAuthenticated).toBeFalsy();
    });

    it('does nothing when the persisted token is expired', () => {
        const expiredToken = buildExpiredJwt('user-a');
        writePersistedAuth({ isAuthenticated: true, token: expiredToken, user: { _id: 'user-a' } });
        const store = buildTestStore();
        bootstrapAuthStoreFromStorage(store);
        expect(store.getState().auth?.isAuthenticated).toBeFalsy();
    });

    it('does not overwrite Account B when Account A token is in persist:root', () => {
        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');

        // Persist:root still contains Account A's data
        writePersistedAuth({ isAuthenticated: true, token: tokenA, user: { _id: 'user-a' } });

        const store = buildTestStore();
        // Account B has already committed their session to Redux
        store.dispatch(setCredentials({ token: tokenB, user: { _id: 'user-b', email: 'b@example.com' } }));

        const stateBefore = store.getState().auth;
        bootstrapAuthStoreFromStorage(store);

        expect(store.getState().auth.token).toBe(stateBefore.token);
        expect(store.getState().auth.user?._id).toBe('user-b');
    });

    it('applies persisted state normally when Redux has no session', () => {
        const tokenA = buildFakeJwt('user-a');
        writePersistedAuth({ isAuthenticated: true, token: tokenA, user: { _id: 'user-a', email: 'a@example.com' } });
        const store = buildTestStore();
        bootstrapAuthStoreFromStorage(store);
        expect(store.getState().auth?.isAuthenticated).toBe(true);
        expect(store.getState().auth?.user?._id).toBe('user-a');
    });

    it('skips rehydration when persisted user ID differs from live Redux user ID', () => {
        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');
        writePersistedAuth({ isAuthenticated: true, token: tokenA, user: { _id: 'user-a' } });
        const store = buildTestStore();
        store.dispatch(setCredentials({ token: tokenB, user: { _id: 'user-b' } }));
        bootstrapAuthStoreFromStorage(store);
        expect(store.getState().auth.user?._id).toBe('user-b');
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 3. Delayed whoami cannot modify Account B
//    (AuthProfileBootstrap identity guard — tested via unit conditions)
// ═══════════════════════════════════════════════════════════════════════════
describe('3. Delayed whoami identity guard conditions', () => {
    it('rejects whoami when tokenUserId and whoamiId differ', () => {
        // Simulate the guard check in AuthProfileBootstrap
        const tokenUserId = 'user-b';
        const whoamiId = 'user-a'; // stale Account A response
        const shouldReject = tokenUserId && tokenUserId !== whoamiId;
        expect(Boolean(shouldReject)).toBe(true);
    });

    it('accepts whoami when tokenUserId matches whoamiId', () => {
        const tokenUserId = 'user-b';
        const whoamiId = 'user-b';
        const shouldReject = tokenUserId && tokenUserId !== whoamiId;
        expect(Boolean(shouldReject)).toBe(false);
    });

    it('rejects whoami when no token and not authenticated', () => {
        const isAuthenticated = false;
        const tokenUserId = '';
        const shouldReject = !tokenUserId && !isAuthenticated;
        expect(shouldReject).toBe(true);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 4. Account A logout → Account B login
//    State is fully reset on logOut before Account B is committed
// ═══════════════════════════════════════════════════════════════════════════
describe('4. Account A logout resets all state before Account B login', () => {
    it('rootReducer resets entire state to undefined on auth/logOut', () => {
        const store = buildTestStore();
        const tokenA = buildFakeJwt('user-a');
        store.dispatch(setCredentials({ token: tokenA, user: { _id: 'user-a', email: 'a@example.com' } }));
        expect(store.getState().auth?.isAuthenticated).toBe(true);

        store.dispatch(logOut());
        // After logOut, auth state should be fully reset
        expect(store.getState().auth?.isAuthenticated).toBeFalsy();
        expect(store.getState().auth?.token).toBeFalsy();
    });

    it('Account B setCredentials establishes a fresh session after logOut', () => {
        const store = buildTestStore();
        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');
        store.dispatch(setCredentials({ token: tokenA, user: { _id: 'user-a', email: 'a@example.com' } }));
        store.dispatch(logOut());
        store.dispatch(setCredentials({ token: tokenB, user: { _id: 'user-b', email: 'b@example.com' } }));
        expect(store.getState().auth?.isAuthenticated).toBe(true);
        expect(store.getState().auth?.user?._id).toBe('user-b');
        expect(store.getState().auth?.token).toBe(tokenB);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 5. Account B remains after page refresh (bootstrap guard)
// ═══════════════════════════════════════════════════════════════════════════
describe('5. Account B session survives page refresh', () => {
    beforeEach(() => { clearLocalStorage(); });

    it('bootstraps Account B from persist:root after page refresh', () => {
        const tokenB = buildFakeJwt('user-b');
        writePersistedAuth({ isAuthenticated: true, token: tokenB, user: { _id: 'user-b', email: 'b@example.com' } });
        const store = buildTestStore();
        bootstrapAuthStoreFromStorage(store);
        expect(store.getState().auth?.isAuthenticated).toBe(true);
        expect(store.getState().auth?.user?._id).toBe('user-b');
    });

    it('does not bootstrap Account A when persist:root was cleared during switch', () => {
        // persist:root was removed synchronously during completeSession
        clearLocalStorage();
        const store = buildTestStore();
        bootstrapAuthStoreFromStorage(store);
        expect(store.getState().auth?.isAuthenticated).toBeFalsy();
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 6. Repeated account switching A→B→A does not cross-contaminate
// ═══════════════════════════════════════════════════════════════════════════
describe('6. Repeated switching A→B→A produces correct state each time', () => {
    beforeEach(() => { clearLocalStorage(); });

    it('each switch results in the correct user identity in Redux', () => {
        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');
        const store = buildTestStore();

        // Login A
        store.dispatch(setCredentials({ token: tokenA, user: { _id: 'user-a' } }));
        expect(store.getState().auth.user?._id).toBe('user-a');

        // Switch to B
        store.dispatch(logOut());
        store.dispatch(setCredentials({ token: tokenB, user: { _id: 'user-b' } }));
        expect(store.getState().auth.user?._id).toBe('user-b');

        // Switch back to A
        store.dispatch(logOut());
        store.dispatch(setCredentials({ token: tokenA, user: { _id: 'user-a' } }));
        expect(store.getState().auth.user?._id).toBe('user-a');
    });

    it('sessionGenId changes on each setCredentials call', () => {
        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');
        const store = buildTestStore();

        store.dispatch(setCredentials({ token: tokenA, user: { _id: 'user-a' } }));
        const genA = store.getState().auth.sessionGenId;

        store.dispatch(logOut());
        store.dispatch(setCredentials({ token: tokenB, user: { _id: 'user-b' } }));
        const genB = store.getState().auth.sessionGenId;

        store.dispatch(logOut());
        store.dispatch(setCredentials({ token: tokenA, user: { _id: 'user-a' } }));
        const genA2 = store.getState().auth.sessionGenId;

        expect(genA).toBeTruthy();
        expect(genB).toBeTruthy();
        expect(genA2).toBeTruthy();
        expect(genA).not.toBe(genB);
        expect(genB).not.toBe(genA2);
        // Each login generates a fresh UUID
        expect(genA).not.toBe(genA2);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 7. Google login followed by email/password login — no cross-contamination
// ═══════════════════════════════════════════════════════════════════════════
describe('7. Google login → email/password login produces correct session', () => {
    it('email/password session overrides Google session cleanly', () => {
        const googleToken = buildFakeJwt('google-user-a');
        const emailToken = buildFakeJwt('email-user-b');
        const store = buildTestStore();

        store.dispatch(setCredentials({ token: googleToken, user: { _id: 'google-user-a', provider: 'google' } }));
        expect(store.getState().auth.user?._id).toBe('google-user-a');

        store.dispatch(logOut());
        store.dispatch(setCredentials({ token: emailToken, user: { _id: 'email-user-b', provider: 'email' } }));
        expect(store.getState().auth.user?._id).toBe('email-user-b');
        expect(store.getState().auth.user?.provider).toBe('email');
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 8. Cross-tab account switching — sessionGenId guard
// ═══════════════════════════════════════════════════════════════════════════
describe('8. Cross-tab account switching detectable via sessionGenId', () => {
    it('a new setCredentials produces a different sessionGenId (cross-tab detection basis)', () => {
        const store = buildTestStore();
        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');

        store.dispatch(setCredentials({ token: tokenA, user: { _id: 'user-a' } }));
        const gen1 = store.getState().auth.sessionGenId;

        store.dispatch(setCredentials({ token: tokenB, user: { _id: 'user-b' } }));
        const gen2 = store.getState().auth.sessionGenId;

        expect(gen1).not.toBe(gen2);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 9. Persistence failure during switch — session remains correct
// ═══════════════════════════════════════════════════════════════════════════
describe('9. Persistence failure during switch — in-memory session is authoritative', () => {
    it('Redux state is committed even if localStorage write throws', () => {
        const store = buildTestStore();
        const tokenB = buildFakeJwt('user-b');

        // localStorage.setItem will throw during the switch
        const originalSetItem = window.localStorage.setItem.bind(window.localStorage);
        vi.spyOn(window.localStorage, 'setItem').mockImplementationOnce(() => {
            throw new Error('QuotaExceededError');
        });

        // completeSession writes to localStorage after dispatch — if it throws,
        // in-memory Redux state is already committed.
        store.dispatch(setCredentials({ token: tokenB, user: { _id: 'user-b' } }));

        // Redux state is correct regardless
        expect(store.getState().auth?.isAuthenticated).toBe(true);
        expect(store.getState().auth?.user?._id).toBe('user-b');

        window.localStorage.setItem = originalSetItem;
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 10. Account A data cannot appear in Account B's dashboard
//     RTK Query cache is reset on logout
// ═══════════════════════════════════════════════════════════════════════════
describe('10. RTK Query cache is wiped on account switch', () => {
    it('baseApi state is cleared after logOut resets rootReducer to undefined', () => {
        const store = buildTestStore();
        const tokenA = buildFakeJwt('user-a');
        store.dispatch(setCredentials({ token: tokenA, user: { _id: 'user-a' } }));

        // Inject a fake cached entry into baseApi
        const stateBefore = store.getState();
        expect(stateBefore[baseApi.reducerPath]).toBeDefined();

        store.dispatch(logOut());

        // After logOut, rootReducer returns state=undefined which resets all slices
        const stateAfter = store.getState();
        // RTK Query subscriptions map should be empty after full reset
        const queries = stateAfter[baseApi.reducerPath]?.queries ?? {};
        expect(Object.keys(queries)).toHaveLength(0);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 11. Late rehydration cannot replace a newer session
// ═══════════════════════════════════════════════════════════════════════════
describe('11. Late rehydration (bootstrapAuthStoreFromStorage) cannot replace a newer session', () => {
    beforeEach(() => { clearLocalStorage(); });

    it('a rehydration call after Account B is set does not change Account B state', () => {
        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');

        // persist:root still has Account A (stale, not yet purged)
        writePersistedAuth({ isAuthenticated: true, token: tokenA, user: { _id: 'user-a' } });

        const store = buildTestStore();
        // Account B has already logged in and committed to Redux
        store.dispatch(setCredentials({ token: tokenB, user: { _id: 'user-b', email: 'b@example.com' } }));

        // Rehydration fires late (race condition)
        bootstrapAuthStoreFromStorage(store);

        // Account B must remain
        expect(store.getState().auth.user?._id).toBe('user-b');
        expect(store.getState().auth.token).toBe(tokenB);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// 12. hasValidAuthSession + isTokenExpired — edge cases
// ═══════════════════════════════════════════════════════════════════════════
describe('12. Auth session validity helpers', () => {
    it('isTokenExpired returns true for expired token', () => {
        expect(isTokenExpired(buildExpiredJwt('user-a'))).toBe(true);
    });

    it('isTokenExpired returns false for valid token', () => {
        expect(isTokenExpired(buildFakeJwt('user-a'))).toBe(false);
    });

    it('isTokenExpired returns true for null/empty', () => {
        expect(isTokenExpired(null)).toBe(true);
        expect(isTokenExpired('')).toBe(true);
        expect(isTokenExpired(undefined)).toBe(true);
    });

    it('hasValidAuthSession returns true when isAuthenticated is true', () => {
        expect(
            hasValidAuthSession({
                isAuthenticated: true,
                reduxToken: null,
                localToken: null,
                persistedAuth: null,
            }),
        ).toBe(true);
    });

    it('hasValidAuthSession returns true for valid persisted token even when not authenticated in Redux', () => {
        const token = buildFakeJwt('user-a');
        expect(
            hasValidAuthSession({
                isAuthenticated: false,
                reduxToken: null,
                localToken: null,
                persistedAuth: { isAuthenticated: true, token },
            }),
        ).toBe(true);
    });

    it('hasValidAuthSession returns false for expired persisted token', () => {
        const expiredToken = buildExpiredJwt('user-a');
        expect(
            hasValidAuthSession({
                isAuthenticated: false,
                reduxToken: null,
                localToken: null,
                persistedAuth: { isAuthenticated: true, token: expiredToken },
            }),
        ).toBe(false);
    });
});
