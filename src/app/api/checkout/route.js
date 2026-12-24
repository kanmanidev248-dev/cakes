import { json, route } from "../../../lib/server/api";
import { HttpError, getSessionUser, rateLimited, readJson } from "../../../lib/server/auth";
import { siteUrl } from "../../../lib/server/mail";
import {
  newOrderKey,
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

  const { items, subtotal, total } = priceCart(body.items);
  const user = await getSessionUser();

  let order = await store.createOrder({
    key: newOrderKey(),
    userId: user?.id ?? null,
    status: method === "cod" ? "processing" : "pending-payment",
    paymentMethod: method,
    paymentStatus: method === "cod" ? "cod" : "pending",
    customer,
    items,
    subtotal,
    total,
    branch: validBranch(body.branch),
    notes: typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : null,
  });

  const orderUrl = `${siteUrl(request)}/checkout/order-received/${order.id}?key=${order.key}`;

  if (method === "cod") {
    await sendOrderEmails(order, orderUrl);
    return json({ orderId: order.id, key: order.key, number: order.number });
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
    throw new HttpError(502, "Online payment could not be started. Please try again or choose Cash on delivery.");
  }
});
