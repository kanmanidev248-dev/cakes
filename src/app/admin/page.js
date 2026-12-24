"use client";

import { useEffect, useState } from "react";
import { formatINR } from "../../components/CartProvider";
import { ORDER_STATUS_LABELS, getJson, postJson } from "../../lib/client";

const STATUSES = ["pending-payment", "processing", "completed", "cancelled"];
const PAYMENT = { cod: "Cash on delivery", razorpay: "Razorpay" };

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
            <h1 className="section-title" style={{ fontSize: "clamp(1.8rem, 3.4vw, 2.6rem)" }}>Orders</h1>
          </div>
          {state === "ready" && (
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
