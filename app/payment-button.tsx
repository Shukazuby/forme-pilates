"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import type { CheckoutOrder } from "./checkout-details";

export function PaymentButton({ order }: { order: CheckoutOrder }) {
  const passwordId = useId();
  const [showPassword, setShowPassword] = useState(false);
  const attempt = useRef<string | null>(null);
  const inFlight = useRef(false);
  const [mode, setMode] = useState<"login" | "signup" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function openCheckout() {
    attempt.current ??= crypto.randomUUID();
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...order, attempt: attempt.current }),
    });
    const result = await res.json();
    if (res.status === 401) {
      setMode("login");
    } else if (!res.ok) {
      setError(result.error ?? "Checkout is unavailable. Please try again.");
    } else {
      window.location.assign(result.url);
      return true;
    }
    return false;
  }

  async function proceed(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    let redirecting = false;
    try {
      if (event && mode) {
        const fields = new FormData(event.currentTarget);
        const res = await fetch("/api/auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...Object.fromEntries(fields), mode }),
        });
        if (!res.ok) {
          const result = await res.json();
          setError(result.error ?? "Could not sign in. Please try again.");
          return;
        }
        setShowPassword(false);
        setMode(null);
      }
      redirecting = await openCheckout();
    } catch {
      setError("Could not continue. Please try again.");
    } finally {
      if (!redirecting) {
        inFlight.current = false;
        setBusy(false);
      }
    }
  }

  return <div>
    {mode ? <form onSubmit={proceed}>
      <p>{mode === "signup" ? "Create an account to pay" : "Sign in to continue to checkout"}</p>
      {mode === "signup" && <label>Name<input name="name" required maxLength={120} autoComplete="name" /></label>}
      <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
      <div className="checkout-password">
        <label htmlFor={passwordId}>Password{mode === "signup" ? " (at least 8 characters)" : ""}
          <input key={mode} id={passwordId} name="password" type={showPassword ? "text" : "password"} required
            minLength={mode === "signup" ? 8 : undefined} maxLength={128}
            autoComplete={mode === "signup" ? "new-password" : "current-password"} />
        </label>
        <button type="button" aria-controls={passwordId}
          aria-label={showPassword ? "Hide password" : "Show password"}
          onClick={() => setShowPassword(visible => !visible)}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" />
            <circle cx="12" cy="12" r="2.5" />
            {showPassword && <path d="m3 3 18 18" />}
          </svg>
        </button>
      </div>
      <button className="button dark" type="submit" disabled={busy}>
        {busy ? "Continuing…" : mode === "signup" ? "Sign up and continue" : "Sign in and continue"}
      </button>
      <button className="text-button" type="button" disabled={busy} onClick={() => {
        setShowPassword(false);
        setMode(mode === "signup" ? "login" : "signup");
        setError("");
      }}>{mode === "signup" ? "Already have an account? Sign in" : "Create an account"}</button>
    </form> : <button type="button" className="button dark" disabled={busy} onClick={() => proceed()}>
      {busy ? "Opening Bachs…" : "Pay with Bachs"}
    </button>}
    {error && <p className="form-note" role="alert">{error}</p>}
  </div>;
}
