import { baseApi } from "../../../app/baseApi";
import { download_url } from "../../../app/constant";

const downloadApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getDownloadDetails: builder.query({
            query: ({ id, password }) => ({
                url: `${download_url}/download/${id}`,
                method: 'GET',
                params: { password }
            }),
        }),
        startDownloadSession: builder.mutation({
            query: ({ id, downloadSessionId }) => ({
                url: `${download_url}/download-start/${id}`,
                method: 'POST',
                body: { downloadSessionId },
            }),
        }),
        completeDownloadSession: builder.mutation({
            query: ({ id, downloadSessionId }) => ({
                url: `${download_url}/download-complete/${id}`,
                method: 'POST',
                body: { downloadSessionId },
            }),
        }),
        cancelDownloadSession: builder.mutation({
            query: ({ id, downloadSessionId }) => ({
                url: `${download_url}/download-cancel/${id}`,
                method: 'POST',
                body: { downloadSessionId },
            }),
        }),
        downloadPart: builder.mutation({
            query: ({ id, key, partNumber, partSize, password }) => ({
                url: `${download_url}/download-part/${id}`,
                method: 'POST',
                body: { key, partNumber, partSize, password },
            }),
        }),
        getAllDownloadPartUrls: builder.mutation({
            query: ({ id, key, partSize, totalSize, password }) => ({
                url: `${download_url}/get-all-download-part-urls/${id}`,
                method: 'POST',
                body: { key, partSize, totalSize, password },
            }),
        }),
    }),
});

export const {
    useGetDownloadDetailsQuery,
    useLazyGetDownloadDetailsQuery,
    useStartDownloadSessionMutation,
    useCompleteDownloadSessionMutation,
    useCancelDownloadSessionMutation,
    useDownloadPartMutation,
    useGetAllDownloadPartUrlsMutation
} = downloadApi;