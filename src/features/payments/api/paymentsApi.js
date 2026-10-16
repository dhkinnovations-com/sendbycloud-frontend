/* eslint-disable */
import { baseApi } from "../../../app/baseApi";
import { payments_url } from "../../../app/constant";

export const paymentsApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        // 3.1 Get Available Plans (Public, no auth required)
        getPlans: builder.query({
            query: () => ({
                url: `${payments_url}/plans`,
                method: "GET"
            }),
            providesTags: ['Plans']
        }),

        // 3.2 Create Checkout Session (Initiates Stripe Hosted Checkout)
        // Request: { planId, billingCycle, successUrl?, cancelUrl? }
        // Response: { status: true, sessionId, url }
        createCheckoutSession: builder.mutation({
            query: (body) => ({
                url: `${payments_url}/create-checkout-session`,
                method: "POST",
                body
            }),
            invalidatesTags: ['Subscription']
        }),

        // 3.3 Get Current Subscription Status (Protected)
        // Response: { status: true, subscription: { plan, userStorage, status, billingCycle, currentPeriodEnd, cancelAtPeriodEnd } }
        getCurrentSubscription: builder.query({
            query: () => ({
                url: `${payments_url}/subscription`,
                method: "GET"
            }),
            providesTags: ['Subscription']
        }),

        // 3.4 Open Customer Portal (Manage Subscription / Cancel)
        // Response: { status: true, url }
        createPortalSession: builder.mutation({
            query: (body = {}) => ({
                url: `${payments_url}/create-portal-session`,
                method: "POST",
                body
            })
        }),

        // 3.5 Payment & Invoice History (Protected)
        // Response: { status: true, history: [...] }
        getPaymentHistory: builder.query({
            query: () => ({
                url: `${payments_url}/history`,
                method: "GET"
            }),
            providesTags: ['Payments']
        })
    }),
    overrideExisting: true,
});

export const {
    useGetPlansQuery,
    useCreateCheckoutSessionMutation,
    useGetCurrentSubscriptionQuery,
    useCreatePortalSessionMutation,
    useGetPaymentHistoryQuery
} = paymentsApi;
