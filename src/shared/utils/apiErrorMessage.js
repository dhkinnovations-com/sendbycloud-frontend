import { BASE_URL } from "../../app/constant";

/** RTK Query / fetchBaseQuery error → user-facing string */
export function apiErrorMessage(err, fallback) {
  if (err?.data?.msg) return err.data.msg;
  if (err?.status === "FETCH_ERROR" || err?.status === "PARSING_ERROR") {
    return `Cannot reach the API at ${BASE_URL}. Start sbc-backend-v2 (npm run server, PORT=3001) and refresh.`;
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
