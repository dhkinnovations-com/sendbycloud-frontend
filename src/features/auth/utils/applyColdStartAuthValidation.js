import { logOut } from '../../../store/authSlice';
import { clearLoggedInClient } from './bootstrapAuthClient';
import {
    authSliceIsInternallyConsistent,
    readStandaloneAuthToken,
    sessionGenMatchesCrossTabStamp,
    standaloneTokenConflictsWith,
} from './authPersistConsistency';
import { normalizeAuthToken } from './authSession';

/**
 * After REHYDRATE or bootstrap, drop sessions that are internally inconsistent.
 */
export function shouldInvalidateRestoredAuth(authState) {
    if (!authState?.isAuthenticated) return false;

    if (!authSliceIsInternallyConsistent(authState)) return true;
    if (!sessionGenMatchesCrossTabStamp(authState)) return true;
    if (standaloneTokenConflictsWith(authState.token)) return true;

    const standalone = readStandaloneAuthToken();
    const reduxToken = normalizeAuthToken(authState.token);
    if (standalone && reduxToken && standalone !== reduxToken) {
        return true;
    }

    return false;
}

export function invalidateInconsistentRestoredSession(store, persistor) {
    if (typeof window !== 'undefined') {
        clearLoggedInClient();
    }
    store.dispatch(logOut());
    if (persistor) {
        try {
            void persistor.purge();
        } catch {
            /* ignore */
        }
    }
}

export function validateRestoredAuthSession(store, persistor) {
    const auth = store.getState()?.auth;
    if (shouldInvalidateRestoredAuth(auth)) {
        invalidateInconsistentRestoredSession(store, persistor);
        return false;
    }
    return true;
}