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
    }),
});

export const {
    useGetDownloadDetailsQuery,
    useLazyGetDownloadDetailsQuery,
} = downloadApi;