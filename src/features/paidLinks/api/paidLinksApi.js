import { baseApi } from "../../../app/baseApi";

const paidLinksApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listPaidProducts: builder.query({
      query: ({ page = 1, limit = 20, status } = {}) => ({
        url: "/api/paid-products",
        params: { page, limit, status },
      }),
      providesTags: ["PaidProducts"],
    }),
    getPaidProduct: builder.query({
      query: (id) => `/api/paid-products/${id}`,
      providesTags: (_r, _e, id) => [{ type: "PaidProducts", id }],
    }),
    createPaidProduct: builder.mutation({
      query: (body) => ({
        url: "/api/paid-products",
        method: "POST",
        body,
      }),
      invalidatesTags: ["PaidProducts", "Uploads"],
    }),
    createPaidShowcase: builder.mutation({
      query: (body) => ({
        url: "/api/paid-products/showcase",
        method: "POST",
        body,
      }),
      invalidatesTags: ["PaidProducts"],
    }),
    listProductContent: builder.query({
      query: (productId) => `/api/paid-products/${productId}/content`,
    }),
    appendShowcaseVideos: builder.mutation({
      query: ({ productId, ...body }) => ({
        url: `/api/paid-products/${productId}/videos`,
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { productId }) => [
        "PaidProducts",
        "Uploads",
        { type: "PaidProducts", id: productId },
      ],
    }),
    updatePaidProduct: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/api/paid-products/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["PaidProducts"],
    }),
    updatePaidProductStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/api/paid-products/${id}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["PaidProducts"],
    }),
    deletePaidProduct: builder.mutation({
      query: (id) => ({
        url: `/api/paid-products/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["PaidProducts"],
    }),
    getPublicPaidProduct: builder.query({
      query: (slug) => `/api/public/paid/${slug}`,
      keepUnusedDataFor: 30,
    }),
    initiatePaidCheckout: builder.mutation({
      query: ({ slug, ...body }) => ({
        url: `/api/public/paid/${slug}/checkout`,
        method: "POST",
        body,
      }),
    }),
    verifyPaidCheckoutSession: builder.mutation({
      query: (body) => ({
        url: "/api/payments/paid-link/verify-session",
        method: "POST",
        body,
      }),
    }),
    listMyPurchases: builder.query({
      query: () => "/api/my-purchases",
      providesTags: ["PaidPurchases"],
    }),
    requestPurchaseAccessOtp: builder.mutation({
      query: ({ slug, email }) => ({
        url: `/api/public/paid/${slug}/purchase-access/request-otp`,
        method: "POST",
        body: { email },
      }),
    }),
    verifyPurchaseAccessOtp: builder.mutation({
      query: ({ slug, email, otp }) => ({
        url: `/api/public/paid/${slug}/purchase-access/verify-otp`,
        method: "POST",
        body: { email, otp },
      }),
      invalidatesTags: ["PaidPurchases"],
    }),
    requestLinkPurchasesOtp: builder.mutation({
      query: (body) => ({
        url: "/api/my-purchases/link/request-otp",
        method: "POST",
        body,
      }),
    }),
    linkPurchasesToAccount: builder.mutation({
      query: (body) => ({
        url: "/api/my-purchases/link",
        method: "POST",
        body,
      }),
      invalidatesTags: ["PaidPurchases"],
    }),
    getPaidProductStats: builder.query({
      query: (shortId) => `/api/paid-products/stats/${shortId}`,
      providesTags: (_r, _e, shortId) => [{ type: "PaidProducts", id: `stats-${shortId}` }],
    }),
  }),
});

export const {
  useListPaidProductsQuery,
  useGetPaidProductQuery,
  useCreatePaidProductMutation,
  useCreatePaidShowcaseMutation,
  useListProductContentQuery,
  useAppendShowcaseVideosMutation,
  useUpdatePaidProductMutation,
  useUpdatePaidProductStatusMutation,
  useDeletePaidProductMutation,
  useGetPublicPaidProductQuery,
  useInitiatePaidCheckoutMutation,
  useVerifyPaidCheckoutSessionMutation,
  useListMyPurchasesQuery,
  useRequestPurchaseAccessOtpMutation,
  useVerifyPurchaseAccessOtpMutation,
  useRequestLinkPurchasesOtpMutation,
  useLinkPurchasesToAccountMutation,
  useGetPaidProductStatsQuery,
} = paidLinksApi;

export default paidLinksApi;
