import { baseApi } from "../../../app/baseApi";
import { auth_url } from "../../../app/constant";

export const notificationApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        updateNotificationPrefrence: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/update-notification-preferences`,
                method: "PUT",
                body
            }),
            invalidatesTags: ["User"]
        }),
        getNotificationPrefrence: builder.query({
            query: () => ({
                url: `${auth_url}/get-notification-preferences`,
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