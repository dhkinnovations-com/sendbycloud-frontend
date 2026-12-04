/**
 * SEC-12 — JWT decoding and expiration handling tests (frontend).
 *
 * These tests cover the client-side utility functions only.
 * Client-side decoding is used for UX hints (navbar, session guards) only —
 * it is never treated as cryptographic verification; the backend enforces
 * signature and expiry on every protected API call.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
    decodeJwtPayload,
    isTokenExpired,
    hasValidAuthSession,
    hasAuthStorageHint,
    normalizeAuthToken,
} from './authSession';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build a minimal JWT-shaped string with the given payload.
 * The signature segment is a placeholder — this is not a valid signed JWT and
 * must never be used to test cryptographic verification.
 */
function buildFakeJwt(payload) {
    const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const body = btoa(JSON.stringify(payload));
    return `${header}.${body}.fakesig`;
}

/** Build a Base64url-encoded payload (no padding, - and _ chars). */
function buildBase64UrlJwt(payload) {
    const toBase64url = (obj) =>
        btoa(JSON.stringify(obj))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
    const header = toBase64url({ alg: 'HS256', typ: 'JWT' });
    const body = toBase64url(payload);
    return `${header}.${body}.fakesig`;
}

const NOW_SECS = () => Math.floor(Date.now() / 1000);
const future = () => NOW_SECS() + 3600;
const past = () => NOW_SECS() - 3600;

// ---------------------------------------------------------------------------
// decodeJwtPayload
// ---------------------------------------------------------------------------
describe('decodeJwtPayload', () => {
    it('decodes a standard Base64 JWT payload', () => {
        const token = buildFakeJwt({ sub: 'user1', exp: future() });
        const payload = decodeJwtPayload(token);
        expect(payload).not.toBeNull();
        expect(payload.sub).toBe('user1');
    });

    it('decodes a Base64url payload (- and _ characters, no padding)', () => {
        // Base64url chars must be normalized before atob
        const token = buildBase64UrlJwt({ sub: 'user_name-id', exp: future() });
        const payload = decodeJwtPayload(token);
        expect(payload).not.toBeNull();
        expect(payload.sub).toBe('user_name-id');
    });

    it('returns null for a completely empty string', () => {
        expect(decodeJwtPayload('')).toBeNull();
    });

    it('returns null for a non-string value', () => {
        expect(decodeJwtPayload(null)).toBeNull();
        expect(decodeJwtPayload(undefined)).toBeNull();
        expect(decodeJwtPayload(42)).toBeNull();
    });

    it('returns null for a JWT with only one segment', () => {
        expect(decodeJwtPayload('onlyone')).toBeNull();
    });

    it('returns null for a JWT with a non-JSON payload segment', () => {
        expect(decodeJwtPayload('header.!!!.sig')).toBeNull();
    });

    it('returns null when the decoded payload is not an object', () => {
        // A payload that decodes to a JSON primitive
        const arrayPayload = btoa(JSON.stringify([1, 2, 3]));
        expect(decodeJwtPayload(`h.${arrayPayload}.s`)).toBeNull();
    });

    it('strips Bearer prefix before decoding', () => {
        const inner = buildFakeJwt({ sub: 'u', exp: future() });
        const payload = decodeJwtPayload(`Bearer ${inner}`);
        expect(payload?.sub).toBe('u');
    });
});

// ---------------------------------------------------------------------------
// isTokenExpired
// ---------------------------------------------------------------------------
describe('isTokenExpired', () => {
    it('returns false for a valid token with a future exp', () => {
        const token = buildFakeJwt({ exp: future() });
        expect(isTokenExpired(token)).toBe(false);
    });

    it('returns true for a token with a past exp', () => {
        const token = buildFakeJwt({ exp: past() });
        expect(isTokenExpired(token)).toBe(true);
    });

    it('returns true when exp is missing', () => {
        // SEC-12: a token without exp must be treated as expired — no indefinite tokens
        const token = buildFakeJwt({ sub: 'user' });
        expect(isTokenExpired(token)).toBe(true);
    });

    it('returns true when exp is null', () => {
        expect(isTokenExpired(buildFakeJwt({ exp: null }))).toBe(true);
    });

    it('returns true when exp is a string instead of a number', () => {
        expect(isTokenExpired(buildFakeJwt({ exp: String(future()) }))).toBe(true);
    });

    it('returns true when exp is Infinity', () => {
        // JSON.stringify(Infinity) → "null" so this round-trips as null
        const token = buildFakeJwt({ exp: null });
        expect(isTokenExpired(token)).toBe(true);
    });

    it('returns true for an empty string', () => {
        expect(isTokenExpired('')).toBe(true);
    });

    it('returns true for a malformed token', () => {
        expect(isTokenExpired('not.a.jwt')).toBe(true);
        expect(isTokenExpired('header.!!!.sig')).toBe(true);
    });

    it('handles Base64url tokens correctly (no false expiry from decode failure)', () => {
        const token = buildBase64UrlJwt({ exp: future() });
        expect(isTokenExpired(token)).toBe(false);
    });

    it('returns true for a Base64url token that is expired', () => {
        const token = buildBase64UrlJwt({ exp: past() });
        expect(isTokenExpired(token)).toBe(true);
    });
});

