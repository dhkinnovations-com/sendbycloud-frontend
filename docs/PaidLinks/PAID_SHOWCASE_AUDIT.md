# Paid Showcase — Audit & Implementation Plan

## 1. What already exists and works

| Area | Location | Notes |
|------|----------|--------|
| Paid product model | `sbc-backend-v2/models/PaidProduct.js` | Tied to one `File` transfer; price, slug, draft/published |
| Purchases & Stripe | `controllers/paidProduct/paidProduct.js`, `payment.js` webhook | One-time Checkout, `checkoutType: paid_link`, revenue counters |
| Access control | `utils/paidAccess.js` | Cookie JWT, purchase lookup, download/stream/transfer gating |
| Product content schema | `models/ProductContent.js` | Mostly unused in UI |
| Creator UI | `PaidLinksTab`, `PaidProductModal`, `UploadsTab` | Create paid link from existing upload |
| Public landing | `features/paidLinks/pages/PublicPaidProductPage.jsx` | Vimeo-style layout; no post-purchase player on same page |
| Stats | `GET /paid-products/stats/:shortId` | Views, revenue, purchases |
| Subscriptions | `config/plans.js`, `payment.js`, `planAccess.js` | `paymentOnLink` on Pro+; monthly vs yearly on `User.billingCycle` |
| Storage / video | R2 pipeline, `transfer.js`, HLS stream with cookies | Reuse for delivery |
| OTP / auth | `controllers/User/otp.js`, magic flows exist | Can extend for buyer email verification |
| Cron | `purgeDeletedTransfers`, `cleanup.js` | No paid-retention job yet |
| My purchases | `GET /my-purchases` | Logged-in only; no magic-link return |

## 2. Gaps vs product spec

- No **Showcase workspace** (create empty → add videos inside); only “paywall an upload”.
- Missing **sellingExpiresAt**, **retentionExpiresAt**, per-buyer **30-day access from payment (UTC)**.
- **Publish gate**: no 1-month vs 6/12-month rule; `paymentOnLink` not enforced in publish API.
- **Creator retention** vs subscription `currentPeriodEnd` not checked at publish.
- **Delete upload** ignores active `ProductPurchase`.
- No **purchase access email**; verify-session is not the only trust path but email return path weak.
- Landing shows **“You own this” + buy** possible if states overlap; no intro public media API.
- No **background job** for entitlement expiry and retention cleanup.

## 3. Affected files (planned)

**Backend:** `PaidProduct.js`, `ProductPurchase.js`, `config/paidShowcasePolicy.js`, `utils/paidShowcase.js`, `paidProduct.js`, `paidAccess.js`, `myUploads.js` (delete guard), `index.js` (cron), `routes/paidProducts.js`, `tests/paidShowcase.test.js`

**Frontend:** `PublicPaidProductPage.jsx`, `PaidProductCheckoutPanel.jsx`, `paidLinksApi.js`, new `ShowcaseEditorPage.jsx`, `App.jsx`, `PaidLinksTab.jsx`

## 4. Risks

- `transferId` required today — showcase create must add placeholder `File` or make optional with migration.
- Global `File` expiry cron may delete paid content — must extend `expireDate` to `retentionExpiresAt` and block delete while purchases active.
- `billingCycle === "monthly"` maps to “1-month plan”; no explicit 6-month SKU in code — treat `yearly` as 12m; allow env list for 6m cycles when added.
- Legacy paid links: default `accessType: lifetime` — new showcases use limited buyer access from policy defaults.

## 5. Recommended sequence

1. Policy + UTC date helpers + model fields + purchase expiry from `paidAt` (**this PR batch**)
2. Publish/subscription gates + selling window on checkout
3. Showcase create API + editor UI shell + attach content
4. Public landing (intro media, ownership UI, post-pay viewer route)
5. Buyer magic-link / OTP + access email
6. Retention cron + delete guards + transfer expiry sync
7. Integration tests
