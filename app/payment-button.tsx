"use client";

import { useRef, useState } from "react";
import { AuthForm } from "./auth-form";
import type { CheckoutOrder } from "./checkout-details";

export function PaymentButton({ order }: { order: CheckoutOrder }) {
  const attempt = useRef<string | null>(null);
  const inFlight = useRef(false);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function openCheckout() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    let redirecting = false;
    try {
      attempt.current ??= crypto.randomUUID();
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...order, attempt: attempt.current }),
      });
      const result = await response.json();
      if (response.status === 401) {
        setNeedsAuth(true);
      } else if (!response.ok) {
        setError(result.error ?? "Checkout is unavailable. Please try again.");
      } else {
        window.location.assign(result.url);
        redirecting = true;
      }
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
    {needsAuth ? <AuthForm onAuthenticated={() => {
      setNeedsAuth(false);
      void openCheckout();
    }} /> : <button type="button" className="button dark" disabled={busy} onClick={openCheckout}>
      {busy ? "Opening checkout…" : "Continue to payment"}
    </button>}
    {error && <p className="form-note" role="alert">{error}</p>}
  </div>;
}
