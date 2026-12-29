"use client";

import { useEffect, useState } from "react";
import { ORDER_STATUS_LABELS, getJson } from "../../../lib/client";
import OrderRow, { STATUSES } from "./OrderRow";

const matches = (o, q) =>
  [`#${o.number}`, `${o.customer.firstName} ${o.customer.lastName}`, o.customer.email, o.customer.phone, o.couponCode || ""]
    .some((v) => String(v).toLowerCase().includes(q));

export default function OrdersTab({ initialSearch = "", onAuthLost }) {
  const [orders, setOrders] = useState(null);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState(initialSearch);
  const [error, setError] = useState("");

  const load = async (status = filter) => {
    const { ok, status: code, data } = await getJson(`/api/admin/orders${status ? `?status=${status}` : ""}`);
    if (code === 401) return onAuthLost();
    if (ok) {
      setOrders(data.orders);
      setError("");
    } else setError(data.error || "Could not load orders.");
  };

  useEffect(() => {
    load("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => setSearch(initialSearch), [initialSearch]);

  const q = search.trim().toLowerCase();
  const shown = orders ? (q ? orders.filter((o) => matches(o, q)) : orders) : [];

  return (
    <div className="admin-panel">
      <div className="admin-toolbar">
        <input
          type="search"
          className="pm-input admin-search"
          placeholder="Search order #, name, phone or email"
          aria-label="Search orders"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="pm-input" value={filter} onChange={(e) => { setFilter(e.target.value); load(e.target.value); }} aria-label="Show orders">
          <option value="">All orders</option>
          {STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}
        </select>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => load()}>Refresh</button>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {orders === null ? (
        <p className="muted">Loading…</p>
      ) : shown.length === 0 ? (
        <p className="checkout-notice">{orders.length === 0 ? "No orders yet." : "No orders match your search."}</p>
      ) : (
        <div className="table-wrap bento-card checkout-card">
          <table className="orders-table admin-table">
            <thead>
              <tr><th>Order</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr>
            </thead>
            <tbody>
              {shown.map((o) => (
                <OrderRow key={o.id} order={o} onChange={(u) => setOrders((list) => list.map((x) => (x.id === u.id ? u : x)))} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
