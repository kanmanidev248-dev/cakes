"use client";

import { useEffect, useRef, useState } from "react";
import { ORDER_STATUS_LABELS, formatINR, getJson } from "../../../lib/client";
import OrderRow, { STATUSES } from "./OrderRow";
import { useLive } from "../../../lib/useLive";

const clock = (d) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

const matches = (o, q) =>
  [`#${o.number}`, `${o.customer.firstName} ${o.customer.lastName}`, o.customer.email, o.customer.phone, o.couponCode || ""]
    .some((v) => String(v).toLowerCase().includes(q));

export default function OrdersTab({ initialSearch = "", onAuthLost }) {
  const [orders, setOrders] = useState(null);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState(initialSearch);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");

  // A status change updates the row; when the list is filtered to one status
  // and the order no longer matches, it leaves the list. A short note says
  // what happened and whether the customer was emailed about it.
  const updated = (u, emailed) => {
    latestLoad.current++; // an automatic check already on its way would bring back the old status
    const leaves = filter && u.status !== filter;
    setOrders((list) => (leaves ? list.filter((x) => x.id !== u.id) : list.map((x) => (x.id === u.id ? u : x))));
    const mail = {
      sent: ` ${u.customer.firstName} was emailed at ${u.customer.email}.`,
      "not-set-up": " The customer was not emailed: email is not set up yet (SMTP_HOST or RESEND_API_KEY).",
      failed: " The email to the customer could not be sent.",
    }[emailed] || "";
    setNote(emailed || leaves ? `Order #${u.number} is now ${ORDER_STATUS_LABELS[u.status]}${leaves ? ", so it has left this list" : ""}.${mail}` : "");
  };

  const [updatedAt, setUpdatedAt] = useState(null);
  const newest = useRef(null); // highest order id seen; order ids only go up
  const latestLoad = useRef(0);

  // quiet: the automatic check, which keeps any note on screen and says
  // when new orders have come in
  const load = async (status = filter, { quiet = false } = {}) => {
    const mine = ++latestLoad.current;
    if (!quiet) setNote("");
    const { ok, status: code, data } = await getJson(`/api/admin/orders${status ? `?status=${status}` : ""}`);
    if (mine !== latestLoad.current) return; // a newer load (e.g. another filter) has started
    if (code === 401) return onAuthLost();
    if (!ok) {
      if (!quiet) setError(data.error || "Could not load orders.");
      return;
    }
    if (quiet && newest.current !== null) {
      const fresh = data.orders.filter((o) => o.id > newest.current);
      if (fresh.length === 1) setNote(`New order #${fresh[0].number} from ${fresh[0].customer.firstName} (${formatINR(fresh[0].total)}).`);
      else if (fresh.length > 1) setNote(`${fresh.length} new orders: ${fresh.map((o) => `#${o.number}`).join(", ")}.`);
    }
    newest.current = Math.max(newest.current ?? 0, ...data.orders.map((o) => o.id));
    setOrders(data.orders);
    setError("");
    setUpdatedAt(new Date());
  };

  // New orders and status changes show up by themselves every 20 seconds
  useLive(() => load(filter, { quiet: true }), 20000);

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
      {updatedAt && <p className="admin-live muted" aria-live="off">Updates by itself · last checked {clock(updatedAt)}</p>}

      {error && <p className="form-error" role="alert">{error}</p>}
      {note && <p className="checkout-notice" role="status">{note}</p>}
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
                <OrderRow key={o.id} order={o} onChange={updated} onAuthLost={onAuthLost} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
