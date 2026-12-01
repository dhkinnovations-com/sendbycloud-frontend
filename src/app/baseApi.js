import {
  createApi,
  fetchBaseQuery
} from "@reduxjs/toolkit/query/react";
import { BASE_URL } from "./constant";
import { logOut, setToken } from "../store/authSlice";

/** Parse JSON bodies; turn HTML error pages (404, nginx, SPA) into `{ status, msg }`. */
export const readApiResponseBody = async (response) => {
  const text = await response.text();
  if (!text) return null;

  const trimmed = text.trim();
  const contentType = response.headers.get("content-type") || "";
  const looksJson =
    trimmed.startsWith("{") ||
    trimmed.startsWith("[") ||
    contentType.includes("application/json");

  if (looksJson) {
    try {
      return JSON.parse(text);
    } catch {
      /* server sent malformed JSON */
    }
  }

  const status = response.status;
  if (status === 404) {
    return {
      status: false,
      msg: "This API is not available on the server yet. Deploy the latest backend.",
    };
  }

  if (trimmed.startsWith("<!DOCTYPE") || trimmed.startsWith("<html")) {
    return {
      status: false,
      msg: `Server error (${status}). The API returned a web page instead of JSON.`,
    };
  }

  return {
    status: false,
    msg: trimmed.length <= 280 ? trimmed : `Request failed (${status}).`,
  };
};

const baseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  // Bearer auth in headers; same-origin /api avoids Safari blocking cross-site credentialed fetches
  credentials: BASE_URL ? "include" : "same-origin",
  responseHandler: readApiResponseBody,
  prepareHeaders: (headers, { getState, endpoint }) => {
    const token =
      getState().auth.token ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('token') : null);
    let cleanToken = token;
    if (typeof cleanToken === 'string') {
        cleanToken = cleanToken.replace(/^["']|["']$/g, '');
        if (cleanToken.toLowerCase().startsWith('bearer ')) {
            cleanToken = cleanToken.slice(7).trim();
        }
    }

    if (cleanToken && cleanToken !== 'undefined' && cleanToken !== 'null') {
      headers.set("authorization", `Bearer ${cleanToken}`);
    }
    return headers;
  }
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  const response = result.meta?.response;
  if (response && response.headers) {
    const newToken = response.headers.get("x-new-token");
    if (newToken) {
      api.dispatch(setToken(newToken));
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('token', newToken);
      }
    }
  }

  if (result.error && result.error.status === 401) {
    const isCheckingPassword = args.url?.includes('check-password') || args.url?.includes('verify-password');
    const isDownloading = args.url?.includes('download-zip') || args.url?.includes('download');

    if (isCheckingPassword || isDownloading) {
      return result;
    }

    const authState = api.getState().auth;
    const loginTimestamp = authState?.loginTimestamp;
    const isAuthenticated = authState?.isAuthenticated;


    if (!isAuthenticated) {
      return result;
    }

    if (loginTimestamp && Date.now() - loginTimestamp < 10000) {
      console.warn("[Auth] Ignoring 401 because login just occurred within the last 10 seconds.");
    } else {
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
    "Bg",
    "Contacts",
    "ContactTags",
    "Referrals",
    "ReferralInvites",
    "Subscription",
    "Payments",
    "Plans",
    "Team",
    "PaymentMethods",
    "PaidProducts",
    "PaidPurchases",
  ]
});

