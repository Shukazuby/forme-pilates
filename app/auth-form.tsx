"use client";

import { useId, useRef, useState, type FormEvent } from "react";

export function AuthForm({ onAuthenticated }: { onAuthenticated: () => void }) {
  const passwordId = useId();
  const inFlight = useRef(false);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [verification, setVerification] = useState<{ email: string; ticket: string } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function proceed(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const fields = new FormData(event.currentTarget);
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(verification
          ? { ...verification, mode: "verify", code: fields.get("code") }
          : { ...Object.fromEntries(fields), mode }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error ?? "Could not sign in. Please try again.");
        return;
      }
      if (result.verificationRequired) {
        setVerification({ email: String(fields.get("email")), ticket: result.ticket });
        setShowPassword(false);
        return;
      }
      onAuthenticated();
    } catch {
      setError("Could not continue. Please try again.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return <div>
    {verification ? <form onSubmit={proceed}>
      <p>Enter the verification code sent to {verification.email}.</p>
      <label>Verification code<input name="code" inputMode="numeric" autoComplete="one-time-code"
        pattern="[0-9]{8}" maxLength={8} required /></label>
      <button className="button dark" type="submit" disabled={busy}>{busy ? "Continuing…" : "Verify and continue"}</button>
      <button className="text-button" type="button" disabled={busy} onClick={() => {
        setVerification(null);
        setError("");
      }}>{mode === "signup" ? "Return to signup to request a new code" : "Sign in to request a new code"}</button>
    </form> : <form onSubmit={proceed}>
      <p>{mode === "signup" ? "Create an account" : "Sign in to continue"}</p>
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
    </form>}
    {error && <p className="form-note" role="alert">{error}</p>}
  </div>;
}
