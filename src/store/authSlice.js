import { createSlice } from '@reduxjs/toolkit';

function newSessionGenId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

const authSlice = createSlice({
    name: 'auth',
    initialState: {
        user: null,
        token: null,
        isAuthenticated: false,
        loginTimestamp: null,
        // SEC-14: unique per-session ID to detect stale responses from prior sessions.
        sessionGenId: null,
        // SEC-14: monotonic counter to detect out-of-order x-new-token responses.
        tokenSequence: 0,
        /** Bumped on each successful login commit; guards against late redux-persist writes. */
        persistEpoch: null,
    },
    reducers: {
        setCredentials: (state, action) => {
            const { user, token, persistEpoch } = action.payload;
            state.user = user;
            state.token = token;
            state.isAuthenticated = true;
            state.loginTimestamp = Date.now();
            state.sessionGenId = newSessionGenId();
            state.tokenSequence = 0;
            state.persistEpoch =
                persistEpoch ||
                (typeof crypto !== 'undefined' && crypto.randomUUID
                    ? crypto.randomUUID()
                    : newSessionGenId());
        },
        logOut: (state) => {
            state.user = null;
            state.token = null;
            state.isAuthenticated = false;
            state.loginTimestamp = null;
            // SEC-14: rotate the generation ID on logout so any in-flight requests
            // from the previous session cannot apply x-new-token or trigger logout.
            state.sessionGenId = newSessionGenId();
            state.tokenSequence = 0;
            state.persistEpoch = null;
        },
        // SEC-14: used by cross-tab sync to clear local in-memory state without
        // touching shared localStorage credentials or the redux-persist store.
        // Other tabs' sessions must never be disrupted by a local invalidation.
        invalidateLocalSession: (state) => {
            state.user = null;
            state.token = null;
            state.isAuthenticated = false;
            state.loginTimestamp = null;
            state.sessionGenId = newSessionGenId();
            state.tokenSequence = 0;
            state.persistEpoch = null;
        },
        updateCurrentUser: (state, action) => {
            if (!state.user) return;
            state.user = { ...state.user, ...action.payload };
        },
        /**
         * SEC-14: Restore a previously persisted session without rotating sessionGenId.
         * Used by bootstrapAuthStoreFromStorage so the cross-tab stamp written by the
         * original login is preserved and REHYDRATE's consistency check still passes.
         */
        restoreSession: (state, action) => {
            const { user, token, sessionGenId, persistEpoch, loginTimestamp, tokenSequence } = action.payload;
            state.user = user;
            state.token = token;
            state.isAuthenticated = true;
            state.loginTimestamp = loginTimestamp ?? Date.now();
            state.sessionGenId = sessionGenId ?? newSessionGenId();
            state.tokenSequence = tokenSequence ?? 0;
            state.persistEpoch = persistEpoch ?? newSessionGenId();
        },
        setToken: (state, action) => {
            // SEC-14: only rotate within an active authenticated session.
            if (!state.isAuthenticated) return;
            state.token = action.payload;
            state.loginTimestamp = Date.now();
            // Increment so out-of-order responses can detect they are stale.
            state.tokenSequence = (state.tokenSequence ?? 0) + 1;
        },
    },
});

export const {
    setCredentials,
    restoreSession,
    logOut,
    invalidateLocalSession,
    updateCurrentUser,
    setToken,
} = authSlice.actions;

export default authSlice.reducer;

export const selectCurrentUser = (state) => state.auth.user;
export const selectCurrentToken = (state) => state.auth.token;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectLoginTimestamp = (state) => state.auth.loginTimestamp;
export const selectSessionGenId = (state) => state.auth.sessionGenId;
