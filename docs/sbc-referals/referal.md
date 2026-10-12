# SendByCloud V2 — Referrals Tab & Dashboard Frontend Implementation Guide

This guide contains everything needed for the frontend agent/developer to implement the **Referrals Dashboard & Invites Table** (as shown in the design) in `sendbycloud-v-2`.

---

## 1. Visual Overview & Layout Breakdown

The Referrals view consists of 3 main UI areas:
1. **Top 3 Metric Cards:**
   * **Card 1 (Invitations sent):** Blue icon, large count (e.g., `6`).
   * **Card 2 (Successful signups):** Green icon, large count (e.g., `2`).
   * **Card 3 (Permanent storage earned):** Purple icon, e.g. `600 MB` + subtext `"of 15 GB maximum"`.
2. **Sub-heading & Filters Bar:**
   * Text note: *"Earn 100 MB permanent storage for every successful signup."*
   * Search input: Filter by name or email.
   * Status Dropdown filter: `All statuses`, `Ready to invite`, `Invitation sent`, `Registration started`, `Successful`.
3. **Referrals Table:**
   * **Checkbox:** Select row.
   * **Referral:** Avatar initials circle (e.g. `ZE`, `JS`) + Full Name + Email underneath.
   * **Invited:** Date formatted (e.g. `"Today"`, `"Oct 10, 2026"`, `"Sep 28, 2026"`).
   * **Status Badge:**
     * `Ready to invite` → Muted dark pill (`#262626` / `#737373`)
     * `Invitation sent` → Amber/Yellow pill (`#854d0e` / `#fbbf24`)
     * `Registration started` → Blue pill (`#1e40af` / `#60a5fa`)
     * `Successful` → Green pill (`#166534` / `#4ade80`)
   * **Reward:**
     * `—` (dash) if not completed.
     * `+100 MB permanent` (green text) if status is `Successful`.
   * **Action:**
     * If `Ready to invite`: **Blue Button** `"Send invite"`.
     * If other status: Text button `"View details"` + 3-dots icon button.

---

## 2. RTK Query API Slice (`referalApi.js`)

**File location:** `src/features/myAccount/referals/api/referalApi.js`

Add or ensure the following endpoints are defined:

```javascript
import { baseApi } from "../../../../app/baseApi";

const referalApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        // 1. Fetch top stat cards & user's referral code
        getMyReferralStats: builder.query({
            query: () => ({
                url: "/referrals/me",
                method: "GET",
            }),
            providesTags: ["Referrals"],
        }),

        // 2. Fetch referrals table list with search, status filtering, pagination
        getReferralInvites: builder.query({
            query: (params = {}) => ({
                url: "/referrals/invites",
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

        // 3. Send referral email invite (clicking "Send invite" button)
        sendReferralInvite: builder.mutation({
            query: (body) => ({
                url: "/referrals/invite",
                method: "POST",
                body, // { email, name?: string, contactId?: string }
            }),
            invalidatesTags: ["ReferralInvites", "Referrals"],
        }),

        // 4. Validate referral code (for registration page)
        validateReferral: builder.mutation({
            query: (body) => ({
                url: "/referrals/validate",
                method: "POST",
                body, // { referralCode }
            }),
        }),
    }),
});

export const {
    useGetMyReferralStatsQuery,
    useGetReferralInvitesQuery,
    useSendReferralInviteMutation,
    useValidateReferralMutation,
} = referalApi;

export { referalApi };
```

---

## 3. Backend Endpoints & Data Contracts

### A. Top Stat Cards: `GET /api/referrals/me`
* **Response format:**
```json
{
  "status": true,
  "msg": "Referral data fetched successfully",
  "data": {
    "code": "A9BC1D",
    "stats": {
      "invitationsSent": 6,
      "successfulSignups": 2,
      "permanentStorageEarnedBytes": 629145600,
      "maxPermanentStorageBytes": 16106127360
    }
  }
}
```
* **Storage display formatting helper:**
```javascript
export const formatBytesToMBorGB = (bytes) => {
    if (!bytes || bytes === 0) return "0 MB";
    const gb = bytes / (1024 * 1024 * 1024);
    if (gb >= 1) return `${parseFloat(gb.toFixed(1))} GB`;
    const mb = bytes / (1024 * 1024);
    return `${Math.round(mb)} MB`;
};
// 629145600 bytes -> "600 MB"
```

