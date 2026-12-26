"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main role="alert">
      Couldn’t load your workspace. Check PostgreSQL and{" "}
      <button
        onClick={() => {
          reset();
          window.location.reload();
        }}
      >
        try again
      </button>
      .
    </main>
  );
}
