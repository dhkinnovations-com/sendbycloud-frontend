import { baseApi } from "../../../app/baseApi";
import { bg_url } from "../../../app/constant";

const myBgApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        allBg: builder.query({
            query: ({ search = '', page = 1, limit = 10 } = {}) => ({
                url: `${bg_url}/all`,
                params: { search, page, limit }
            }),
            providesTags: ["Bg"],
        }),
        specificBg: builder.query({
            query: (id) => ({
                url: `${bg_url}/specific/${id}`,
            }),
            providesTags: (result, error, id) => [{ type: "Bg", id }],
        }),
        generateBgUploadUrl: builder.mutation({
            query: (data) => ({
                url: `${bg_url}/generate-upload-url`,
                method: "POST",
                body: data,
            }),
        }),
        createBg: builder.mutation({
            query: (data) => ({
                url: `${bg_url}/create`,
                method: "POST",
                body: data,
            }),
            invalidatesTags: ["Bg"],
        }),
        updateBg: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `${bg_url}/update/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Bg"],
        }),
        deleteBg: builder.mutation({
            query: (id) => ({
                url: `${bg_url}/delete/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Bg"],
        }),
        updateStatusBg: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `${bg_url}/update-status/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Bg"],
        }),
        updateBgDuration: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `${bg_url}/update-bg-duration/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Bg"],
        }),
        resetToOriginalBg: builder.mutation({
            query: (id) => ({
                url: `${bg_url}/reset-to-original/${id}`,
                method: "PATCH",
            }),
            invalidatesTags: ["Bg"],
        }),
        globalBg: builder.query({
            query: () => ({
                url: `${bg_url}/global-bgs`,
            }),
            providesTags: ["Bg"],
        }),
    }),
});

export const {
    useAllBgQuery,
    useSpecificBgQuery,
    useGenerateBgUploadUrlMutation,
    useCreateBgMutation,
    useUpdateBgMutation,
    useDeleteBgMutation,
    useUpdateStatusBgMutation,
    useUpdateBgDurationMutation,
    useResetToOriginalBgMutation,
    useGlobalBgQuery,
} = myBgApi;

export { myBgApi };