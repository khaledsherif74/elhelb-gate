import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { setSession, setUser, clearSession } from "./authSlice";

const rawQuery = fetchBaseQuery({
  baseUrl: "/api",
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.accessToken;
    if (token && !headers.has("authorization"))
      headers.set("authorization", `Bearer ${token}`);
    return headers;
  },
});

let refreshing = null;
export const refreshSession = () =>
  (refreshing ||= fetch("/api/auth/refresh", { method: "POST" })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null)
    .finally(() => {
      refreshing = null;
    }));

const baseQuery = async (args, api, extra) => {
  let res = await rawQuery(args, api, extra);
  const url = typeof args === "string" ? args : args.url;
  if (
    res.error?.status === 401 &&
    !url.startsWith("/auth/") &&
    !url.startsWith("/guest/")
  ) {
    const session = await refreshSession();
    if (session) {
      api.dispatch(setSession(session));
      res = await rawQuery(args, api, extra);
    } else {
      api.dispatch(clearSession());
    }
  }
  return res;
};

const storeSession = async (arg, { dispatch, queryFulfilled }) => {
  try {
    dispatch(setSession((await queryFulfilled).data));
  } catch {
    /* error shown by the form */
  }
};

const save =
  (path) =>
  ({ id, ...body }) =>
    id
      ? { url: `${path}/${id}`, method: "PATCH", body }
      : { url: path, method: "POST", body };

