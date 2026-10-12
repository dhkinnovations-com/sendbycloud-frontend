import { baseApi } from "../../../../app/baseApi";
import { referral_url } from "../../../../app/constant";

const referalApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getMyReferralStats: builder.query({
            query: () => ({
                url: `${referral_url}/me`,
                method: "GET",
            }),
            providesTags: ["Referrals", "User"],
        }),
        getReferralStats: builder.query({
            query: () => ({
                url: `${referral_url}/me`,
                method: "GET",
            }),
            providesTags: ["Referrals", "User"],
        }),
        getReferralInvites: builder.query({
            query: (params = {}) => ({
                url: `${referral_url}/invites`,
                method: "GET",
                params: {
                    status: params.status || "all",
                    search: params.search || undefined,
                    page: params.page || 1,
                    limit: params.limit || 50,
                },
            }),
            providesTags: ["ReferralInvites"],
        }),
        sendReferralInvite: builder.mutation({
            query: (body) => ({
                url: `${referral_url}/invite`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["ReferralInvites", "Referrals"],
        }),
        inviteReferral: builder.mutation({
            query: (body) => ({
                url: `${referral_url}/invite`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["ReferralInvites", "Referrals"],
        }),
        getReferralList: builder.query({
            query: () => ({
                url: `${referral_url}/list`,
                method: "GET",
            }),
            providesTags: ["Referrals"],
        }),
        validateReferral: builder.mutation({
            query: (body) => ({
                url: `${referral_url}/validate`,
                method: "POST",
                body,
            }),
        }),
    }),
});

export const {
    useGetMyReferralStatsQuery,
    useGetReferralStatsQuery,
    useGetReferralInvitesQuery,
    useSendReferralInviteMutation,
    useInviteReferralMutation,
    useGetReferralListQuery,
    useValidateReferralMutation,
} = referalApi;

export { referalApi };
