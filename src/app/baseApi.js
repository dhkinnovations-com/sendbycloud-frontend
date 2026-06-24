import {
  createApi,
  fetchBaseQuery
} from "@reduxjs/toolkit/query/react";
import { BASE_URL } from "./constant";
import { logOut, setToken } from "../store/authSlice";

const baseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: "include",
  prepareHeaders: (headers, { getState, endpoint }) => {
    const token =
      getState().auth.token ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('token') : null);
    const publicEndpoints = [
      'login', 'register', 'sendOTP', 'verifyOTP'
    ];

    if (token && !publicEndpoints.includes(endpoint)) {
      headers.set("authorization", `Bearer ${token}`);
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
    const url = typeof args === 'string' ? args : (args?.url || '');
    const isPasswordOrDownloadUrl = url.includes('/verify-password') || url.includes('/api/download');

    if (isPasswordOrDownloadUrl) {
      console.warn(`[Auth] Ignoring 401 logout because it's a transfer password check or download endpoint: ${url}`);
    } else {
      console.error(`[Auth] 401 Unauthorized detected for endpoint: ${url}`);

      const state = api.getState();
      const loginTimestamp = state.auth?.loginTimestamp;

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

