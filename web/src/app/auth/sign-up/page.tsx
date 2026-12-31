"use client";

import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { type SubmitEvent, useState } from "react";
import { auth } from "@/lib/firebase";
import styles from "../auth.module.css";

function registrationError(error: unknown) {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/email-already-in-use":
        return "This email already has an account. Try logging in.";
      case "auth/invalid-email":
        return "Enter a valid email address.";
      case "auth/weak-password":
      case "auth/password-does-not-meet-requirements":
        return "Choose a stronger password.";
      case "auth/network-request-failed":
        return "Check your connection and try again.";
      case "auth/too-many-requests":
        return "Too many attempts. Please try again later.";
    }
  }
  return "We couldn’t create your account. Please try again.";
}

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const passwordsDoNotMatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || passwordsDoNotMatch) return;
    setPending(true);
    setError("");
    try {
      const { user } = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      try {
        await sendEmailVerification(user);
        router.replace("/verify-email");
      } catch {
        router.replace("/verify-email?delivery=failed");
      }
    } catch (cause) {
      setError(registrationError(cause));
      setPending(false);
    }
  }

  return (
    <main className={styles.panel}>
      <h1>Sign up</h1>
      <p>Only the verified owner can open this workspace.</p>
      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input
            name="email"
            autoComplete="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={pending}
          />
        </label>
        <label>
          Password
          <input
            name="password"
            autoComplete="new-password"
            type="password"
            value={password}
            minLength={6}
            onChange={(event) => setPassword(event.target.value)}
            required
            disabled={pending}
          />
          <span>Use at least 6 characters.</span>
        </label>
        <label>
          Confirm password
          <input
            name="confirmPassword"
            autoComplete="new-password"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
            disabled={pending}
            aria-invalid={passwordsDoNotMatch}
            aria-describedby={
              passwordsDoNotMatch ? "password-match-error" : undefined
            }
          />
        </label>
        {passwordsDoNotMatch && (
          <span className={styles.error} role="alert" id="password-match-error">
            Passwords do not match.
          </span>
        )}
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button disabled={pending || passwordsDoNotMatch} type="submit">
          {pending ? "Creating account…" : "Sign up"}
        </button>
      </form>

      <p>
        Already have an account? <Link href="/auth/sign-in">Log in</Link>
      </p>
    </main>
  );
}
