import {
    decodeJwtPayload,
    isTokenExpired,
    normalizeAuthToken,
    readPersistedAuthSlice,
} from './authSession';
import { readSessionGenFromStorage } from './crossTabAuthSync';
import { readAuthPersistEpoch } from './authPersistEpoch';

export function userIdFromJwt(token) {
    const payload = decodeJwtPayload(token);
    if (!payload?.user || typeof payload.user !== 'object') return '';
    return String(payload.user._id || payload.user.id || '');
}

/** JWT user id must match persisted user record (client-side consistency only). */
export function authSliceIsInternallyConsistent(auth) {
    if (!auth || auth.isAuthenticated !== true) return true;

    const token = normalizeAuthToken(auth.token);
    if (!token || isTokenExpired(token)) return false;

    const tokenUserId = userIdFromJwt(token);
    const userId = String(auth.user?._id || auth.user?.id || '');
    if (!tokenUserId || !userId) return false;
    return tokenUserId === userId;
}

export function readStandaloneAuthToken() {
    if (typeof window === 'undefined') return '';
    return normalizeAuthToken(window.localStorage.getItem('token') || '');
}

/**
 * Returns true when persisted sessionGen matches the cross-tab stamp (when both exist).
 */
export function sessionGenMatchesCrossTabStamp(auth) {
    const stamp = readSessionGenFromStorage();
    const genId = auth?.sessionGenId;
    if (!stamp || !genId) return true;
    return stamp === genId;
}

/**
 * Detect conflict between redux/persist token and standalone localStorage token.
 */
export function standaloneTokenConflictsWith(authToken) {
    const standalone = readStandaloneAuthToken();
    const persisted = normalizeAuthToken(authToken);
    if (!standalone || !persisted) return false;
    if (standalone === persisted) return false;
    const idA = userIdFromJwt(standalone);
    const idB = userIdFromJwt(persisted);
    if (idA && idB && idA !== idB) return true;
    return standalone !== persisted;
}

export const EMPTY_AUTH_SLICE = {
    user: null,
    token: null,
    isAuthenticated: false,
    loginTimestamp: null,
    sessionGenId: null,
    tokenSequence: 0,
    persistEpoch: null,
};

/** Sanitize auth slice for rehydrate / bootstrap (returns empty auth if unsafe). */
export function sanitizeAuthForRestore(auth) {
    if (!auth || auth.isAuthenticated !== true) {
        return { ...EMPTY_AUTH_SLICE };
    }
    if (!authSliceIsInternallyConsistent(auth)) {
        console.warn('[Auth] Dropping inconsistent persisted auth (token/user mismatch).');
        return { ...EMPTY_AUTH_SLICE };
    }
    if (!sessionGenMatchesCrossTabStamp(auth)) {
        console.warn('[Auth] Dropping persisted auth (session generation mismatch).');
        return { ...EMPTY_AUTH_SLICE };
    }
    const epochStamp = readAuthPersistEpoch();
    if (epochStamp && auth.persistEpoch && auth.persistEpoch !== epochStamp) {
        console.warn('[Auth] Dropping persisted auth (stale persist epoch).');
        return { ...EMPTY_AUTH_SLICE };
    }
    return auth;
}

export function persistedSessionMatches({ token, userId }) {
    const persisted = readPersistedAuthSlice();
    if (!persisted?.isAuthenticated) return false;

    const expectedToken = normalizeAuthToken(token);
    const pToken = normalizeAuthToken(persisted.token);
    const expectedUserId = String(userId || '');
    const pUserId = String(persisted.user?._id || persisted.user?.id || '');
    const jwtUserId = userIdFromJwt(pToken);

    return (
        Boolean(expectedToken) &&
        expectedToken === pToken &&
        Boolean(expectedUserId) &&
        expectedUserId === pUserId &&
        jwtUserId === pUserId
    );
}