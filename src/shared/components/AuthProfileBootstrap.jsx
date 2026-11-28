import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useWhoamiQuery } from '../../features/auth/api/auth';
import {
    hasAuthStorageHint,
    hasValidAuthSession,
    readPersistedAuthSlice,
} from '../../features/auth/utils/authSession';
import { syncUserProfileToClient } from '../../features/auth/utils/syncProfileImageToClient';
import { selectIsAuthenticated, updateCurrentUser } from '../../store/authSlice';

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
        // Always trust server profile over stale Redux/localStorage from another session.
        dispatch(
            updateCurrentUser({
                ...whoamiData.user,
                email: whoamiData.user.email,
                name: whoamiData.user.name,
            }),
        );
        syncUserProfileToClient(whoamiData.user, { dispatch, updateCurrentUser });
    }, [whoamiData, dispatch]);

    return null;
};

export default AuthProfileBootstrap;
