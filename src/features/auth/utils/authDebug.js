/**
 * Development-only authentication diagnostics. Never logs secrets.
 * Disabled in production builds (import.meta.env.DEV === false).
 */
import { userIdFromJwt } from './authPersistConsistency';
import { readPersistedAuthSlice } from './authSession';
import { readSessionGenFromStorage } from './crossTabAuthSync';
import { readAuthPersistEpoch } from './authPersistEpoch';

const PREFIX = '[SBC-AUTH-DEBUG]';
/** Bump when debug instrumentation changes so you can confirm the dev server picked up the build. */
export const AUTH_DEBUG_TRACE_VERSION = '2026-12-04-trace-v1';

function safeRead(fn) {
    try {
        return fn();
    } catch {
        return null;
    }
}

export function isAuthDebugEnabled() {
    // Browser dev only — not production, not Vitest (teardown can tear down `window`).
    return Boolean(import.meta.env.DEV && !import.meta.env.VITEST);
}

export function maskEmail(email) {
    const raw = String(email || '').trim();
    if (!raw || !raw.includes('@')) return raw ? '***' : '';
    const [local, domain] = raw.split('@');
    const head = local.slice(0, 2);
    const tail = local.length > 1 ? local.slice(-1) : '';
    return `${head}***${tail}@${domain}`;
}

export function summarizeToken(token) {
    const t = typeof token === 'string' ? token.trim() : '';
    if (!t) {
        return { present: false, userId: '', tokenFingerprint: '' };
    }
    const userId = userIdFromJwt(t) || '';
    const fingerprint = `${t.length}ch:${t.slice(0, 4)}…${t.slice(-4)}`;
    return { present: true, userId, tokenFingerprint: fingerprint };
}

export function readStandaloneTokenMeta() {
    if (typeof window === 'undefined') return summarizeToken('');
    try {
        return summarizeToken(window.localStorage.getItem('token') || '');
    } catch {
        return summarizeToken('');
    }
}

export function authIdentitySnapshot({
    user = null,
    token = null,
    isAuthenticated = null,
    sessionGenId = null,
    persistEpoch = null,
    source = 'unknown',
} = {}) {
    const tokenMeta = summarizeToken(token);
    const userId =
        String(user?._id || user?.id || tokenMeta.userId || '').trim() || '';
    return {
        ts: new Date().toISOString(),
        source,
        isAuthenticated: isAuthenticated ?? null,
        userId: userId || null,
        emailMasked: maskEmail(user?.email),
        sessionGenId: sessionGenId ?? null,
        persistEpoch: persistEpoch ?? null,
        crossTabSessionGen: safeRead(() => readSessionGenFromStorage()),
        authPersistEpoch: safeRead(() => readAuthPersistEpoch()),
        token: tokenMeta,
        standaloneToken: readStandaloneTokenMeta(),
    };
}

export function snapshotFromAuthState(auth, source = 'redux') {
    if (!auth) return authIdentitySnapshot({ source });
    return authIdentitySnapshot({
        user: auth.user,
        token: auth.token,
        isAuthenticated: auth.isAuthenticated,
        sessionGenId: auth.sessionGenId,
        persistEpoch: auth.persistEpoch,
        source,
    });
}

export function snapshotFromPersistedStorage(source = 'persist:root') {
    const persisted = readPersistedAuthSlice();
    if (!persisted) {
        return authIdentitySnapshot({ source, isAuthenticated: false });
    }
    return authIdentitySnapshot({
        user: persisted.user,
        token: persisted.token,
        isAuthenticated: persisted.isAuthenticated,
        sessionGenId: persisted.sessionGenId,
        persistEpoch: persisted.persistEpoch,
        source,
    });
}

export function authDebugLog(phase, detail = {}) {
    if (!isAuthDebugEnabled()) return;
    try {
        console.info(PREFIX, phase, detail);
    } catch {
        /* ignore */
    }
}

/** Call once at application startup (development only). */
export function authDebugLogStartup({ apiBaseUrl, origin }) {
    if (!isAuthDebugEnabled()) return;
    authDebugLog('startup', {
        traceVersion: AUTH_DEBUG_TRACE_VERSION,
        mode: import.meta.env.MODE,
        dev: import.meta.env.DEV,
        prod: import.meta.env.PROD,
        apiBaseUrl: apiBaseUrl || null,
        pageOrigin: origin || (typeof window !== 'undefined' ? window.location.origin : null),
        href: typeof window !== 'undefined' ? window.location.href : null,
        reduxAuthBeforeBootstrap: snapshotFromPersistedStorage('localStorage-before-bootstrap'),
    });
}

export function resolveApiTokenSource(getState) {
    const state =
        typeof getState === 'function' ? getState() : getState;
    const reduxToken = state?.auth?.token;
    if (reduxToken) {
        return { source: 'redux.auth.token', token: reduxToken };
    }
    if (typeof window !== 'undefined') {
        const ls = window.localStorage.getItem('token');
        if (ls) {
            return { source: 'localStorage.token', token: ls };
        }
    }
    const persisted = readPersistedAuthSlice();
    if (persisted?.token) {
        return { source: 'persist:root.auth.token', token: persisted.token };
    }
    return { source: 'none', token: null };
}