import { baseApi } from "../../../app/baseApi";
import { auth_url } from "../../../app/constant";

export const notificationApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        updateNotificationPrefrence: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/notification-preferences`,
                method: "POST",
                body
            }),
            invalidatesTags: ["User"]
        }),
        getNotificationPrefrence: builder.query({
            query: () => ({
                url: `${auth_url}/notification-preferences`,
                method: "GET"
            }),
            providesTags: ["User"]
        })
    }),
});

export const {
    useUpdateNotificationPrefrenceMutation,
    useGetNotificationPrefrenceQuery
} = notificationApi;