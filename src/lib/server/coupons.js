// Coupons, following WooCommerce's rules on the old site: a code gives either
// a percentage off the order or a fixed amount off, and can have a minimum
// spend, a usage limit and an expiry date. Codes are not case-sensitive.

import { HttpError } from "./auth";

export const COUPON_TYPES = {
  percent: "Percentage discount",
  fixed: "Fixed cart discount",
};

const inr = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export function cleanCode(code) {
  return typeof code === "string" ? code.trim().toLowerCase().slice(0, 40) : "";
}

// Today's date in India, as YYYY-MM-DD
export function todayInIndia() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function discountFor(coupon, subtotal) {
  const off = coupon.type === "percent" ? Math.round((subtotal * coupon.amount) / 100) : coupon.amount;
  return Math.max(0, Math.min(off, subtotal));
}

// Throws an HttpError with WooCommerce's wording when the coupon cannot be
// used on this order; otherwise returns the discount in rupees.
export function checkCoupon(coupon, code, subtotal) {
  if (!coupon || !coupon.active) {
    throw new HttpError(400, `Coupon "${code}" cannot be applied because it does not exist.`);
  }
  if (coupon.expiresOn && coupon.expiresOn < todayInIndia()) {
    throw new HttpError(400, "This coupon has expired.");
  }
  if (coupon.usageLimit != null && coupon.usedCount >= coupon.usageLimit) {
    throw new HttpError(400, `Usage limit for coupon "${code}" has been reached.`);
  }
  if (coupon.minSpend && subtotal < coupon.minSpend) {
    throw new HttpError(400, `The minimum spend for this coupon is ${inr(coupon.minSpend)}.`);
  }
  return discountFor(coupon, subtotal);
}

export const COUPON_LIMITS = { amount: 100000, minSpend: 1000000, usageLimit: 100000 };

// Checks the admin's "Add coupon" form. Returns { coupon, errors }.
export function validateNewCoupon(input) {
  const errors = {};
  const code = cleanCode(input?.code);
  const type = input?.type;
  const amount = Number(input?.amount);
  const num = (v) => (v === "" || v == null ? null : Number(v));
  const minSpend = num(input?.minSpend);
  const usageLimit = num(input?.usageLimit);
  const expiresOn = typeof input?.expiresOn === "string" && input.expiresOn ? input.expiresOn : null;

  if (!/^[a-z0-9_-]{3,30}$/.test(code)) errors.code = "Use 3–30 letters, numbers, - or _ (no spaces).";
  if (!COUPON_TYPES[type]) errors.type = "Choose a discount type.";
  if (!Number.isInteger(amount) || amount < 1) errors.amount = "Enter a whole number of at least 1.";
  else if (type === "percent" && amount > 100) errors.amount = "A percentage cannot be more than 100.";
  else if (type === "fixed" && amount > COUPON_LIMITS.amount) errors.amount = "A fixed discount can be at most ₹1,00,000.";
  if (minSpend !== null && (!Number.isInteger(minSpend) || minSpend < 0 || minSpend > COUPON_LIMITS.minSpend)) {
    errors.minSpend = "Enter a whole number of rupees, up to ₹10,00,000.";
  }
  if (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1 || usageLimit > COUPON_LIMITS.usageLimit)) {
    errors.usageLimit = "Enter a whole number from 1 to 1,00,000.";
  }
  if (expiresOn !== null) {
    // a real calendar date (not 31 February), from today on
    const real = /^\d{4}-\d{2}-\d{2}$/.test(expiresOn) && !Number.isNaN(Date.parse(`${expiresOn}T00:00:00Z`)) &&
      new Date(`${expiresOn}T00:00:00Z`).toISOString().slice(0, 10) === expiresOn;
    if (!real) errors.expiresOn = "Choose a date from the calendar.";
    else if (expiresOn < todayInIndia()) errors.expiresOn = "Choose today or a later date.";
  }

  return { coupon: { code, type, amount, minSpend: minSpend || null, usageLimit, expiresOn }, errors };
}

// Short description for lists and emails, e.g. "10% off" or "₹100 off"
export function couponLabel(coupon) {
  return coupon.type === "percent" ? `${coupon.amount}% off` : `${inr(coupon.amount)} off`;
}
