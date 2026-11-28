// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyATyxR9FJ5pBgL3cikH0-0rnO2AcfBnbkY",
  authDomain: "auth.sendbycloud.com",
  projectId: "sendbycloud-1e09e",
  storageBucket: "sendbycloud-1e09e.firebasestorage.app",
  messagingSenderId: "151084098924",
  appId: "1:151084098924:web:8edc9eaff314a633177f49",
  measurementId: "G-YMW11H4S9S"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Gate Analytics based on cookie consent
const getCookie = (name) => {
    if (typeof document === "undefined") return null;
    const value = `; ${document.cookie}`;
    const parts = value.split(`; ${name}=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
};

export let analytics = null;
if (getCookie('sbc_cookie_consent') === 'accepted') {
    analytics = getAnalytics(app);
}

// Initialize Firebase Auth and get a reference to the service
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
// Always show the account picker so a previous Google session is not silently reused.
googleProvider.setCustomParameters({ prompt: "select_account" });