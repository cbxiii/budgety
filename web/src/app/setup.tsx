"use client";
import { useState } from "react";
import { SessionWatch } from "./dashboard";
import { persist, type Change } from "./actions";

export default function Setup({
  view,
  today,
}: {
  view: string;
  today: string;
}) {
  const [busy, wait] = useState(false);
  const [message, say] = useState("");
  async function submit(change: Change) {
    wait(true);
    try {
      if (await persist(change, view)) return location.replace("/");
    } catch {}
    wait(false);
    say("Couldn’t save your changes. Please try again.");
  }
  return (
    <div className="entry">
      <SessionWatch view={view} />
      <strong className="brand">Budgety</strong>
      <h1>Add your first account</h1>
      <p>
        Enter the balance you see today. You’ll record transactions manually.
      </p>
      <form
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          const raw = String(fields.get("balance")).trim();
          if (Number(raw) > 99999999 || !/^\d{1,8}(\.\d{1,2})?$/.test(raw))
            return say(
              "Enter a balance from 0 to 99,999,999.00 with up to two decimal places.",
            );
          void submit({
            action: "First",
            name: String(fields.get("name")),
            date: today,
            amount: Math.round(Number(raw) * 100),
          });
        }}
      >
        <label>
          Account name
          <input
            name="name"
            placeholder="Checking"
            required
            maxLength={60}
            pattern=".*\S.*"
          />
        </label>
        <label>
          Current balance (USD)
          <input
            name="balance"
            inputMode="decimal"
            placeholder="0.00"
            required
          />
        </label>
        <small>
          As of{" "}
          {new Intl.DateTimeFormat("en-US", {
            dateStyle: "long",
            timeZone: "UTC",
          }).format(new Date(today))}
        </small>
        <button className="primary" disabled={busy}>
          Save and view overview
        </button>
      </form>
      <button disabled={busy} onClick={() => submit({ action: "Skip" })}>
        Skip for now
      </button>
      <p role="status">{message}</p>
      <form method="post" action="/auth/logout">
        <button>Sign out</button>
      </form>
    </div>
  );
}
