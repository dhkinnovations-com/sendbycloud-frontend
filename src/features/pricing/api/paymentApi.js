import { baseApi } from "../../../app/baseApi";
import { payments_url } from "../../../app/constant";
import { getPricingCountryHint } from "../../../shared/utils/pricingCountry";

const paymentApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPlans: builder.query({
      query: () => {
        const country = getPricingCountryHint();
        return {
          url: `${payments_url}/plans`,
          method: "GET",
          params: country ? { country } : undefined,
        };
      },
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
    getPaymentMethods: builder.query({
      query: () => ({
        url: `${payments_url}/payment-methods`,
        method: "GET",
      }),
      providesTags: ["PaymentMethods"],
    }),
    createSetupIntent: builder.mutation({
      query: () => ({
        url: `${payments_url}/setup-intent`,
        method: "POST",
        body: {},
      }),
    }),
    setDefaultPaymentMethod: builder.mutation({
      query: (body) => ({
        url: `${payments_url}/payment-methods/default`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["PaymentMethods"],
    }),
    detachPaymentMethod: builder.mutation({
      query: (paymentMethodId) => ({
        url: `${payments_url}/payment-methods/${paymentMethodId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PaymentMethods"],
    }),
    getCredits: builder.query({
      query: () => ({
        url: `${payments_url}/credits`,
        method: "GET",
      }),
      providesTags: ["Subscription"],
    }),
    downgradeSubscription: builder.mutation({
      query: (body) => ({
        url: `${payments_url}/downgrade`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Subscription", "User", "Plans"],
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
  useGetPaymentMethodsQuery,
  useCreateSetupIntentMutation,
  useSetDefaultPaymentMethodMutation,
  useDetachPaymentMethodMutation,
  useGetCreditsQuery,
  useDowngradeSubscriptionMutation,
} = paymentApi;

export { paymentApi };
