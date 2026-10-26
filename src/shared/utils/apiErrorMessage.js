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
    return `Cannot reach the server (${apiBaseLabel()}). Check your connection, disable VPN/ad blockers, or try another browser. Safari often fails on cross-origin API calls — redeploy the latest frontend so requests use /api on this domain.`;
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
