# SendByCloud (SBC) Stripe Payment & Subscription Integration Guide

This guide documents the payment and subscription APIs available in the SBC backend for frontend developers.

---

## 1. Overview of Plans

| Plan ID | Display Name | Storage Allocation | Billing Options | Checkout Required? |
| :--- | :--- | :--- | :--- | :--- |
| `free` | Free | 15 GB | None | No (default tier) |
| `standard` | Standard | 200 GB | Monthly / Yearly | Yes (Stripe Checkout) |
| `pro` | Pro | 1 TB | Monthly / Yearly | Yes (Stripe Checkout) |
| `custom` | Custom | Custom Quota (5 TB default) | Monthly / Yearly | Yes (Stripe Checkout or Contact) |

---

## 2. Base URL & Authentication

- **Base URL**: `https://sbcbackend.sendbycloud.com/api/payments` (or `http://localhost:3000/api/payments` for local development).
- **Authentication**: All protected endpoints require standard user Bearer tokens:
  ```http
  Authorization: Bearer <user_jwt_token>
  ```

---

## 3. Endpoints

### 3.1 Get Available Plans
Returns list of all available tiers and whether monthly/yearly prices are configured.

- **Method**: `GET`
- **URL**: `/api/payments/plans`
- **Auth Required**: No

#### Response:
```json
{
  "status": true,
  "plans": [
    {
      "id": "free",
      "name": "Free",
      "storageTier": "free",
      "userStorage": "15 GB",
      "hasMonthlyPrice": false,
      "hasYearlyPrice": false
    },
    {
      "id": "standard",
      "name": "Standard",
      "storageTier": "standard",
      "userStorage": "200 GB",
      "hasMonthlyPrice": true,
      "hasYearlyPrice": true
    },
    {
      "id": "pro",
      "name": "Pro",
      "storageTier": "pro",
      "userStorage": "1 TB",
      "hasMonthlyPrice": true,
      "hasYearlyPrice": true
    },
    {
      "id": "custom",
      "name": "Custom",
      "storageTier": "custom",
      "userStorage": "Custom Quota",
      "hasMonthlyPrice": false,
      "hasYearlyPrice": false
    }
  ]
}
```

---

### 3.2 Create Checkout Session (Initiate Upgrade)
Initiates Stripe Hosted Checkout. Returns a Stripe Checkout URL (`url`) that the frontend redirects the user to.

- **Method**: `POST`
- **URL**: `/api/payments/create-checkout-session`
- **Auth Required**: **Yes** (`Bearer <token>`)

#### Request Body:
```json
{
  "planId": "standard",
  "billingCycle": "monthly",
  "successUrl": "https://dev.sendbycloud.com/dashboard?payment=success&session_id={CHECKOUT_SESSION_ID}",
  "cancelUrl": "https://dev.sendbycloud.com/pricing?payment=cancelled"
}
```

> **Note**: `billingCycle` accepts `"monthly"` or `"yearly"`. `successUrl` and `cancelUrl` are optional; defaults are configured on the backend.

#### Success Response:
```json
{
  "status": true,
  "sessionId": "cs_test_a1b2c3...",
  "url": "https://checkout.stripe.com/c/pay/cs_test_a1b2c3..."
}
```

#### Frontend Action:
```javascript
// Example: Redirect user to Stripe Checkout
const response = await axios.post("/api/payments/create-checkout-session", {
  planId: "pro",
  billingCycle: "monthly"
}, {
  headers: { Authorization: `Bearer ${token}` }
});

if (response.data.status && response.data.url) {
  window.location.href = response.data.url;
}
```

---

### 3.3 Get Current Subscription Status
Fetches the active user's plan details, storage capacity, and billing state.

- **Method**: `GET`
- **URL**: `/api/payments/subscription`
- **Auth Required**: **Yes** (`Bearer <token>`)

#### Success Response:
```json
{
  "status": true,
  "subscription": {
    "plan": "pro",
    "userStorage": "1 TB",
    "status": "active",
    "billingCycle": "monthly",
    "currentPeriodEnd": "2026-11-16T21:40:00.000Z",
    "cancelAtPeriodEnd": false
  }
}
```

#### Status Values:
- `"none"`: User is on the free tier.
- `"active"`: Paid subscription in good standing.
- `"past_due"`: Payment failed, grace period active.
- `"canceled"`: Subscription canceled; user reverted to free.

---

### 3.4 Open Customer Portal (Manage Subscription / Cancel)
Generates a Stripe Customer Portal link where users can update credit cards, download tax invoices, or cancel their subscription.

- **Method**: `POST`
- **URL**: `/api/payments/create-portal-session`
- **Auth Required**: **Yes** (`Bearer <token>`)

#### Request Body: Empty `{}`

#### Success Response:
```json
{
  "status": true,
  "url": "https://billing.stripe.com/p/session/test_..."
}
```

#### Frontend Action:
```javascript
const response = await axios.post("/api/payments/create-portal-session", {}, {
  headers: { Authorization: `Bearer ${token}` }
});

if (response.data.status && response.data.url) {
  window.location.href = response.data.url;
}
```

---

### 3.5 Payment & Invoice History
Returns transaction logs, invoice receipts, and downloadable PDF links.

- **Method**: `GET`
- **URL**: `/api/payments/history`
- **Auth Required**: **Yes** (`Bearer <token>`)

#### Success Response:
```json
{
  "status": true,
  "history": [
    {
      "_id": "67104b281f9a...",
      "planId": "standard",
      "billingCycle": "monthly",
      "amount": 10.00,
      "currency": "usd",
      "status": "succeeded",
      "invoiceUrl": "https://pay.stripe.com/invoice/...",
      "receiptUrl": "https://stripe.com/invoice.pdf",
      "createdAt": "2026-10-16T21:40:00.000Z"
    }
  ]
}
```

---

## 4. Frontend Integration Flow Summary

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as SBC Frontend (PricingPage)
    participant Backend as SBC Backend (/api/payments)
    participant Stripe as Stripe Checkout

    User->>Frontend: Selects "Pro" plan & clicks "Upgrade"
    Frontend->>Backend: POST /api/payments/create-checkout-session { planId: "pro", billingCycle: "monthly" }
    Backend->>Stripe: stripe.checkout.sessions.create()
    Stripe-->>Backend: Session with { url }
    Backend-->>Frontend: { status: true, url: "https://checkout.stripe.com/..." }
    Frontend->>Stripe: window.location.href = url
    User->>Stripe: Enters card details & pays
    Stripe->>User: Redirects to https://dev.sendbycloud.com/dashboard?payment=success
    Note over Stripe,Backend: Stripe Webhook calls Backend in background
    Stripe->>Backend: POST /api/payments/webhook (checkout.session.completed)
    Backend->>Backend: Upgrades User DB (storage: "1 TB", tier: "pro", status: "active")
    Frontend->>Backend: GET /api/payments/subscription
    Backend-->>Frontend: Returns upgraded plan ("pro", "1 TB", active)
```
