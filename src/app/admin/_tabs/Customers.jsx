"use client";

import { useEffect, useState } from "react";
import { formatINR, formatDate, getJson } from "../../../lib/client";
import { useLive } from "../../../lib/useLive";

export default function CustomersTab({ onAuthLost, openOrders }) {
  const [customers, setCustomers] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const { ok, status, data } = await getJson("/api/admin/customers");
    if (status === 401) return onAuthLost();
    if (ok) {
      setCustomers(data.customers);
      setError("");
    } else if (!customers) setError(data.error || "Could not load customers.");
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // New sign-ups and order totals keep themselves current
  useLive(load, 60000);

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!customers) return <p className="muted">Loading…</p>;

  const q = search.trim().toLowerCase();
  const shown = q
    ? customers.filter((c) => [c.name, c.email, c.phone].some((v) => String(v || "").toLowerCase().includes(q)))
    : customers;
  const registered = customers.filter((c) => c.registered).length;

  return (
    <div className="admin-panel">
      <div className="admin-toolbar">
        <input
          type="search"
          className="pm-input admin-search"
          placeholder="Search name, phone or email"
          aria-label="Search customers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="muted">
          {customers.length} customer{customers.length === 1 ? "" : "s"} · {registered} with an account
        </span>
      </div>

      {shown.length === 0 ? (
        <p className="checkout-notice">{customers.length === 0 ? "No customers yet." : "No customers match your search."}</p>
      ) : (
        <div className="table-wrap bento-card checkout-card">
          <table className="orders-table admin-table customers-table">
            <thead>
              <tr><th>Customer</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Last order</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.email}>
                  <td data-label="Customer">
                    <strong>{c.name || "—"}</strong>{" "}
                    <span className={`coupon-state${c.registered ? " is-active" : ""}`}>{c.registered ? "Account" : "Guest"}</span>
                    <br />
                    <a href={`mailto:${c.email}`} className="muted">{c.email}</a>
                  </td>
                  <td data-label="Phone">{c.phone ? <a href={`tel:${c.phone}`}>{c.phone}</a> : "—"}</td>
                  <td data-label="Orders">{c.orders}</td>
                  <td data-label="Spent">{formatINR(c.spent)}</td>
                  <td data-label="Last order">{c.lastOrderAt ? formatDate(c.lastOrderAt) : "—"}</td>
                  <td data-label="Actions">
                    {c.orders > 0 && (
                      <button type="button" className="btn btn-soft btn-sm" onClick={() => openOrders(c.email)}>View orders</button>
                    )}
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
