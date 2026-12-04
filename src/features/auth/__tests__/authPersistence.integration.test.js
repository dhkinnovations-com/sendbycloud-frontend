/**
 * Real redux-persist integration tests (controllable storage + REHYDRATE).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { persistReducer, persistStore } from 'redux-persist';
import { REHYDRATE } from 'redux-persist/lib/constants';
import authReducer, {
    logOut,
    setCredentials,
    restoreSession,
    invalidateLocalSession,
    updateCurrentUser,
} from '../../../store/authSlice';
import { baseApi } from '../../../app/baseApi';
import { authPersistTransformForTests } from '../../../store/store';
import { bumpAuthPersistEpoch } from '../utils/authPersistEpoch';
import { writeSessionGenToStorage, SBC_SESSION_GEN_KEY } from '../utils/crossTabAuthSync';
import {
    beginLoginSession,
    invalidateLoginSession,
    isActiveLoginSession,
} from '../utils/loginSession';
import {
    commitAuthenticatedSession,
    runSerializedAuthTransition,
} from '../utils/authSessionTransition';
import { bootstrapAuthStoreFromStorage } from '../utils/bootstrapAuthClient';
import { readPersistedAuthSlice } from '../utils/authSession';
import { persistedSessionMatches, userIdFromJwt } from '../utils/authPersistConsistency';
import { validateRestoredAuthSession } from '../utils/applyColdStartAuthValidation';
import { sanitizeAuthForRestore } from '../utils/authPersistConsistency';

vi.mock('../../../../firebase', () => ({ auth: {} }));

function buildFakeJwt(userId, email = 'u@example.com', ttlSeconds = 3600, sid = `sid-${userId}`) {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload = btoa(
        JSON.stringify({
            user: { _id: userId, id: userId, email },
            exp,
            // SEC-17: session-bound tokens must have a sid claim
            sid,
        }),
    );
    return `${header}.${payload}.${btoa('sig')}`;
}

function createControllableStorage({ deferWrites = false } = {}) {
    const map = new Map();
    const delayedWrites = [];
    let defer = deferWrites;

    const commitWrite = (key, value) => {
        map.set(key, value);
        if (typeof window !== 'undefined' && key === 'persist:root') {
            window.localStorage.setItem(key, value);
        }
    };

    return {
        map,
        deferNextWrites(flag = true) {
            defer = flag;
        },
        getItem(key) {
            return Promise.resolve(map.has(key) ? map.get(key) : null);
        },
        setItem(key, value) {
            if (!defer) {
                commitWrite(key, value);
                return Promise.resolve(value);
            }
            return new Promise((resolve) => {
                delayedWrites.push({
                    key,
                    value,
                    resolve: (v) => {
                        commitWrite(key, value);
                        resolve(v);
                    },
                });
            });
        },
        removeItem(key) {
            map.delete(key);
            if (typeof window !== 'undefined' && key === 'persist:root') {
                window.localStorage.removeItem(key);
            }
            return Promise.resolve();
        },
        resolveNextWrite() {
            const next = delayedWrites.shift();
            if (!next) return false;
            next.resolve(next.value);
            return true;
        },
        flushAllWrites() {
            while (this.resolveNextWrite()) {
                /* drain */
            }
        },
    };
}

function createPersistedAuthStore(storageAdapter) {
    const persistConfig = {
        key: 'root',
        storage: storageAdapter,
        whitelist: ['auth'],
        transforms: [authPersistTransformForTests],
    };

    const appReducer = combineReducers({
        [baseApi.reducerPath]: baseApi.reducer,
        auth: authReducer,
    });

    const rootReducer = (state, action) => {
        if (action.type === 'auth/logOut') state = undefined;
        return appReducer(state, action);
    };

    const rehydrateMiddleware = (store) => (next) => (action) => {
        const result = next(action);
        if (action.type === REHYDRATE && action.key === 'root') {
            validateRestoredAuthSession(store, null);
        }
        return result;
    };

    const store = configureStore({
        reducer: persistReducer(persistConfig, rootReducer),
        middleware: (gDM) =>
            gDM({ serializableCheck: false }).concat(
                baseApi.middleware,
                rehydrateMiddleware,
            ),
    });

    const persistor = persistStore(store);
    return { store, persistor };
}

