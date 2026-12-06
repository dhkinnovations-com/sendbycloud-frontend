# SendByCloud — Frontend (V1)

React 19 + Vite + Redux Toolkit frontend for [sendbycloud.com](https://www.sendbycloud.com).

## Stack

| Layer | Library |
|---|---|
| UI | React 19, Tailwind CSS, Framer Motion |
| State | Redux Toolkit + redux-persist |
| Routing | React Router v7 |
| Build | Vite 6 |
| Testing | Vitest 4 |
| Deployment | Vercel (edge middleware) |

## Development

```bash
npm install
npm run dev        # http://localhost:5173
```

Requires a running `sbc-backend` instance. Set `VITE_BASE_URL` to point at it:

```
VITE_BASE_URL=http://localhost:3000
```

## Testing

```bash
npm test           # watch mode
npm test -- --run  # single pass (CI)
```

763 tests across 51 test files. All tests must pass before merging.

## Production Build

```bash
SENTRY_UPLOAD_SOURCEMAPS=false npm run build
```

Source maps are only uploaded to Sentry in full production deployments (requires `SENTRY_AUTH_TOKEN`). Never ship `.map` files to the public dist without Sentry ingestion.

## Prerender Pipeline

Landing pages are server-side rendered at build time for SEO:

1. `prerender_landing_pages.js` — SSR via Vite + React DOM server, writes HTML to `dist/`
2. `prerender.js` — injects full SEO metadata (title, OG, JSON-LD) into blog pages

Canonical route list lives in `src/routes/routeManifest.js`. Add new public pages there first.

## Key Architecture Decisions

- **Session auth**: JWT stored in redux-persist. `bootstrapAuthClient.js` restores sessions on hard refresh using `restoreSession` (not `setCredentials`) to preserve the SEC-14 session generation guard.
- **CSP / edge security**: `middleware.js` (Vercel edge) enforces Content-Security-Policy. The `INTERNAL_SKIP_SECRET` header bypasses middleware for server-side prerender fetches only.
- **Trusted stream URLs**: `isTrustedStreamRequestUrl.js` derives the trusted API origin from `VITE_BASE_URL` — never hardcoded.
- **Background images**: `BackgroundBlobs.jsx` manages video/image crossfade backgrounds with per-device playback pools stored in localStorage.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `VITE_BASE_URL` | Yes | Backend API root (e.g. `https://transfer.sendbycloud.com`) |
| `VITE_GOOGLE_API_KEY` | Yes | Google Drive Picker API key |
| `VITE_GOOGLE_APP_ID` | Yes | Google Drive app ID |
| `VITE_GOOGLE_OAUTH_CLIENT_ID` | Yes | Google OAuth client ID |
| `SENTRY_AUTH_TOKEN` | Prod only | Sentry source map upload token |
| `INTERNAL_SKIP_SECRET` | Prod only | Secret for middleware prerender bypass |
