"use client";

import { useEffect, useState } from "react";
import { charCount, focusFirstError, formatINR, getJson, postJson } from "../../../lib/client";
import { CATEGORY_CHOICES, DESCRIPTION_MAX, FLAVOUR_CHOICES, NAME_MAX, OPTION_CHOICES, priceKeys } from "../../../lib/catalog";
import { getVariantPrice } from "../../../lib/data";
import { useLive } from "../../../lib/useLive";

const label = (choices, v) => choices.find(([k]) => k === v)?.[1] || v;
const EMPTY = {
  name: "", description: "", category: "4-hrs", flavor: "chocolate", variantType: "egg",
  prices: {}, isBestSeller: false, isNew: true, hidden: false, image: "",
};

// The form's starting values for a cake (every price box filled in)
function formFor(p) {
  const prices = {};
  for (const key of priceKeys(p.variantType)) {
    const [w, s] = key.split("|");
    prices[key] = String(p.exactPrices?.[key] ?? getVariantPrice(p, w, s));
  }
  return {
    name: p.name, description: p.description, category: p.category, flavor: p.flavor,
    variantType: p.variantType, prices, isBestSeller: Boolean(p.isBestSeller), isNew: Boolean(p.isNew),
    hidden: Boolean(p.hidden), image: p.image,
  };
}

// Shrink a photo in the browser (longest side 1200px) before uploading it,
// so pages stay fast. WebP where the browser can make it, otherwise JPEG.
function shrinkPhoto(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      let out = canvas.toDataURL("image/webp", 0.85);
      if (!out.startsWith("data:image/webp")) out = canvas.toDataURL("image/jpeg", 0.85);
      resolve(out);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This file could not be read as a photo."));
    };
    img.src = url;
  });
}

