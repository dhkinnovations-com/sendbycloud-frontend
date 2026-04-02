import { baseApi } from "../../../app/baseApi";
import { home_url } from "../../../app/constant";

const homeApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        initiateMultipart: builder.mutation({
            query: (body) => ({
                url: `${home_url}/initiate-multipart`,
                method: "POST",
                body,
            }),
        }),
        getPartUrl: builder.mutation({
            query: (body) => ({
                url: `${home_url}/get-part-url`,
                method: "POST",
                body,
            }),
        }),
        getAllPartUrls: builder.mutation({
            query: (body) => ({
                url: `${home_url}/get-all-part-urls`,
                method: "POST",
                body,
            }),
        }),
        getPartUrls: builder.mutation({
            query: (body) => ({
                url: `${home_url}/get-part-urls`,
                method: "POST",
                body,
            }),
        }),
        completeMultipart: builder.mutation({
            query: (body) => ({
                url: `${home_url}/complete-multipart`,
                method: "POST",
                body,
            }),
        }),
        finalizeTransfer: builder.mutation({
            query: ({ body, params }) => ({
                url: `${home_url}/send`,
                method: "POST",
                body,
                params,
            }),
        }),
        getTransfer: builder.query({
            query: ({ id, preview = true }) => ({
                url: `${home_url}/get-transfer/${id}`,
                params: { preview }
            }),
            providesTags: ["Transfer"],
        }),
        downloadTransfer: builder.mutation({
            query: ({ id, ...params }) => ({
                url: `${home_url}/download/${id}`,
                params: { preview: false, ...params }
            }),
        }),
        speedTest: builder.mutation({
            query: ({ method = 'POST', body, params }) => ({
                url: `${home_url}/speed-test`,
                method,
                body,
                params,
                credentials: 'include',
            }),
        }),
        verifyPassword: builder.mutation({
            query: ({ id, password }) => ({
                url: `${home_url}/verify-password/${id}`,
                method: "POST",
                body: { password }
            }),
        }),
    }),
});

export const {
    useInitiateMultipartMutation,
    useGetPartUrlMutation,
    useGetAllPartUrlsMutation,
    useGetPartUrlsMutation,
    useCompleteMultipartMutation,
    useFinalizeTransferMutation,
    useGetTransferQuery,
    useDownloadTransferMutation,
    useSpeedTestMutation,
    useVerifyPasswordMutation
} = homeApi;