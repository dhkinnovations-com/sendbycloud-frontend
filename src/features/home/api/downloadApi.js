import { baseApi } from "../../../app/baseApi";
import { download_url } from "../../../app/constant";

const downloadApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getDownloadDetails: builder.query({
            query: ({ id, password, key }) => ({
                url: `${download_url}/download/${id}`,
                method: 'GET',
                params: { password, key }
            }),
        }),
        startDownloadSession: builder.mutation({
            query: ({ id, downloadSessionId }) => ({
                url: `${download_url}/download-start/${id}`,
                method: 'POST',
                body: { downloadSessionId }
            })
        }),
        completeDownloadSession: builder.mutation({
            query: ({ id, downloadSessionId, senderNotify }) => ({
                url: `${download_url}/download-complete/${id}`,
                method: 'POST',
                body: {
                    downloadSessionId,
                    ...(senderNotify === true ? { senderNotify: true } : {}),
                },
            })
        }),
        cancelDownloadSession: builder.mutation({
            query: ({ id, downloadSessionId }) => ({
                url: `${download_url}/download-cancel/${id}`,
                method: 'POST',
                body: { downloadSessionId }
            })
        }),
        getAllDownloadPartUrls: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `${download_url}/get-all-download-part-urls/${id}`,
                method: 'POST',
                body
            })
        }),
    }),
});

export const {
    useGetDownloadDetailsQuery,
    useLazyGetDownloadDetailsQuery,
    useStartDownloadSessionMutation,
    useCompleteDownloadSessionMutation,
    useCancelDownloadSessionMutation,
    useGetAllDownloadPartUrlsMutation
} = downloadApi;