import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { BASE_URL } from "./constant";

import { logOut } from "../store/authSlice";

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

  if (result.error && result.error.status === 401) {
    console.error(`[Auth] 401 Unauthorized detected for endpoint: ${args.url || args}`);
    
    // Prevent aggressive logout if the token was literally just issued (within 10 seconds)
    // This avoids race conditions where old cached requests fail while the new token is being set.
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
    "Received",
    "Bg"
  ]
}); 