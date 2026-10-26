/**
 * API base URL for fetch/RTK Query.
 * Default: same-origin `/api` (Vite dev proxy + Vercel rewrite) — avoids Safari cross-origin "Load failed".
 * Override at build time: VITE_API_BASE_URL=https://backend.sendbycloud.com
 */
const envApiBase = import.meta.env.VITE_API_BASE_URL?.trim?.() || "";

export const BASE_URL = envApiBase ? envApiBase.replace(/\/+$/, "") : "";

export const auth_url = "/api/user";
export const home_url = "/api/transfer";
export const download_url = '/api/download';
export const upload_url = '/api/uploads';
export const received_url = '/api/received';
export const video_url = "/api/videos";
export const bg_url = "/api/background";
export const otp_url = "/api/otp";
export const report_url = "/api/report";
export const contact_url = "/api/contact";
export const contacts_url = "/api/contacts";
export const referral_url = "/api/referrals";
export const payments_url = "/api/payments";
export const GOOGLE_API_KEY = "AIzaSyCG3gSEL-_cQJfaFIoZlWGJ-yDDOEKSgmY";
export const GOOGLE_APP_ID = "21964688456-u9brp6uf9dg2apofpc783hrabmu4ipa0.apps.googleusercontent.com";
export const STRIPE_PUBLISHABLE_KEY = "pk_test_51UABnf61OREw6CSGqo0zkjsViToV9mqEF8iqAiQP6KysCZzaGZ6Dffp7EyvffFYwTd6f3HUYdbZG7RuwB6PooFHu00l0aBeF7s";

/** Human-readable API target for error messages */
export const apiBaseLabel = () => {
  if (BASE_URL) return BASE_URL;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/api`;
  }
  return "/api (same origin)";
};
