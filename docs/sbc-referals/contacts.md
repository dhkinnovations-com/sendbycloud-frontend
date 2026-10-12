# SendByCloud V2 — Contacts & Referral Module Frontend Implementation Guide

This guide contains everything implemented in the backend (`sbc-backend-v2`) and the exact step-by-step instructions for the frontend team/agent to implement the **Contacts & Referral** feature in `sendbycloud-v-2`.

---

## 1. What Has Been Done So Far (Backend Implementation)

### A. Referral System & 90-Day Lifecycle
1. **User Schema Updates (`models/User.js`):**
   * `isReferred`: `Boolean` — `true` if registered via referral code.
   * `referralBonusExpiresAt`: `Date` — timestamp marking the end of the 90-day grace window.
   * `temporaryReferralStorage`: `Number` (bytes) — starts at 15 GB for referred signups.
   * `permanentReferralStorage`: `Number` (bytes) — increases by 100 MB per successful referral up to the 15 GB cap.
   * `userStorage`: `String` — displays total active storage (e.g., `"30 GB"` initially for referred users).
2. **Referral Signup & Conversion Logic (`controllers/User/referral.js`):**
   * When user signs up with `referralCode`:
     * User gets **30 GB total** (15 GB permanent + 15 GB temporary).
     * `referralBonusExpiresAt` is set to `now + 90 days`.
   * When referrer is credited:
     * Referrer gets **+100 MB permanent** storage per signup (capped at 15 GB permanent earnings).
     * If referrer has an active 90-day bonus, 100 MB is converted from temporary to permanent (total stays 30 GB).
3. **Daily Expiry Background Cron (`cron/referralExpiryJob.js`):**
   * Automatically expires any unearned temporary storage once `now > referralBonusExpiresAt`, keeping earned permanent storage.
4. **Settings & Profile API (`controllers/User/user.js`):**
   * `GET /api/user/settings` returns:
     ```json
     "referral": {
       "isReferred": true,
       "isReferralBonusActive": true,
       "referralBonusExpiresAt": "2026-07-10T12:00:00.000Z",
       "temporaryReferralStorage": 16106127360,
       "permanentReferralStorage": 0,
       "maxFileExpiryDays": 30
     }
     ```

### B. Contacts Address Book System
1. **Contact Model (`models/Contact.js`):**
   * `userId`: Owner of the contact.
   * `name`: Full name string.
   * `email`: Unique email per user (normalized lowercase).
   * `group`: Enum `["CLIENT", "TEAM", "VENDOR", "PERSONAL", "NEW CONTACT", "FAVORITES"]`.
   * `isFavorite`: Boolean.
   * `lastActivity`: Date timestamp.
   * `notes`: Optional string.
2. **Contacts Controller & Routes (`/api/contacts`):**
   * Full CRUD operations, filtering by group tab, search query, tab counts, and batch deletion.

---

## 2. Backend API Reference

### Contacts API (`/api/contacts`) — *Requires Authorization: Bearer <token>*

#### 1. `GET /api/contacts`
* **Query Parameters:**
  * `group`: `"all"` | `"clients"` | `"team"` | `"vendors"` | `"favorites"` | `"personal"`
  * `search`: string (matches name or email)
  * `page`: integer (default: 1)
  * `limit`: integer (default: 50)
* **Response format:**
  ```json
  {
    "status": true,
    "msg": "Contacts fetched successfully",
    "data": [
      {
        "_id": "670921...",
        "userId": "6708f...",
        "name": "Maya Rao",
        "email": "maya@studio.test",
        "group": "CLIENT",
        "isFavorite": false,
        "lastActivity": "2026-10-12T08:00:00.000Z",
        "createdAt": "2026-10-12T08:00:00.000Z"
      }
    ],
    "counts": {
      "all": 8,
      "clients": 3,
      "team": 2,
      "vendors": 1,
      "favorites": 0,
      "personal": 1,
      "newContact": 1
    },
    "pagination": {
      "page": 1,
      "limit": 50,
      "totalPages": 1,
      "total": 8
    }
  }
  ```

#### 2. `POST /api/contacts`
* **Body:**
  ```json
  {
    "name": "Daniel Kim",
    "email": "daniel@studio.test",
    "group": "TEAM",       // "CLIENT" | "TEAM" | "VENDOR" | "PERSONAL" | "NEW CONTACT" | "FAVORITES"
    "isFavorite": false,   // optional boolean
    "notes": ""            // optional string
  }
  ```
* **Response:** `{ "status": true, "msg": "Contact added successfully", "data": { ... } }`

#### 3. `PUT /api/contacts/:id`
* **Body:** Any of `{ name, email, group, isFavorite, notes }`
* **Response:** `{ "status": true, "msg": "Contact updated successfully", "data": { ... } }`

#### 4. `DELETE /api/contacts/:id`
* **Response:** `{ "status": true, "msg": "Contact deleted successfully" }`

#### 5. `POST /api/contacts/batch-delete`
* **Body:** `{ "contactIds": ["6709...", "670a..."] }`
* **Response:** `{ "status": true, "msg": "X contact(s) deleted successfully", "deletedCount": X }`

---

### Referrals API (`/api/referrals`) — *Requires Authorization: Bearer <token>*

#### 1. `GET /api/referrals/me`
* **Response:**
  ```json
  {
    "status": true,
    "msg": "Referral data fetched successfully",
    "data": {
      "code": "A9BC1D",
      "referralCount": 4,
      "storageEarnedBytes": 419430400,
      "history": [ ... ]
    }
  }
  ```

