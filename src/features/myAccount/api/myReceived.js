import { baseApi } from "../../../app/baseApi";
import { received_url } from "../../../app/constant";

const myReceivedApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        allReceived: builder.query({
            query: ({ search = '', page = 1, limit = 10 } = {}) => ({
                url: `${received_url}/all`,
                params: { search, page, limit }
            }),
            providesTags: ["Received"],
        }),
        specificReceived: builder.query({
            query: (id) => ({
                url: `${received_url}/specific/${id}`,
            }),
            providesTags: (result, error, id) => [{ type: "Received", id }],
        }),
        deleteReceived: builder.mutation({
            query: (id) => ({
                url: `${received_url}/delete/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Received","Uploads","User","Videos"],
        }),
    }),
});

export const {
    useAllReceivedQuery,
    useSpecificReceivedQuery,
    useDeleteReceivedMutation
} = myReceivedApi;export { myReceivedApi };
