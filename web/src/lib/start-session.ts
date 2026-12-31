import { signOut, type User } from "firebase/auth";
import { auth } from "./firebase";

export async function startSession(user: User) {
  if (!user.emailVerified) {
    window.location.replace("/verify-email");
    return;
  }

  const response = await fetch("/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(await user.getIdToken(true)),
  });
  if (response.status === 401) {
    await signOut(auth);
    return "Your sign-in expired. Please sign in again.";
  }
  if (response.status === 403) {
    return "This account doesn’t have access to this workspace.";
  }
  if (!response.ok) return "Couldn’t start your session. Please try again.";

  await signOut(auth);
  window.location.replace("/");
}
