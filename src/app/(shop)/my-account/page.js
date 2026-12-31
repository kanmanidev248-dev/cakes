"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatINR, useCart } from "../../../components/CartProvider";
import { ORDER_STATUS_LABELS, formatDate, getJson, postJson } from "../../../lib/client";
import { useLive } from "../../../lib/useLive";
import { useTypedEntry } from "../../../lib/useTypedEntry";

function LoginForm() {
  const { setUser, showToast } = useCart();
  const entry = useTypedEntry(); // starts empty: the browser fills nothing by itself
  const [f, setF] = useState({ email: "", password: "", remember: true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { ok, data } = await postJson("/api/auth/login", f);
    setBusy(false);
    if (!ok) return setError(data.error);
    setUser(data.user);
    showToast(`Welcome back, ${data.user.name || data.user.email}!`);
  };

  return (
    <form className="bento-card checkout-card account-form" onSubmit={submit} {...entry.form}>
      <h2 className="checkout-heading">Login</h2>
      <div className="field">
        <label htmlFor="li-email">Username or email address <span className="req">*</span></label>
        <input id="li-email" type="email" className="pm-input" autoComplete="username" readOnly={entry.locked} required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="li-password">Password <span className="req">*</span></label>
        <input id="li-password" type="password" className="pm-input" autoComplete="current-password" readOnly={entry.locked} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      </div>
      <label className="check-row">
        <input type="checkbox" checked={f.remember} onChange={(e) => setF({ ...f, remember: e.target.checked })} />
        Remember me
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-berry" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      <Link href="/my-account/lost-password" className="text-link">Lost your password?</Link>
    </form>
  );
}

function RegisterForm({ highlight }) {
  const { setUser, showToast } = useCart();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (highlight) ref.current?.querySelector("input")?.focus();
  }, [highlight]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { ok, data } = await postJson("/api/auth/register", f);
    setBusy(false);
    if (!ok) return setError(data.error);
    setUser(data.user);
    showToast("Your account has been created.");
  };

  return (
    <form ref={ref} className="bento-card checkout-card account-form" onSubmit={submit}>
      <h2 className="checkout-heading">Register</h2>
      <div className="field">
        <label htmlFor="rg-name">Name <span className="req">*</span></label>
        <input id="rg-name" className="pm-input" autoComplete="name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="rg-email">Email address <span className="req">*</span></label>
        <input id="rg-email" type="email" className="pm-input" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="rg-phone">Phone <span className="opt">(optional)</span></label>
        <input id="rg-phone" type="tel" className="pm-input" autoComplete="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor="rg-password">Password <span className="req">*</span></label>
        <input id="rg-password" type="password" className="pm-input" autoComplete="new-password" minLength={8} required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <span className="field-hint">At least 8 characters.</span>
      </div>
      <p className="privacy-note">
        Your personal data will be used to support your experience throughout this website, to manage access to your
        account, and for other purposes described in our <Link href="/policies#privacy">privacy policy</Link>.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-berry" disabled={busy}>{busy ? "Creating account…" : "Register"}</button>
    </form>
  );
}

function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const load = async () => {
    const { ok, data } = await getJson("/api/account/orders");
    if (ok) {
      setOrders(data.orders);
      setError("");
    } else if (!orders) setError(data.error); // a failed re-check keeps the list shown
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Order statuses change as the shop works on them: keep them current
  useLive(load, 30000);

  if (error) return <p className="form-error">{error}</p>;
  if (!orders) return <p className="muted">Loading your orders…</p>;
  if (!orders.length) {
    return (
      <div className="checkout-notice">
        No order has been made yet. <Link href="/cakes" className="text-link">Browse cakes →</Link>
      </div>
    );
  }
  return (
    <div className="table-wrap">
      <table className="orders-table">
        <thead>
          <tr><th>Order</th><th>Date</th><th>Status</th><th>Total</th><th><span className="sr-only">Actions</span></th></tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td data-label="Order">#{o.number}</td>
              <td data-label="Date">{formatDate(o.createdAt)}</td>
              <td data-label="Status">{ORDER_STATUS_LABELS[o.status] || o.status}</td>
              <td data-label="Total">{formatINR(o.total)} for {o.itemCount} item{o.itemCount === 1 ? "" : "s"}</td>
              <td><Link className="btn btn-soft btn-sm" href={`/checkout/order-received/${o.id}?key=${encodeURIComponent(o.key)}`}>View</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AccountDetails() {
  const { user, setUser, showToast } = useCart();
  const [f, setF] = useState({ name: user.name || "", phone: user.phone || "", currentPassword: "", newPassword: "" });
  const entry = useTypedEntry(); // "Current password" starts empty
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { ok, data } = await postJson("/api/account", f);
    setBusy(false);
    if (!ok) return setError(data.error);
    setUser(data.user);
    setF((x) => ({ ...x, currentPassword: "", newPassword: "" }));
    showToast("Account details changed successfully.");
  };

  return (
    <form className="account-form" onSubmit={submit} {...entry.form}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="ad-name">Name <span className="req">*</span></label>
          <input id="ad-name" className="pm-input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="ad-phone">Phone <span className="opt">(optional)</span></label>
          <input id="ad-phone" type="tel" className="pm-input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </div>
        <div className="field span-2">
          <label htmlFor="ad-email">Email address</label>
          <input id="ad-email" className="pm-input" value={user.email} disabled />
        </div>
      </div>
      <fieldset className="pw-change">
        <legend>Password change</legend>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="ad-cur">Current password <span className="opt">(leave blank to leave unchanged)</span></label>
            <input id="ad-cur" type="password" className="pm-input" autoComplete="current-password" readOnly={entry.locked} value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="ad-new">New password <span className="opt">(leave blank to leave unchanged)</span></label>
            <input id="ad-new" type="password" className="pm-input" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} />
          </div>
        </div>
      </fieldset>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button type="submit" className="btn btn-berry" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}

function Dashboard() {
  const { user, logout } = useCart();
  const [tab, setTab] = useState("orders");
  const tabs = [
    ["orders", "Orders"],
    ["details", "Account details"],
  ];
  return (
    <div className="account-dashboard">
      <nav className="account-nav bento-card" aria-label="My account">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" className={`account-nav-item${tab === k ? " active" : ""}`} aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
        <button type="button" className="account-nav-item" onClick={logout}>Log out</button>
      </nav>
      <div className="bento-card checkout-card account-panel">
        <p className="account-hello">
          Hello <strong>{user.name || user.email}</strong> (not {user.name || user.email}?{" "}
          <button type="button" className="link-btn" onClick={logout}>Log out</button>)
        </p>
        <h2 className="checkout-heading">{tab === "orders" ? "Orders" : "Account details"}</h2>
        {tab === "orders" ? <Orders /> : <AccountDetails />}
      </div>
    </div>
  );
}

function MyAccountInner() {
  const { user } = useCart();
  const [checked, setChecked] = useState(false);
  const params = useSearchParams();
  const { refreshUser } = useCart();

  useEffect(() => {
    refreshUser().finally(() => setChecked(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!checked && !user) return <p className="muted" style={{ textAlign: "center" }}>Loading…</p>;
  if (user) return <Dashboard />;
  return (
    <div className="account-columns">
      <LoginForm />
      <RegisterForm highlight={params.get("register") === "1"} />
    </div>
  );
}

export default function MyAccountPage() {
  return (
    <Suspense fallback={null}>
      <MyAccountInner />
    </Suspense>
  );
}
