import { json, route } from "../../../lib/server/api";
import { HttpError, getSessionUser, rateLimited, readJson } from "../../../lib/server/auth";
import { checkCoupon, cleanCode } from "../../../lib/server/coupons";
import { siteUrl } from "../../../lib/server/mail";
import {
  newOrderKey,
  orderKeyMatches,
  priceCart,
  sendOrderEmails,
  validBranch,
  validateCustomer,
} from "../../../lib/server/orders";
import { createRazorpayOrder, razorpayEnabled, razorpayKeyId } from "../../../lib/server/razorpay";
import { store } from "../../../lib/server/store";

export const runtime = "nodejs";

// Place an order. Cash on delivery: the order is confirmed straight away.
// Razorpay: the order waits as "pending payment" until the payment is verified.
export const POST = route(async (request) => {
  if (rateLimited(request, "checkout", 20, 15 * 60)) {
    throw new HttpError(429, "Too many attempts. Please wait a few minutes and try again.");
  }
  const body = await readJson(request);

  const { customer, errors } = validateCustomer(body.customer);
  if (Object.keys(errors).length) return json({ error: "Please check the highlighted fields.", fields: errors }, 400);
  if (body.acceptTerms !== true) {
    return json({ error: "Please accept the terms and conditions.", fields: { acceptTerms: "Required." } }, 400);
  }

  const method = body.paymentMethod;
  if (method !== "cod" && method !== "razorpay") throw new HttpError(400, "Please choose a payment method.");
  if (method === "razorpay" && !razorpayEnabled()) throw new HttpError(400, "Online payment is not available right now.");

  const { items, subtotal } = await priceCart(body.items);
  // The browser says what total it showed. If a price changed since then (the
  // admin edited a cake), stop: never charge an amount the customer did not see.
  if (body.expectedSubtotal !== undefined && Number(body.expectedSubtotal) !== subtotal) {
    return json(
      { error: "Some prices changed while you were ordering. Please check the new total and place the order again.", priceChanged: true, subtotal },
      409
    );
  }
  const user = await getSessionUser();

  // A Razorpay order the customer left unpaid to change their details is
  // cancelled, which also gives back its coupon use.
  const prev = body.replaceOrder;
  if (prev && Number.isInteger(prev.id)) {
    const old = await store.getOrder(prev.id);
    if (old && orderKeyMatches(old, prev.key) && old.status === "pending-payment" && old.paymentStatus !== "paid") {
      await store.updateOrder(old.id, { status: "cancelled" });
      if (old.couponCode) await store.releaseCoupon(old.couponCode);
    }
  }

  // Coupon: checked again here and one use counted, so the browser's figure
  // is never trusted.
  const code = cleanCode(body.couponCode);
  let discount = 0;
  if (code) {
    try {
      discount = checkCoupon(await store.findCouponByCode(code), code, subtotal);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message, fields: { couponCode: err.message } }, 400);
      throw err;
    }
    if (method === "razorpay" && subtotal - discount < 1) {
      throw new HttpError(400, "Nothing is left to pay online for this order. Please choose Cash on delivery.");
    }
    if (!(await store.claimCoupon(code))) {
      const msg = `Usage limit for coupon "${code}" has been reached.`;
      return json({ error: msg, fields: { couponCode: msg } }, 400);
    }
  }
  const total = subtotal - discount;

  let order;
  try {
    order = await store.createOrder({
      key: newOrderKey(),
      userId: user?.id ?? null,
      status: method === "cod" ? "processing" : "pending-payment",
      paymentMethod: method,
      paymentStatus: method === "cod" ? "cod" : "pending",
      customer,
      items,
      subtotal,
      total,
      branch: await validBranch(body.branch),
      notes: typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : null,
      couponCode: code || null,
      discount,
    });
  } catch (err) {
    if (code) await store.releaseCoupon(code);
    throw err;
  }

  const orderUrl = `${siteUrl(request)}/checkout/order-received/${order.id}?key=${order.key}`;

  if (method === "cod") {
    await sendOrderEmails(order, orderUrl);
    return json({ orderId: order.id, key: order.key, number: order.number, total });
  }

  try {
    const rp = await createRazorpayOrder({
      amountRupees: total,
      receipt: `order-${order.number}`,
      notes: { order_number: String(order.number) },
    });
    order = await store.updateOrder(order.id, { razorpayOrderId: rp.id });
    return json({
      orderId: order.id,
      key: order.key,
      number: order.number,
      total,
      razorpay: {
        keyId: razorpayKeyId(),
        orderId: rp.id,
        amount: rp.amount,
        currency: rp.currency,
        name: `${customer.firstName} ${customer.lastName}`,
        email: customer.email,
        contact: customer.phone,
      },
    });
  } catch (err) {
    console.error("[checkout] razorpay", err);
    await store.updateOrder(order.id, { status: "cancelled", paymentStatus: "failed" });
    if (code) await store.releaseCoupon(code);
    throw new HttpError(502, "Online payment could not be started. Please try again or choose Cash on delivery.");
  }
});
