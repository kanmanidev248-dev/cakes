"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PinkGlazeDrip from "../../components/PinkGlazeDrip";
import { formatINR, useCart } from "../../components/CartProvider";
import { BRAND, BRANCHES } from "../../lib/data";
import { getJson, loadRazorpay, postJson } from "../../lib/client";

const EMPTY = { firstName: "", lastName: "", address: "", city: BRAND.city, pincode: "", phone: "", email: "" };

function Field({ id, label, error, required = true, children }) {
  return (
    <div className={`field${error ? " has-error" : ""}`}>
      <label htmlFor={id}>
        {label} {required ? <span className="req" aria-hidden="true">*</span> : <span className="opt">(optional)</span>}
      </label>
      {children}
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </div>
  );
}

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, cartSubtotal, cartReady, clearCart, user, openLogin, fulfillmentBranch, setFulfillmentBranch } = useCart();

  const [form, setForm] = useState(EMPTY);
  const [notes, setNotes] = useState("");
  const [method, setMethod] = useState("cod");
  const [methods, setMethods] = useState(["cod"]);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null); // Razorpay order waiting for payment

  useEffect(() => {
    getJson("/api/config").then(({ ok, data }) => {
      if (ok && Array.isArray(data.paymentMethods)) setMethods(data.paymentMethods);
    });
  }, []);

  // Fill in what we know about a signed-in customer
  useEffect(() => {
    if (!user) return;
    const [first, ...rest] = (user.name || "").split(" ");
    setForm((f) => ({
      ...f,
      firstName: f.firstName || first || "",
      lastName: f.lastName || rest.join(" "),
      email: f.email || user.email,
      phone: f.phone || user.phone || "",
    }));
  }, [user]);

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const goToOrder = (orderId, key) => {
    clearCart();
    router.push(`/checkout/order-received/${orderId}?key=${encodeURIComponent(key)}`);
  };

  const openPayment = async (p) => {
    const loaded = await loadRazorpay();
    if (!loaded) {
      setMessage("Could not load the payment window. Please check your connection and try again.");
      return;
    }
    const rzp = new window.Razorpay({
      key: p.razorpay.keyId,
      amount: p.razorpay.amount,
      currency: p.razorpay.currency,
      name: BRAND.name,
      description: `Order #${p.number}`,
      image: BRAND.favicon192,
      order_id: p.razorpay.orderId,
      prefill: { name: p.razorpay.name, email: p.razorpay.email, contact: p.razorpay.contact },
      theme: { color: "#cf2f65" },
      handler: async (resp) => {
        setBusy(true);
        setMessage("Confirming your payment…");
        const { ok, data } = await postJson("/api/checkout/verify", { orderId: p.orderId, key: p.key, ...resp });
        setBusy(false);
        if (ok) goToOrder(p.orderId, p.key);
        else setMessage(data.error);
      },
      modal: {
        ondismiss: () => setMessage("Payment was not completed. You can try again, or choose Cash on delivery."),
      },
    });
    rzp.on("payment.failed", (resp) =>
      setMessage(`Payment failed: ${resp?.error?.description || "please try again."}`)
    );
    rzp.open();
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (pending) {
      openPayment(pending);
      return;
    }
    setBusy(true);
    setMessage("");
    setErrors({});
    const { ok, data } = await postJson("/api/checkout", {
      customer: form,
      notes,
      paymentMethod: method,
      acceptTerms,
      branch: fulfillmentBranch,
      items: cart.map(({ id, weight, second, qty, message }) => ({ id, weight, second, qty, message })),
    });
    setBusy(false);
    if (!ok) {
      setErrors(data.fields || {});
      setMessage(data.error || "Could not place the order.");
      const first = Object.keys(data.fields || {})[0];
      if (first) document.getElementById(`co-${first}`)?.focus();
      return;
    }
    if (data.razorpay) {
      setPending(data);
      openPayment(data);
    } else {
      goToOrder(data.orderId, data.key);
    }
  };

  const hero = (
    <section className="hero" style={{ paddingBottom: "2.2rem" }}>
      <PinkGlazeDrip compact />
      <div className="container" style={{ textAlign: "center", paddingTop: "0.75rem" }}>
        <span className="eyebrow">Secure checkout</span>
        <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
          Check<em>out</em>
        </h1>
        <p className="section-sub" style={{ marginInline: "auto" }}>
          Kindly note, currently we only deliver to Coimbatore.
        </p>
      </div>
    </section>
  );

  if (!cartReady) return hero;

  if (cart.length === 0) {
    return (
      <>
        {hero}
        <section className="section section-white" style={{ paddingTop: "2rem" }}>
          <div className="container" style={{ maxWidth: "640px", textAlign: "center" }}>
            <div className="bento-card checkout-card">
              <h2 style={{ fontSize: "1.6rem" }}>Your cart is currently empty!</h2>
              <p style={{ color: "var(--cocoa-soft)", margin: "0.5rem 0 1.2rem" }}>Add a cake to your cart to check out.</p>
              <Link href="/cakes" className="btn btn-berry">Shop Cakes →</Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  const inputProps = (k, extra = {}) => ({
    id: `co-${k}`,
    className: "pm-input",
    value: form[k],
    onChange: set(k),
    disabled: Boolean(pending),
    "aria-invalid": errors[k] ? "true" : undefined,
    "aria-describedby": errors[k] ? `co-${k}-error` : undefined,
    ...extra,
  });

  return (
    <>
      {hero}
      <section className="section section-white" style={{ paddingTop: "2rem" }}>
        <div className="container">
          {!user && (
            <div className="checkout-notice">
              Returning customer?{" "}
              <button type="button" className="link-btn" onClick={openLogin}>Click here to log in</button>
            </div>
          )}

          <form className="checkout-grid" onSubmit={placeOrder} noValidate>
            <div className="bento-card checkout-card">
              <h2 className="checkout-heading">Billing &amp; delivery details</h2>
              <div className="form-grid">
                <Field id="co-firstName" label="First name" error={errors.firstName}>
                  <input {...inputProps("firstName", { autoComplete: "given-name" })} />
                </Field>
                <Field id="co-lastName" label="Last name" error={errors.lastName}>
                  <input {...inputProps("lastName", { autoComplete: "family-name" })} />
                </Field>
                <div className="span-2">
                  <Field id="co-address" label="Street address" error={errors.address}>
                    <input {...inputProps("address", { autoComplete: "street-address", placeholder: "House number, street and area" })} />
                  </Field>
                </div>
                <Field id="co-city" label="Town / City" error={errors.city}>
                  <input {...inputProps("city", { autoComplete: "address-level2" })} />
                </Field>
                <Field id="co-pincode" label="PIN code" error={errors.pincode}>
                  <input {...inputProps("pincode", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 6 })} />
                </Field>
                <Field id="co-phone" label="Phone" error={errors.phone}>
                  <input {...inputProps("phone", { type: "tel", autoComplete: "tel", inputMode: "tel" })} />
                </Field>
                <Field id="co-email" label="Email address" error={errors.email}>
                  <input {...inputProps("email", { type: "email", autoComplete: "email" })} />
                </Field>
                <div className="span-2">
                  <Field id="co-branch" label="Nearest outlet" required={false}>
                    <select
                      id="co-branch"
                      className="pm-input"
                      value={fulfillmentBranch}
                      disabled={Boolean(pending)}
                      onChange={(e) => setFulfillmentBranch(e.target.value)}
                    >
                      {BRANCHES.map((b) => (
                        <option key={b.id} value={b.name}>{b.name} ({b.phone})</option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="span-2">
                  <Field id="co-notes" label="Order notes" required={false}>
                    <textarea
                      id="co-notes"
                      className="pm-input"
                      rows={3}
                      maxLength={500}
                      placeholder="Notes about your order, e.g. special notes for delivery."
                      value={notes}
                      disabled={Boolean(pending)}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </Field>
                </div>
              </div>
            </div>

            <aside className="bento-card checkout-card checkout-summary">
              <h2 className="checkout-heading">Your order</h2>
              <ul className="summary-lines">
                {cart.map((i) => (
                  <li key={i.key}>
                    <span>
                      {i.name} <strong>× {i.qty}</strong>
                      <small>{i.weight} · {i.second}{i.message ? ` · “${i.message}”` : ""}</small>
                    </span>
                    <span>{formatINR(i.price * i.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="summary-row"><span>Subtotal</span><span>{formatINR(cartSubtotal)}</span></div>
              <div className="summary-row"><span>Delivery</span><span>Free</span></div>
              <div className="summary-row total"><span>Total</span><strong>{formatINR(cartSubtotal)}</strong></div>

              <fieldset className="pay-methods" disabled={Boolean(pending)}>
                <legend>Payment method</legend>
                {methods.includes("razorpay") && (
                  <label className={`pay-option${method === "razorpay" ? " active" : ""}`}>
                    <input type="radio" name="pay" value="razorpay" checked={method === "razorpay"} onChange={() => setMethod("razorpay")} />
                    <span>
                      <strong>Pay online (Razorpay)</strong>
                      <small>Cards, UPI, netbanking and wallets.</small>
                    </span>
                  </label>
                )}
                <label className={`pay-option${method === "cod" ? " active" : ""}`}>
                  <input type="radio" name="pay" value="cod" checked={method === "cod"} onChange={() => setMethod("cod")} />
                  <span>
                    <strong>Cash on delivery</strong>
                    <small>Pay with cash upon delivery.</small>
                  </span>
                </label>
              </fieldset>

              <p className="privacy-note">
                Your personal data will be used to process your order and for other purposes described in our{" "}
                <Link href="/policies#privacy">privacy policy</Link>.
              </p>
              <label className={`check-row terms-row${errors.acceptTerms ? " has-error" : ""}`}>
                <input
                  id="co-acceptTerms"
                  type="checkbox"
                  checked={acceptTerms}
                  disabled={Boolean(pending)}
                  onChange={(e) => {
                    setAcceptTerms(e.target.checked);
                    setErrors((er) => ({ ...er, acceptTerms: undefined }));
                  }}
                />
                <span>
                  I have read and agree to the website <Link href="/policies#terms">terms and conditions</Link> <span className="req">*</span>
                </span>
              </label>

              {message && <p className="form-error" role="alert">{message}</p>}

              <button type="submit" className="btn btn-berry place-order-btn" disabled={busy}>
                {busy ? "Please wait…" : pending ? `Pay ${formatINR(cartSubtotal)} now` : method === "razorpay" ? `Pay ${formatINR(cartSubtotal)}` : "Place order"}
              </button>
              {pending && (
                <button type="button" className="link-btn change-details" onClick={() => { setPending(null); setMessage(""); }}>
                  Change details or payment method
                </button>
              )}
            </aside>
          </form>
        </div>
      </section>
    </>
  );
}
