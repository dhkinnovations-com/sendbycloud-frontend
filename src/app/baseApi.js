import {
  createApi,
  fetchBaseQuery
} from "@reduxjs/toolkit/query/react";
import { BASE_URL } from "./constant";
import { logOut, setToken } from "../store/authSlice";
import { clearExternalAuthSessions } from "../features/auth/utils/authSession";

//
const baseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: "include",
  prepareHeaders: (headers, { getState, endpoint }) => {
    const token =
      getState().auth.token ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('token') : null);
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

