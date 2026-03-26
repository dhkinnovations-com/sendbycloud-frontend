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
        deleteBg: builder.mutation({
            query: (id) => ({
                url: `${bg_url}/delete/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Bg"],
        }),
    }),
});

export const {
    useAllBgQuery,
    useSpecificBgQuery,
    useGenerateBgUploadUrlMutation,
    useCreateBgMutation,
    useDeleteBgMutation,
} = myBgApi;