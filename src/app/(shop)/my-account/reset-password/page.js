"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart } from "../../../../components/CartProvider";
import { postJson } from "../../../../lib/client";
import PasswordInput from "../../../../components/PasswordInput";

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const { setUser, showToast } = useCart();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const email = params.get("email") || "";
  const token = params.get("token") || "";

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return setError("Passwords do not match.");
    setBusy(true);
    setError("");
    const { ok, data } = await postJson("/api/auth/reset", { email, token, password });
    setBusy(false);
    if (!ok) return setError(data.error);
    setUser(data.user);
    showToast("Your password has been reset.");
    router.push("/my-account");
  };

  if (!email || !token) {
    return (
      <div className="bento-card checkout-card account-form">
        <h2 className="checkout-heading">Reset password</h2>
        <p className="form-error">This reset link is incomplete. Please request a new one.</p>
        <Link href="/my-account/lost-password" className="text-link">Request a new link →</Link>
      </div>
    );
  }

  return (
    <form className="bento-card checkout-card account-form" onSubmit={submit}>
      <h2 className="checkout-heading">Enter a new password</h2>
      <p className="muted">For {email}</p>
      <div className="field">
        <label htmlFor="rp-new">New password <span className="req">*</span></label>
        <PasswordInput id="rp-new" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} />
        <span className="field-hint">At least 8 characters.</span>
      </div>
      <div className="field">
        <label htmlFor="rp-confirm">Re-enter new password <span className="req">*</span></label>
        <PasswordInput id="rp-confirm" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-berry" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div style={{ maxWidth: "560px", marginInline: "auto" }}>
      <Suspense fallback={null}>
        <ResetForm />
      </Suspense>
    </div>
  );
}
