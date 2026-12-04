/**
 * Serialized authentication persistence transitions (account switch / login commit).
 */
import { baseApi } from '../../../app/baseApi';
import { setCredentials, logOut } from '../../../store/authSlice';
import { clearLoggedInClient, markLoggedInClient } from './bootstrapAuthClient';
import { isActiveLoginSession } from './loginSession';
import {
    persistedSessionMatches,
    readStandaloneAuthToken,
    standaloneTokenConflictsWith,
    userIdFromJwt,
} from './authPersistConsistency';
import { bumpAuthPersistEpoch, clearAuthPersistEpoch } from './authPersistEpoch';
import {
    authDebugLog,
    snapshotFromPersistedStorage,
    readStandaloneTokenMeta,
} from './authDebug';
import { decodeJwtPayload, normalizeAuthToken } from './authSession';

let transitionChain = Promise.resolve();

export function runSerializedAuthTransition(work) {
    const next = transitionChain.then(() => work());
    transitionChain = next.catch(() => {});
    return next;
}

function clearPreviousAccountClientStorage() {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.removeItem('persist:root');
        window.localStorage.removeItem('root');
        window.localStorage.removeItem('token');
        window.localStorage.removeItem('name');
        window.localStorage.removeItem('profileImage');
        window.localStorage.removeItem('profilePicture');
        window.localStorage.removeItem('senderEmail');
        window.localStorage.removeItem('sbc_logged_in');
        clearAuthPersistEpoch();
    } catch {
        // ignore
    }
}

async function drainPersistor(persistor) {
    try {
        await persistor.flush();
    } catch {
        // ignore — best effort
    }
}

async function ensurePersistorResumed(persistor) {
    try {
        persistor.persist();
    } catch {
        // ignore
    }
}

function writeStandaloneSessionCredentials({ token, sessionUser, name }) {
    if (typeof window === 'undefined') return;
    try {
        const normalized = normalizeAuthToken(token);
        if (normalized) window.localStorage.setItem('token', normalized);
        if (sessionUser?.email) {
            window.localStorage.setItem('senderEmail', sessionUser.email);
        }
        if (name) window.localStorage.setItem('name', name);
    } catch {
        // ignore
    }
}

/**
 * @returns {Promise<{ ok: true } | { ok: false, reason: string }>}
 */
export async function commitAuthenticatedSession({
    dispatch,
    persistor,
    loginSessionNonce,
    token,
    sessionUser,
}) {
    if (!isActiveLoginSession(loginSessionNonce)) {
        return { ok: false, reason: 'stale_login_nonce' };
    }

    const normalizedToken = normalizeAuthToken(token);
    const userId = String(sessionUser?._id || sessionUser?.id || '');
    if (!normalizedToken || !userId) {
        return { ok: false, reason: 'invalid_session_payload' };
    }

    // SEC-17: validate the JWT before committing — the token must belong to the
    // user being logged in and must be session-bound (sid required).
    const jwtPayload = decodeJwtPayload(normalizedToken);
    const jwtUserId = String(jwtPayload?.user?._id || jwtPayload?.user?.id || '');
    if (!jwtUserId) {
        return { ok: false, reason: 'token_missing_identity' };
    }
    if (jwtUserId !== userId) {
        console.error('[Auth] commitAuthenticatedSession: JWT user ID does not match sessionUser — rejecting token.', { jwtUserId, userId });
        return { ok: false, reason: 'token_identity_mismatch' };
    }
    if (!jwtPayload?.sid) {
        console.error('[Auth] commitAuthenticatedSession: JWT has no sid claim — backend did not issue a session-bound token. Rejecting.', { jwtUserId });
        return { ok: false, reason: 'token_missing_sid' };
    }

    let paused = false;
    try {
        if (!isActiveLoginSession(loginSessionNonce)) {
            return { ok: false, reason: 'stale_login_nonce' };
        }

        await drainPersistor(persistor);

        try {
            persistor.pause();
            paused = true;
        } catch {
            /* ignore */
        }

        if (!isActiveLoginSession(loginSessionNonce)) {
            return { ok: false, reason: 'stale_login_nonce' };
        }

        clearPreviousAccountClientStorage();
        dispatch(baseApi.util.resetApiState());

        try {
            await persistor.purge();
        } catch {
            // purge failure is non-fatal; synchronous clear above is primary
        }

        if (!isActiveLoginSession(loginSessionNonce)) {
            return { ok: false, reason: 'stale_login_nonce' };
        }

        // Resume persistence before setCredentials so persistoid.update runs on commit.
        ensurePersistorResumed(persistor);
        paused = false;

        const persistEpoch = bumpAuthPersistEpoch();

        authDebugLog('persistence.beforeSetCredentials', {
            userId,
            sessionPersistEpoch: persistEpoch,
        });

        dispatch(
            setCredentials({
                token: normalizedToken,
                user: sessionUser,
                persistEpoch,
            }),
        );

        writeStandaloneSessionCredentials({
            token: normalizedToken,
            sessionUser,
            name: sessionUser?.name || '',
        });

        await drainPersistor(persistor);

        authDebugLog('persistence.afterFlush', {
            persisted: snapshotFromPersistedStorage('after-commit-flush'),
            standalone: readStandaloneTokenMeta(),
        });

        const verified = persistedSessionMatches({
            token: normalizedToken,
            userId,
        });

        const standalone = readStandaloneAuthToken();
        const standaloneOk =
            !standalone ||
            standalone === normalizedToken ||
            userIdFromJwt(standalone) === userId;

        if (!verified || !standaloneOk || standaloneTokenConflictsWith(normalizedToken)) {
            dispatch(logOut());
            dispatch(baseApi.util.resetApiState());
            clearLoggedInClient();
            try {
                await persistor.purge();
            } catch {
                /* ignore */
            }
            return { ok: false, reason: 'persist_verification_failed' };
        }

        markLoggedInClient();
        return { ok: true };
    } catch (err) {
        dispatch(logOut());
        dispatch(baseApi.util.resetApiState());
        clearLoggedInClient();
        try {
            await persistor.purge();
        } catch {
            /* ignore */
        }
        return { ok: false, reason: err?.message || 'transition_error' };
    } finally {
        if (paused) {
            ensurePersistorResumed(persistor);
        }
    }
}