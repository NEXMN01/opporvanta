import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase, type Database } from "firebase-admin/database";

function getServiceAccount() {
  const json = process.env["FIREBASE_SERVICE_ACCOUNT_JSON"];
  if (json) {
    const parsed = JSON.parse(json) as {
      project_id: string;
      client_email: string;
      private_key: string;
    };
    return {
      projectId: parsed.project_id,
      clientEmail: parsed.client_email,
      privateKey: parsed.private_key.replace(/\\n/g, "\n"),
    };
  }
  const projectId = process.env["FIREBASE_PROJECT_ID"];
  const clientEmail = process.env["FIREBASE_CLIENT_EMAIL"];
  const privateKey = process.env["FIREBASE_PRIVATE_KEY"]?.replace(/\\n/g, "\n");
  if (projectId && clientEmail && privateKey) return { projectId, clientEmail, privateKey };
  return null;
}

function getDatabaseUrl() {
  return (
    process.env["FIREBASE_DATABASE_URL"] ||
    process.env["VITE_FIREBASE_DATABASE_URL"] ||
    "https://opporvanta-default-rtdb.firebaseio.com"
  );
}

export function getAdminApp(): App {
  const existing = getApps();
  if (existing.length) return getApp();
  const databaseURL = getDatabaseUrl();
  const serviceAccount = getServiceAccount();
  if (serviceAccount)
    return initializeApp({ credential: cert(serviceAccount), databaseURL });
  const projectId =
    process.env["FIREBASE_PROJECT_ID"] || process.env["VITE_FIREBASE_PROJECT_ID"];
  return initializeApp({ projectId, databaseURL });
}

export const adminAuth = () => getAuth(getAdminApp());
export const adminRtdb = (): Database => getDatabase(getAdminApp());
