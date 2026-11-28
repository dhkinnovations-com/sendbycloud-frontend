import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useWhoamiQuery } from '../../features/auth/api/auth';
import {
    hasAuthStorageHint,
    hasValidAuthSession,
    normalizeAuthToken,
    readPersistedAuthSlice,
} from '../../features/auth/utils/authSession';
import { syncUserProfileToClient } from '../../features/auth/utils/syncProfileImageToClient';
import { selectIsAuthenticated, updateCurrentUser } from '../../store/authSlice';

function userIdFromToken(token) {
    const normalized = normalizeAuthToken(token || '');
    if (!normalized) return '';
    try {
        const payload = JSON.parse(atob(normalized.split('.')[1] || ''));
        return String(payload?.user?._id || payload?.user?.id || '');
    } catch {
        return '';
    }
}

/**
 * Fetches whoami once per session and mirrors name + avatar into localStorage
 * so the navbar can paint instantly on refresh (all routes, not only home).
 */
const AuthProfileBootstrap = () => {
    const dispatch = useDispatch();
    const isAuthenticated = useSelector(selectIsAuthenticated);
    const reduxToken = useSelector((state) => state.auth.token);
    const localToken =
        typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;
    const persistedAuth = readPersistedAuthSlice();

    const shouldSyncProfile =
        hasValidAuthSession({
            isAuthenticated,
            reduxToken,
            localToken,
            persistedAuth,
        }) || hasAuthStorageHint();

    const { data: whoamiData } = useWhoamiQuery(undefined, { skip: !shouldSyncProfile });

    useEffect(() => {
        if (!whoamiData?.user) return;

        const activeToken = reduxToken || localToken || '';
        const tokenUserId = userIdFromToken(activeToken);
        const whoamiId = String(whoamiData.user._id || whoamiData.user.id || '');

        // Ignore in-flight whoami from a previous account after a fresh Google login.
        if (tokenUserId && whoamiId && tokenUserId !== whoamiId) {
            console.warn('[Auth] Ignoring stale whoami for a different user');
            return;
        }

        dispatch(
            updateCurrentUser({
                ...whoamiData.user,
                email: whoamiData.user.email,
                name: whoamiData.user.name,
            }),
        );
        syncUserProfileToClient(whoamiData.user, { dispatch, updateCurrentUser });
    }, [whoamiData, dispatch, reduxToken, localToken]);

    return null;
};

export default AuthProfileBootstrap;
