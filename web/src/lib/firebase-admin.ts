import { getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

export const studentUid = "budgety-local-student";
export const studentEmail = "student@example.test";

export function localEmulator() {
  const host = process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (!host) return false;
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL ||
    host !== "127.0.0.1:9099" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(
      new URL(process.env.DATABASE_URL!).hostname,
    ) ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== "demo-budgety"
  )
    throw Error("Invalid local auth configuration");
  return true;
}

export function adminAuth() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (
    !projectId ||
    localEmulator() !== (process.env.NEXT_PUBLIC_USE_AUTH_EMULATOR === "true")
  )
    throw Error("Check Firebase configuration");
  return getAuth(getApps()[0] ?? initializeApp({ projectId }));
}

export function accessSlot(
  uid: string,
  email: string | undefined,
  verified: boolean,
) {
  if (!verified || !email || !uid) return null;
  if (uid === studentUid && !localEmulator()) return null;
  if (localEmulator() && uid === studentUid && email === studentEmail)
    return "student";
  return email.toLowerCase() === process.env.EMAIL?.trim().toLowerCase()
    ? "owner"
    : null;
}
