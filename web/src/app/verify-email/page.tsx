"use client";
import { auth } from "@/lib/firebase";
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  type User,
} from "firebase/auth";
import { useState, useEffect } from "react";
import { startSession } from "@/lib/start-session";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Page() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function run(action: () => Promise<string | void>) {
    if (pending) return;
    setPending(true);
    setMessage("");
    try {
      setMessage((await action()) || "");
    } catch {
      setMessage("Please try again later.");
    } finally {
      setPending(false);
    }
  }

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(
    () =>
      onAuthStateChanged(auth, (current) => {
        setUser(current);
        setLoading(false);
      }),
    [],
  );
  if (loading)
    return (
      <main className="entry" role="status">
        Loading Budgety…
      </main>
    );
  const sendVerification = sendEmailVerification;
  const logout = () => signOut(auth);
  async function checkVerification(current: User) {
    await current.reload();
    if (!current.emailVerified)
      return "Open the verification link in your email first.";
    return startSession(current);
  }
  if (!user)
    return (
      <main className="entry">
        <h1>Sign in to verify your email</h1>
        <Link href="/auth/sign-in">Sign in</Link>
      </main>
    );
  const failed =
    new URLSearchParams(window.location.search).get("delivery") === "failed";
  return (
    <main className="entry">
      <strong className="brand">Budgety</strong>
      <h1>Verify your email</h1>
      <p>
        Open the verification link sent to {user.email}, then check your status
        here.
      </p>
      <Button
        className="primary"
        disabled={pending}
        onClick={() => run(() => checkVerification(user))}
      >
        Check verification
      </Button>
      <Button
        disabled={pending}
        onClick={() =>
          run(async () => {
            await sendVerification(user);
            return "Verification email sent.";
          })
        }
      >
        Resend email
      </Button>
      <Button
        disabled={pending}
        onClick={() =>
          run(async () => {
            await logout();
            window.location.replace("/auth/sign-in");
          })
        }
      >
        Switch account
      </Button>
      <p role="status">
        {message ||
          (failed
            ? "Email delivery failed. Use Resend email to try again."
            : "")}
      </p>
      <p>
        <Link href="/auth/sign-in">Back to sign in</Link>
      </p>
    </main>
  );
}
