import { baseApi } from "../../../app/baseApi";
import { BASE_URL, home_url } from "../../../app/constant";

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
        abortMultipart: builder.mutation({
            query: (body) => ({
                url: `${home_url}/abort-multipart`,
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
            invalidatesTags: ["Uploads", "Videos", "User"],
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
        /**
         * POST: upload throughput sample (JSON response).
         * GET + params.download=true: download throughput sample (binary); measures speedBps client-side.
         */
        speedTest: builder.mutation({
            async queryFn(arg, api) {
                const token = api.getState()?.auth?.token;
                const { method = "POST", body, params, headers: hdrs } = arg || {};
                const url = `${BASE_URL}${home_url}/speed-test`;

                const authHeaders = {};
                if (token) authHeaders.Authorization = `Bearer ${token}`;

                if (method === "GET" && params?.download === "true") {
                    const size = Number(params.size) || 8 * 1024 * 1024;
                    const qs = new URLSearchParams({
                        download: "true",
                        size: String(size),
                    });
                    const start = performance.now();
                    const res = await fetch(`${url}?${qs}`, {
                        method: "GET",
                        credentials: "include",
                        headers: new Headers(authHeaders),
                    });
                    if (!res.ok) {
                        return {
                            error: {
                                status: res.status,
                                data: await res.text(),
                            },
                        };
                    }
                    const buffer = await res.arrayBuffer();
                    const durationSec = (performance.now() - start) / 1000;
                    const bytes = buffer.byteLength;
                    const speedBps = durationSec > 0 ? bytes / durationSec : 0;
                    return {
                        data: {
                            speedBps,
                            bytes,
                            durationSec,
                            mode: "download",
                        },
                    };
                }

                const headers = new Headers({ ...authHeaders });
                if (hdrs?.["Content-Type"]) {
                    headers.set("Content-Type", hdrs["Content-Type"]);
                } else if (body) {
                    headers.set("Content-Type", "application/octet-stream");
                }

                const res = await fetch(url, {
                    method: "POST",
                    credentials: "include",
                    headers,
                    body: body ?? undefined,
                });

                if (!res.ok) {
                    return {
                        error: {
                            status: res.status,
                            data: await res.text(),
                        },
                    };
                }

                const data = await res.json();
                return { data: { ...data, mode: "upload" } };
            },
        }),
        verifyPassword: builder.mutation({
            query: ({ id, password }) => ({
                url: `${home_url}/verify-password/${id}`,
                method: "POST",
                body: { password }
            }),
        }),
        changeTransferPassword: builder.mutation({
            query: ({ id, password }) => ({
                url: `${home_url}/change-pass/${id}`,
                method: "POST",
                body: { password }
            }),
            invalidatesTags: ["Transfer", "Uploads"],
        }),
        /**
         * POST /api/transfer/import-from-link
         * Enqueues a background Drive → R2 import job.
         * Returns { jobId } immediately.
         */
        importFromLink: builder.mutation({
            query: (body) => ({
                url: `${home_url}/import-from-link`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Uploads", "Videos", "User"],
        }),
        /**
         * GET /api/transfer/import-job/:jobId
         * Poll for job progress. Returns { jobStatus, progress, shareLink, ... }
         */
        getImportJobStatus: builder.query({
            query: (jobId) => ({
                url: `${home_url}/import-job/${jobId}`,
            }),
        }),
        /**
         * DELETE /api/transfer/import-job/:jobId
         * Cancels an active background import job.
         */
        cancelImportJob: builder.mutation({
            query: (jobId) => ({
                url: `${home_url}/import-job/${jobId}`,
                method: "DELETE",
            }),
        }),
        reserveUploadStorage: builder.mutation({
            query: (body) => ({
                url: `${home_url}/reserve-upload`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        releaseUploadStorage: builder.mutation({
            query: (body) => ({
                url: `${home_url}/release-upload`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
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
    useVerifyPasswordMutation,
    useChangeTransferPasswordMutation,
    useAbortMultipartMutation,
    useImportFromLinkMutation,
    useLazyGetImportJobStatusQuery,
    useCancelImportJobMutation,
    useReserveUploadStorageMutation,
    useReleaseUploadStorageMutation,
} = homeApi;

export { homeApi };