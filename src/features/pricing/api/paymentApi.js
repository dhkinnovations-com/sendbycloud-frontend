import { baseApi } from "../../../app/baseApi";
import { payments_url } from "../../../app/constant";

const paymentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPlans: builder.query({
      query: () => ({
        url: `${payments_url}/plans`,
        method: "GET",
      }),
      providesTags: ["Plans"],
    }),
    getSubscription: builder.query({
      query: () => ({
        url: `${payments_url}/subscription`,
        method: "GET",
      }),
      providesTags: ["Subscription", "User"],
    }),
    createCheckoutSession: builder.mutation({
      query: (body) => ({
        url: `${payments_url}/create-checkout-session`,
        method: "POST",
        body,
      }),
    }),
    verifyCheckoutSession: builder.mutation({
      query: (body) => ({
        url: `${payments_url}/verify-checkout-session`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Subscription", "User", "Plans"],
    }),
    createPortalSession: builder.mutation({
      query: () => ({
        url: `${payments_url}/create-portal-session`,
        method: "POST",
        body: {},
      }),
    }),
    getPaymentHistory: builder.query({
      query: () => ({
        url: `${payments_url}/history`,
        method: "GET",
      }),
      providesTags: ["Subscription"],
    }),
  }),
});

export const {
  useGetPlansQuery,
  useGetSubscriptionQuery,
  useCreateCheckoutSessionMutation,
  useVerifyCheckoutSessionMutation,
  useCreatePortalSessionMutation,
  useGetPaymentHistoryQuery,
} = paymentApi;

export { paymentApi };
