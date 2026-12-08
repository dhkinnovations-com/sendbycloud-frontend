const _baseUrl = typeof import.meta.env.VITE_BASE_URL === 'string'
  ? import.meta.env.VITE_BASE_URL.trim()
  : '';
if (!_baseUrl) {
  throw new Error(
    '[SBC] VITE_BASE_URL is not set. Create sbc-frontend/.env.local with VITE_BASE_URL=http://localhost:3000 for development.'
  );
}
export const BASE_URL = _baseUrl;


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
export const funnel_url = "/api/funnel";

const trimEnv = (value) => (typeof value === 'string' ? value.trim() : '');
export const GOOGLE_API_KEY = trimEnv(import.meta.env.VITE_GOOGLE_API_KEY || '');
export const GOOGLE_APP_ID  = trimEnv(import.meta.env.VITE_GOOGLE_APP_ID  || '');
export const GOOGLE_OAUTH_CLIENT_ID = trimEnv(import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID || '');

