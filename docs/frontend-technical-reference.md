# SendByCloud — Frontend Technical Reference

This document describes the SendByCloud (SBC) single-page application: purpose, architecture, codebase layout, runtime behavior, integrations, and operational workflows.

---

## Table of contents

1. [Product overview](#1-product-overview)
2. [Technology stack](#2-technology-stack)
3. [Repository structure](#3-repository-structure)
4. [Application bootstrap](#4-application-bootstrap)
5. [Routing and features](#5-routing-and-features)
6. [State management and API layer](#6-state-management-and-api-layer)
7. [Authentication and session](#7-authentication-and-session)
8. [File transfer (upload)](#8-file-transfer-upload)
9. [Downloads and previews](#9-downloads-and-previews)
10. [Theming and UI](#10-theming-and-ui)
11. [SEO, prerender, and edge middleware](#11-seo-prerender-and-edge-middleware)
12. [Third-party services](#12-third-party-services)
13. [Development](#13-development)
14. [Build, test, and deployment](#14-build-test-and-deployment)
15. [Conventions for contributors](#15-conventions-for-contributors)

---

## 1. Product overview

The frontend is a **React 19** application that powers:

- **Guest and authenticated file sending** — drag-and-drop uploads, link or email delivery, expiry, password protection, optional monetization, and custom transfer backgrounds.
- **Recipient experience** — transfer pages by short ID (`/:id` or `/transfer/:id`), in-browser previews (video, audio, PDF, office docs), and streamed or zipped downloads.
- **User account** — uploads, received files, videos, backgrounds, sub-users, password, notifications, settings, earnings, and per-transfer stats.
- **Marketing and SEO** — landing pages, blog, legal/info pages, structured metadata, and static prerender for crawlers.
- **Auth** — email/password, email verification, password reset, Google (Firebase), and Microsoft sign-in flows.

The app talks to the SBC backend over HTTPS. API path prefixes are centralized in `src/app/constant.js`.

---

## 2. Technology stack

| Layer | Choice |
|-------|--------|
| Build tool | [Vite 7](https://vite.dev/) with `@vitejs/plugin-react-swc` |
| UI | React 19, JSX |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`), CSS custom properties in `src/index.css` |
| Routing | `react-router-dom` v6 |
| Global state | Redux Toolkit + `react-redux` |
| Server state / HTTP | RTK Query (`@reduxjs/toolkit/query`) via shared `baseApi` |
| Persistence | `redux-persist` (auth slice only) |
| Head / SEO (client) | `react-helmet-async` |
| Motion | `framer-motion` |
| Icons | `lucide-react` |
| Media / files | `react-player`, `hls.js`, `react-pdf`, `mammoth`, `xlsx`, `heic2any`, `client-zip`, `fflate`, `streamsaver`, `music-metadata` |
| OAuth (Google) | Firebase Auth (`firebase.js`) |
| Tests | Vitest, Testing Library, MSW (where configured) |
| Hosting config | Vercel (`vercel.json`), edge `middleware.js` for transfer OG meta |

---

## 3. Repository structure

Feature-oriented layout under `src/`:

```
src/
├── main.jsx                 # Entry: hydrate vs client render, Redux, router
├── App.jsx                  # Routes, providers shell, session timeout
├── index.css                # Design tokens, global styles
├── app/
│   ├── baseApi.js           # RTK Query base + 401 reauth
│   └── constant.js          # BASE_URL, API path prefixes, Google keys
├── store/
│   ├── store.js             # Redux store, persist, JWT expiry transform
│   └── authSlice.js         # User, token, login timestamp
├── features/
│   ├── home/                # Upload/send UI, transfer recipient page, APIs
│   ├── auth/                # Login, register, verify, reset, auth API
│   ├── myAccount/           # Account shell + tabs, account APIs
│   └── info/                # Marketing, legal, blog, SEO pages
├── shared/
│   ├── components/          # Navbar, modals, players, route guards, etc.
│   ├── context/             # ThemeContext, UploadContext
│   ├── hooks/
│   ├── services/            # Client-side zip / multipart download helpers
│   └── utils/
├── seo/                     # SEO validation tests
└── mocks/                   # MSW for tests

Root build/SEO scripts:
├── prerender_landing_pages.js   # Vite SSR prerender for marketing/blog routes
├── prerender.js                 # Blog HTML + helmet metadata post-processing
├── generateHelmetMetadata.jsx
├── blogPrerenderHtml.js
├── middleware.js                # Vercel edge: transfer link Open Graph
└── scripts/validate-seo.mjs
```

Static assets live under `public/` (including optimized WebP marketing images and blog assets).

---

## 4. Application bootstrap

### Entry (`src/main.jsx`)

1. **Blog title sync** — If the user lands on a prerendered blog path, `blogMetadata.js` may set `document.title` before React mounts.
2. **Prerender detection** — If `#root` already has child nodes (and no Vite client-fallback template), the app **hydrates** instead of replacing DOM (preserves SEO HTML).
3. **Redux** — `Provider` wraps the tree. For prerendered pages, `PersistGate` is skipped so hydration matches server HTML; otherwise auth is rehydrated from `localStorage`.
4. **Router** — `BrowserRouter` wraps `AppProviders` → `AppContent`.

### Provider tree (`App.jsx`)

`AppProviders` nests:

- `HelmetProvider` — document head management
- `ThemeProvider` — light / dark / system
- `UploadProvider` — upload wizard state and `useFileTransfer` integration

Global chrome: `Navbar`, route `Suspense`, `PrivacyBanner`.

---

## 5. Routing and features

Routes are declared in `src/App.jsx`. Lazy-loaded chunks are used for auth, account tabs, and 404 to reduce initial bundle size.

### Core routes

| Path | Feature | Access |
|------|---------|--------|
| `/` | Home — send files | Public |
| `/:id`, `/transfer/:id` | Recipient transfer view (same `Home` page) | Public |
| `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Auth | `PublicRoute` (redirect if logged in) |
| `/my-account/*` | Account dashboard (nested tabs) | `ProtectedRoute` |

### Account nested routes (`/my-account`)

Default redirect: `/my-account` → `/my-account/uploads`.

| Subpath | Tab |
|---------|-----|
| `uploads` | Sent transfers |
| `received` | Received files |
| `videos` | Video library |
| `backgrounds` | Custom backgrounds |
| `sub-users` | Sub-user management |
| `password` | Password change |
| `notifications` | Notification preferences |
| `settings` | Account settings |
| `earnings` | Earnings |
| `stats/:id` | Transfer statistics |

### Marketing, legal, and content

Static-style pages under `src/features/info/pages/` include About, Terms, Privacy, Contact, Cookie Policy, AUP, Downloads, vertical landing pages (e.g. `/send-large-files`, `/secure-file-sharing`), and blog (`/blog`, `/blog/:slug`, author page).

### Route guards

- **`ProtectedRoute`** — Waits for `redux-persist` rehydration, then requires auth (via Redux + `hasClientAuthSession`). Unauthenticated users redirect to `/`.
- **`PublicRoute`** — Authenticated users redirect to `/`.

### Session timeout (`AppContent`)

If `loginTimestamp` is set, a timer logs the user out after **24 hours**, clearing `persist:root`, token, name, profile image, and session storage.

---

## 6. State management and API layer

### Redux store

- **Slices:** `auth`, RTK Query reducer (`api`).
- **Persist:** Only `auth` is persisted to `localStorage`. On rehydrate, JWT `exp` is checked; expired tokens clear auth.
- **Logout:** `auth/logOut` resets entire reducer state.

### RTK Query (`src/app/baseApi.js`)

- **Base URL:** `BASE_URL` from `constant.js` (production: `https://transfer.sendbycloud.com`).
- **Credentials:** `include` (cookies where used).
- **Authorization:** `Bearer` token from Redux or `localStorage`, except public endpoints (`login`, `register`, `sendOTP`, `verifyOTP`).
- **Token refresh:** Response header `x-new-token` updates Redux and `localStorage`.
- **401 handling:** Dispatches logout and redirects to `/login` unless the request is password-check/download related, user was never authenticated, or login happened within the last 10 seconds.

### API modules (endpoint injection)

Endpoints are added with `baseApi.injectEndpoints` per feature:

| Module | File | Prefix (`constant.js`) |
|--------|------|-------------------------|
| Auth & settings | `src/features/auth/api/auth.js` | `/api/user` |
| Transfers & multipart upload | `src/features/home/api/homeApi.js` | `/api/transfer` |
| Download sessions | `src/features/home/api/downloadApi.js` | `/api/download` |
| OTP | `src/features/home/api/OTP.js` | `/api/otp` |
| Uploads / received / videos / bg / report / notifications | `src/features/myAccount/api/*` | `/api/uploads`, `/api/received`, etc. |

**Cache tags:** `User`, `Transfer`, `Uploads`, `Videos`, `Received`, `Bg` — used for invalidation after send/finalize and profile mutations.

---

## 7. Authentication and session

### Email / password

Forms in `src/features/auth/pages/` call RTK mutations (`login`, `register`, `verifyEmail`, etc.). Success stores credentials via `setCredentials` in `authSlice`.

### Google sign-in

`firebase.js` initializes Firebase Auth with custom domain `auth.sendbycloud.com`. Login/register pages use `signInWithPopup` and then backend `signInWithGoogle` / registration flows with profile image resolution.

### Microsoft

Backend mutation `signUpWithMicrosoft` (and related flows on auth pages).

### Client-side session signals

Besides Redux persist, some legacy keys may exist in `localStorage` (`token`, `name`, `profileImage`, `senderEmail`). Logout and 401 handlers clear these consistently.

### Firebase Analytics

Initialized only when cookie `sbc_cookie_consent === 'accepted'` (see `PrivacyBanner` / cookie policy).

---

## 8. File transfer (upload)

### State: `UploadContext`

`src/shared/context/UploadContext.jsx` holds the send flow:

- Files list, method (link vs email), recipients, message, expiry, password, self-destruct, download restrictions, sell mode / price
- Storage quota from `userStorage` and global `settingsApi` (guest vs authenticated limits)
- Background image/video for the transfer hero (`BackgroundBlobs` sync)
- Delegates upload orchestration to **`useFileTransfer`**

### Upload pipeline: `useFileTransfer`

`src/features/home/hooks/useFileTransfer.js`:

1. **Multipart upload** — `initiate-multipart` → presigned part URLs (`get-all-part-urls` / related) → parallel XHR uploads → `complete-multipart`
2. **Speed test** — Optional throughput sampling via `speed-test` endpoint
3. **Finalize** — `POST /api/transfer/send` with metadata (recipients, expiry, password, background, etc.)
4. **Abort** — `abort-multipart` on cancel; tracks active XHRs and sessions
5. **Import from link** — Separate mutation for background/link imports

Transfer short IDs are generated client-side (8-character alphanumeric) before upload where applicable.

### Home UI

`src/features/home/pages/home.jsx` and components under `src/features/home/components/` implement drop zone, file list, method selector, progress cards, password/terms modals, Google Drive browser, and recipient download UI when `:id` is present.

---

## 9. Downloads and previews

### Recipient download flow

- Transfer metadata: `getTransfer` (`homeApi`)
- Download API: session start/complete/cancel, zip URL aggregation (`downloadApi`)
- Hooks: `useDownloadTransfer`, `useStreamDownload`
- Utilities: `streamDownloadToDisk.js`, `downloadZipClientSide.js`, `downloadToDiskMultipart.js`, `fetchTransferFile.js`, `resolveBrowserDownloadUrl.js`, Native File System helpers where supported

### In-browser preview

Shared viewers under `src/shared/components/`:

- `VideoPlayer`, `AudioPlayer`, `SecurePdfViewer`, `DocumentViewers`, `PreviewModal`
- Optional protections: `ScreenshotProtection` on sensitive content

Formats leverage the dependencies listed in §2 (HLS, PDF.js via `react-pdf`, etc.).

---

## 10. Theming and UI

### Theme

- **Inline script** in `index.html` applies `dark` / `light` class before first paint to avoid flash.
- **`ThemeContext`** persists preference: `light` | `dark` | `system` in `localStorage` key `theme`.

### Design system

All visual rules, tokens, buttons, and anti-patterns are documented in **[DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md)** at the repository root. Implementation tokens live in `src/index.css` (`--sbc-*` variables).

### Layout

App shell uses Tailwind utility classes; primary font stack is configured via Tailwind / CSS. Global scroll behavior toggles `is-scrolling` on `<html>` for UI polish.

---

## 11. SEO, prerender, and edge middleware

### Client-side SEO

- `react-helmet-async` on pages and `PrerenderAwareHelmet` where prerender and client must agree
- Blog-specific helpers: `blogMetadata.js`, `BlogRouteSeo`, `BlogSeo.jsx`

### Production build pipeline

```text
vite build
  → prerender_landing_pages.js   (SSR renderToString for listed marketing/blog routes)
  → prerender.js                 (blog HTML fragments + title/meta assertions)
  → scripts/validate-seo.mjs     (SEO checks)
```

`prerender_landing_pages.js` uses Vite SSR, `StaticRouter`, and the real `AppContent` tree to emit route-specific HTML files into `dist/` (e.g. `send-large-files.html`).

### Vercel routing (`vercel.json`)

Prerendered HTML files are served for SEO-critical paths; SPA fallback `index.html` handles dynamic routes (`/my-account`, transfer IDs, etc.).

### Edge middleware (`middleware.js`)

For URLs that look like **transfer short IDs** (not static slugs), middleware rewrites or injects **Open Graph / Twitter** meta using default share copy or transfer-specific data from the backend, so link previews work in messengers and social apps.

### Non-production hosts

`AppContent` sets `robots: noindex, nofollow` when hostname matches dev subdomains (`test.`, `prarthna.`, `nuts.`, `backend.`).

---

## 12. Third-party services

| Service | Usage |
|---------|--------|
| SBC API | All transfer, user, and download operations |
| Firebase | Google OAuth; optional Analytics after consent |
| Google APIs | Drive picker (`GOOGLE_API_KEY`, `GOOGLE_APP_ID` in `constant.js`) |
| Vercel | Hosting, rewrites, edge middleware |

**Note:** API keys in `constant.js` and `firebase.js` are public client identifiers; secrets must remain server-side only.

---

## 13. Development

### Prerequisites

- Node.js compatible with Vite 7 (current LTS recommended)
- npm

### Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Vite dev server (HMR) |
| `npm run build` | Production bundle + prerender + SEO validation |
| `npm run preview` | Serve `dist/` locally |
| `npm run lint` | ESLint |
| `npm test` | Vitest |
| `npm run test:seo` | SEO script + SEO-related tests |

### Local API

To point at a local backend, change `BASE_URL` in `src/app/constant.js` (comment shows `http://localhost:3000` example).

### Dev server headers

`vite.config.js` sets `Cross-Origin-Opener-Policy: same-origin-allow-popups` for OAuth popups.

---

## 14. Build, test, and deployment

### Output

- **`dist/`** — Static assets, `index.html`, prerendered `*.html` per route
- **Tests** — Unit/integration tests colocated (`*.test.js`, `*.test.jsx`) and under `src/seo/`

### Deployment

Typical flow: push to Git → Vercel runs `npm run build` → static output + `vercel.json` rewrites + `middleware.js` on edge.

### SEO regression

Run `npm run test:seo` before release when changing routes, blog, or head metadata.

---

## 15. Conventions for contributors

1. **Feature folders** — Add pages/components under `src/features/<name>/`; shared UI only in `src/shared/`.
2. **New API calls** — Extend `baseApi` via `injectEndpoints` in the relevant feature `api/` file; reuse tags for cache invalidation.
3. **New routes** — Register in `App.jsx`; use lazy import for large pages; add prerender route + `vercel.json` rewrite if the page must be crawler-friendly.
4. **Styling** — Follow [DESIGN_SYSTEM.md](../DESIGN_SYSTEM.md); prefer `--sbc-*` tokens over raw hex.
5. **Auth-sensitive UI** — Wrap with `ProtectedRoute` / `PublicRoute`; do not bypass `baseApi` 401 handling.
6. **Upload/download changes** — Coordinate with backend multipart and download session contracts; test cancel, password-protected, and large file paths.

---

## Appendix: API path reference

From `src/app/constant.js`:

| Constant | Path |
|----------|------|
| `auth_url` | `/api/user` |
| `home_url` | `/api/transfer` |
| `download_url` | `/api/download` |
| `upload_url` | `/api/uploads` |
| `received_url` | `/api/received` |
| `video_url` | `/api/videos` |
| `bg_url` | `/api/background` |
| `otp_url` | `/api/otp` |
| `report_url` | `/api/report` |
| `contact_url` | `/api/contact` |

---

*Document version: aligned with the `send-v-2` codebase (React 19 + Vite 7). Update this file when adding major features, routes, or build/SEO pipeline changes.*