// ---------------------------------------------------------------------------
// hasValidAuthSession — SEC-12-D fix
// ---------------------------------------------------------------------------
describe('hasValidAuthSession', () => {
    it('returns true when isAuthenticated is true in Redux', () => {
        expect(hasValidAuthSession({ isAuthenticated: true })).toBe(true);
    });

    it('returns false when persistedAuth has isAuthenticated=true but no token', () => {
        // SEC-12-D: authenticated flag without a valid token must not establish a session
        expect(hasValidAuthSession({
            isAuthenticated: false,
            persistedAuth: { isAuthenticated: true, token: null },
        })).toBe(false);
    });

    it('returns false when persistedAuth has isAuthenticated=true but token is expired', () => {
        expect(hasValidAuthSession({
            isAuthenticated: false,
            persistedAuth: { isAuthenticated: true, token: buildFakeJwt({ exp: past() }) },
        })).toBe(false);
    });

    it('returns true when persistedAuth has isAuthenticated=true and a valid token', () => {
        expect(hasValidAuthSession({
            isAuthenticated: false,
            persistedAuth: { isAuthenticated: true, token: buildFakeJwt({ exp: future() }) },
        })).toBe(true);
    });

    it('returns true when reduxToken is valid even without isAuthenticated', () => {
        expect(hasValidAuthSession({
            isAuthenticated: false,
            reduxToken: buildFakeJwt({ exp: future() }),
        })).toBe(true);
    });

    it('returns false when all tokens are expired', () => {
        const expiredToken = buildFakeJwt({ exp: past() });
        expect(hasValidAuthSession({
            isAuthenticated: false,
            reduxToken: expiredToken,
            localToken: expiredToken,
            persistedAuth: { isAuthenticated: true, token: expiredToken },
        })).toBe(false);
    });
});

// ---------------------------------------------------------------------------
// hasAuthStorageHint — SEC-12-B fix
// ---------------------------------------------------------------------------
describe('hasAuthStorageHint', () => {
    let storage;

    beforeEach(() => {
        storage = {};
        vi.spyOn(window, 'localStorage', 'get').mockReturnValue({
            getItem: (key) => storage[key] ?? null,
            setItem: (key, val) => { storage[key] = val; },
            removeItem: (key) => { delete storage[key]; },
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('returns false when storage is empty', () => {
        expect(hasAuthStorageHint()).toBe(false);
    });

    it('returns false when sbc_logged_in=1 but token is expired', () => {
        storage['sbc_logged_in'] = '1';
        storage['token'] = buildFakeJwt({ exp: past() });
        expect(hasAuthStorageHint()).toBe(false);
    });

    it('returns true when sbc_logged_in=1 and token is valid', () => {
        storage['sbc_logged_in'] = '1';
        storage['token'] = buildFakeJwt({ exp: future() });
        expect(hasAuthStorageHint()).toBe(true);
    });

    it('returns false when legacy token exists but is expired', () => {
        storage['token'] = buildFakeJwt({ exp: past() });
        expect(hasAuthStorageHint()).toBe(false);
    });

    it('returns true when legacy token exists and is valid', () => {
        storage['token'] = buildFakeJwt({ exp: future() });
        expect(hasAuthStorageHint()).toBe(true);
    });

    it('returns false when persist:root has isAuthenticated=true but expired token', () => {
        const authState = { isAuthenticated: true, token: buildFakeJwt({ exp: past() }) };
        storage['persist:root'] = JSON.stringify({ auth: JSON.stringify(authState) });
        expect(hasAuthStorageHint()).toBe(false);
    });

    it('returns true when persist:root has isAuthenticated=true and a valid token', () => {
        const authState = { isAuthenticated: true, token: buildFakeJwt({ exp: future() }) };
        storage['persist:root'] = JSON.stringify({ auth: JSON.stringify(authState) });
        expect(hasAuthStorageHint()).toBe(true);
    });

    it('returns false when only isAuthenticated flag is set without any token', () => {
        // The old code returned true here via the raw string-match fallback
        const authState = { isAuthenticated: true, token: null };
        storage['persist:root'] = JSON.stringify({ auth: JSON.stringify(authState) });
        expect(hasAuthStorageHint()).toBe(false);
    });
});
