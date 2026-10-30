import { baseApi } from "../../../app/baseApi";
import { upload_url } from "../../../app/constant";

const myUploadApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        allUploads: builder.query({
            query: ({ search = '', page = 1, limit = 10, scope = 'personal' } = {}) => ({
                url: `${upload_url}/all`,
                params: { search, page, limit, scope },
            }),
            providesTags: ["Uploads"],
        }),
        specificUpload: builder.query({
            query: (id) => ({
                url: `${upload_url}/specific/${id}`,
            }),
            providesTags: (result, error, id) => [{ type: "Uploads", id }],
        }),
        deleteUpload: builder.mutation({
            query: (id) => ({
                url: `${upload_url}/delete/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Uploads","User","Videos","Received"],
        }),
    }),
});

export const {
    useAllUploadsQuery,
    useSpecificUploadQuery,
    useDeleteUploadMutation,
} = myUploadApi;export { myUploadApi };
