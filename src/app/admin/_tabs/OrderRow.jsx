"use client";

import { useState } from "react";
import { formatINR, ORDER_STATUS_LABELS, postJson } from "../../../lib/client";

export const STATUSES = ["pending-payment", "processing", "out-for-delivery", "completed", "cancelled"];
export const PAYMENT = { cod: "Cash on delivery", razorpay: "Pay by Razorpay" };

export const when = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });


export default function OrderRow({ order, onChange, onAuthLost = () => {} }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const c = order.customer;

  const changeStatus = async (status) => {
    setBusy(true);
    const { ok, status: code, data } = await postJson(`/api/admin/orders/${order.id}`, { status });
    setBusy(false);
    if (code === 401) return onAuthLost(); // signed out: back to the login page
    if (ok) onChange(data.order, data.emailed);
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
