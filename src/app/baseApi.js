import {
  createApi,
  fetchBaseQuery
} from "@reduxjs/toolkit/query/react";
import { BASE_URL } from "./constant";
import { logOut, setToken } from "../store/authSlice";
import { allowGoogleOneTapAfterLogout } from "../features/auth/utils/googleOneTapGate";
import { clearExternalAuthSessions, decodeJwtPayload, normalizeAuthToken } from "../features/auth/utils/authSession";
import { reportApiFailureFromRtk } from "../shared/monitoring/reportFailure";
import { isSbcTransferApiRequestUrl } from "../shared/utils/transferAccessRequest";
import { readSessionGenFromStorage, writeSessionGenToStorage } from "../features/auth/utils/crossTabAuthSync";
import {
  authDebugLog,
  authIdentitySnapshot,
  isAuthDebugEnabled,
  resolveApiTokenSource,
} from "../features/auth/utils/authDebug";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Chrome/Cloudflare QUIC idle drops surface as FETCH_ERROR with no HTTP status. */
const isTransientNetworkError = (result) => {
  const status = result?.error?.status;
  return status === "FETCH_ERROR" || status === "TIMEOUT_ERROR";
};

//
const baseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: "include",
  prepareHeaders: (headers, { getState, endpoint }) => {
    const reduxToken = getState().auth.token;
    const localToken =
      typeof window !== 'undefined' ? window.localStorage.getItem('token') : null;
    const token = reduxToken || localToken;
    const tokenSource = reduxToken
      ? 'redux.auth.token'
      : localToken
        ? 'localStorage.token'
        : 'none';
    const publicEndpoints = [
      'login',
      'register',
      'sendOTP',
      'verifyOTP',
      'signInWithGoogle',
      'signUpWithMicrosoft',
    ];

    let cleanToken = token;
    if (typeof cleanToken === 'string') {
        cleanToken = cleanToken.replace(/^["']|["']$/g, '');
        if (cleanToken.toLowerCase().startsWith('bearer ')) {
            cleanToken = cleanToken.slice(7).trim();
        }
    }

    if (cleanToken && cleanToken !== 'undefined' && cleanToken !== 'null' && !publicEndpoints.includes(endpoint)) {
      headers.set("authorization", `Bearer ${cleanToken}`);
      if (isAuthDebugEnabled()) {
        authDebugLog("api.authenticatedRequest", {
          endpoint: String(endpoint),
          tokenSource,
          identity: authIdentitySnapshot({
            token: cleanToken,
            sessionGenId: getState()?.auth?.sessionGenId,
            isAuthenticated: getState()?.auth?.isAuthenticated,
            source: tokenSource,
          }),
        });
      }
    }
    return headers;
  }
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
  // SEC-17: identity guard — before dispatching any authenticated request, verify
  // the stored token belongs to the same user as auth.user. If they differ the
  // session is contaminated; invalidate it now rather than sending a wrong JWT.
  // Guest requests (isAuthenticated=false) are always allowed through.
  const preflightAuth = api.getState().auth;
  if (preflightAuth?.isAuthenticated) {
    const rawToken = normalizeAuthToken(preflightAuth.token || '');
    const lsToken = typeof window !== 'undefined'
      ? normalizeAuthToken(window.localStorage.getItem('token') || '')
      : '';
    const effectiveToken = rawToken || lsToken;
    if (effectiveToken) {
      const tokenPayload = decodeJwtPayload(effectiveToken);
      const tokenUserId = String(tokenPayload?.user?._id || tokenPayload?.user?.id || '');
      const stateUserId = String(preflightAuth?.user?._id || preflightAuth?.user?.id || '');
      if (tokenUserId && stateUserId && tokenUserId !== stateUserId) {
        const endpoint = typeof args === 'string' ? args : (args?.url ?? '');
        console.error('[Auth] SEC-17: outgoing request blocked — token identity mismatch. Invalidating session.', {
          endpoint,
          tokenUserId,
          stateUserId,
        });
        allowGoogleOneTapAfterLogout();
        void clearExternalAuthSessions();
        api.dispatch(logOut());
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem('token');
          window.localStorage.removeItem('persist:root');
          window.localStorage.removeItem('root');
        }
        return { error: { status: 401, data: { msg: 'Session identity mismatch — please sign in again.' } } };
      }
    }
  }

  // SEC-14: capture session generation ID and request start time at dispatch time.
  // Any response that arrives after a logout or new login has a different
  // generation ID and must not apply x-new-token or trigger state changes.
  const capturedGenId = api.getState().auth.sessionGenId;
  // Capture the cross-tab localStorage stamp to guard against token overwrites
  // from a different tab's concurrent session.
  const capturedLocalGenId = readSessionGenFromStorage();
  // Capture tokenSequence to detect out-of-order token refresh responses within the same session.
  // Using a counter avoids same-millisecond race conditions that Date.now() cannot distinguish.
  const capturedTokenSeq = api.getState().auth.tokenSequence ?? 0;

  const maxNetworkRetries =
    typeof extraOptions?.maxNetworkRetries === "number"
      ? extraOptions.maxNetworkRetries
      : 2;

  const requestUrl = typeof args === "string" ? args : args?.url;
  const isWhoami =
    isAuthDebugEnabled() &&
    String(requestUrl || "").includes("/whoami");

  if (isWhoami) {
    const resolved = resolveApiTokenSource(api.getState);
    authDebugLog("whoami.request", {
      url: String(requestUrl),
      apiBaseUrl: BASE_URL,
      tokenSource: resolved.source,
      identity: authIdentitySnapshot({
        token: resolved.token,
        user: api.getState()?.auth?.user,
        sessionGenId: api.getState()?.auth?.sessionGenId,
        isAuthenticated: api.getState()?.auth?.isAuthenticated,
        source: "whoami-request",
      }),
    });
  }

  let result;
  for (let attempt = 0; attempt <= maxNetworkRetries; attempt++) {
    result = await baseQuery(args, api, extraOptions);
    if (!isTransientNetworkError(result) || attempt === maxNetworkRetries) break;
    // Brief pause so Chrome can fall back from a dead QUIC session to HTTP/2.
    await sleep(300 * (attempt + 1));
  }

  const response = result.meta?.response;
  if (response && response.headers) {
    const newToken = response.headers.get("x-new-token");
    if (newToken) {
      // SEC-14: only apply token rotation if the session has not changed and
      // no newer token was already set within this session (out-of-order guard).
      const currentGenId = api.getState().auth.sessionGenId;
      const sessionUnchanged = capturedGenId != null && currentGenId === capturedGenId;
      // No token rotation happened since this request started (counter-based, not time-based).
      const currentTokenSeq = api.getState().auth.tokenSequence ?? 0;
      const noNewerToken = currentTokenSeq === capturedTokenSeq;

      // SEC-16: identity guard — decode both tokens and verify the rotation belongs
      // to the currently authenticated user and session before accepting it.
      const authState = api.getState().auth;
      const currentToken = normalizeAuthToken(authState.token || '');
      const incomingToken = normalizeAuthToken(newToken);
      const currentPayload = decodeJwtPayload(currentToken);
      const incomingPayload = decodeJwtPayload(incomingToken);
      const currentUserId = String(currentPayload?.user?._id || currentPayload?.user?.id || '');
      const incomingUserId = String(incomingPayload?.user?._id || incomingPayload?.user?.id || '');

      // Reject if either token is missing identity claims.
      const identityClaimsPresent = Boolean(currentUserId && incomingUserId);
      // Reject if the incoming token belongs to a different user.
      const userIdMatch = identityClaimsPresent && currentUserId === incomingUserId;
      // Reject if the incoming token is session-bound but its session differs from the current token's.
      const sidMatch = (currentPayload?.sid && incomingPayload?.sid)
        ? currentPayload.sid === incomingPayload.sid
        : !incomingPayload?.sid; // accept only if incoming token has no sid (and backend has no SEC-16 fix yet)
      // Reject tokens whose iat is not newer than the current token's iat.
      const currentIat = currentPayload?.iat ?? 0;
      const incomingIat = incomingPayload?.iat ?? 0;
      const isNewer = incomingIat >= currentIat;

      const identityAccepted = userIdMatch && sidMatch && isNewer;

      if (process.env.NODE_ENV !== 'production') {
        // Redact: show only first 8 chars of session IDs so logs are not exploitable.
        const redact = (v) => (typeof v === 'string' && v.length > 8 ? v.slice(0, 8) + '…' : (v ?? null));
        const diag = {
          endpoint: typeof args === 'string' ? args : (args?.url ?? null),
          currentUserId: currentUserId || null,
          incomingUserId: incomingUserId || null,
          userIdMatch,
          currentSid: redact(currentPayload?.sid),
          incomingSid: redact(incomingPayload?.sid),
          sidMatch,
          currentIat,
          incomingIat,
          isNewer,
          requestSessionGen: redact(capturedGenId),
          currentSessionGen: redact(currentGenId),
          sessionUnchanged,
          noNewerToken,
          identityAccepted,
          accepted: sessionUnchanged && noNewerToken && identityAccepted,
        };
        console.log('[DEV x-new-token]', JSON.stringify(diag));
      }

      if (sessionUnchanged && noNewerToken && identityAccepted) {
        api.dispatch(setToken(newToken));
        if (typeof window !== 'undefined') {
          // Cross-tab guard: only write to localStorage if the cross-tab session stamp
          // has not been replaced by another tab since this request started.
          const currentLocalGenId = readSessionGenFromStorage();
          if (capturedLocalGenId === currentLocalGenId) {
            window.localStorage.setItem('token', newToken);
            // Keep cross-tab stamp consistent after the token rotation.
            writeSessionGenToStorage(currentGenId);
          }
        }
      }
    }
  }

  if (isWhoami && result?.data?.user) {
    authDebugLog("whoami.response", {
      httpStatus: result.meta?.response?.status ?? 200,
      identity: authIdentitySnapshot({
        user: result.data.user,
        source: "whoami-response",
      }),
    });
  } else if (isWhoami && result?.error) {
    authDebugLog("whoami.response", {
      httpStatus: result.error?.status,
      error: true,
    });
  }

  if (result.error && (result.error.status === 401 || result.error.status === 403)) {
    const requestUrl = typeof args === 'string' ? args : args?.url;
    const isCheckingPassword = requestUrl?.includes('check-password') || requestUrl?.includes('verify-password');
    const isTransferAccessRequest = isSbcTransferApiRequestUrl(String(requestUrl || ''));

    if (isCheckingPassword || isTransferAccessRequest) {
      return result;
    }

    const authState = api.getState().auth;
    const loginTimestamp = authState?.loginTimestamp;
    const isAuthenticated = authState?.isAuthenticated;
    // SEC-14: reject 401 responses from prior sessions.
    const currentGenId = authState?.sessionGenId;
    // SEC-14: use loose != null to treat undefined (legacy persisted state) the same as null.
    const isCurrentSession = capturedGenId != null && currentGenId === capturedGenId;

    if (!isAuthenticated || !isCurrentSession) {
      return result;
    }

    if (loginTimestamp && Date.now() - loginTimestamp < 10000) {
      console.warn("[Auth] Ignoring 401 because login just occurred within the last 10 seconds.");
    } else {
      allowGoogleOneTapAfterLogout();
      void clearExternalAuthSessions();
      api.dispatch(logOut());
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('token');
        window.localStorage.removeItem('name');
        window.localStorage.removeItem('profileImage');
        window.localStorage.removeItem('persist:root');
        window.localStorage.removeItem('root');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
  }

  if (result.error) {
    const endpoint = typeof args === 'string' ? args : args?.url;
    reportApiFailureFromRtk(result, endpoint);
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  endpoints: () => ({}),
  tagTypes: [
    "User",
    "Transfer",
    "Uploads",
    "Videos",
    "Received",
    "Bg"
  ]
});

