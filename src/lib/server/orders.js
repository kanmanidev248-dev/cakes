// Turns a cart sent by the browser into a priced order. Every price is looked
// up again here from the live menu (built-in cakes plus admin changes); prices
// sent by the browser are ignored, so nobody can change what they pay.

import crypto from "node:crypto";
import { BRAND, getVariantOptions, getVariantPrice } from "../data";
import { HttpError, cleanEmail, isEmail } from "./auth";
import { sendMail, shopNotifyEmail } from "./mail";
import { getSiteData } from "./site";

const MAX_LINES = 30;
const MAX_QTY = 20;

// The order's stages, in order. "completed" is shown as Delivered.
export const ORDER_STATUSES = ["pending-payment", "processing", "out-for-delivery", "completed", "cancelled"];
export const STATUS_LABELS = {
  "pending-payment": "Pending payment",
  processing: "Being prepared",
  "out-for-delivery": "Out for delivery",
  completed: "Delivered",
  cancelled: "Cancelled",
};
// Orders that count as sales (confirmed and not cancelled)
export const CONFIRMED_STATUSES = ["processing", "out-for-delivery", "completed"];
export const PAYMENT_LABELS = { cod: "Cash on delivery", razorpay: "Pay by Razorpay" };

const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function priceCart(cartItems) {
  if (!Array.isArray(cartItems) || cartItems.length === 0) throw new HttpError(400, "Your cart is empty.");
  if (cartItems.length > MAX_LINES) throw new HttpError(400, "Too many items in the cart.");
  const { products } = await getSiteData();

  const items = cartItems.map((line) => {
    const product = products.find((p) => p.id === line?.id && !p.hidden);
    if (!product) throw new HttpError(400, "A cake in your cart is no longer available. Please remove it.");
    const opts = getVariantOptions(product);
    if (!opts.weights.includes(line.weight) || !opts.seconds.includes(line.second)) {
      throw new HttpError(400, `Please choose the options for ${product.name} again.`);
    }
    const qty = Number(line.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      throw new HttpError(400, `Quantity for ${product.name} must be between 1 and ${MAX_QTY}.`);
    }
    const unitPrice = getVariantPrice(product, line.weight, line.second);
    return {
      productId: product.id,
      name: product.name,
      image: product.image,
      weight: line.weight,
      second: line.second,
      message: str(line.message, 40),
      qty,
      unitPrice,
      lineTotal: unitPrice * qty,
    };
  });

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  return { items, subtotal, total: subtotal }; // delivery is free, as on the old site
}

export function validateCustomer(input) {
  const c = {
    firstName: str(input?.firstName, 60),
    lastName: str(input?.lastName, 60),
    phone: str(input?.phone, 20).replace(/[\s-]/g, ""),
    email: cleanEmail(input?.email),
    address: str(input?.address, 300),
    city: str(input?.city, 60) || BRAND.city,
    pincode: str(input?.pincode, 12), // not cut to 6, so a 7-digit PIN is refused rather than shortened
  };
  const errors = {};
  if (!c.firstName) errors.firstName = "First name is required.";
  if (!c.lastName) errors.lastName = "Last name is required.";
  if (!/^(\+?91|0)?[6-9]\d{9}$/.test(c.phone)) errors.phone = "Enter a valid 10-digit mobile number.";
  if (!isEmail(c.email)) errors.email = "Enter a valid email address.";
  if (!c.address) errors.address = "Street address is required.";
  if (!/^\d{6}$/.test(c.pincode)) errors.pincode = "Enter a 6-digit PIN code.";
  else if (!c.pincode.startsWith("641")) errors.pincode = "Sorry, we currently deliver only in Coimbatore (PIN codes starting 641).";
  return { customer: c, errors };
}

export async function validBranch(name) {
  const { branches } = await getSiteData();
  return branches.some((b) => b.name === name) ? name : null;
}

export function newOrderKey() {
  return crypto.randomBytes(18).toString("base64url");
}

