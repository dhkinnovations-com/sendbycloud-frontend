import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useWhoamiQuery } from '../../features/auth/api/auth';
import { userIdFromJwt } from '../../features/auth/utils/authPersistConsistency';
import { authDebugLog, authIdentitySnapshot } from '../../features/auth/utils/authDebug';
import {
    hasValidAuthSession,
    readPersistedAuthSlice,
} from '../../features/auth/utils/authSession';
import { syncUserProfileToClient } from '../../features/auth/utils/syncProfileImageToClient';
import { selectIsAuthenticated, selectSessionGenId, updateCurrentUser } from '../../store/authSlice';

/**
 * Fetches whoami once per session and mirrors name + avatar into localStorage
 * so the navbar can paint instantly on refresh (all routes, not only home).
 *
 * Account-switch hardening: whoami responses are bound to the session generation
 * ID that was active when the request fired. A delayed response from Account A
 * cannot overwrite Account B's session even if it arrives after the account switch.
 */
const AuthProfileBootstrap = () => {
    const dispatch = useDispatch();
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const reduxToken = useSelector((state) => state.auth.token);
    // SEC (account-switch): capture sessionGenId at render time so the effect can
    // compare it against the live value when the whoami response arrives.
    const sessionGenId = useSelector(selectSessionGenId);
    const localToken =
        typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;
    const persistedAuth = readPersistedAuthSlice();

    // Only fire whoami when there is a confirmed active session.
    // hasAuthStorageHint alone is insufficient — it can be true during the
    // window between logout's localStorage.clear() and persistor.purge() completing.
    const shouldSyncProfile =
        isAuthenticated ||
        hasValidAuthSession({
            isAuthenticated,
            reduxToken,
            localToken,
            persistedAuth,
        });

    const { data: whoamiData } = useWhoamiQuery(undefined, { skip: !shouldSyncProfile });

    const sessionBoundRef = useRef({ token: '', gen: null });
    useEffect(() => {
        const boundToken = reduxToken || localToken || '';
        if (
            boundToken &&
            (boundToken !== sessionBoundRef.current.token ||
                sessionGenId !== sessionBoundRef.current.gen)
        ) {
            sessionBoundRef.current = { token: boundToken, gen: sessionGenId };
        }
    }, [reduxToken, localToken, sessionGenId]);

    useEffect(() => {
        if (!whoamiData?.user) return;

        const activeToken = reduxToken || localToken || '';

        if (!isAuthenticated && !activeToken) {
            console.warn('[Auth] Ignoring whoami — no active session');
            return;
        }

        const tokenUserId = userIdFromJwt(activeToken);
        const whoamiId = String(whoamiData.user._id || whoamiData.user.id || '');

        if (!whoamiId) {
            console.warn('[Auth] Ignoring whoami — missing user identity in response');
            return;
        }

        if (tokenUserId && tokenUserId !== whoamiId) {
            console.warn('[Auth] Ignoring stale whoami for a different user (token mismatch)');
            return;
        }

        if (!tokenUserId && !isAuthenticated) {
            console.warn('[Auth] Ignoring whoami — no token and not authenticated');
            return;
        }

        if (!tokenUserId) {
            console.warn('[Auth] Ignoring whoami — unable to decode session identity from token');
            return;
        }

        const bound = sessionBoundRef.current;
        if (bound.token && activeToken && bound.token !== activeToken) {
            console.warn('[Auth] Ignoring stale whoami — session token changed');
            return;
        }
        if (
            bound.gen != null &&
            sessionGenId != null &&
            bound.gen !== sessionGenId
        ) {
            console.warn('[Auth] Ignoring stale whoami — session generation changed');
            return;
        }

        authDebugLog('whoami.applyProfileToRedux', {
            identity: authIdentitySnapshot({
                user: whoamiData.user,
                source: 'whoami-apply',
            }),
            sessionGenId,
        });

        dispatch(
            updateCurrentUser({
                ...whoamiData.user,
                email: whoamiData.user.email,
                name: whoamiData.user.name,
            }),
        );
        syncUserProfileToClient(whoamiData.user, { dispatch, updateCurrentUser });
    }, [whoamiData, dispatch, reduxToken, localToken, isAuthenticated, sessionGenId]);

    return null;
};

export default AuthProfileBootstrap;
