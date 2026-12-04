import { signOut } from 'firebase/auth';
import { auth } from '../../../../firebase';
import { disableGoogleOneTapAutoSelect } from './loadGoogleIdentityServices';

export function normalizeAuthToken(token) {
    if (!token || typeof token !== 'string') return '';
    let cleaned = token.trim().replace(/^["']|["']$/g, '');
    if (cleaned.toLowerCase().startsWith('bearer ')) {
        cleaned = cleaned.slice(7).trim();
    }
    return cleaned;
}

/**
 * Clear Firebase + Google One Tap sessions.
 * App logout alone is not enough — without this, Google sign-in silently
 * reuses the previous account and returns that user's transfers.
 *
 * Note: do NOT call allowGoogleOneTapAfterLogout here — this helper also runs
 * at the start of Google sign-in and must not clear the One Tap lock.
 */
export async function clearExternalAuthSessions() {
    try {
        disableGoogleOneTapAutoSelect();
    } catch {
        // ignore
    }
    try {
        await signOut(auth);
    } catch {
        // ignore — may already be signed out
    }
}

/**
 * Decode the payload segment of a JWT string.
 *
 * JWT uses Base64url (RFC 4648 §5): `-` instead of `+`, `_` instead of `/`,
 * no padding.  `atob` requires standard Base64 with `+`/`/`.  Browsers treat
 * the character-set difference silently in many engines, but it is not
 * specified — normalize explicitly so behaviour is deterministic.
 *
 * Returns the decoded payload object, or null for any malformed input.
 * Never throws. Never used for cryptographic verification — that is the
 * backend's responsibility.
 */
export function decodeJwtPayload(token) {
    const normalized = normalizeAuthToken(token);
    if (!normalized) return null;
    try {
        const segment = normalized.split('.')[1];
        if (!segment) return null;
        // Base64url → Base64: replace -/_ then restore standard padding.
        // Pad to the next multiple of 4 (atob rejects incorrectly padded input).
        const b64 = segment.replace(/-/g, '+').replace(/_/g, '/');
        const rem = b64.length % 4;
        const padded = rem ? b64 + '='.repeat(4 - rem) : b64;
        const json = atob(padded);
        const payload = JSON.parse(json);
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
        return payload;
    } catch {
        return null;
    }
}

/** JWT expiry check (matches redux-persist auth transform). */
export function isTokenExpired(token) {
    const payload = decodeJwtPayload(token);
    if (!payload) return true;
    // SEC-12: missing, non-numeric, or non-finite exp is treated as expired.
    // A token without an expiry claim cannot be safely treated as non-expiring
    // in a bearer-token architecture — reject it.
    const exp = payload.exp;
    if (typeof exp !== 'number' || !Number.isFinite(exp)) return true;
    return Date.now() / 1000 > exp;
}

export function readPersistedAuthSlice() {
    if (typeof window === 'undefined') return null;
    const candidateKeys = ['persist:root', 'root'];
    for (const key of candidateKeys) {
        const raw = window.localStorage.getItem(key);
        if (!raw) continue;
        try {
            const parsed = JSON.parse(raw);
            let authState = parsed?.auth ?? parsed;
            if (typeof authState === 'string') {
                authState = JSON.parse(authState);
            }
            if (authState && typeof authState === 'object') return authState;
        } catch {
            // ignore parse errors
        }
    }
    return null;
}

/**
 * True when Redux or synchronous storage indicates a non-expired session
 * (avoids navbar flashing Sign in before redux-persist rehydrates).
 */
export function hasValidAuthSession({ isAuthenticated, reduxToken, localToken, persistedAuth }) {
    if (isAuthenticated) return true;

    if (persistedAuth?.isAuthenticated === true) {
        const persistedToken = normalizeAuthToken(persistedAuth?.token);
        // SEC-12-D: an authenticated flag without a valid non-expired token must
        // not establish a session — bearer-token auth requires a usable token.
        if (persistedToken && !isTokenExpired(persistedToken)) {
            return true;
        }
    }

    const tokenCandidates = [
        reduxToken,
        localToken,
        persistedAuth?.token,
    ]
        .map((t) => normalizeAuthToken(t))
        .filter(Boolean);

    return tokenCandidates.some((t) => !isTokenExpired(t));
}

/**
 * Synchronous client hint so navbar can render logged-in chrome before Redux rehydrates.
 * Intentionally ignores orphaned name/avatar keys — those alone caused a ghost profile
 * image on /login after logout.
 */
export function hasAuthStorageHint() {
    if (typeof window === 'undefined') return false;

    // SEC-12-B: every code path now requires a non-expired token.
    // The sbc_logged_in flag alone (or isAuthenticated without a usable token)
    // is not sufficient — both are set at login and cleared at logout, but can
    // outlive the token when storage is partially cleared.

    if (window.localStorage.getItem('sbc_logged_in') === '1') {
        const token = normalizeAuthToken(window.localStorage.getItem('token') || '');
        if (token && !isTokenExpired(token)) return true;
        const persisted = readPersistedAuthSlice();
        const persistedToken = normalizeAuthToken(persisted?.token);
        if (persisted?.isAuthenticated === true && persistedToken && !isTokenExpired(persistedToken)) return true;
    }

    const persisted = readPersistedAuthSlice();
    if (persisted?.isAuthenticated === true) {
        const persistedToken = normalizeAuthToken(persisted?.token);
        if (persistedToken && !isTokenExpired(persistedToken)) return true;
    }

    const token = normalizeAuthToken(window.localStorage.getItem('token') || '');
    if (token && !isTokenExpired(token)) return true;

    return false;
}

export function readCachedUserName() {
    if (typeof window === 'undefined') return '';
    const fromLs = (window.localStorage.getItem('name') || '').trim();
    if (fromLs) return fromLs;
    const persisted = readPersistedAuthSlice();
    return (persisted?.user?.name || '').trim();
}

export function readCachedProfileImageUrl() {
    if (typeof window === 'undefined') return '';
    const fromLs = (window.localStorage.getItem('profileImage') || window.localStorage.getItem('profilePicture') || '').trim();
    if (fromLs) return fromLs;
    const persisted = readPersistedAuthSlice();
    const user = persisted?.user;
    if (!user || typeof user !== 'object') return '';
    const candidates = [
        user.profilePicture,
        user.profileImage,
        user.avatar,
        user.photoURL,
        user.picture,
        user.image,
        user.imageUrl,
    ];
    return candidates.find((v) => typeof v === 'string' && v.trim()) || '';
}
