"use client";

import { useEffect, useState } from "react";
import { charCount, focusFirstError, getJson, postJson } from "../../../lib/client";
import { SETTINGS_LIMITS as L } from "../../../lib/catalog";

const NEW_OUTLET = { name: "", tag: "", address: "", phone: "", mapUrl: "", pincode: "" };

function toForm(s) {
  return {
    announcement: s.announcement,
    email: s.email,
    phone1: s.phones[0] || "",
    phone2: s.phones[1] || "",
    address: s.address,
    facebookUrl: s.facebookUrl,
    instagramUrl: s.instagramUrl,
    deliveryNote: s.deliveryNote,
    branches: s.branches.map(({ name, tag, address, phone, mapUrl, pincode }) => ({ name, tag, address, phone, mapUrl, pincode })),
  };
}

export default function SettingsTab({ onAuthLost }) {
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getJson("/api/admin/settings").then(({ ok, status, data }) => {
      if (status === 401) return onAuthLost();
      if (ok) setForm(toForm(data.settings));
      else setMessage(data.error || "Could not load the settings.");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!form) return message ? <p className="form-error" role="alert">{message}</p> : <p className="muted">Loading…</p>;

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
    setSaved(false);
  };
  const setOutlet = (i, k) => (e) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, branches: f.branches.map((b, n) => (n === i ? { ...b, [k]: v } : b)) }));
    setErrors((x) => ({ ...x, [`branches.${i}.${k}`]: undefined }));
    setSaved(false);
  };
  const moveOutlet = (i, d) =>
    setForm((f) => {
      const list = [...f.branches];
      [list[i], list[i + d]] = [list[i + d], list[i]];
      return { ...f, branches: list };
    });

  const save = async (e) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    setBusy(true);
    setMessage("");
    const { phone1, phone2, ...rest } = form;
    const { ok, status, data } = await postJson("/api/admin/settings", { ...rest, phones: [phone1, phone2] });
    setBusy(false);
    if (status === 401) return onAuthLost();
    if (!ok) {
      setErrors(data.fields || {});
      setMessage(data.error);
      setSaved(false);
      focusFirstError(formEl);
      return;
    }
    setErrors({});
    setForm(toForm(data.settings));
    setSaved(true);
  };

  const field = (k, labelText, input, hint) => (
    <div className={`field${errors[k] ? " has-error" : ""}`}>
      <label htmlFor={`st-${k}`}>{labelText}</label>
      {input}
      {hint && <span className="field-hint">{hint}</span>}
      {errors[k] && <span className="field-error">{errors[k]}</span>}
    </div>
  );
  const text = (k, props = {}) => <input id={`st-${k}`} className="pm-input" value={form[k]} onChange={set(k)} {...props} />;
  // A longer text: no hard stop while typing or pasting, but a count that
  // turns red past the limit (saving then says how much to shorten it)
  const area = (k, rows, max) => {
    const c = charCount(form[k], max);
    return (
      <>
        <textarea id={`st-${k}`} className="pm-input" rows={rows} value={form[k]} onChange={set(k)} aria-describedby={`st-${k}-count`} />
        <span id={`st-${k}-count`} className={`char-count${c.over ? " is-over" : ""}`} style={{ justifySelf: "end" }}>{c.text}</span>
      </>
    );
  };

  return (
    <form className="admin-panel settings-form" onSubmit={save} noValidate>
      <div className="bento-card checkout-card">
        <h2 className="checkout-heading">Announcement on the website</h2>
        <p className="muted">
          This message moves across the dark strip at the very top of every page of the shop, above the logo and menu.
          Use it for news such as delivery areas, holidays or offers.
        </p>
        {field("announcement", "Announcement text", area("announcement", 2, L.announcement))}
        <div className="announce-preview" aria-hidden="true">
          <span className="announce-preview-label">How it looks on the website</span>
          <div className="announce-preview-site">
            <div className="announce-preview-strip">{form.announcement.trim() || "Your announcement shows here"}</div>
            <div className="announce-preview-nav">
              <img src="/images/logo.png" alt="" width="26" height="26" />
              <span>Home</span><span>Shop</span><span>About</span><span>Contact</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bento-card checkout-card">
        <h2 className="checkout-heading">Contact details</h2>
        <p className="muted">Shown at the bottom of every page, on the Contact page and in order emails.</p>
        <div className="form-grid">
          {field("email", "Email address", text("email", { type: "email", maxLength: L.email, autoComplete: "off" }))}
          {field("phone1", "Phone 1", text("phone1", { type: "tel", maxLength: L.phone, placeholder: "+91 86753 23232" }))}
          {field("phone2", "Phone 2 (optional)", text("phone2", { type: "tel", maxLength: L.phone }))}
          <div className="span-2">{field("address", "Address (shown at the bottom of every page)", area("address", 2, L.address))}</div>
        </div>
      </div>

      <div className="bento-card checkout-card">
        <h2 className="checkout-heading">Social links</h2>
        <div className="form-grid">
          {field("instagramUrl", "Instagram page", text("instagramUrl", { type: "url", maxLength: L.url, placeholder: "https://www.instagram.com/…" }), "Leave empty to hide the icon.")}
          {field("facebookUrl", "Facebook page", text("facebookUrl", { type: "url", maxLength: L.url, placeholder: "https://www.facebook.com/…" }), "Leave empty to hide the icon.")}
        </div>
      </div>

      <div className="bento-card checkout-card">
        <h2 className="checkout-heading">Delivery note</h2>
        {field("deliveryNote", "Shown under “Same Day Delivery” on the Contact page", area("deliveryNote", 3, L.deliveryNote))}
      </div>

      <div className="bento-card checkout-card">
        <h2 className="checkout-heading">Outlets</h2>
        <p className="muted">Listed at the bottom of every page, on the Contact page and in the “Nearest outlet” box when customers order.</p>
        {errors.branches && <p className="form-error">{errors.branches}</p>}
        <div className="outlet-list">
          {form.branches.map((b, i) => {
            const k = (name) => `branches.${i}.${name}`;
            const f = (name, labelText, props = {}) => (
              <div className={`field${errors[k(name)] ? " has-error" : ""}`}>
                <label htmlFor={`st-${k(name)}`}>{labelText}</label>
                <input id={`st-${k(name)}`} className="pm-input" value={b[name]} onChange={setOutlet(i, name)} {...props} />
                {errors[k(name)] && <span className="field-error">{errors[k(name)]}</span>}
              </div>
            );
            return (
              <fieldset key={i} className="outlet-box">
                <legend>Outlet {i + 1}{b.name ? `: ${b.name}` : ""}</legend>
                <div className="form-grid">
                  {f("name", "Name", { maxLength: L.outletName })}
                  {f("tag", "Area / landmark", { maxLength: L.outletTag })}
                  <div className="span-2">{f("address", "Address", { maxLength: L.outletAddress })}</div>
                  {f("phone", "Phone", { type: "tel", maxLength: L.phone })}
                  {f("pincode", "PIN code", { inputMode: "numeric", maxLength: 6 })}
                  <div className="span-2">{f("mapUrl", "Google Maps link (optional)", { type: "url", maxLength: L.url })}</div>
                </div>
                <div className="outlet-actions">
                  <button type="button" className="btn btn-soft btn-sm" disabled={i === 0} onClick={() => moveOutlet(i, -1)} aria-label={`Move outlet ${i + 1} up`}>↑</button>
                  <button type="button" className="btn btn-soft btn-sm" disabled={i === form.branches.length - 1} onClick={() => moveOutlet(i, 1)} aria-label={`Move outlet ${i + 1} down`}>↓</button>
                  <button type="button" className="link-btn" onClick={() => setForm((x) => ({ ...x, branches: x.branches.filter((_, n) => n !== i) }))}>Remove outlet</button>
                </div>
              </fieldset>
            );
          })}
        </div>
        <button type="button" className="btn btn-soft btn-sm" onClick={() => setForm((f) => ({ ...f, branches: [...f.branches, { ...NEW_OUTLET }] }))}>+ Add outlet</button>
      </div>

      <div className="settings-save">
        {message && <p className="form-error" role="alert">{message}</p>}
        {saved && <p className="checkout-notice" role="status">Saved. The site shows the new settings now.</p>}
        <button type="submit" className="btn btn-berry" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
      </div>
    </form>
  );
}
