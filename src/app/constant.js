// export const BASE_URL = "http://localhost:3001";
export const BASE_URL = "https://sbcbackend.sendbycloud.com";

/** Creator Studio origin (separate Vite app). Override with VITE_CREATOR_STUDIO_URL in production builds. */
export const CREATOR_STUDIO_URL =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_CREATOR_STUDIO_URL) ||
  "http://localhost:5174";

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
export const apiBaseLabel = () => {
  if (BASE_URL) return BASE_URL;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/api → http://localhost:3001`;
  }
  return "/api (Vite proxy)";
};