function CakeForm({ cake, onDone, onAuthLost }) {
  const isNew = !cake;
  const [form, setForm] = useState(() => (cake ? formFor(cake) : EMPTY));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const keys = priceKeys(form.variantType);

  const upload = async (file) => {
    if (!file) return;
    setUploading(true);
    setErrors((e) => ({ ...e, image: undefined }));
    try {
      const dataUrl = await shrinkPhoto(file);
      const { ok, status, data } = await postJson("/api/admin/images", { dataUrl });
      if (status === 401) return onAuthLost();
      if (ok) set("image", data.url);
      else setErrors((e) => ({ ...e, image: data.error }));
    } catch (err) {
      setErrors((e) => ({ ...e, image: err.message }));
    } finally {
      setUploading(false);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    setBusy(true);
    setMessage("");
    const prices = Object.fromEntries(keys.map((k) => [k, Number(form.prices[k])]));
    const { ok, status, data } = await postJson(isNew ? "/api/admin/products" : `/api/admin/products/${cake.id}`, { ...form, prices });
    setBusy(false);
    if (status === 401) return onAuthLost();
    if (!ok) {
      setErrors(data.fields || {});
      setMessage(data.error);
      focusFirstError(formEl);
      return;
    }
    onDone(isNew ? `"${form.name}" was added to the shop.` : `"${form.name}" was saved. The shop shows the change now.`);
  };

  const action = async (body, confirmText, doneText) => {
    if (!confirm(confirmText)) return;
    setBusy(true);
    const { ok, status, data } = await postJson(`/api/admin/products/${cake.id}`, body);
    setBusy(false);
    if (status === 401) return onAuthLost();
    if (ok) onDone(doneText);
    else setMessage(data.error);
  };

  const err = (k) => errors[k] && <span className="field-error">{errors[k]}</span>;
  const desc = charCount(form.description, DESCRIPTION_MAX);

  return (
    <form className="bento-card checkout-card cake-form" onSubmit={save} noValidate>
      <div className="cake-form-head">
        <h2 className="checkout-heading">{isNew ? "Add a cake" : `Edit ${cake.name}`}</h2>
        <button type="button" className="link-btn" onClick={() => onDone("")}>← Back to cakes</button>
      </div>

      <div className="cake-form-grid">
        <div className={`field cake-photo${errors.image ? " has-error" : ""}`}>
          <span className="field-label">Photo</span>
          <div className="cake-photo-box">
            {form.image ? <img src={form.image} alt="" /> : <span className="muted">No photo yet</span>}
          </div>
          <label className="btn btn-soft btn-sm cake-photo-btn">
            {uploading ? "Uploading…" : form.image ? "Change photo" : "Upload photo"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading}
              onChange={(e) => { upload(e.target.files[0]); e.target.value = ""; }} />
          </label>
          <span className="field-hint">A square photo looks best. It is resized for you.</span>
          {err("image")}
        </div>

        <div className="cake-fields"><div className="form-grid">
          <div className={`field span-2${errors.name ? " has-error" : ""}`}>
            <label htmlFor="ck-name">Cake name</label>
            <input id="ck-name" className="pm-input" value={form.name} maxLength={NAME_MAX} autoComplete="off" onChange={(e) => set("name", e.target.value)} />
            {err("name")}
          </div>
          <div className={`field span-2${errors.description ? " has-error" : ""}`}>
            <label htmlFor="ck-desc">Description</label>
            <textarea id="ck-desc" className="pm-input cake-desc" rows={4} value={form.description} aria-describedby="ck-desc-hint ck-desc-count" onChange={(e) => set("description", e.target.value)} />
            <div className="field-foot">
              <span id="ck-desc-hint" className="field-hint">The cake card shows the first 3 lines; customers see it all when they open the cake.</span>
              <span id="ck-desc-count" className={`char-count${desc.over ? " is-over" : ""}`} aria-live="polite">{desc.text}</span>
            </div>
            {err("description")}
          </div>
          <div className={`field${errors.category ? " has-error" : ""}`}>
            <label htmlFor="ck-cat">Category</label>
            <select id="ck-cat" className="pm-input" value={form.category} onChange={(e) => set("category", e.target.value)}>
              {CATEGORY_CHOICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className={`field${errors.flavor ? " has-error" : ""}`}>
            <label htmlFor="ck-flavor">Flavour</label>
            <select id="ck-flavor" className="pm-input" value={form.flavor} onChange={(e) => set("flavor", e.target.value)}>
              {FLAVOUR_CHOICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="field span-2">
            <label htmlFor="ck-opt">Options customers choose</label>
            <select id="ck-opt" className="pm-input" value={form.variantType} onChange={(e) => set("variantType", e.target.value)}>
              {OPTION_CHOICES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div></div>
      </div>

      <fieldset className={`cake-prices${errors.prices ? " has-error" : ""}`}>
        <legend>Prices (₹)</legend>
        <div className="cake-price-grid">
          {keys.map((k) => (
            <div className={`field${errors[`prices.${k}`] ? " has-error" : ""}`} key={k}>
              <label htmlFor={`ck-p-${k}`}>{k.replace("|", " · ")}</label>
              <input id={`ck-p-${k}`} className="pm-input" type="number" min="1" max="100000" step="1" inputMode="numeric"
                value={form.prices[k] ?? ""}
                onChange={(e) => { setForm((f) => ({ ...f, prices: { ...f.prices, [k]: e.target.value } })); setErrors((x) => ({ ...x, prices: undefined, [`prices.${k}`]: undefined })); }} />
              {err(`prices.${k}`)}
            </div>
          ))}
        </div>
        {err("prices")}
      </fieldset>

      <div className="cake-flags">
        <label className="check-row"><input type="checkbox" checked={form.isBestSeller} onChange={(e) => set("isBestSeller", e.target.checked)} /> <span>Show in <strong>Best Selling</strong></span></label>
        <label className="check-row"><input type="checkbox" checked={form.isNew} onChange={(e) => set("isNew", e.target.checked)} /> <span>Show in <strong>New Arrivals</strong></span></label>
        <label className="check-row"><input type="checkbox" checked={form.hidden} onChange={(e) => set("hidden", e.target.checked)} /> <span><strong>Hide</strong> from the shop</span></label>
      </div>

      {message && <p className="form-error" role="alert">{message}</p>}
      <div className="cake-form-actions">
        <button type="submit" className="btn btn-berry" disabled={busy || uploading}>{busy ? "Saving…" : isNew ? "Add cake" : "Save changes"}</button>
        <button type="button" className="btn btn-soft" onClick={() => onDone("")}>Cancel</button>
        {cake?.edited && (
          <button type="button" className="link-btn" disabled={busy}
            onClick={() => action({ reset: true }, `Put "${cake.name}" back to the original name, photo and prices?`, `"${cake.name}" is back to the original.`)}>
            Reset to original
          </button>
        )}
        {cake?.custom && (
          <button type="button" className="link-btn" disabled={busy}
            onClick={() => action({ delete: true }, `Delete "${cake.name}"? Past orders keep their details.`, `"${cake.name}" was deleted.`)}>
            Delete cake
          </button>
        )}
      </div>
    </form>
  );
}

export default function CakesTab({ onAuthLost }) {
  const [products, setProducts] = useState(null);
  const [editing, setEditing] = useState(null); // null: list, "new", or a cake
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const { ok, status, data } = await getJson("/api/admin/products");
    if (status === 401) return onAuthLost();
    if (ok) setProducts(data.products);
    else setError(data.error || "Could not load the cakes.");
  };
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Changes made on another computer show up here too. The edit form keeps
  // its own copy, so what you are typing is never replaced.
  useLive(async () => {
    const { ok, status, data } = await getJson("/api/admin/products");
    if (status === 401) return onAuthLost();
    if (ok) setProducts(data.products);
  }, 60000);

  const toggleHidden = async (p) => {
    const { ok, status, data } = await postJson(`/api/admin/products/${p.id}`, { hidden: !p.hidden });
    if (status === 401) return onAuthLost();
    if (!ok) return setError(data.error);
    setMessage(`"${p.name}" is now ${p.hidden ? "shown in" : "hidden from"} the shop.`);
    load();
  };

  if (editing) {
    return (
      <CakeForm
        cake={editing === "new" ? null : editing}
        onAuthLost={onAuthLost}
        onDone={(msg) => {
          setEditing(null);
          setMessage(msg);
          if (msg) load();
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }
  if (error && !products) return <p className="form-error" role="alert">{error}</p>;
  if (!products) return <p className="muted">Loading…</p>;

  const q = search.trim().toLowerCase();
  const shown = products.filter(
    (p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (show === "all" ||
        (show === "shown" && !p.hidden) ||
        (show === "hidden" && p.hidden) ||
        (show === "added" && p.custom) ||
        (show === "edited" && p.edited))
  );
  const hiddenCount = products.filter((p) => p.hidden).length;

  return (
    <div className="admin-panel">
      <div className="admin-toolbar">
        <input type="search" className="pm-input admin-search" placeholder="Search cakes" aria-label="Search cakes" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="pm-input" value={show} onChange={(e) => setShow(e.target.value)} aria-label="Show cakes">
          <option value="all">All cakes ({products.length})</option>
          <option value="shown">In the shop ({products.length - hiddenCount})</option>
          <option value="hidden">Hidden ({hiddenCount})</option>
          <option value="added">Added by you</option>
          <option value="edited">Edited</option>
        </select>
        <button type="button" className="btn btn-berry btn-sm" onClick={() => { setMessage(""); setEditing("new"); }}>+ Add cake</button>
      </div>
      {message && <p className="checkout-notice" role="status">{message}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {shown.length === 0 ? (
        <p className="checkout-notice">No cakes match.</p>
      ) : (
        <div className="table-wrap bento-card checkout-card">
          <table className="orders-table admin-table cakes-table">
            <thead>
              <tr><th>Cake</th><th>Category</th><th>Price</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className={p.hidden ? "is-hidden" : ""}>
                  <td data-label="Cake">
                    <span className="cake-cell">
                      <img src={p.image} alt="" className="admin-thumb" loading="lazy" />
                      <span>
                        <strong>{p.name}</strong>
                        <small className="muted">
                          {[p.isBestSeller && "Best Selling", p.isNew && "New Arrival", p.custom && "Added by you", p.edited && "Edited"].filter(Boolean).join(" · ")}
                        </small>
                      </span>
                    </span>
                  </td>
                  <td data-label="Category">{label(CATEGORY_CHOICES, p.category)}<br /><small className="muted">{label(FLAVOUR_CHOICES, p.flavor)}</small></td>
                  <td data-label="Price">{formatINR(p.minPrice)} – {formatINR(p.maxPrice)}</td>
                  <td data-label="Status"><span className={`coupon-state${p.hidden ? "" : " is-active"}`}>{p.hidden ? "Hidden" : "In the shop"}</span></td>
                  <td data-label="Actions" className="coupon-actions">
                    <button type="button" className="btn btn-soft btn-sm" onClick={() => { setMessage(""); setEditing(p); }}>Edit</button>
                    <button type="button" className="link-btn" onClick={() => toggleHidden(p)}>{p.hidden ? "Show" : "Hide"}</button>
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