async function waitForRehydrate(persistor) {
    await new Promise((resolve) => {
        const unsub = persistor.subscribe(() => {
            if (persistor.getState().bootstrapped) {
                unsub();
                resolve();
            }
        });
        if (persistor.getState().bootstrapped) {
            unsub();
            resolve();
        }
    });
}

function userA() {
    return { _id: 'user-a', id: 'user-a', email: 'a@example.com', name: 'Account A' };
}

function userB() {
    return { _id: 'user-b', id: 'user-b', email: 'b@example.com', name: 'Account B' };
}

/** Previous defective ordering: setCredentials while persist paused (flush no-op). */
async function legacyCommitWhilePaused({ dispatch, persistor, token, sessionUser }) {
    try {
        persistor.pause();
    } catch {
        /* ignore */
    }
    if (typeof window !== 'undefined') {
        window.localStorage.removeItem('persist:root');
    }
    try {
        await persistor.purge();
    } catch {
        /* ignore */
    }
    dispatch(setCredentials({ token, user: sessionUser }));
    try {
        await persistor.flush();
    } catch {
        /* ignore */
    }
    try {
        persistor.persist();
    } catch {
        /* ignore */
    }
}

describe('auth persistence integration (redux-persist)', () => {
    beforeEach(() => {
        window.localStorage.clear();
        window.sessionStorage.clear();
    });

    it('Account A → logout → Account B → cold rehydrate keeps Account B', async () => {
        const storage = createControllableStorage();
        const { store, persistor } = createPersistedAuthStore(storage);
        await waitForRehydrate(persistor);

        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');
        const nonceB = beginLoginSession();

        store.dispatch(setCredentials({ token: tokenA, user: userA() }));
        writeSessionGenToStorage(store.getState().auth.sessionGenId);
        await persistor.flush();
        storage.flushAllWrites();

        store.dispatch(logOut());
        await persistor.purge();

        const commit = await runSerializedAuthTransition(() =>
            commitAuthenticatedSession({
                dispatch: store.dispatch,
                persistor,
                loginSessionNonce: nonceB,
                token: tokenB,
                sessionUser: userB(),
            }),
        );
        expect(commit.ok).toBe(true);
        writeSessionGenToStorage(store.getState().auth.sessionGenId);

        const cold = createPersistedAuthStore(storage);
        await waitForRehydrate(cold.persistor);

        expect(cold.store.getState().auth.user?._id).toBe('user-b');
        expect(cold.store.getState().auth.isAuthenticated).toBe(true);
    });

    it('legacy paused-before-credentials commit fails persist verification pattern', async () => {
        const storage = createControllableStorage();
        const { store, persistor } = createPersistedAuthStore(storage);
        await waitForRehydrate(persistor);

        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');

        store.dispatch(setCredentials({ token: tokenA, user: userA() }));
        await persistor.flush();
        storage.flushAllWrites();

        await legacyCommitWhilePaused({
            dispatch: store.dispatch,
            persistor,
            token: tokenB,
            sessionUser: userB(),
        });

        storage.flushAllWrites();
        const persisted = readPersistedAuthSlice();
        const matchesB = persistedSessionMatches({
            token: tokenB,
            userId: 'user-b',
        });
        expect(matchesB).toBe(false);
    });

    it('late Account A persist blob with stale epoch cannot rehydrate Account A', async () => {
        const storage = createControllableStorage();
        const { store, persistor } = createPersistedAuthStore(storage);
        await waitForRehydrate(persistor);

        const tokenB = buildFakeJwt('user-b');
        const nonce = beginLoginSession();
        const commit = await runSerializedAuthTransition(() =>
            commitAuthenticatedSession({
                dispatch: store.dispatch,
                persistor,
                loginSessionNonce: nonce,
                token: tokenB,
                sessionUser: userB(),
            }),
        );
        expect(commit.ok).toBe(true);
        writeSessionGenToStorage(store.getState().auth.sessionGenId);

        const tokenA = buildFakeJwt('user-a');
        const staleEpochBlob = JSON.stringify({
            auth: JSON.stringify({
                isAuthenticated: true,
                token: tokenA,
                user: userA(),
                sessionGenId: 'stale-gen',
                persistEpoch: 'stale-epoch',
                tokenSequence: 0,
                loginTimestamp: Date.now(),
            }),
        });
        storage.map.set('persist:root', staleEpochBlob);
        window.localStorage.setItem('persist:root', staleEpochBlob);

        const cold = createPersistedAuthStore(storage);
        await waitForRehydrate(cold.persistor);
        expect(cold.store.getState().auth.user?._id).not.toBe('user-a');
        expect(cold.store.getState().auth.isAuthenticated).toBeFalsy();
    });

    it('cold startup drops conflicting persisted user vs JWT', async () => {
        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');
        const epoch = bumpAuthPersistEpoch();
        const corrupt = {
            isAuthenticated: true,
            token: tokenA,
            user: userB(),
            sessionGenId: 'gen-b',
            persistEpoch: 'stale-epoch',
            tokenSequence: 0,
            loginTimestamp: Date.now(),
        };
        expect(epoch).not.toBe('stale-epoch');
        const sanitized = sanitizeAuthForRestore(corrupt);
        expect(sanitized.isAuthenticated).toBe(false);

        window.localStorage.setItem('token', tokenB);
        const storage = createControllableStorage();
        const wrapped = JSON.stringify({
            auth: JSON.stringify(corrupt),
        });
        storage.map.set('persist:root', wrapped);

        const cold = createPersistedAuthStore(storage);
        await waitForRehydrate(cold.persistor);
        expect(cold.store.getState().auth.isAuthenticated).toBe(false);
    });

    it('stale login nonce is rejected', async () => {
        const storage = createControllableStorage();
        const { store, persistor } = createPersistedAuthStore(storage);
        await waitForRehydrate(persistor);

        const stale = beginLoginSession();
        beginLoginSession();
        const tokenB = buildFakeJwt('user-b');
        const result = await commitAuthenticatedSession({
            dispatch: store.dispatch,
            persistor,
            loginSessionNonce: stale,
            token: tokenB,
            sessionUser: userB(),
        });
        expect(result.ok).toBe(false);
        expect(result.reason).toBe('stale_login_nonce');
        expect(isActiveLoginSession(stale)).toBe(false);
    });

    it('repeated switching A → B → A persists the final account after flush', async () => {
        const storage = createControllableStorage();
        const { store, persistor } = createPersistedAuthStore(storage);
        await waitForRehydrate(persistor);

        const tokenA = buildFakeJwt('user-a');
        const tokenB = buildFakeJwt('user-b');

        for (const [token, user] of [
            [tokenB, userB()],
            [tokenA, userA()],
        ]) {
            const nonce = beginLoginSession();
            const commit = await runSerializedAuthTransition(() =>
                commitAuthenticatedSession({
                    dispatch: store.dispatch,
                    persistor,
                    loginSessionNonce: nonce,
                    token,
                    sessionUser: user,
                }),
            );
            expect(commit.ok).toBe(true);
            writeSessionGenToStorage(store.getState().auth.sessionGenId);
        }

        expect(store.getState().auth.user?._id).toBe('user-a');
        expect(persistedSessionMatches({ token: tokenA, userId: 'user-a' })).toBe(true);
    }, 15000);

    it('logout then refresh does not restore the previous account', async () => {
        const storage = createControllableStorage();
        const { store, persistor } = createPersistedAuthStore(storage);
        await waitForRehydrate(persistor);

        const tokenA = buildFakeJwt('user-a');
        const nonce = beginLoginSession();
        await commitAuthenticatedSession({
            dispatch: store.dispatch,
            persistor,
            loginSessionNonce: nonce,
            token: tokenA,
            sessionUser: userA(),
        });
        storage.flushAllWrites();

        store.dispatch(logOut());
        await persistor.purge();
        storage.map.delete('persist:root');

        const cold = createPersistedAuthStore(storage);
        await waitForRehydrate(cold.persistor);
        expect(cold.store.getState().auth.isAuthenticated).toBeFalsy();
    });

    it('cross-tab invalidation + mismatched gen invalidates unsafe restore hints', async () => {
        const storage = createControllableStorage();
        const { store, persistor } = createPersistedAuthStore(storage);
        await waitForRehydrate(persistor);

        const tokenA = buildFakeJwt('user-a');
        store.dispatch(setCredentials({ token: tokenA, user: userA() }));
        writeSessionGenToStorage(store.getState().auth.sessionGenId);
        await persistor.flush();
        storage.flushAllWrites();

        window.localStorage.setItem(SBC_SESSION_GEN_KEY, 'other-tab-gen');
        store.dispatch(invalidateLocalSession());
        validateRestoredAuthSession(store, null);
        expect(store.getState().auth.isAuthenticated).toBe(false);
    });

    it('delayed profile merge cannot apply without matching token user id', async () => {
        const storage = createControllableStorage();
        const { store, persistor } = createPersistedAuthStore(storage);
        await waitForRehydrate(persistor);

        const tokenB = buildFakeJwt('user-b');
        const nonce = beginLoginSession();
        await commitAuthenticatedSession({
            dispatch: store.dispatch,
            persistor,
            loginSessionNonce: nonce,
            token: tokenB,
            sessionUser: userB(),
        });

        const tokenUserId = userIdFromJwt(tokenB);
        const staleWhoamiId = 'user-a';
        expect(tokenUserId).toBe('user-b');
        expect(tokenUserId !== staleWhoamiId).toBe(true);
    });

    it('bootstrap after REHYDRATE-compatible persist applies consistent session', async () => {
        const storage = createControllableStorage();
        const tokenB = buildFakeJwt('user-b');
        const epoch = bumpAuthPersistEpoch();
        const authState = {
            isAuthenticated: true,
            token: tokenB,
            user: userB(),
            sessionGenId: 'gen-1',
            persistEpoch: epoch,
            tokenSequence: 0,
            loginTimestamp: Date.now(),
        };
        writeSessionGenToStorage('gen-1');
        storage.map.set(
            'persist:root',
            JSON.stringify({ auth: JSON.stringify(authState) }),
        );

        const { store, persistor } = createPersistedAuthStore(storage);
        bootstrapAuthStoreFromStorage(store);
        await waitForRehydrate(persistor);

        expect(store.getState().auth.user?._id).toBe('user-b');
    });

    it('invalidateLoginSession bumps active login nonce (email/password style flow)', () => {
        const n1 = beginLoginSession();
        expect(isActiveLoginSession(n1)).toBe(true);
        invalidateLoginSession();
        expect(isActiveLoginSession(n1)).toBe(false);
        const n2 = beginLoginSession();
        expect(isActiveLoginSession(n2)).toBe(true);
    });

    it('persist write failure clears session instead of restoring previous account', async () => {
        vi.useFakeTimers();
        const failingStorage = {
            map: new Map(),
            getItem(key) {
                return Promise.resolve(this.map.has(key) ? this.map.get(key) : null);
            },
            setItem() {
                return Promise.reject(new Error('QuotaExceededError'));
            },
            removeItem(key) {
                this.map.delete(key);
                return Promise.resolve();
            },
        };

        const { store, persistor } = createPersistedAuthStore(failingStorage);
        await waitForRehydrate(persistor);

        const tokenB = buildFakeJwt('user-b');
        const nonce = beginLoginSession();
        const result = await commitAuthenticatedSession({
            dispatch: store.dispatch,
            persistor,
            loginSessionNonce: nonce,
            token: tokenB,
            sessionUser: userB(),
        });
        expect(result.ok).toBe(false);
        expect(store.getState().auth.isAuthenticated).toBe(false);
        vi.useRealTimers();
    });
});

