"use client";

import { useEffect, useState } from "react";
import { formatINR, ORDER_STATUS_LABELS, getJson } from "../../../lib/client";
import { when } from "./OrderRow";
import { useLive } from "../../../lib/useLive";

export default function DashboardTab({ onAuthLost, openOrders }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    const { ok, status, data: d } = await getJson("/api/admin/dashboard");
    if (status === 401) return onAuthLost();
    if (ok) {
      setData(d);
      setError("");
    } else if (!data) setError(d.error || "Could not load the dashboard.");
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Sales, orders to prepare and the latest orders keep themselves current
  useLive(load, 30000);

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!data) return <p className="muted">Loading…</p>;

  const s = data.byStatus || {};
  const stats = [
    ["Sales today", formatINR(data.today.sales), `${data.today.orders} order${data.today.orders === 1 ? "" : "s"} today`],
    ["Sales this month", formatINR(data.month.sales), `${data.month.orders} order${data.month.orders === 1 ? "" : "s"} this month`],
    ["To prepare", String(s.processing || 0), `Being prepared · ${s["out-for-delivery"] || 0} out for delivery`, "processing"],
    ["Waiting for payment", String(s["pending-payment"] || 0), "Razorpay orders not paid yet", "pending-payment"],
  ];

  return (
    <div className="admin-panel">
      <div className="admin-stats">
        {stats.map(([label, value, note]) => (
          <div key={label} className="bento-card admin-stat">
            <span className="admin-stat-label">{label}</span>
            <strong className="admin-stat-value">{value}</strong>
            <span className="muted">{note}</span>
          </div>
        ))}
      </div>
      <p className="muted admin-note">Sales count orders being prepared, out for delivery and delivered, by India time.</p>

      <div className="admin-two-col">
        <div className="bento-card checkout-card">
          <h2 className="checkout-heading">Latest orders</h2>
          {data.latest.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <ul className="admin-list">
              {data.latest.map((o) => (
                <li key={o.id}>
                  <button type="button" className="link-btn" onClick={() => openOrders(`#${o.number}`)}>#{o.number}</button>
                  <span className="admin-list-main">
                    {o.customer.firstName} {o.customer.lastName}
                    <small>{when(o.createdAt)} · {ORDER_STATUS_LABELS[o.status]}</small>
                  </span>
                  <strong>{formatINR(o.total)}</strong>
                </li>
              ))}
            </ul>
          )}
          <button type="button" className="btn btn-soft btn-sm" onClick={() => openOrders("")}>View all orders</button>
        </div>

        <div className="bento-card checkout-card">
          <h2 className="checkout-heading">Best sellers this month</h2>
          {data.bestSellers.length === 0 ? (
            <p className="muted">No confirmed orders this month yet.</p>
          ) : (
            <ul className="admin-list">
              {data.bestSellers.map((c) => (
                <li key={c.id}>
                  <img src={c.image} alt="" className="admin-thumb" loading="lazy" />
                  <span className="admin-list-main">
                    {c.name}
                    <small>{c.qty} sold</small>
                  </span>
                  <strong>{formatINR(c.revenue)}</strong>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
