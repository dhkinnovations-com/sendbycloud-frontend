import { apiBaseLabel } from "../../app/constant";

/** RTK Query / fetchBaseQuery error → user-facing string */
export function apiErrorMessage(err, fallback) {
  if (err?.data?.msg) return err.data.msg;
  const rawFetchErr = typeof err?.error === "string" ? err.error : "";
  const isNetworkFail =
    err?.status === "FETCH_ERROR" ||
    err?.status === "PARSING_ERROR" ||
    /load failed|failed to fetch|network error/i.test(rawFetchErr);
  if (isNetworkFail) {
    const sslHint = /ssl|ERR_SSL/i.test(rawFetchErr)
      ? " The API URL may be using https:// on a server that only speaks http:// — use an empty BASE_URL (Vite /api proxy) or VITE_API_BASE_URL=http://localhost:3001."
      : "";
    return `Cannot reach the server (${apiBaseLabel()}). Is the backend running (npm run server on port 3001)?${sslHint}`;
  }
  if (err?.status === 404) {
    return (
      err?.data?.msg ||
      "Billing API not found. Restart the backend with the latest code (includes POST /api/payments/setup-intent)."
    );
  }
  if (typeof err?.error === "string" && err.error.trim()) return err.error;
  return fallback;
}
