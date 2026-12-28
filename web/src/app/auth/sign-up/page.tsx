"use client";

import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  type User,
} from "firebase/auth";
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
  const [account, setAccount] = useState<User | null>(null);
  const passwordsDoNotMatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  async function sendVerification(user: User) {
    try {
      await sendEmailVerification(user);
    } catch {
      setError("We couldn’t send the verification email. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || passwordsDoNotMatch || account) return;
    setPending(true);
    setError("");
    try {
      const { user } = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      setAccount(user);
      setPassword("");
      setConfirmPassword("");
      await sendVerification(user);
    } catch (cause) {
      setError(registrationError(cause));
      setPending(false);
    }
  }

  return (
    <main className={styles.panel}>
      <h1>{account ? "Verify your email" : "Sign up"}</h1>
      {account ? (
        <div role="status">
          <p>
            Your account is ready.{" "}
            {pending
              ? "Sending verification email…"
              : error ||
                `Open the link we sent to ${account.email} to verify your email.`}
          </p>
          {error && (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setPending(true);
                setError("");
                void sendVerification(account);
              }}
            >
              Resend email
            </button>
          )}
        </div>
      ) : (
        <>
          <p>
            Create your Budgety account. Workspace access is by invitation only.
          </p>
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
              <span
                className={styles.error}
                role="alert"
                id="password-match-error"
              >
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
        </>
      )}
      <p>
        {!account && "Already have an account? "}
        <Link href="/auth/sign-in">Log in</Link>
      </p>
    </main>
  );
}
