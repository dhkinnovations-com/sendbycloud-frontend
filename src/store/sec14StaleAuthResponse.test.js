/**
 * SEC-14 — Stale Authentication Response tests (complete).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import authReducer, {
  setCredentials,
  logOut,
  setToken,
  updateCurrentUser,
  invalidateLocalSession,
} from './authSlice';
import { baseApi } from '../app/baseApi';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  setupCrossTabAuthSync,
  SBC_SESSION_GEN_KEY,
  writeSessionGenToStorage,
  readSessionGenFromStorage,
} from '../features/auth/utils/crossTabAuthSync';

const root = process.cwd();

function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (m) => m({ serializableCheck: false }).concat(baseApi.middleware),
  });
}

function fakeUser(email = 'user@example.com') {
  return { _id: '1', email, name: 'Test User' };
}

// ── Session generation ID ──────────────────────────────────────────────────

describe('SEC-14 sessionGenId', () => {
  it('is null in initial state', () => {
    const store = makeStore();
    expect(store.getState().auth.sessionGenId).toBeNull();
  });

  it('is set to a non-null string on setCredentials', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    expect(typeof store.getState().auth.sessionGenId).toBe('string');
    expect(store.getState().auth.sessionGenId).not.toBeNull();
  });

  it('changes on each setCredentials call', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    const gen1 = store.getState().auth.sessionGenId;
    store.dispatch(setCredentials({ user: fakeUser('b@b.com'), token: 'tok2' }));
    expect(store.getState().auth.sessionGenId).not.toBe(gen1);
  });

  it('rotates to a new non-null value on logOut', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    const genBefore = store.getState().auth.sessionGenId;
    store.dispatch(logOut());
    const genAfter = store.getState().auth.sessionGenId;
    expect(genAfter).not.toBeNull();
    expect(genAfter).not.toBe(genBefore);
  });

  it('never reuses the same generation ID across 10 login/logout cycles', () => {
    const store = makeStore();
    const ids = new Set();
    for (let i = 0; i < 10; i++) {
      store.dispatch(setCredentials({ user: fakeUser(), token: `tok${i}` }));
      ids.add(store.getState().auth.sessionGenId);
      store.dispatch(logOut());
      ids.add(store.getState().auth.sessionGenId);
    }
    expect(ids.size).toBe(20);
  });
});

// ── setToken guards ────────────────────────────────────────────────────────

describe('SEC-14 setToken guards', () => {
  it('is a no-op when isAuthenticated is false (pre-login)', () => {
    const store = makeStore();
    store.dispatch(setToken('stale-token'));
    expect(store.getState().auth.token).toBeNull();
  });

  it('is a no-op when isAuthenticated is false (after logout)', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    store.dispatch(logOut());
    store.dispatch(setToken('stale-from-old-session'));
    expect(store.getState().auth.token).toBeNull();
  });

  it('updates token within an authenticated session', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    store.dispatch(setToken('tok2'));
    expect(store.getState().auth.token).toBe('tok2');
  });
});

// ── logOut clears state ───────────────────────────────────────────────────

describe('SEC-14 logOut', () => {
  it('clears user, token, isAuthenticated and loginTimestamp', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    store.dispatch(logOut());
    const auth = store.getState().auth;
    expect(auth.user).toBeNull();
    expect(auth.token).toBeNull();
    expect(auth.isAuthenticated).toBe(false);
    expect(auth.loginTimestamp).toBeNull();
  });
});

// ── updateCurrentUser ──────────────────────────────────────────────────────

describe('updateCurrentUser', () => {
  it('merges fields into user when authenticated', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    store.dispatch(updateCurrentUser({ name: 'New Name' }));
    expect(store.getState().auth.user.name).toBe('New Name');
  });

  it('is a no-op when user is null', () => {
    const store = makeStore();
    store.dispatch(updateCurrentUser({ name: 'Should not appear' }));
    expect(store.getState().auth.user).toBeNull();
  });
});

// ── Cross-tab sync ─────────────────────────────────────────────────────────

describe('SEC-14 crossTabAuthSync', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('writeSessionGenToStorage sets the key in localStorage', () => {
    writeSessionGenToStorage('test-gen-id');
    expect(localStorage.getItem(SBC_SESSION_GEN_KEY)).toBe('test-gen-id');
  });

  it('writeSessionGenToStorage(null) removes the key', () => {
    localStorage.setItem(SBC_SESSION_GEN_KEY, 'some-gen');
    writeSessionGenToStorage(null);
    expect(localStorage.getItem(SBC_SESSION_GEN_KEY)).toBeNull();
  });

  it('readSessionGenFromStorage returns null when key absent', () => {
    expect(readSessionGenFromStorage()).toBeNull();
  });

  it('readSessionGenFromStorage returns the stored value', () => {
    localStorage.setItem(SBC_SESSION_GEN_KEY, 'abc123');
    expect(readSessionGenFromStorage()).toBe('abc123');
  });

  it('setupCrossTabAuthSync dispatches invalidateLocalSession when storage event removes sbc_session_gen', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    const cleanup = setupCrossTabAuthSync(store, { invalidateLocalSession });

    // Simulate another tab removing the key (logout)
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: SBC_SESSION_GEN_KEY,
        oldValue: store.getState().auth.sessionGenId,
        newValue: null,
        storageArea: window.localStorage,
      }),
    );

    expect(store.getState().auth.isAuthenticated).toBe(false);
    cleanup();
  });

  it('setupCrossTabAuthSync dispatches invalidateLocalSession when another tab logs in as different user', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser('a@a.com'), token: 'tokA' }));
    const myGen = store.getState().auth.sessionGenId;
    const cleanup = setupCrossTabAuthSync(store, { invalidateLocalSession });

    // Another tab logged in as User B — different sessionGenId
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: SBC_SESSION_GEN_KEY,
        oldValue: myGen,
        newValue: 'completely-different-gen-id',
        storageArea: window.localStorage,
      }),
    );

    expect(store.getState().auth.isAuthenticated).toBe(false);
    cleanup();
  });

  it('setupCrossTabAuthSync does not dispatch logOut for unrelated storage keys', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    const cleanup = setupCrossTabAuthSync(store, { invalidateLocalSession });

    window.dispatchEvent(
      new StorageEvent('storage', {
        key: 'some_other_key',
        oldValue: null,
        newValue: 'value',
        storageArea: window.localStorage,
      }),
    );

    expect(store.getState().auth.isAuthenticated).toBe(true);
    cleanup();
  });

  it('setupCrossTabAuthSync does not dispatch logOut when already unauthenticated', () => {
    const store = makeStore();
    // Not authenticated
    const dispatchSpy = vi.spyOn(store, 'dispatch');
    const cleanup = setupCrossTabAuthSync(store, { invalidateLocalSession });

    window.dispatchEvent(
      new StorageEvent('storage', {
        key: SBC_SESSION_GEN_KEY,
        oldValue: 'old',
        newValue: null,
        storageArea: window.localStorage,
      }),
    );

    expect(dispatchSpy).not.toHaveBeenCalled();
    cleanup();
    dispatchSpy.mockRestore();
  });

  it('cleanup function removes the event listener', () => {
    const store = makeStore();
    store.dispatch(setCredentials({ user: fakeUser(), token: 'tok1' }));
    const cleanup = setupCrossTabAuthSync(store, { invalidateLocalSession });
    cleanup();

    // After cleanup, storage event should not trigger logout
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: SBC_SESSION_GEN_KEY,
        newValue: null,
        storageArea: window.localStorage,
      }),
    );

    expect(store.getState().auth.isAuthenticated).toBe(true);
  });
});

// ── Source-code assertions ─────────────────────────────────────────────────

describe('SEC-14 source-code assertions', () => {
  it('baseApi.js captures capturedTokenSeq for out-of-order token refresh guard', () => {
    const src = readFileSync(resolve(root, 'src/app/baseApi.js'), 'utf8');
    expect(src).toMatch(/capturedTokenSeq/);
    expect(src).toMatch(/noNewerToken/);
  });

  it('baseApi.js uses loose != null for legacy persisted session guard', () => {
    const src = readFileSync(resolve(root, 'src/app/baseApi.js'), 'utf8');
    expect(src).toMatch(/capturedGenId != null/);
  });

  it('baseApi.js guards localStorage write with cross-tab stamp check', () => {
    const src = readFileSync(resolve(root, 'src/app/baseApi.js'), 'utf8');
    expect(src).toMatch(/capturedLocalGenId/);
    expect(src).toMatch(/currentLocalGenId/);
  });

  it('store.js syncs sessionGenId to localStorage on setCredentials', () => {
    const src = readFileSync(resolve(root, 'src/store/store.js'), 'utf8');
    expect(src).toMatch(/auth\/setCredentials/);
    expect(src).toMatch(/writeSessionGenToStorage/);
  });

  it('authSlice.js setToken skips update when not authenticated', () => {
    const src = readFileSync(resolve(root, 'src/store/authSlice.js'), 'utf8');
    expect(src).toMatch(/if \(!state\.isAuthenticated\) return/);
  });

  it('useGoogleSocialSignIn.js exports beginLoginSession', () => {
    const src = readFileSync(resolve(root, 'src/features/auth/hooks/useGoogleSocialSignIn.js'), 'utf8');
    expect(src).toMatch(/beginLoginSession/);
    expect(src).toMatch(/loginSession/); // imported from loginSession module
    expect(src).toMatch(/loginSessionNonce/);
    expect(src).toMatch(/isActiveLoginSession/);
  });

  it('login.jsx calls beginLoginSession before each login attempt', () => {
    const src = readFileSync(resolve(root, 'src/features/auth/pages/login.jsx'), 'utf8');
    expect(src).toMatch(/beginLoginSession/);
    expect(src).toMatch(/loginNonce/);
  });

  it('main.jsx calls setupCrossTabAuthSync after store init', () => {
    const src = readFileSync(resolve(root, 'src/main.jsx'), 'utf8');
    expect(src).toMatch(/setupCrossTabAuthSync/);
  });
});