---

### B. Referrals Table: `GET /api/referrals/invites`
* **Query Parameters:**
  * `status`: `"all"` | `"READY_TO_INVITE"` | `"INVITATION_SENT"` | `"REGISTRATION_STARTED"` | `"SUCCESSFUL"`
  * `search`: string (matches name or email)
  * `page`: integer (default: 1)
  * `limit`: integer (default: 50)
* **Response format:**
```json
{
  "status": true,
  "msg": "Referral invites fetched successfully",
  "data": [
    {
      "_id": "670a123...",
      "name": "Zeeshab",
      "email": "zeesshandev038@gmail.com",
      "status": "INVITATION_SENT",
      "invitedAt": "2026-10-12T09:00:00.000Z",
      "rewardEarnedBytes": 0,
      "completedAt": null
    },
    {
      "_id": "670a456...",
      "name": "John Smith",
      "email": "john@test.studio.test",
      "status": "READY_TO_INVITE",
      "invitedAt": null,
      "rewardEarnedBytes": 0,
      "completedAt": null
    },
    {
      "_id": "670a789...",
      "name": "Sophie Park",
      "email": "sophie@studio.test",
      "status": "SUCCESSFUL",
      "invitedAt": "2026-10-04T09:00:00.000Z",
      "rewardEarnedBytes": 104857600,
      "completedAt": "2026-10-04T10:15:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "totalPages": 1,
    "total": 8
  }
}
```

---

### C. Sending an Invite: `POST /api/referrals/invite`
* Triggered when the user clicks the blue **"Send invite"** button on a row.
* **Payload:**
```json
{
  "email": "john@test.studio.test",
  "name": "John Smith"
}
```
* **Success action:** Automatically invalidates `ReferralInvites` and `Referrals` cache tags so both the top stats and the table row update to `INVITATION_SENT` with toast notification.

---

## 4. UI Component Guide (`ReferralsTab.jsx`)

### 1. Status Badge Component Example
```jsx
const StatusBadge = ({ status }) => {
  switch (status) {
    case "SUCCESSFUL":
      return (
        <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-950/60 text-emerald-400 border border-emerald-800/40">
          Successful
        </span>
      );
    case "INVITATION_SENT":
      return (
        <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-950/60 text-amber-400 border border-amber-800/40">
          Invitation sent
        </span>
      );
    case "REGISTRATION_STARTED":
      return (
        <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-950/60 text-blue-400 border border-blue-800/40">
          Registration started
        </span>
      );
    case "READY_TO_INVITE":
    default:
      return (
        <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700/50">
          Ready to invite
        </span>
      );
  }
};
```

### 2. Action Column Logic
```jsx
const ActionCell = ({ row, onSendInvite, isSending }) => {
  if (row.status === "READY_TO_INVITE") {
    return (
      <button
        onClick={() => onSendInvite(row)}
        disabled={isSending}
        className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors"
      >
        {isSending ? "Sending..." : "Send invite"}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <button className="text-xs text-blue-400 hover:text-blue-300 font-medium">
        View details
      </button>
      <button className="text-zinc-500 hover:text-zinc-300">
        <MoreVertical size={16} />
      </button>
    </div>
  );
};
```

---

## 5. Summary Checklist for Frontend Developer
- [ ] Connect `useGetMyReferralStatsQuery` to render the 3 top stat cards.
- [ ] Connect `useGetReferralInvitesQuery({ status, search })` to populate the table.
- [ ] Connect the search input with debounce to update `search` parameter.
- [ ] Connect the *"All statuses"* dropdown to filter by `READY_TO_INVITE`, `INVITATION_SENT`, `REGISTRATION_STARTED`, `SUCCESSFUL`.
- [ ] Wire the blue `"Send invite"` button to `sendReferralInvite({ email: row.email, name: row.name })`.
- [ ] Render green `+100 MB permanent` in the reward column for completed signups.
