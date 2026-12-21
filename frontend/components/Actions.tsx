"use client";
import { useRouter } from "next/navigation";
import { useState, useEffect, FormEvent } from "react";
import {
  Check,
  X,
  LogOut,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  RotateCcw,
} from "lucide-react";
function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function run(path: string, body: object = {}, redirect?: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 401 && path !== "auth/login") {
        location.assign("/login");
        return;
      }
      if (!res.ok) throw Error((await res.json()).error);
      if (redirect) {
        location.assign(redirect);
        return;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      if (!redirect) router.refresh();
      setBusy(false);
    }
  }
  return {
    busy,
    run,
    message: error ? (
      <p className="error" role="alert">
        {error}
      </p>
    ) : null,
  };
}
function data(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
}
export function SignIn() {
  const { busy, run, message } = useAction(),
    [show, toggle] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <form
      method="post"
      action="/api/auth/login"
      className="stack login"
      onSubmit={(e) => run("auth/login", data(e), "/dashboard")}
    >
      <label>
        Work email
        <input
          name="email"
          type="email"
          autoComplete="username"
          placeholder="you@company.com"
          required
        />
      </label>
      <label>
        Password
        <span className="password">
          <input
            name="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Enter your password"
          />
          <button
            className="plain"
            type="button"
            aria-label={show ? "Hide password" : "Show password"}
            onClick={() => toggle(!show)}
          >
            {show ? <EyeOff /> : <Eye />}
          </button>
        </span>
      </label>
      {message}
      <button disabled={busy || !ready}>
        {busy ? "Signing in…" : "Sign in"}
        <ArrowRight />
      </button>
    </form>
  );
}
export function SignOut() {
  const { busy, run, message } = useAction();
  return (
    <>
      <button
        className="plain"
        disabled={busy}
        onClick={() => run("auth/logout", {}, "/login")}
      >
        <LogOut /> Sign out
      </button>
      {message}
    </>
  );
}
export function DecisionForm({ id }: { id: string }) {
  const { busy, run, message } = useAction();
  const [comment, set] = useState("");
  return (
    <div className="stack">
      <label>
        Reviewer comment
        <textarea
          required
          maxLength={1000}
          value={comment}
          onChange={(e) => set(e.target.value)}
          placeholder="Explain your decision…"
        />
      </label>
      <div className="row">
        {["approved", "rejected"].map((verdict, i) => (
          <button
            key={verdict}
            disabled={busy || !comment.trim()}
            className={i ? "reject" : ""}
            onClick={() =>
              run("changes/" + id + "/decision", { verdict, comment })
            }
          >
            {i ? <X /> : <Check />}
            {i ? "Reject" : "Approve"}
          </button>
        ))}
      </div>
      {message}
    </div>
  );
}
export function Compare({
  project,
  numbers,
}: {
  project: string;
  numbers: number[];
}) {
  const { busy, run, message } = useAction();
  const [from, setFrom] = useState(numbers[1]),
    [to, setTo] = useState(numbers[0]);
  return (
    <section className="panel stack">
      <h2>Compare versions</h2>
      {numbers.length < 2 ? (
        <p>Upload two versions to identify changes with Groq.</p>
      ) : (
        <>
          <div className="pair">
            {["Previous", "Revised"].map((s, i) => (
              <label key={s}>
                {s}
                <select
                  value={i ? to : from}
                  onChange={(e) =>
                    (i ? setTo : setFrom)(Number(e.target.value))
                  }
                >
                  {numbers.map((n) => (
                    <option key={n} value={n}>
                      Version {n}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {from >= to && <p>Select a later revised version.</p>}
          <button
            disabled={busy || from >= to}
            onClick={() =>
              run("projects/" + project + "/comparisons", { from, to })
            }
          >
            <Sparkles />
            {busy ? "Comparing…" : "Compare with Groq"}
          </button>
          {message}
        </>
      )}
    </section>
  );
}
export function Retry({ id }: { id: string }) {
  const { busy, run, message } = useAction();
  return (
    <div>
      <button
        className="secondary"
        disabled={busy}
        onClick={() => run("comparisons/" + id + "/retry")}
      >
        <RotateCcw />
        {busy ? "Retrying…" : "Retry analysis"}
      </button>
      {message}
    </div>
  );
}
