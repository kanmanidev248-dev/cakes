"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PinkGlazeDrip from "../../../components/PinkGlazeDrip";
import { formatINR, useCart } from "../../../components/CartProvider";
import { BRAND } from "../../../lib/data";
import { getJson, loadRazorpay, postJson } from "../../../lib/client";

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
  const { cart, cartSubtotal, cartReady, clearCart, user, openLogin, fulfillmentBranch, setFulfillmentBranch, branches: BRANCHES } = useCart();

  const [form, setForm] = useState(EMPTY);
  const [notes, setNotes] = useState("");
  const [method, setMethod] = useState("cod");
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null); // Razorpay order waiting for payment
  const replaceOrder = useRef(null); // unpaid Razorpay order to cancel on the next try

  // "Add a coupon"
  const [coupon, setCoupon] = useState(null); // { code, discount }
  const [couponOpen, setCouponOpen] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponNotice, setCouponNotice] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);

  useEffect(() => {
    getJson("/api/config").then(({ ok, data }) => {
      if (ok) setRazorpayReady(Boolean(data.razorpayReady));
    });
  }, []);

  const cartLines = () => cart.map(({ id, weight, second, qty, message }) => ({ id, weight, second, qty, message }));
  // includes the price, so a coupon is worked out again when prices change
  const cartKey = cart.map((i) => `${i.id}|${i.weight}|${i.second}|${i.qty}|${i.price}`).join(",");

  const applyCoupon = async (code) => {
    if (!code.trim() || couponBusy) return;
    setCouponBusy(true);
    setCouponError("");
    setCouponNotice("");
    const { ok, data } = await postJson("/api/coupon", { code, items: cartLines() });
    setCouponBusy(false);
    if (!ok) {
      setCouponError(data.error || "This coupon could not be applied.");
      return;
    }
    setCoupon({ code: data.code, discount: data.discount });
    setCouponNotice(`Coupon code "${data.code.toUpperCase()}" has been applied to your cart.`);
    setCouponInput("");
    setCouponOpen(false);
  };

  const removeCoupon = () => {
    setCouponNotice(`Coupon code "${coupon.code.toUpperCase()}" has been removed from your cart.`);
    setCouponError("");
    setCoupon(null);
  };

  // The cart can still change (from the cart drawer): work the discount out
  // again, and drop the coupon if it no longer applies.
  const couponCode = coupon?.code;
  useEffect(() => {
    if (!couponCode || !cartReady || cart.length === 0) return;
    let stale = false;
    postJson("/api/coupon", { code: couponCode, items: cartLines() }).then(({ ok, data }) => {
      if (stale) return;
      if (ok) setCoupon({ code: data.code, discount: data.discount });
      else if (data.error) {
        setCoupon(null);
        setCouponNotice("");
        setCouponError(data.error);
      }
    });
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey, couponCode, cartReady]);

  const discount = coupon ? Math.min(coupon.discount, cartSubtotal) : 0;
  const total = cartSubtotal - discount;
  const payTotal = pending ? pending.total : total;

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
      couponCode: coupon?.code || "",
      replaceOrder: replaceOrder.current,
      items: cartLines(),
      expectedSubtotal: cartSubtotal,
    });
    setBusy(false);
    if (ok) replaceOrder.current = null;
    // A price changed while the customer was ordering: show the new prices
    // and let them check the total before ordering again
    if (data.priceChanged) {
      router.refresh();
      setMessage("Some prices changed while you were ordering. Your cart now shows the new prices: please check the total and place the order again.");
      document.querySelector(".checkout-summary, .summary-row.total")?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    if (!ok && data.fields?.couponCode) {
      setCoupon(null);
      setCouponNotice("");
      setCouponError(data.fields.couponCode);
      setMessage(`${data.fields.couponCode} The coupon has been removed; please check your total and try again.`);
      return;
    }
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

              {!coupon && (
                <div className="coupon-panel">
                  <button
                    type="button"
                    className="coupon-toggle"
                    aria-expanded={couponOpen}
                    aria-controls="coupon-form"
                    disabled={Boolean(pending)}
                    onClick={() => setCouponOpen((o) => !o)}
                  >
                    <span>Add a coupon</span>
                    <svg className="coupon-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                  {couponOpen && (
                    <div className="coupon-form" id="coupon-form">
                      <input
                        id="co-couponCode"
                        className="pm-input"
                        placeholder="Enter code"
                        aria-label="Enter code"
                        autoComplete="off"
                        autoCapitalize="characters"
                        maxLength={40}
                        value={couponInput}
                        onChange={(e) => { setCouponInput(e.target.value); setCouponError(""); }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            applyCoupon(couponInput);
                          }
                        }}
                        aria-invalid={couponError ? "true" : undefined}
                        aria-describedby={couponError ? "coupon-error" : undefined}
                      />
                      <button type="button" className="btn btn-soft coupon-apply" disabled={couponBusy || !couponInput.trim()} onClick={() => applyCoupon(couponInput)}>
                        {couponBusy ? "…" : "Apply"}
                      </button>
                    </div>
                  )}
                </div>
              )}
              {couponError && <p className="field-error coupon-msg" id="coupon-error" role="alert">{couponError}</p>}
              {couponNotice && !couponError && <p className="coupon-msg coupon-ok" role="status">{couponNotice}</p>}

              <div className="summary-row"><span>Subtotal</span><span>{formatINR(cartSubtotal)}</span></div>
              {coupon && (
                <div className="summary-row discount-row">
                  <span>
                    Discount
                    <span className="coupon-chip">
                      {coupon.code}
                      <button type="button" onClick={removeCoupon} disabled={Boolean(pending)} aria-label={`Remove coupon "${coupon.code}"`}>×</button>
                    </span>
                  </span>
                  <span>-{formatINR(discount)}</span>
                </div>
              )}
              <div className="summary-row"><span>Delivery</span><span>Free</span></div>
              <div className="summary-row total"><span>Total</span><strong>{formatINR(payTotal)}</strong></div>

              <fieldset className="pay-methods" disabled={Boolean(pending)}>
                <legend>Payment method</legend>
                <label className={`pay-option${method === "cod" ? " active" : ""}`}>
                  <input type="radio" name="pay" value="cod" checked={method === "cod"} onChange={() => setMethod("cod")} />
                  <span>
                    <strong>Cash on delivery</strong>
                    <small>Pay with cash upon delivery.</small>
                  </span>
                </label>
                <label className={`pay-option${method === "razorpay" ? " active" : ""}${razorpayReady ? "" : " unavailable"}`}>
                  <input
                    type="radio"
                    name="pay"
                    value="razorpay"
                    checked={method === "razorpay"}
                    disabled={!razorpayReady}
                    onChange={() => setMethod("razorpay")}
                  />
                  <span>
                    <strong>Pay by Razorpay</strong>
                    <small>
                      {razorpayReady
                        ? "Pay securely by Credit or Debit card, UPI, Internet Banking or wallets through Razorpay."
                        : "Online payment is not available right now. Please choose Cash on delivery."}
                    </small>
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
                {busy ? "Please wait…" : pending ? `Pay ${formatINR(payTotal)} now` : method === "razorpay" ? `Pay ${formatINR(payTotal)}` : "Place order"}
              </button>
              {pending && (
                <button type="button" className="link-btn change-details" onClick={() => { replaceOrder.current = { id: pending.orderId, key: pending.key }; setPending(null); setMessage(""); }}>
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
