import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Firebase web configuration — all values are public client identifiers.
// They are embedded in every browser bundle by design; security is enforced
// by Firebase security rules and GCP HTTP-referrer restrictions, not by
// keeping these values secret. See: https://firebase.google.com/docs/projects/api-keys
//
// Set each VITE_FIREBASE_* variable in .env (local) or as environment variables
// in your deployment platform (Vercel, CI). Required variables are marked below.
const firebaseConfig = {
  apiKey:            import.meta.env.VITE_FIREBASE_API_KEY            ?? '',  // required
  authDomain:        import.meta.env.VITE_FIREBASE_AUTH_DOMAIN        ?? '',  // required
  projectId:         import.meta.env.VITE_FIREBASE_PROJECT_ID         ?? '',  // required
  storageBucket:     import.meta.env.VITE_FIREBASE_STORAGE_BUCKET     ?? '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId:             import.meta.env.VITE_FIREBASE_APP_ID             ?? '',
  measurementId:     import.meta.env.VITE_FIREBASE_MEASUREMENT_ID     ?? '',
};

// Guard: getAuth throws immediately when apiKey is empty (even in test environments
// that never actually make Firebase calls). When credentials are absent, export
// safe no-op stubs so that code-under-test that imports this file without
// vi.mock('firebase') does not throw at import time.
// In production all three required vars are always set (enforced by requiredEnvPlugin).
const credentialsPresent =
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId;

export let analytics = null;
export let auth = null;
export let googleProvider = null;

if (credentialsPresent) {
  const app = initializeApp(firebaseConfig);

  // Analytics is gated on cookie consent and only initialised in a browser
  // context where consent has been explicitly recorded.
  const getCookie = (name) => {
      if (typeof document === "undefined") return null;
      const value = `; ${document.cookie}`;
      const parts = value.split(`; ${name}=`);
      if (parts.length === 2) return parts.pop().split(';').shift();
      return null;
  };

  if (getCookie('sbc_cookie_consent') === 'accepted') {
      analytics = getAnalytics(app);
  }

  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  // Always show the account picker so a previous Google session is not silently reused.
  googleProvider.setCustomParameters({ prompt: "select_account" });
}
