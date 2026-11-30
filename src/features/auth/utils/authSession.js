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

/** JWT expiry check (matches redux-persist auth transform). */
export function isTokenExpired(token) {
    const normalized = normalizeAuthToken(token);
    if (!normalized) return true;
    try {
        const base64Payload = normalized.split('.')[1];
        if (!base64Payload) return true;
        const payload = JSON.parse(atob(base64Payload));
        if (!payload.exp) return false;
        return Date.now() / 1000 > payload.exp;
    } catch {
        return true;
    }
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
        if (!persistedToken || !isTokenExpired(persistedToken)) {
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

    if (window.localStorage.getItem('sbc_logged_in') === '1') {
        const token = normalizeAuthToken(window.localStorage.getItem('token') || '');
        if (token) return true;
        const persisted = readPersistedAuthSlice();
        if (persisted?.isAuthenticated === true) return true;
    }

    const persisted = readPersistedAuthSlice();
    if (persisted?.isAuthenticated === true) {
        const persistedToken = normalizeAuthToken(persisted?.token);
        if (persistedToken && !isTokenExpired(persistedToken)) return true;
        if (persistedToken) return true;
    }

    const token = normalizeAuthToken(window.localStorage.getItem('token') || '');
    if (token && !isTokenExpired(token)) return true;
    if (token) return true;

    try {
        const raw = window.localStorage.getItem('persist:root');
        if (raw && raw.includes('"isAuthenticated":true')) return true;
    } catch {
        // ignore
    }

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
