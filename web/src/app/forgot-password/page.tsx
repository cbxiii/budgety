"use client";
import { auth } from "@/lib/firebase";
import { sendPasswordResetEmail } from "firebase/auth";
import { useState } from "react";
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

  function resetPassword(email: string) {
    return sendPasswordResetEmail(auth, email);
  }
  return (
    <main className="entry">
      <strong className="brand">Budgety</strong>
      <h1>Reset your password</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const email = String(data.get("email")).trim();
          run(async () => {
            await resetPassword(email);
            return "If this email is registered, check your inbox for a password reset link.";
          });
        }}
      >
        <label>
          Email
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <Button type="submit" className="primary" disabled={pending}>
          {pending ? "Please wait…" : "Send reset link"}
        </Button>
      </form>
      <p role="status">{message}</p>
      <p>
        <Link href="/auth/sign-in">Back to sign in</Link>
      </p>
    </main>
  );
}
