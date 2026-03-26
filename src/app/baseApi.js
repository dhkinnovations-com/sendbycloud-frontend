import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { BASE_URL } from "./constant";

const baseQuery = fetchBaseQuery({
  baseUrl: BASE_URL,
  credentials: "include",
  prepareHeaders: (headers, { getState, endpoint }) => {
    const token = getState().auth.token;
    // Endpoints that do NOT require authentication
    const publicEndpoints = [
      'initiateMultipart', 'getPartUrl', 'completeMultipart', 'finalizeTransfer',
      'getTransfer', 'downloadTransfer', 'speedTest',
      'getDownloadDetails', 'startDownloadSession', 'completeDownloadSession', 
      'cancelDownloadSession', 'downloadPart'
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
    "Received"
  ]
}); 