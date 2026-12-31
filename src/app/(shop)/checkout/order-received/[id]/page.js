import Link from "next/link";
import { notFound } from "next/navigation";
import LiveRefresh from "../../../../../components/LiveRefresh";
import PinkGlazeDrip from "../../../../../components/PinkGlazeDrip";
import { getSiteData } from "../../../../../lib/server/site";
import { orderKeyMatches, PAYMENT_LABELS, STATUS_LABELS } from "../../../../../lib/server/orders";
import { store } from "../../../../../lib/server/store";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Order received – CallForCake",
  robots: { index: false, follow: false },
};

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

// The order is shown only with its secret key from the link (sent in the
// confirmation email), so order numbers cannot be guessed to read others' orders.
export default async function OrderReceivedPage({ params, searchParams }) {
  const { id } = await params;
  const { key } = await searchParams;
  const order = await store.getOrder(Number(id));
  if (!order || !orderKeyMatches(order, key)) notFound();

  const { brand: BRAND } = await getSiteData();
  const c = order.customer;
  const awaitingPayment = order.paymentMethod === "razorpay" && order.paymentStatus !== "paid";
  const callUs = BRAND.phones.map((p) => p.display).join(" / ");
  const heading =
    order.status === "cancelled"
      ? { eyebrow: "Order cancelled", title: ["Order", "cancelled"], text: `This order has been cancelled. Questions? Call us on ${callUs}.` }
      : order.status === "completed"
        ? { eyebrow: "Order delivered", title: ["Thank", "you!"], text: "Your order has been delivered. We hope you enjoy your cake!" }
        : order.status === "out-for-delivery"
          ? { eyebrow: "Out for delivery", title: ["On its", "way!"], text: `Your cake is on its way. Please keep your phone close; we may call you when we arrive.` }
        : awaitingPayment
          ? { eyebrow: "Order received", title: ["Thank", "you!"], text: "Your order is waiting for payment." }
          : {
              eyebrow: "Order received",
              title: ["Thank", "you!"],
              text: `Thank you. Your order has been received. A confirmation has been sent to ${c.email}.`,
            };

  return (
    <>
      {/* the customer's tracking page: the status updates while it is open */}
      <LiveRefresh every={30000} />
      <section className="hero" style={{ paddingBottom: "2.2rem" }}>
        <PinkGlazeDrip compact />
        <div className="container" style={{ textAlign: "center", paddingTop: "0.75rem" }}>
          {/* The same page is the customer's order tracking page (linked from
              every email), so its heading follows the order's current status */}
          <span className="eyebrow">{heading.eyebrow}</span>
          <h1 className="section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.5rem)" }}>
            {heading.title[0]} <em>{heading.title[1]}</em>
          </h1>
          <p className="section-sub order-thanks" style={{ marginInline: "auto" }}>
            {heading.text}
          </p>
        </div>
      </section>

      <section className="section section-white" style={{ paddingTop: "2rem" }}>
        <div className="container" style={{ maxWidth: "820px", display: "grid", gap: "1.2rem" }}>
          <ul className="order-overview bento-card">
            <li><span>Order number</span><strong>#{order.number}</strong></li>
            <li>
              <span>Date</span>
              <strong>{new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</strong>
            </li>
            <li><span>Total</span><strong>{inr(order.total)}</strong></li>
            <li><span>Payment method</span><strong>{PAYMENT_LABELS[order.paymentMethod]}</strong></li>
            <li><span>Status</span><strong>{order.paymentStatus === "paid" ? "Paid · " : ""}{STATUS_LABELS[order.status]}</strong></li>
          </ul>

          {/* Where the order is: received → being prepared → out for delivery → delivered */}
          {order.status !== "cancelled" && !awaitingPayment && (
            <ol className="order-stages bento-card" aria-label="Order progress">
              {[
                ["Order received", true],
                ["Being prepared", true],
                ["Out for delivery", order.status === "out-for-delivery" || order.status === "completed"],
                ["Delivered", order.status === "completed"],
              ].map(([label, done], n, all) => {
                const current = done && !(all[n + 1] && all[n + 1][1]);
                return (
                  <li key={label} className={`order-stage${done ? " is-done" : ""}${current ? " is-current" : ""}`} aria-current={current ? "step" : undefined}>
                    <span className="order-stage-dot" aria-hidden="true">{done ? "✓" : n + 1}</span>
                    <span>{label}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <div className="bento-card checkout-card">
            <h2 className="checkout-heading">Order details</h2>
            <ul className="summary-lines">
              {order.items.map((i, n) => (
                <li key={n}>
                  <span>
                    {i.name} <strong>× {i.qty}</strong>
                    <small>{i.weight} · {i.second}{i.message ? ` · “${i.message}”` : ""}</small>
                  </span>
                  <span>{inr(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <div className="summary-row"><span>Subtotal</span><span>{inr(order.subtotal)}</span></div>
            {order.discount > 0 && (
              <div className="summary-row discount-row">
                <span>Discount <span className="coupon-chip">{order.couponCode}</span></span>
                <span>-{inr(order.discount)}</span>
              </div>
            )}
            <div className="summary-row"><span>Delivery</span><span>Free</span></div>
            <div className="summary-row total"><span>Total</span><strong>{inr(order.total)}</strong></div>
            {order.notes && <p className="order-note"><strong>Note:</strong> {order.notes}</p>}
          </div>

          <div className="bento-card checkout-card">
            <h2 className="checkout-heading">Delivery address</h2>
            <address className="order-address">
              {c.firstName} {c.lastName}<br />
              {c.address}<br />
              {c.city} – {c.pincode}<br />
              {c.phone}<br />
              {c.email}
              {order.branch && <><br />Nearest outlet: {order.branch}</>}
            </address>
          </div>

          <p className="section-sub" style={{ marginInline: "auto", textAlign: "center" }}>
            Questions about your order? Call {BRAND.phones[0].display} or email {BRAND.email}.
          </p>
          <div style={{ textAlign: "center" }}>
            <Link href="/cakes" className="btn btn-berry">Continue shopping →</Link>
          </div>
        </div>
      </section>
    </>
  );
}
