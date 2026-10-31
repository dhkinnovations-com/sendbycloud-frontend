import { configureStore, combineReducers } from "@reduxjs/toolkit";
import * as Sentry from "@sentry/react";
import { baseApi } from "../app/baseApi";
import authReducer from "./authSlice";
import { persistReducer, persistStore, createTransform } from "redux-persist";
import storage from "redux-persist/lib/storage";

const noopStorage = {
  getItem: () => Promise.resolve(null),
  setItem: (_key, value) => Promise.resolve(value),
  removeItem: () => Promise.resolve(),
};
// Use noopStorage if we are in Vite SSR (where process might be defined) or window is undefined.
const actualStorage = typeof window !== "undefined" && typeof process === "undefined" ? (storage.default || storage) : noopStorage;

// Helper: check if a JWT token is expired
const isTokenExpired = (token) => {
  if (!token || typeof token !== 'string') return true;
  try {
    const base64Payload = token.split('.')[1];
    if (!base64Payload) return true;
    const payload = JSON.parse(atob(base64Payload));
    // If no exp field, token never expires
    if (!payload.exp) return false;
    // exp is in seconds, Date.now() is in ms
    return Date.now() / 1000 > payload.exp;
  } catch {
    return true;
  }
};

// Transform: when rehydrating, clear auth if token is expired
const authExpireTransform = createTransform(
  (inboundState) => inboundState,
  (outboundState) => {
    if (isTokenExpired(outboundState?.token)) {
      console.log('[Auth] Persisted token is expired, clearing auth state.');
      return { user: null, token: null, isAuthenticated: false, loginTimestamp: null };
    }
    return outboundState;
  },
  { whitelist: ['auth'] }
);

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

const sentryReduxEnhancer = Sentry.createReduxEnhancer();

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }).concat(baseApi.middleware),
  enhancers: (getDefaultEnhancers) =>
    getDefaultEnhancers().concat(sentryReduxEnhancer),
});

export const persistor = persistStore(store);