#### 2. `POST /api/referrals/invite`
* **Body:** `{ "email": "friend@example.com" }`
* **Response:** `{ "status": true, "msg": "Referral invite sent successfully!" }`

#### 3. `POST /api/referrals/validate` *(Public)*
* **Body:** `{ "referralCode": "A9BC1D" }`
* **Response:** `{ "status": true, "msg": "Valid referral code", "data": { "isValid": true } }`

---

## 3. Frontend Implementation Tasks

### Task 1: Complete `contactApi.js` (RTK Query)
**File:** `src/features/myAccount/referals/api/contactApi.js`

Inject the following endpoints into `baseApi`:
```javascript
import { baseApi } from "../../../../app/baseApi";

const contactApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        getContacts: builder.query({
            query: (params = {}) => ({
                url: "/contacts",
                method: "GET",
                params: {
                    group: params.group || "all",
                    search: params.search || undefined,
                    page: params.page || 1,
                    limit: params.limit || 50
                }
            }),
            providesTags: ["Contacts"]
        }),

        addContact: builder.mutation({
            query: (body) => ({
                url: "/contacts",
                method: "POST",
                body
            }),
            invalidatesTags: ["Contacts"]
        }),

        updateContact: builder.mutation({
            query: ({ id, ...body }) => ({
                url: `/contacts/${id}`,
                method: "PUT",
                body
            }),
            invalidatesTags: ["Contacts"]
        }),

        deleteContact: builder.mutation({
            query: (id) => ({
                url: `/contacts/${id}`,
                method: "DELETE"
            }),
            invalidatesTags: ["Contacts"]
        }),

        batchDeleteContacts: builder.mutation({
            query: (contactIds) => ({
                url: "/contacts/batch-delete",
                method: "POST",
                body: { contactIds }
            }),
            invalidatesTags: ["Contacts"]
        }),
    }),
});

export const {
    useGetContactsQuery,
    useAddContactMutation,
    useUpdateContactMutation,
    useDeleteContactMutation,
    useBatchDeleteContactsMutation
} = contactApi;

export { contactApi };
```

---

### Task 2: Build / Connect the Contacts UI Page

#### Requirements & States:
1. **Tabs Navigation:**
   * Tabs: `All`, `Clients`, `Team`, `Vendors`, `Favorites`
   * Clicking a tab refetches/filters by passing `group: "clients"`, `group: "team"`, etc.
   * Display badges with count from `counts` in the API response.
2. **Search Input:**
   * Pass debounce search query as `search: query` to `useGetContactsQuery`.
3. **Table Columns:**
   * **Checkbox:** Row selection for batch actions.
   * **Contact:** Avatar initials circle (e.g. `MR` for Maya Rao) + Full Name + Email underneath.
   * **Group Badge:** Styled pill badges:
     * `CLIENT`: Blue pill
     * `TEAM`: Purple pill
     * `VENDOR`: Green pill
     * `PERSONAL`: Cyan/Gray pill
     * `NEW CONTACT`: Muted Dark pill
   * **Last activity:** Formatted date (e.g. "Today", "Oct 8, 2026", etc.).
   * **Actions (3 dots):** Dropdown to Edit, Change Group, or Delete.
4. **Header Action Buttons:**
   * **`+ Add contact` Button:** Opens the "Add new contact" modal.
   * **`Import contacts` Button:** Opens CSV / Google contacts import modal (CSV can parse rows and call `addContact` or placeholder).

---

### Task 3: Build the "Add New Contact" Modal
* **Modal Fields:**
  1. **Full Name:** Text input (`name`).
  2. **Email:** Email input (`email`).
  3. **Group / Category:** Select dropdown with options:
     * `Client` (`CLIENT`)
     * `Team` (`TEAM`)
     * `Vendor` (`VENDOR`)
     * `Personal` (`PERSONAL`)
     * `New Contact` (`NEW CONTACT`)
* **Submit Action:**
  * Calls `addContact({ name, email, group })`.
  * Shows success toast/notification.
  * Closes modal and resets form.

---

### Task 4: Connect the 30-Day File Expiry Entitlement in Transfer UI
* **Location:** Transfer form / Expiry options selector (`EmailTransferForm.jsx`, `LinkTransferForm.jsx`).
* **Condition:**
  * Pull user settings via `useGetUserSettingsQuery()` (or equivalent).
  * Check `settings.referral?.maxFileExpiryDays` or `settings.referral?.isReferralBonusActive`.
  * If `isReferralBonusActive === true` (or `maxFileExpiryDays === 30`):
    * Allow the user to pick **"30 Days"** file expiry.
    * Display a small bonus badge next to 30 Days (e.g. `🎉 30-Day Referral Perk`).
  * If expired / inactive:
    * Disable the 30-day option or lock it with an upsell tooltip.

---

### Task 5: Referrals Tab Status & Counter
* **Location:** `ReferralsTab.jsx`
* Display the user's referral link: `${window.location.origin}/register?ref=${code}`.
* If `isReferralBonusActive`:
  * Show days left:
    ```javascript
    const daysLeft = Math.max(0, Math.ceil((new Date(referralBonusExpiresAt) - new Date()) / (1000 * 60 * 60 * 24)));
    ```
  * Banner: *"You have {daysLeft} days remaining on your 15 GB referral bonus. Refer friends to lock in up to 30 GB permanently!"*