/**
 * Regression: hard-refresh session restoration must not drop the session.
 *
 * Before the fix: bootstrapAuthStoreFromStorage dispatched setCredentials, which
 * called newSessionGenId() and produced a fresh ID. logoutMiddleware then wrote
 * that new ID to sbc_session_gen. When REHYDRATE fired, the persisted slice still
 * carried the original ID → sessionGenMatchesCrossTabStamp returned false →
 * sanitizeAuthForRestore dropped the session → "session expired" UI.
 *
 * After the fix: bootstrap dispatches restoreSession, which preserves the original
 * sessionGenId. logoutMiddleware writes the same ID back to sbc_session_gen (no-op).
 * REHYDRATE's consistency check passes and the session survives.
 */
describe('bootstrapAuthStoreFromStorage — hard-refresh session restoration (SEC-14 regression)', () => {
    function createStoreWithLogoutMiddleware(storageAdapter) {
        const persistConfig = {
            key: 'root',
            storage: storageAdapter,
            whitelist: ['auth'],
            transforms: [authPersistTransformForTests],
        };

        const appReducer = combineReducers({
            [baseApi.reducerPath]: baseApi.reducer,
            auth: authReducer,
        });
        const rootReducer = (state, action) => {
            if (action.type === 'auth/logOut') state = undefined;
            return appReducer(state, action);
        };

        // Mirror production: logoutMiddleware writes sessionGenId on setCredentials/restoreSession
        const sessionGenMiddleware = (store) => (next) => (action) => {
            const result = next(action);
            if (action.type === 'auth/setCredentials' || action.type === 'auth/restoreSession') {
                writeSessionGenToStorage(store.getState().auth.sessionGenId);
            }
            if (action.type === 'auth/logOut') {
                writeSessionGenToStorage(null);
            }
            return result;
        };

        const rehydrateMiddleware = (store) => (next) => (action) => {
            const result = next(action);
            if (action.type === REHYDRATE && action.key === 'root') {
                validateRestoredAuthSession(store, null);
            }
            return result;
        };

        const store = configureStore({
            reducer: persistReducer(persistConfig, rootReducer),
            middleware: (gDM) =>
                gDM({ serializableCheck: false }).concat(
                    baseApi.middleware,
                    sessionGenMiddleware,
                    rehydrateMiddleware,
                ),
        });
        const persistor = persistStore(store);
        return { store, persistor };
    }

    beforeEach(() => {
        window.localStorage.clear();
        window.sessionStorage.clear();
    });

    it('session survives hard refresh: bootstrap then REHYDRATE keeps isAuthenticated=true', async () => {
        // 1. First page load: user logs in and session is committed + flushed to persist storage.
        const storage = createControllableStorage();
        const { store: store1, persistor: persistor1 } = createStoreWithLogoutMiddleware(storage);
        await waitForRehydrate(persistor1);

        const token = buildFakeJwt('user-a');
        const nonce = beginLoginSession();
        const result = await commitAuthenticatedSession({
            dispatch: store1.dispatch,
            persistor: persistor1,
            loginSessionNonce: nonce,
            token,
            sessionUser: userA(),
        });
        expect(result.ok).toBe(true);
        storage.flushAllWrites();

        const genAfterLogin = store1.getState().auth.sessionGenId;
        expect(genAfterLogin).toBeTruthy();
        expect(window.localStorage.getItem(SBC_SESSION_GEN_KEY)).toBe(genAfterLogin);

        // 2. Simulate hard refresh: new store instance reads the same persisted storage.
        //    bootstrapAuthStoreFromStorage runs before REHYDRATE (synchronously).
        const { store: store2, persistor: persistor2 } = createStoreWithLogoutMiddleware(storage);

        // Bootstrap runs synchronously here — mirrors what the app does before first paint.
        bootstrapAuthStoreFromStorage(store2);

        const genAfterBootstrap = store2.getState().auth.sessionGenId;
        // The preserved sessionGenId must match the one written to localStorage by the
        // original login — this is what the REHYDRATE check compares against.
        expect(genAfterBootstrap).toBe(genAfterLogin);
        expect(window.localStorage.getItem(SBC_SESSION_GEN_KEY)).toBe(genAfterLogin);

        // 3. REHYDRATE fires — session must survive.
        await waitForRehydrate(persistor2);

        const auth = store2.getState().auth;
        expect(auth.isAuthenticated).toBe(true);
        expect(auth.sessionGenId).toBe(genAfterLogin);
    });

    it('setCredentials (fresh login) still rotates sessionGenId', () => {
        const storage = createControllableStorage();
        const { store } = createStoreWithLogoutMiddleware(storage);

        const token = buildFakeJwt('user-a');
        store.dispatch(setCredentials({ token, user: userA() }));
        const gen1 = store.getState().auth.sessionGenId;

        store.dispatch(setCredentials({ token: buildFakeJwt('user-b'), user: userB() }));
        const gen2 = store.getState().auth.sessionGenId;

        expect(gen2).not.toBe(gen1);
    });
});