"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="body panel stack">
      <h1>Workspace unavailable</h1>
      <p>
        Check your connection or contact the workspace administrator if the
        issue continues.
      </p>
      <button onClick={reset}>Try again</button>
    </main>
  );
}
