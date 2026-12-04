import { configureStore, combineReducers } from "@reduxjs/toolkit";
import * as Sentry from "@sentry/react";
import { baseApi } from "../app/baseApi";
import authReducer from "./authSlice";
import { createSafeReduxEnhancerOptions } from "../shared/monitoring/sentrySanitize";
import { isTokenExpired } from "../features/auth/utils/authSession";
import { sanitizeAuthForRestore } from "../features/auth/utils/authPersistConsistency";
import { validateRestoredAuthSession } from "../features/auth/utils/applyColdStartAuthValidation";
import {
  authDebugLog,
  isAuthDebugEnabled,
  maskEmail,
  snapshotFromAuthState,
  snapshotFromPersistedStorage,
} from "../features/auth/utils/authDebug";
import { writeSessionGenToStorage } from "../features/auth/utils/crossTabAuthSync";
import { invalidateLoginSession } from "../features/auth/utils/loginSession";
import { persistReducer, persistStore, createTransform } from "redux-persist";
import { REHYDRATE } from "redux-persist/lib/constants";
import storage from "redux-persist/lib/storage";

const noopStorage = {
  getItem: () => Promise.resolve(null),
  setItem: (_key, value) => Promise.resolve(value),
  removeItem: () => Promise.resolve(),
};
// Use noopStorage if we are in Vite SSR (where process might be defined) or window is undefined.
const actualStorage = typeof window !== "undefined" && typeof process === "undefined" ? (storage.default || storage) : noopStorage;

// Transform: when rehydrating, clear auth if token is expired
const authExpireTransform = createTransform(
  (inboundState) => inboundState,
  (outboundState) => {
    if (isTokenExpired(outboundState?.token)) {
      console.log('[Auth] Persisted token is expired, clearing auth state.');
      return sanitizeAuthForRestore(null);
    }
    return sanitizeAuthForRestore(outboundState);
  },
  { whitelist: ['auth'] }
);

// SEC-14: sync sessionGenId to localStorage and flush RTK cache on login/logout.
// The storage event fired by localStorage writes notifies other tabs (cross-tab sync).
const AUTH_IDENTITY_ACTIONS = new Set([
  "auth/setCredentials",
  "auth/restoreSession",
  "auth/logOut",
  "auth/invalidateLocalSession",
  "auth/updateCurrentUser",
  "auth/setToken",
]);

const authDebugMiddleware = (store) => (next) => (action) => {
  if (isAuthDebugEnabled() && AUTH_IDENTITY_ACTIONS.has(action.type)) {
    authDebugLog(`redux.before.${action.type}`, {
      before: snapshotFromAuthState(store.getState().auth, "redux-before"),
      payloadHint:
        action.type === "auth/updateCurrentUser"
          ? {
                userId: action.payload?._id || action.payload?.id || null,
                emailMasked: maskEmail(action.payload?.email),
              }
          : action.type === "auth/setCredentials"
            ? {
                userId: action.payload?.user?._id || action.payload?.user?.id || null,
                sessionPersistEpoch: action.payload?.persistEpoch ?? null,
              }
            : undefined,
    });
  }

  const result = next(action);

  if (isAuthDebugEnabled() && AUTH_IDENTITY_ACTIONS.has(action.type)) {
    authDebugLog(`redux.after.${action.type}`, {
      after: snapshotFromAuthState(store.getState().auth, "redux-after"),
    });
  }
  return result;
};

const logoutMiddleware = (store) => (next) => (action) => {
  const result = next(action);
  if (action.type === 'auth/setCredentials') {
    // Write the new sessionGenId so other tabs detect the account switch.
    const genId = store.getState().auth.sessionGenId;
    writeSessionGenToStorage(genId);
  }
  if (action.type === 'auth/restoreSession') {
    // Write the preserved sessionGenId back to storage so the cross-tab stamp
    // remains consistent with REHYDRATE's sanitizeAuthForRestore check.
    const genId = store.getState().auth.sessionGenId;
    writeSessionGenToStorage(genId);
  }
  if (action.type === 'auth/logOut') {
    // User-initiated logout: remove the cross-tab stamp so other tabs detect it,
    // invalidate any pending login attempt, and flush the RTK cache.
    writeSessionGenToStorage(null);
    invalidateLoginSession();
    store.dispatch(baseApi.util.resetApiState());
  }
  if (action.type === 'auth/invalidateLocalSession') {
    // Cross-tab invalidation: flush local RTK cache ONLY.
    // Do NOT touch shared localStorage credentials — another tab's valid session
    // must not be disrupted by this tab's local state reset.
    invalidateLoginSession();
    store.dispatch(baseApi.util.resetApiState());
    // If shared persist no longer matches the cross-tab stamp, drop local rehydrate hints.
    validateRestoredAuthSession(store, null);
  }
  return result;
};

/** After REHYDRATE, drop sessions that fail token/user/gen/cross-tab consistency checks. */
const authRehydrateMiddleware = (store) => (next) => (action) => {
  if (isAuthDebugEnabled() && action.type === REHYDRATE && action.key === "root") {
    authDebugLog("rehydrate.before", {
      persistedIncoming: snapshotFromPersistedStorage("rehydrate-payload"),
      reduxBefore: snapshotFromAuthState(store.getState().auth, "redux-before-rehydrate"),
    });
  }

  const result = next(action);

  if (action.type === REHYDRATE && action.key === "root") {
    if (isAuthDebugEnabled()) {
      authDebugLog("rehydrate.after", {
        reduxAfter: snapshotFromAuthState(store.getState().auth, "redux-after-rehydrate"),
        persistedLocal: snapshotFromPersistedStorage("rehydrate-localStorage-after"),
      });
    }
    validateRestoredAuthSession(store, null);
  }
  return result;
};

const appReducer = combineReducers({
  [baseApi.reducerPath]: baseApi.reducer,
  auth: authReducer,
});

const rootReducer = (state, action) => {
  if (action.type === 'auth/logOut') {
    state = undefined;
  }
  return appReducer(state, action);
};

const persistConfig = {
  key: "root",
  storage: actualStorage,
  whitelist: ["auth"], // Persist only auth state
  transforms: [authExpireTransform],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

const sentryReduxEnhancer = Sentry.createReduxEnhancer(
  createSafeReduxEnhancerOptions(Sentry),
);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }).concat(
      baseApi.middleware,
      authDebugMiddleware,
      logoutMiddleware,
      authRehydrateMiddleware,
    ),
  enhancers: (getDefaultEnhancers) =>
    getDefaultEnhancers().concat(sentryReduxEnhancer),
});

export const persistor = persistStore(store);

/** @internal Test harness — same persist config as production auth slice. */
export const authPersistTransformForTests = authExpireTransform;
export const authPersistConfigForTests = {
  key: "root",
  whitelist: ["auth"],
  transforms: [authExpireTransform],
};

