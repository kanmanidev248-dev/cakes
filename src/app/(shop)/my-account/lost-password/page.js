"use client";

import { useState } from "react";
import { useTypedEntry } from "../../../../lib/useTypedEntry";
import Link from "next/link";
import { postJson } from "../../../../lib/client";

export default function LostPasswordPage() {
  const [email, setEmail] = useState("");
  const entry = useTypedEntry(); // starts empty: the browser fills nothing by itself
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { ok, data } = await postJson("/api/auth/forgot", { email });
    setBusy(false);
    if (!ok) return setError(data.error);
    setSent(true);
  };

  return (
    <div style={{ maxWidth: "560px", marginInline: "auto" }}>
      <form className="bento-card checkout-card account-form" onSubmit={submit} {...entry.form}>
        <h2 className="checkout-heading">Lost your password?</h2>
        {sent ? (
          <p className="checkout-notice" role="status">
            If an account exists for that email address, a password reset link has been sent to it. Please check your inbox
            (and spam folder). The link works for 1 hour.
          </p>
        ) : (
          <>
            <p className="muted">
              Please enter your email address. You will receive a link to create a new password via email.
            </p>
            <div className="field">
              <label htmlFor="lp-email">Email address <span className="req">*</span></label>
              <input id="lp-email" type="email" className="pm-input" autoComplete="email" readOnly={entry.locked} required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-berry" disabled={busy}>{busy ? "Sending…" : "Reset password"}</button>
          </>
        )}
        <Link href="/my-account" className="text-link">← Back to login</Link>
      </form>
    </div>
  );
}
