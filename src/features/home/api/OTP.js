/* eslint-disable */
import { baseApi } from "../../../app/baseApi";
import { otp_url } from "../../../app/constant";

const OTPApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        sendOTP: builder.mutation({
            query: (body) => ({
                url: `/api/otp/send`,
                method: 'POST',
                body,
            }),
        }),
        verifyOTP: builder.mutation({
            query: (body) => ({
                url: `/api/otp/verify`,
                method: 'POST',
                body
            }),
        }),
    }),
});

export const {
    useSendOTPMutation,
    useVerifyOTPMutation
} = OTPApi;export { OTPApi };
