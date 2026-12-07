"use client";

import { useEffect, useState } from "react";

export function AccountSignOut() {
  const [signedIn, setSignedIn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/auth", { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(result => setSignedIn(result?.signedIn === true))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      const result = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "logout" }),
      });
      if (!result.ok) throw new Error("Logout failed");
      window.location.replace("/");
    } catch {
      setError("Could not sign out. Please try again.");
      setBusy(false);
    }
  }

  if (!signedIn) return null;
  return <div>
    <button className="text-button" type="button" disabled={busy} onClick={signOut}>Sign out</button>
    {error && <p role="alert">{error}</p>}
  </div>;
}
