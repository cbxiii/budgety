"use client";
import { auth } from "@/lib/firebase";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { useState } from "react";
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

  async function login(email: string, password: string) {
    return signInWithEmailAndPassword(auth, email, password);
  }
  function loginWithGoogle() {
    return signInWithPopup(auth, new GoogleAuthProvider());
  }
  return (
    <main className="entry">
      <strong className="brand">Budgety</strong>
      <h1>Sign in</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const email = String(data.get("email")).trim();
          const password = String(data.get("password"));
          run(async () => {
            await startSession((await login(email, password)).user);
          });
        }}
      >
        <label>
          Email
          <input type="email" name="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        <Button type="submit" className="primary" disabled={pending}>
          {pending ? "Please wait…" : "Sign in"}
        </Button>
      </form>
      <div className="divider">or</div>
      <Button
        disabled={pending}
        onClick={() =>
          run(async () => {
            await startSession((await loginWithGoogle()).user);
          })
        }
      >
        Continue with Google
      </Button>
      <p role="status">{message}</p>
      <p>
        <Link href="/forgot-password">Forgot password?</Link>
      </p>
      <p>
        New to Budgety? <Link href="/auth/sign-up">Create an account</Link>
      </p>
    </main>
  );
}
