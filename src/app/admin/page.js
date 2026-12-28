"use client";

import { useEffect, useState } from "react";
import { formatINR } from "../../components/CartProvider";
import { ORDER_STATUS_LABELS, getJson, postJson } from "../../lib/client";

const STATUSES = ["pending-payment", "processing", "completed", "cancelled"];
const PAYMENT = { cod: "Cash on delivery", razorpay: "Pay by Razorpay" };
const COUPON_TYPES = { percent: "Percentage discount", fixed: "Fixed cart discount" };
const NEW_COUPON = { code: "", type: "percent", amount: "", minSpend: "", usageLimit: "", expiresOn: "" };
const todayInIndia = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
const shortDate = (ymd) =>
  new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function couponState(c) {
  if (!c.active) return "Off";
  if (c.expiresOn && c.expiresOn < todayInIndia()) return "Expired";
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) return "Used up";
  return "Active";
}

function CouponsPanel() {
  const [coupons, setCoupons] = useState(null);
  const [form, setForm] = useState(NEW_COUPON);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { ok, data } = await getJson("/api/admin/coupons");
    if (ok) setCoupons(data.coupons);
    else setMessage(data.error || "Could not load coupons.");
  };
  useEffect(() => {
    load();
  }, []);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const { ok, data } = await postJson("/api/admin/coupons", form);
    setBusy(false);
    if (!ok) {
      setErrors(data.fields || {});
      setMessage(data.error);
      return;
    }
    setErrors({});
    setForm(NEW_COUPON);
    setMessage(`Coupon "${data.coupon.code.toUpperCase()}" added.`);
    setCoupons((list) => [data.coupon, ...(list || [])]);
  };

  const toggle = async (c) => {
    const { ok, data } = await postJson(`/api/admin/coupons/${c.id}`, { active: !c.active });
    if (ok) setCoupons((list) => list.map((x) => (x.id === c.id ? data.coupon : x)));
    else alert(data.error);
  };

  const remove = async (c) => {
    if (!confirm(`Delete coupon "${c.code}"? Orders that used it keep their discount.`)) return;
    const { ok, data } = await postJson(`/api/admin/coupons/${c.id}`, { delete: true });
    if (ok) {
      setCoupons((list) => list.filter((x) => x.id !== c.id));
      setMessage("");
    } else alert(data.error);
  };

  const field = (k, label, input, optional = false) => (
    <div className={`field${errors[k] ? " has-error" : ""}`}>
      <label htmlFor={`cp-${k}`}>{label} {optional && <span className="opt">(optional)</span>}</label>
      {input}
      {errors[k] && <span className="field-error">{errors[k]}</span>}
    </div>
  );

  return (
    <div className="admin-coupons">
      <form className="bento-card checkout-card coupon-admin-form" onSubmit={add} noValidate>
        <h2 className="checkout-heading">Add coupon</h2>
        <div className="form-grid">
          {field("code", "Coupon code", <input id="cp-code" className="pm-input" value={form.code} onChange={set("code")} placeholder="e.g. birthday10" autoComplete="off" />)}
          {field("type", "Discount type", (
            <select id="cp-type" className="pm-input" value={form.type} onChange={set("type")}>
              {Object.entries(COUPON_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          ))}
          {field("amount", form.type === "percent" ? "Coupon amount (%)" : "Coupon amount (₹)", (
            <input id="cp-amount" className="pm-input" type="number" min="1" max={form.type === "percent" ? 100 : undefined} inputMode="numeric" value={form.amount} onChange={set("amount")} />
          ))}
          {field("minSpend", "Minimum spend (₹)", <input id="cp-minSpend" className="pm-input" type="number" min="0" inputMode="numeric" value={form.minSpend} onChange={set("minSpend")} placeholder="No minimum" />, true)}
          {field("usageLimit", "Usage limit per coupon", <input id="cp-usageLimit" className="pm-input" type="number" min="1" inputMode="numeric" value={form.usageLimit} onChange={set("usageLimit")} placeholder="Unlimited usage" />, true)}
          {field("expiresOn", "Coupon expiry date", <input id="cp-expiresOn" className="pm-input" type="date" min={todayInIndia()} value={form.expiresOn} onChange={set("expiresOn")} />, true)}
        </div>
        {message && <p className={errors && Object.keys(errors).length ? "form-error" : "muted"} role="status">{message}</p>}
        <button type="submit" className="btn btn-berry" disabled={busy}>{busy ? "Saving…" : "Add coupon"}</button>
      </form>

      {coupons === null ? (
        <p className="muted">Loading…</p>
      ) : coupons.length === 0 ? (
        <p className="checkout-notice">No coupons yet. Customers can enter a code under "Add a coupon" at checkout.</p>
      ) : (
        <div className="table-wrap bento-card checkout-card">
          <table className="orders-table admin-table">
            <thead>
              <tr><th>Code</th><th>Discount</th><th>Minimum spend</th><th>Usage / Limit</th><th>Expiry date</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td data-label="Code"><strong className="coupon-code">{c.code}</strong></td>
                  <td data-label="Discount">{c.type === "percent" ? `${c.amount}%` : formatINR(c.amount)} <span className="muted">· {COUPON_TYPES[c.type]}</span></td>
                  <td data-label="Minimum spend">{c.minSpend ? formatINR(c.minSpend) : "–"}</td>
                  <td data-label="Usage / Limit">{c.usedCount} / {c.usageLimit ?? "∞"}</td>
                  <td data-label="Expiry date">{c.expiresOn ? shortDate(c.expiresOn) : "–"}</td>
                  <td data-label="Status"><span className={`coupon-state is-${couponState(c).toLowerCase().replace(" ", "-")}`}>{couponState(c)}</span></td>
                  <td data-label="Actions" className="coupon-actions">
                    <button type="button" className="btn btn-soft btn-sm" onClick={() => toggle(c)}>{c.active ? "Turn off" : "Turn on"}</button>
                    <button type="button" className="link-btn" onClick={() => remove(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const when = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

function OrderRow({ order, onChange }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const c = order.customer;

  const changeStatus = async (status) => {
    setBusy(true);
    const { ok, data } = await postJson(`/api/admin/orders/${order.id}`, { status });
    setBusy(false);
    if (ok) onChange(data.order);
    else alert(data.error);
  };

  return (
    <>
      <tr className={open ? "is-open" : ""}>
        <td data-label="Order">
          <button type="button" className="link-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
            #{order.number} {c.firstName} {c.lastName}
          </button>
        </td>
        <td data-label="Date">{when(order.createdAt)}</td>
        <td data-label="Total">{formatINR(order.total)}</td>
        <td data-label="Payment">
          {PAYMENT[order.paymentMethod]}
          {order.paymentStatus === "paid" ? " · paid" : order.paymentStatus === "pending" ? " · not paid" : ""}
        </td>
        <td data-label="Status">
          <select className="pm-input admin-status" value={order.status} disabled={busy} onChange={(e) => changeStatus(e.target.value)} aria-label={`Status of order ${order.number}`}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>
            ))}
          </select>
        </td>
      </tr>
      {open && (
        <tr className="order-detail-row">
          <td colSpan={5}>
            <div className="admin-detail">
              <div>
                <h4>Items</h4>
                <ul>
                  {order.items.map((i, n) => (
                    <li key={n}>
                      {i.name} ({i.weight}, {i.second}) × {i.qty} — {formatINR(i.lineTotal)}
                      {i.message && <em> · Message: “{i.message}”</em>}
                    </li>
                  ))}
                </ul>
                {order.discount > 0 && (
                  <p>Subtotal {formatINR(order.subtotal)} · Coupon <strong>{order.couponCode}</strong> −{formatINR(order.discount)}</p>
                )}
                {order.notes && <p><strong>Notes:</strong> {order.notes}</p>}
                {order.razorpayPaymentId && <p className="muted">Razorpay payment: {order.razorpayPaymentId}</p>}
              </div>
              <div>
                <h4>Deliver to</h4>
                <p>
                  {c.firstName} {c.lastName}<br />
                  {c.address}<br />
                  {c.city} – {c.pincode}<br />
                  <a href={`tel:${c.phone}`}>{c.phone}</a> · <a href={`mailto:${c.email}`}>{c.email}</a>
                  {order.branch && <><br />Nearest outlet: {order.branch}</>}
                </p>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export default function AdminPage() {
  const [state, setState] = useState("loading"); // loading | login | ready
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState("orders");

  const load = async (status = filter) => {
    const { ok, status: code, data } = await getJson(`/api/admin/orders${status ? `?status=${status}` : ""}`);
    if (ok) {
      setOrders(data.orders);
      setState("ready");
      setError("");
    } else if (code === 401) {
      setState("login");
    } else {
      setState("login");
      setError(data.error);
    }
  };

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (e) => {
    e.preventDefault();
    const { ok, data } = await postJson("/api/admin/login", { password });
    if (!ok) return setError(data.error);
    setPassword("");
    load();
  };

  const logout = async () => {
    await postJson("/api/admin/logout");
    setOrders([]);
    setState("login");
  };

  return (
    <section className="section section-white" style={{ paddingTop: "2.5rem", minHeight: "60vh" }}>
      <div className="container">
        <div className="admin-head">
          <div>
            <span className="eyebrow">Admin</span>
            <h1 className="section-title" style={{ fontSize: "clamp(1.8rem, 3.4vw, 2.6rem)" }}>{tab === "coupons" ? "Coupons" : "Orders"}</h1>
          </div>
          {state === "ready" && tab === "coupons" && (
            <div className="admin-tools">
              <button type="button" className="btn btn-soft btn-sm" onClick={logout}>Log out</button>
            </div>
          )}
          {state === "ready" && tab === "orders" && (
            <div className="admin-tools">
              <select className="pm-input" value={filter} onChange={(e) => { setFilter(e.target.value); load(e.target.value); }} aria-label="Show orders">
                <option value="">All orders</option>
                {STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}
              </select>
              <button type="button" className="btn btn-soft btn-sm" onClick={() => load()}>Refresh</button>
              <button type="button" className="btn btn-soft btn-sm" onClick={logout}>Log out</button>
            </div>
          )}
        </div>

        {state === "loading" && <p className="muted">Loading…</p>}

        {state === "login" && (
          <form className="bento-card checkout-card account-form" style={{ maxWidth: "440px" }} onSubmit={login}>
            <div className="field">
              <label htmlFor="admin-pw">Admin password</label>
              <input id="admin-pw" type="password" className="pm-input" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-berry">Log in</button>
          </form>
        )}

        {state === "ready" && (
          <div className="account-nav admin-tabs" role="tablist" aria-label="Admin sections">
            {[["orders", "Orders"], ["coupons", "Coupons"]].map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={`account-nav-item${tab === id ? " active" : ""}`}
                onClick={() => setTab(id)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {state === "ready" && tab === "coupons" && <CouponsPanel />}

        {state === "ready" && tab === "orders" && (
          orders.length === 0 ? (
            <p className="checkout-notice">No orders yet.</p>
          ) : (
            <div className="table-wrap bento-card checkout-card">
              <table className="orders-table admin-table">
                <thead>
                  <tr><th>Order</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <OrderRow key={o.id} order={o} onChange={(u) => setOrders((list) => list.map((x) => (x.id === u.id ? u : x)))} />
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </section>
  );
}
