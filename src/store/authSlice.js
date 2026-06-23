import { createSlice } from '@reduxjs/toolkit';

const authSlice = createSlice({
    name: 'auth',
    initialState: {
        user: null,
        token: null,
        isAuthenticated: false,
        loginTimestamp: null,
    },
    reducers: {
        setCredentials: (state, action) => {
            const { user, token } = action.payload;
            state.user = user;
            state.token = token;
            state.isAuthenticated = true;
            state.loginTimestamp = Date.now();
        },
        logOut: (state) => {
            state.user = null;
            state.token = null;
            state.isAuthenticated = false;
            state.loginTimestamp = null;
        },
        updateCurrentUser: (state, action) => {
            if (!state.user) return;
            state.user = { ...state.user, ...action.payload };
        },
        setToken: (state, action) => {
            state.token = action.payload;
            state.loginTimestamp = Date.now();
        },
    },
});

export const { setCredentials, logOut, updateCurrentUser, setToken } = authSlice.actions;

export default authSlice.reducer;

export const selectCurrentUser = (state) => state.auth.user;
export const selectCurrentToken = (state) => state.auth.token;
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated;
export const selectLoginTimestamp = (state) => state.auth.loginTimestamp;
