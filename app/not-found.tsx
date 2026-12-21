import Link from "next/link";
export default function Missing() {
  return (
    <main className="body panel stack">
      <h1>Page unavailable</h1>
      <Link className="back" href="/dashboard">
        Back to dashboard
      </Link>
    </main>
  );
}