export function orderKeyMatches(order, key) {
  if (!order || typeof key !== "string") return false;
  const a = Buffer.from(order.key);
  const b = Buffer.from(key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const inr = (n) => `Rs. ${Number(n).toLocaleString("en-IN")}`;

function orderText(order) {
  const c = order.customer;
  const lines = order.items.map(
    (i) =>
      `- ${i.name} (${i.weight}, ${i.second}) x ${i.qty} = ${inr(i.lineTotal)}${i.message ? `\n    Message on cake: "${i.message}"` : ""}`
  );
  return [
    `Order #${order.number}  (${new Date(order.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })})`,
    "",
    ...lines,
    "",
    order.discount ? `Subtotal: ${inr(order.subtotal)}` : null,
    order.discount ? `Discount (coupon ${order.couponCode}): -${inr(order.discount)}` : null,
    `Total: ${inr(order.total)}`,
    `Payment: ${PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}${order.paymentStatus === "paid" ? " (paid)" : ""}`,
    order.branch ? `Preferred outlet: ${order.branch}` : null,
    "",
    "Deliver to:",
    `${c.firstName} ${c.lastName}`,
    c.address,
    `${c.city} - ${c.pincode}`,
    `Phone: ${c.phone}`,
    `Email: ${c.email}`,
    order.notes ? `\nOrder notes: ${order.notes}` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

// What the customer is told when the shop changes the order's status
const STATUS_EMAILS = {
  processing: {
    subject: (n) => `Your Call For Cake order #${n} is being prepared`,
    text: "Good news: we are now preparing your order.",
  },
  "out-for-delivery": {
    subject: (n) => `Your Call For Cake order #${n} is out for delivery`,
    text: "Your cake is on its way! Please keep your phone close; our delivery person may call you when they arrive.",
  },
  completed: {
    subject: (n) => `Your Call For Cake order #${n} has been delivered`,
    text: "Your order has been delivered. Thank you for ordering with us, we hope you enjoy your cake!",
  },
  cancelled: {
    subject: (n) => `Your Call For Cake order #${n} has been cancelled`,
    text: "Your order has been cancelled. If you did not ask for this, or you have already paid, please call us and we will sort it out.",
  },
  "pending-payment": {
    subject: (n) => `Your Call For Cake order #${n} is waiting for payment`,
    text: "Your order is waiting for payment. Please call us if you need help paying.",
  },
};

// "✓ Order received → ✓ Being prepared → ○ Out for delivery → ○ Delivered"
export function stageLine(status) {
  if (status === "cancelled" || status === "pending-payment") return "";
  const steps = [["Order received", true], ["Being prepared", true], ["Out for delivery", status !== "processing"], ["Delivered", status === "completed"]];
  return steps.map(([label, done]) => `${done ? "✓" : "○"} ${label}`).join(" → ");
}

// Tells the customer their order's status changed. Resolves to true when the
// email was sent, false when it could not be (e.g. email not set up).
export async function sendStatusEmail(order, orderUrl) {
  const t = STATUS_EMAILS[order.status];
  if (!t || !order.customer?.email) return false;
  const { brand } = await getSiteData();
  return sendMail({
    to: order.customer.email,
    subject: t.subject(order.number),
    text: `Hello ${order.customer.firstName},\n\n${t.text}\n\nOrder status: ${STATUS_LABELS[order.status]}${stageLine(order.status) ? `\n${stageLine(order.status)}` : ""}\n\n${orderText(order)}\n\nView your order: ${orderUrl}\n\nQuestions? Call ${brand.phones.map((p) => p.display).join(" / ")} or email ${brand.email}.\n\n${BRAND.name} – ${BRAND.tagline}`,
  });
}

// The admin page's address, for the link in the shop's new-order email:
// ADMIN_HOST if the admin page has its own address, else <shop>/admin
function adminUrl(orderUrl) {
  const shop = new URL(orderUrl);
  const host = (process.env.ADMIN_HOST || "").trim().toLowerCase();
  return host ? `${shop.protocol}//${host}/` : `${shop.origin}/admin`;
}

// Confirmation to the customer + new-order alert to the shop
export async function sendOrderEmails(order, orderUrl) {
  const body = orderText(order);
  const { brand } = await getSiteData();
  await Promise.all([
    sendMail({
      to: order.customer.email,
      subject: `Your Call For Cake order #${order.number}`,
      text: `Hello ${order.customer.firstName},\n\nThank you for your order! We have received it and will call you if we need anything.\n\n${body}\n\nView your order: ${orderUrl}\n\nQuestions? Call ${brand.phones.map((p) => p.display).join(" / ")} or email ${brand.email}.\n\n${BRAND.name} – ${BRAND.tagline}`,
    }),
    sendMail({
      to: shopNotifyEmail(),
      replyTo: order.customer.email,
      subject: `New order #${order.number} – ${inr(order.total)} (${order.paymentMethod === "cod" ? "Cash on delivery" : "Paid online"})`,
      text: `${body}\n\nOpen the admin page to change its status (the customer is emailed at each step):\n${adminUrl(orderUrl)}`,
    }),
  ]);
}