export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: [
    "Branding",
    "Settings",
    "Rules",
    "Templates",
    "Permissions",
    "Buildings",
    "Admins",
    "Devices",
    "Gate",
    "Events",
    "Residents",
    "Family",
    "Invites",
    "Notifications",
    "NotifyPrefs",
  ],
  endpoints: (b) => ({
    getHealth: b.query({ query: () => "/health" }),
    requestOtp: b.mutation({
      query: (body) => ({ url: "/auth/otp/request", method: "POST", body }),
    }),
    verifyOtp: b.mutation({
      query: (body) => ({ url: "/auth/otp/verify", method: "POST", body }),
      onQueryStarted: storeSession,
    }),
    login: b.mutation({
      query: (body) => ({ url: "/auth/login", method: "POST", body }),
      onQueryStarted: storeSession,
    }),
    adminLogin: b.mutation({
      query: (body) => ({ url: "/auth/admin/login", method: "POST", body }),
      onQueryStarted: storeSession,
    }),
    logout: b.mutation({
      query: () => ({ url: "/auth/logout", method: "POST" }),
    }),
    updateProfile: b.mutation({
      query: (body) => ({ url: "/auth/me", method: "PATCH", body }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          dispatch(setUser((await queryFulfilled).data.user));
        } catch {
          /* error shown by the form */
        }
      },
    }),
    changePassword: b.mutation({
      query: (body) => ({ url: "/auth/password", method: "POST", body }),
    }),

    getBuildings: b.query({
      query: () => "/buildings",
      providesTags: ["Buildings"],
    }),
    saveBuilding: b.mutation({
      query: save("/buildings"),
      invalidatesTags: ["Buildings"],
    }),
    deleteBuilding: b.mutation({
      query: (id) => ({ url: `/buildings/${id}`, method: "DELETE" }),
      invalidatesTags: ["Buildings"],
    }),

    getDevices: b.query({
      query: (buildingId) => ({ url: "/devices", params: { buildingId } }),
      providesTags: ["Devices"],
    }),
    saveDevice: b.mutation({
      query: save("/devices"),
      invalidatesTags: ["Devices", "Gate"],
    }),
    deleteDevice: b.mutation({
      query: (id) => ({ url: `/devices/${id}`, method: "DELETE" }),
      invalidatesTags: ["Devices", "Gate"],
    }),

    getGateStatus: b.query({
      query: (buildingId) => ({ url: "/gate/status", params: { buildingId } }),
      providesTags: ["Gate"],
    }),
    getGateEvents: b.query({
      query: ({ buildingId, limit }) => ({
        url: "/gate/events",
        params: { buildingId, limit },
      }),
      providesTags: ["Events"],
    }),
    openGate: b.mutation({
      query: (body) => ({ url: "/gate/open", method: "POST", body }),
      invalidatesTags: ["Gate"],
    }),

    getResidents: b.query({
      query: (buildingId) => ({ url: "/residents", params: { buildingId } }),
      providesTags: ["Residents"],
    }),
    saveResident: b.mutation({
      query: save("/residents"),
      invalidatesTags: ["Residents"],
    }),
    deleteResident: b.mutation({
      query: (id) => ({ url: `/residents/${id}`, method: "DELETE" }),
      invalidatesTags: ["Residents"],
    }),
    revokeSessions: b.mutation({
      query: (id) => ({
        url: `/residents/${id}/sessions/revoke`,
        method: "POST",
      }),
    }),
    setAllowedHours: b.mutation({
      query: ({ id, ...body }) => ({
        url: `/residents/${id}/hours`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Residents"],
    }),
    setFamilyMax: b.mutation({
      query: ({ id, familyMax }) => ({
        url: `/units/${id}/family-max`,
        method: "PUT",
        body: { familyMax },
      }),
      invalidatesTags: ["Residents"],
    }),

    getFamily: b.query({ query: () => "/family", providesTags: ["Family"] }),
    addFamily: b.mutation({
      query: (body) => ({ url: "/family", method: "POST", body }),
      invalidatesTags: ["Family"],
    }),
    setFamilyStatus: b.mutation({
      query: ({ id, status }) => ({
        url: `/family/${id}`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Family"],
    }),
    deleteFamily: b.mutation({
      query: (id) => ({ url: `/family/${id}`, method: "DELETE" }),
      invalidatesTags: ["Family"],
    }),
    resendActivation: b.mutation({
      query: (id) => ({ url: `/family/${id}/resend`, method: "POST" }),
    }),
    setFamilyPerms: b.mutation({
      query: ({ id, ...body }) => ({
        url: `/family/${id}/permissions`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Family"],
    }),

    getAdmins: b.query({ query: () => "/admins", providesTags: ["Admins"] }),
    saveAdmin: b.mutation({
      query: save("/admins"),
      invalidatesTags: ["Admins"],
    }),
    deleteAdmin: b.mutation({
      query: (id) => ({ url: `/admins/${id}`, method: "DELETE" }),
      invalidatesTags: ["Admins"],
    }),

    getInvites: b.query({ query: () => "/invites", providesTags: ["Invites"] }),
    createInvite: b.mutation({
      query: (body) => ({ url: "/invites", method: "POST", body }),
      invalidatesTags: ["Invites"],
    }),
    revokeInvite: b.mutation({
      query: (id) => ({ url: `/invites/${id}/revoke`, method: "POST" }),
      invalidatesTags: ["Invites"],
    }),
    getBuildingInvites: b.query({
      query: (buildingId) => ({
        url: "/invites/building",
        params: { buildingId },
      }),
      providesTags: ["Invites"],
    }),
    createBuildingInvite: b.mutation({
      query: (body) => ({ url: "/invites/building", method: "POST", body }),
      invalidatesTags: ["Invites"],
    }),
    revokeBuildingInvite: b.mutation({
      query: (id) => ({
        url: `/invites/building/${id}/revoke`,
        method: "POST",
      }),
      invalidatesTags: ["Invites"],
    }),

    getGuestInvite: b.query({
      query: (token) => `/guest/${token}`,
      providesTags: ["Invites"],
    }),
    guestOtpRequest: b.mutation({
      query: (token) => ({
        url: `/guest/${token}/otp/request`,
        method: "POST",
      }),
    }),
    guestOtpVerify: b.mutation({
      query: ({ token, code }) => ({
        url: `/guest/${token}/otp/verify`,
        method: "POST",
        body: { code },
      }),
    }),
    guestOpen: b.mutation({
      query: ({ token, guestToken }) => ({
        url: `/guest/${token}/open`,
        method: "POST",
        headers: guestToken ? { authorization: `Bearer ${guestToken}` } : {},
      }),
      invalidatesTags: ["Invites"],
    }),

    getNotifications: b.query({
      query: () => ({ url: "/notifications", params: { limit: 50 } }),
      providesTags: ["Notifications"],
    }),
    readNotification: b.mutation({
      query: (id) => ({ url: `/notifications/${id}/read`, method: "POST" }),
      invalidatesTags: ["Notifications"],
    }),
    readAllNotifications: b.mutation({
      query: () => ({ url: "/notifications/read-all", method: "POST" }),
      invalidatesTags: ["Notifications"],
    }),
    getNotifyPrefs: b.query({
      query: () => "/notifications/prefs",
      providesTags: ["NotifyPrefs"],
    }),
    setNotifyPrefs: b.mutation({
      query: (muted) => ({
        url: "/notifications/prefs",
        method: "PUT",
        body: { muted },
      }),
      invalidatesTags: ["NotifyPrefs"],
    }),
    getLogs: b.query({
      query: (params) => ({ url: "/logs", params }),
      providesTags: ["Events"],
    }),
    getMyLogs: b.query({ query: () => "/logs/mine", providesTags: ["Events"] }),

    getBranding: b.query({
      query: () => "/settings/public",
      providesTags: ["Branding"],
    }),
    getSettings: b.query({
      query: (buildingId) => ({ url: "/settings", params: { buildingId } }),
      providesTags: ["Settings"],
    }),
    setSetting: b.mutation({
      query: ({ key, ...body }) => ({
        url: `/settings/${key}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Settings", "Branding"],
    }),
    resetSetting: b.mutation({
      query: ({ key, buildingId }) => ({
        url: `/settings/${key}`,
        method: "DELETE",
        params: { buildingId },
      }),
      invalidatesTags: ["Settings"],
    }),
    getRules: b.query({
      query: (buildingId) => ({
        url: "/settings/rules",
        params: { buildingId },
      }),
      providesTags: ["Rules"],
    }),
    saveRule: b.mutation({
      query: ({ event, ...body }) => ({
        url: `/settings/rules/${event}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Rules", "NotifyPrefs"],
    }),
    resetRule: b.mutation({
      query: ({ event, buildingId }) => ({
        url: `/settings/rules/${event}`,
        method: "DELETE",
        params: { buildingId },
      }),
      invalidatesTags: ["Rules"],
    }),
    getTemplates: b.query({
      query: () => "/settings/templates",
      providesTags: ["Templates"],
    }),
    saveTemplate: b.mutation({
      query: ({ id, ...body }) => ({
        url: `/settings/templates/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Templates"],
    }),
    getPermissions: b.query({
      query: () => "/settings/permissions",
      providesTags: ["Permissions"],
    }),
    setPermission: b.mutation({
      query: (body) => ({ url: "/settings/permissions", method: "PUT", body }),
      invalidatesTags: ["Permissions"],
    }),

    getActivation: b.query({
      query: (token) => `/auth/activation/${encodeURIComponent(token)}`,
    }),
    requestActivationCode: b.mutation({
      query: (token) => ({
        url: "/auth/activation/request",
        method: "POST",
        body: { token },
      }),
    }),
    verifyActivation: b.mutation({
      query: (body) => ({
        url: "/auth/activation/verify",
        method: "POST",
        body,
      }),
      onQueryStarted: storeSession,
    }),
  }),
});

export const {
  useGetBrandingQuery,
  useGetSettingsQuery,
  useSetSettingMutation,
  useResetSettingMutation,
  useGetRulesQuery,
  useSaveRuleMutation,
  useResetRuleMutation,
  useGetTemplatesQuery,
  useSaveTemplateMutation,
  useGetPermissionsQuery,
  useSetPermissionMutation,
  useGetHealthQuery,
  useRequestOtpMutation,
  useVerifyOtpMutation,
  useLoginMutation,
  useAdminLoginMutation,
  useLogoutMutation,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useGetBuildingsQuery,
  useSaveBuildingMutation,
  useDeleteBuildingMutation,
  useGetDevicesQuery,
  useSaveDeviceMutation,
  useDeleteDeviceMutation,
  useGetGateStatusQuery,
  useGetGateEventsQuery,
  useOpenGateMutation,
  useGetResidentsQuery,
  useSaveResidentMutation,
  useDeleteResidentMutation,
  useRevokeSessionsMutation,
  useSetAllowedHoursMutation,
  useSetFamilyMaxMutation,
  useGetFamilyQuery,
  useAddFamilyMutation,
  useSetFamilyStatusMutation,
  useDeleteFamilyMutation,
  useResendActivationMutation,
  useSetFamilyPermsMutation,
  useGetAdminsQuery,
  useSaveAdminMutation,
  useDeleteAdminMutation,
  useGetActivationQuery,
  useRequestActivationCodeMutation,
  useVerifyActivationMutation,
  useGetInvitesQuery,
  useCreateInviteMutation,
  useRevokeInviteMutation,
  useGetBuildingInvitesQuery,
  useCreateBuildingInviteMutation,
  useRevokeBuildingInviteMutation,
  useGetGuestInviteQuery,
  useGuestOtpRequestMutation,
  useGuestOtpVerifyMutation,
  useGuestOpenMutation,
  useGetNotificationsQuery,
  useReadNotificationMutation,
  useReadAllNotificationsMutation,
  useGetNotifyPrefsQuery,
  useSetNotifyPrefsMutation,
  useGetLogsQuery,
  useGetMyLogsQuery,
} = api;
