import { baseApi } from "../../../app/baseApi";
import { video_url } from "../../../app/constant";

const myVideosApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        allVideos: builder.query({
            query: ({ search = '', page = 1, limit = 10 } = {}) => ({
                url: `${video_url}/all`,
                params: { search, page, limit }
            }),
            providesTags: ["Videos"],
        }),
        specificVideo: builder.query({
            query: (id) => ({
                url: `${video_url}/specific/${id}`,
            }),
            providesTags: (result, error, id) => [{ type: "Videos", id }],
        }),
        deleteVideo: builder.mutation({
            query: (id) => ({
                url: `${video_url}/delete/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Videos","Uploads","User","Received"],
        }),
    }),
});

export const {
    useAllVideosQuery,
    useSpecificVideoQuery,
    useDeleteVideoMutation,
} = myVideosApi;export { myVideosApi };
