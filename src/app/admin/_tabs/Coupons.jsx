"use client";

import { useEffect, useState } from "react";
import { focusFirstError, formatINR, getJson, postJson } from "../../../lib/client";
import { useLive } from "../../../lib/useLive";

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

export default function CouponsTab({ onAuthLost = () => {} }) {
  const [coupons, setCoupons] = useState(null);
  const [form, setForm] = useState(NEW_COUPON);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { ok, status, data } = await getJson("/api/admin/coupons");
    if (status === 401) return onAuthLost();
    if (ok) setCoupons(data.coupons);
    else setMessage(data.error || "Could not load coupons.");
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // "Used" counts go up as customers order: keep them current
  useLive(async () => {
    const { ok, status, data } = await getJson("/api/admin/coupons");
    if (status === 401) return onAuthLost();
    if (ok) setCoupons(data.coupons);
  }, 60000);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const add = async (e) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    setBusy(true);
    setMessage("");
    const { ok, status, data } = await postJson("/api/admin/coupons", form);
    setBusy(false);
    if (status === 401) return onAuthLost();
    if (!ok) {
      setErrors(data.fields || {});
      setMessage(data.error);
      focusFirstError(formEl);
      return;
    }
    setErrors({});
    setForm(NEW_COUPON);
    setMessage(`Coupon "${data.coupon.code.toUpperCase()}" added.`);
    setCoupons((list) => [data.coupon, ...(list || [])]);
  };

  const toggle = async (c) => {
    const { ok, status, data } = await postJson(`/api/admin/coupons/${c.id}`, { active: !c.active });
    if (status === 401) return onAuthLost();
    if (ok) setCoupons((list) => list.map((x) => (x.id === c.id ? data.coupon : x)));
    else alert(data.error);
  };

  const remove = async (c) => {
    if (!confirm(`Delete coupon "${c.code}"? Orders that used it keep their discount.`)) return;
    const { ok, status, data } = await postJson(`/api/admin/coupons/${c.id}`, { delete: true });
    if (status === 401) return onAuthLost();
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
          {field("code", "Coupon code", <input id="cp-code" className="pm-input" value={form.code} onChange={set("code")} placeholder="e.g. birthday10" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={30} />)}
          {field("type", "Discount type", (
            <select id="cp-type" className="pm-input" value={form.type} onChange={set("type")}>
              {Object.entries(COUPON_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          ))}
          {field("amount", form.type === "percent" ? "Coupon amount (%)" : "Coupon amount (₹)", (
            <input id="cp-amount" className="pm-input" type="number" min="1" max={form.type === "percent" ? 100 : 100000} step="1" inputMode="numeric" value={form.amount} onChange={set("amount")} />
          ))}
          {field("minSpend", "Minimum spend (₹)", <input id="cp-minSpend" className="pm-input" type="number" min="0" max="1000000" step="1" inputMode="numeric" value={form.minSpend} onChange={set("minSpend")} placeholder="No minimum" />, true)}
          {field("usageLimit", "Usage limit per coupon", <input id="cp-usageLimit" className="pm-input" type="number" min="1" max="100000" step="1" inputMode="numeric" value={form.usageLimit} onChange={set("usageLimit")} placeholder="Unlimited usage" />, true)}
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
          <table className="orders-table admin-table coupons-table">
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
