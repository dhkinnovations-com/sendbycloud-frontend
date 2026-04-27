import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { BASE_URL } from "./constant";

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

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  endpoints: () => ({}),
  tagTypes: [
    "User",
    "Transfer",
    "Uploads",
    "Received",
    "Bg"
  ]
}); 