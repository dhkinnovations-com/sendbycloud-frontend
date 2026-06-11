import { baseApi } from "../../../app/baseApi";
import { report_url } from "../../../app/constant";

export const reportApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        createReport: builder.mutation({
            query: (body) => ({
                url: `${report_url}/create`,
                method: "POST",
                body
            })
        }),
        createFeedback:builder.mutation({
            query:(body)=>({
                url : `${report_url}/feedback/create`,
                method : "POST",
                body
            })
        })
    }),
    overrideExisting: true,
});

export const {
    useCreateReportMutation,
    useCreateFeedbackMutation
} = reportApi;