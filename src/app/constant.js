export const BASE_URL = "http://localhost:3000";
// export const BASE_URL = "https://transfer.sendbycloud.com";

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

export const GOOGLE_API_KEY = trimEnv(
    import.meta.env.VITE_GOOGLE_API_KEY || import.meta.env.GOOGLE_API_KEY || ''
);
export const GOOGLE_APP_ID = trimEnv(
    import.meta.env.VITE_GOOGLE_APP_ID || import.meta.env.GOOGLE_APP_ID || ''
);
export const GOOGLE_OAUTH_CLIENT_ID = trimEnv(import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID || '');

