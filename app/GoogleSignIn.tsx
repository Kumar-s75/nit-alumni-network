"use client";
import { useEffect, useState } from "react";
export default function GoogleSignIn() {
  const [enabled, set] = useState(false),
    [busy, lock] = useState(false),
    [failed, warn] = useState(false);
  useEffect(() => {
    fetch("/api/providers")
      .then((r) => r.json())
      .then((v) => set(v.google === true))
      .catch(() => set(false));
  }, []);
  if (!enabled) return null;
  async function start() {
    lock(true);
    warn(false);
    try {
      const result = await fetch("/api/auth/sign-in/social", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: "google",
          callbackURL: "/",
          errorCallbackURL: "/?login=failed",
          disableRedirect: true,
        }),
      });
      const { url } = await result.json();
      if (!result.ok || new URL(url).origin !== "https://accounts.google.com")
        throw Error();
      window.location.assign(url);
    } catch {
      lock(false);
      warn(true);
    }
  }
  return (
    <div>
      <button
        type="button"
        className="googleLogin"
        disabled={busy}
        onClick={start}
      >
        {busy ? "Opening Google…" : "Continue with Google"}
      </button>
      {failed && (
        <p role="alert">
          Google sign-in could not start. Retry or sign in with email.
        </p>
      )}
      <p className="note">
        Campus approval is separate. You can also use email below.
      </p>
    </div>
  );
}
