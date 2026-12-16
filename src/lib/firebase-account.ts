import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword as updateFirebasePassword,
  type User,
} from "firebase/auth";
import { get, ref, remove, serverTimestamp, set } from "firebase/database";
import { auth, db } from "@/integrations/firebase/client";
import { userDataPath, userPath } from "@/lib/rtdb-paths";
import type { UserProfileDocument } from "@/integrations/firebase/schema";

export type AuthSession = { user: User };

interface AuthState {
  session: AuthSession | null;
  loading: boolean;
  roles: string[];
  recovery: boolean;
  hasRole: (role: string) => boolean;
}

export function requireFirebase() {
  if (!auth || !db) throw new Error("Firebase is not configured. Check the environment settings.");
  return { auth, db };
}

export function waitForAuthUser(): Promise<User | null> {
  if (!auth) return Promise.resolve(null);
  const firebaseAuth = auth;
  if (firebaseAuth.currentUser) return Promise.resolve(firebaseAuth.currentUser);
  return new Promise((resolve, reject) => {
    const unsubscribe = onAuthStateChanged(
      firebaseAuth,
      (currentUser) => {
        unsubscribe();
        resolve(currentUser);
      },
      reject,
    );
  });
}

export async function getFirebaseRoles(currentUser: User): Promise<string[]> {
  const token = await currentUser.getIdTokenResult();
  const role = token.claims["role"];
  return typeof role === "string" ? [role] : [];
}

export async function getAccount() {
  const { auth: firebaseAuth, db: database } = requireFirebase();
  const currentUser = firebaseAuth.currentUser;
  if (!currentUser) throw new Error("Please sign in again.");
  const snapshot = await get(ref(database, userPath(currentUser.uid)));
  const profile = snapshot.val() as Partial<UserProfileDocument> | null;
  return {
    profile: {
      full_name: profile?.fullName ?? currentUser.displayName ?? "",
      country: profile?.country ?? "",
      bio: profile?.bio ?? "",
    },
    roles: await getFirebaseRoles(currentUser),
    email: currentUser.email ?? "",
  };
}

export async function saveProfile(input: { full_name: string; country: string; bio: string }) {
  const { auth: firebaseAuth, db: database } = requireFirebase();
  const currentUser = firebaseAuth.currentUser;
  if (!currentUser) throw new Error("Please sign in again.");
  const recordRef = ref(database, userPath(currentUser.uid));
  const existing = await get(recordRef);
  const existingProfile = existing.val() as Partial<UserProfileDocument> | null;
  await set(recordRef, {
    uid: currentUser.uid,
    fullName: input.full_name,
    country: input.country || null,
    bio: input.bio || null,
    createdAt: existingProfile?.createdAt ?? serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { ok: true };
}

async function deleteOwnedDocuments(uid: string) {
  const { db: database } = requireFirebase();
  await remove(ref(database, userDataPath(uid)));
}

export async function deleteAccount(input: { confirm: "DELETE"; password: string }) {
  const { auth: firebaseAuth, db: database } = requireFirebase();
  const currentUser = firebaseAuth.currentUser;
  if (!currentUser?.email) throw new Error("Please sign in again.");
  if (input.confirm !== "DELETE") throw new Error("Confirmation is required.");
  const credential = EmailAuthProvider.credential(currentUser.email, input.password);
  await reauthenticateWithCredential(currentUser, credential);
  await deleteOwnedDocuments(currentUser.uid);
  await remove(ref(database, userPath(currentUser.uid)));
  await currentUser.delete();
  return { ok: true };
}

export async function signIn(email: string, password: string) {
  const { auth: firebaseAuth } = requireFirebase();
  const result = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  if (!result.user.emailVerified) {
    await firebaseAuth.signOut();
    throw new Error(
      "Please confirm your email address first. Check your inbox for the verification link.",
    );
  }
}

export async function register(input: { name: string; email: string; password: string }) {
  const { auth: firebaseAuth, db: database } = requireFirebase();
  const result = await createUserWithEmailAndPassword(
    firebaseAuth,
    input.email.trim(),
    input.password,
  );
  await set(ref(database, userPath(result.user.uid)), {
    uid: result.user.uid,
    fullName: input.name.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await sendEmailVerification(result.user, { url: `${window.location.origin}/sign-in` });
  await signOut(firebaseAuth);
}

export async function resendVerification(email: string, password: string) {
  const { auth: firebaseAuth } = requireFirebase();
  const result = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  await sendEmailVerification(result.user, { url: `${window.location.origin}/sign-in` });
  await signOut(firebaseAuth);
}

export async function requestPasswordReset(email: string) {
  await sendPasswordResetEmail(requireFirebase().auth, email.trim(), {
    url: `${window.location.origin}/reset-password`,
  });
}

export async function updatePassword(newPassword: string) {
  const currentUser = requireFirebase().auth.currentUser;
  if (!currentUser) throw new Error("Please sign in again.");
  await updateFirebasePassword(currentUser, newPassword);
}

export function firebaseErrorMessage(error: unknown, fallback: string): string {
  const code = (error as { code?: unknown } | null)?.code;
  if (typeof code !== "string") return fallback;
  if (/email-already-in-use|account-exists-with-different-credential/i.test(code))
    return "An account may already exist for that email. Try signing in instead.";
  if (/too-many-requests|operation-not-allowed/i.test(code))
    return "Too many attempts. Please wait a few minutes and try again.";
  if (/weak-password/i.test(code))
    return "This password is too easy to guess. Choose a different one.";
  if (/invalid-credential|wrong-password|user-not-found/i.test(code))
    return "The email or password is incorrect.";
  if (/network-request-failed/i.test(code))
    return "A network error prevented the request. Check your connection and try again.";
  if (/requires-recent-login/i.test(code)) return "Please sign in again and retry.";
  return fallback;
}
