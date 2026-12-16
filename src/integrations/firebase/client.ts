import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";
import { getAuth, type Auth } from "firebase/auth";
import { getDatabase, type Database } from "firebase/database";

const firebaseConfig = {
  apiKey: import.meta.env["VITE_FIREBASE_API_KEY"],
  authDomain: import.meta.env["VITE_FIREBASE_AUTH_DOMAIN"],
  projectId: import.meta.env["VITE_FIREBASE_PROJECT_ID"],
  databaseURL: import.meta.env["VITE_FIREBASE_DATABASE_URL"],
  storageBucket: import.meta.env["VITE_FIREBASE_STORAGE_BUCKET"],
  messagingSenderId: import.meta.env["VITE_FIREBASE_MESSAGING_SENDER_ID"],
  appId: import.meta.env["VITE_FIREBASE_APP_ID"],
  measurementId: import.meta.env["VITE_FIREBASE_MEASUREMENT_ID"],
};

export const firebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.databaseURL &&
  firebaseConfig.appId,
);

// Firebase web configuration is public client configuration, not an Admin credential.
// Initialize once, and never initialize browser-only services during server rendering.
export const firebaseApp: FirebaseApp | null = firebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const auth: Auth | null =
  firebaseApp && typeof window !== "undefined" ? getAuth(firebaseApp) : null;

export const db: Database | null =
  firebaseApp && typeof window !== "undefined" ? getDatabase(firebaseApp) : null;

// Analytics is optional: unsupported browsers, privacy settings, or blocked scripts
// must not prevent the application from loading.
export const analyticsPromise: Promise<Analytics | null> =
  firebaseApp && typeof window !== "undefined"
    ? isSupported()
        .then((supported) => (supported ? getAnalytics(firebaseApp) : null))
        .catch(() => null)
    : Promise.resolve(null);

export default firebaseApp;
