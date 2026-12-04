import { baseApi } from "../../../app/baseApi";
import { auth_url } from "../../../app/constant";

const authApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
         checkUser: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/checkUser`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        register: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/register`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        verifyEmail: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/verify-email`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        resendVerification: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/resend-verification`,
                method: "POST",
                body,
            }),
        }),
        login: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/login`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        signInWithGoogle: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/signupwithgoogle`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        signUpWithMicrosoft: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/signupwithmicrosoft`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        userStorage: builder.query({
            query: () => ({
                url: `${auth_url}/storage`,
                method: "GET",
            }),
            providesTags: ["User"],
        }),
        changePassword: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/change-password`,
                method: "POST",
                body,
            }),
        }),
        settingsApi: builder.query({
            query: () => ({
                url: `${auth_url}/settings`,
                method: "GET",
            }),
            providesTags: ["User"],
        }),
        uploadChartApi: builder.query({
            query: () => ({
                url: `${auth_url}/upload-chart`,
                method: "GET",
            }),
            providesTags: ["User"],
        }),
        toggle2fa: builder.mutation({
            query: () => ({
                url: `${auth_url}/toggle-2fa`,
                method: "POST"
            }),
            invalidatesTags: ["User"],
        }),
        verifyToggle2fa: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/verify-toggle-2fa`,
                method: "POST",
                body,
            }),
        }),
        checkToggle2fa: builder.query({
            query: () => ({
                url: `${auth_url}/check-toggle-2fa`,
                method: "GET",
            }),
        }),
        getUserDefaultDuration: builder.query({
            query: () => ({
                url: `${auth_url}/get-default-duration`,
                method: "GET",
            }),
            providesTags: ["User"],
        }),
        updateUserDefaultDuration: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/update-default-duration`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        UpdateUserProfileImage: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/upload-profile-image`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        getForgotPassLink: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/send-forgot-password-link`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        resetPassword: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/reset-password`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        directUploadProfileImage: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/upload-profile-image`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        generateProfileUploadUrl: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/generate-upload-image-url`,
                method: "POST",
                body,
            }),
        }),
        whoami: builder.query({
            query: () => ({
                url: `${auth_url}/whoami`,
                method: "GET",
            }),
            providesTags: ["User"],
        }),
        updateProfilePicture: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/profile-picture`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        verify2faLogin: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/verify-2fa-login`,
                method: "POST",
                body,
            }),
        }),
        updateUserInfo: builder.mutation({
            query: (body) => ({
                url: `${auth_url}/update-user-info`,
                method: "PUT",
                body,
            }),
            invalidatesTags: ["User"],
        }),
        getGoogleDriveStatus: builder.query({
            query: () => ({
                url: `${auth_url.replace('/user', '')}/auth/google/status`,
                method: "GET",
            }),
            providesTags: ["User"],
        }),
        getGoogleDriveUrl: builder.query({
            query: () => ({
                url: `${auth_url.replace('/user', '')}/auth/google/url`,
                method: "GET",
            }),
        }),
        getGoogleDriveToken: builder.query({
            query: () => ({
                url: `${auth_url.replace('/user', '')}/auth/google/token`,
                method: "GET",
            }),
        }),
        getGoogleDriveFiles: builder.query({
            query: ({ folderId = 'root', pageToken } = {}) => ({
                url: `${auth_url.replace('/user', '')}/auth/google/files`,
                method: "GET",
                params: {
                    folderId,
                    ...(pageToken ? { pageToken } : {}),
                },
            }),
            providesTags: ["User"],
        }),
        disconnectGoogleDrive: builder.mutation({
            query: () => ({
                url: `${auth_url.replace('/user', '')}/auth/google/disconnect`,
                method: "POST",
            }),
            invalidatesTags: ["User"],
        }),
        logout: builder.mutation({
            query: () => ({
                url: "user/logout",
                method: "POST",
            }),
        }),
    }),
});

export const {
    useCheckUserMutation,
    useRegisterMutation,
    useVerifyEmailMutation,
    useResendVerificationMutation,
    useLoginMutation,
    useSignInWithGoogleMutation,
    useSignUpWithMicrosoftMutation,
    useUserStorageQuery,
    useChangePasswordMutation,
    useSettingsApiQuery,
    useUploadChartApiQuery,
    useToggle2faMutation,
    useVerifyToggle2faMutation,
    useCheckToggle2faQuery,
    useGetUserDefaultDurationQuery,
    useUpdateUserDefaultDurationMutation,
    useUpdateUserProfileImageMutation,
    useGetForgotPassLinkMutation,
    useResetPasswordMutation,
    useVerify2faLoginMutation,
    useDirectUploadProfileImageMutation,
    useGenerateProfileUploadUrlMutation,
    useUpdateProfilePictureMutation,
    useUpdateUserInfoMutation,
    useWhoamiQuery,
    useGetGoogleDriveStatusQuery,
    useGetGoogleDriveFilesQuery,
    useLazyGetGoogleDriveUrlQuery,
    useLazyGetGoogleDriveTokenQuery,
    useDisconnectGoogleDriveMutation,
    useLogoutMutation,
} = authApi;

export { authApi };