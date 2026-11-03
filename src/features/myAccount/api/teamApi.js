import { baseApi } from "../../../app/baseApi";

const team_url = "/api/team";

const teamApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTeamOverview: builder.query({
      query: () => ({ url: `${team_url}/` }),
      providesTags: ["Team"],
    }),
    previewTeamInvite: builder.query({
      query: (token) => ({
        url: `${team_url}/invite-preview`,
        params: { token },
      }),
    }),
    inviteTeamMember: builder.mutation({
      query: (body) => ({
        url: `${team_url}/invite`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Team"],
    }),
    acceptTeamInvite: builder.mutation({
      query: (body) => ({
        url: `${team_url}/accept`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Team", "User", "Subscription"],
    }),
    removeTeamMember: builder.mutation({
      query: (memberId) => ({
        url: `${team_url}/members/${memberId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Team", "User"],
    }),
    suspendTeamMember: builder.mutation({
      query: (memberId) => ({
        url: `${team_url}/members/${memberId}/suspend`,
        method: "POST",
      }),
      invalidatesTags: ["Team", "User"],
    }),
    unsuspendTeamMember: builder.mutation({
      query: (memberId) => ({
        url: `${team_url}/members/${memberId}/unsuspend`,
        method: "POST",
      }),
      invalidatesTags: ["Team", "User"],
    }),
    resendTeamMemberInvite: builder.mutation({
      query: (memberId) => ({
        url: `${team_url}/members/${memberId}/resend-invite`,
        method: "POST",
      }),
      invalidatesTags: ["Team"],
    }),
    leaveTeam: builder.mutation({
      query: () => ({
        url: `${team_url}/leave`,
        method: "POST",
      }),
      invalidatesTags: ["Team", "User", "Subscription"],
    }),
    getWorkspaces: builder.query({
      query: () => ({ url: `${team_url}/workspaces` }),
      providesTags: ["Team"],
    }),
    createWorkspace: builder.mutation({
      query: (body) => ({
        url: `${team_url}/workspaces`,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Team"],
    }),
  }),
});

export const {
  useGetTeamOverviewQuery,
  usePreviewTeamInviteQuery,
  useInviteTeamMemberMutation,
  useAcceptTeamInviteMutation,
  useRemoveTeamMemberMutation,
  useSuspendTeamMemberMutation,
  useUnsuspendTeamMemberMutation,
  useResendTeamMemberInviteMutation,
  useLeaveTeamMutation,
  useGetWorkspacesQuery,
  useCreateWorkspaceMutation,
} = teamApi;

export default teamApi;
