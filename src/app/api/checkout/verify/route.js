import { json, route } from "../../../../lib/server/api";
import { HttpError, readJson } from "../../../../lib/server/auth";
import { siteUrl } from "../../../../lib/server/mail";
import { orderKeyMatches, sendOrderEmails } from "../../../../lib/server/orders";
import { paymentSignatureValid } from "../../../../lib/server/razorpay";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";

// Called by the checkout page after Razorpay reports a successful payment.
// The signature proves the payment really belongs to this order.
export const POST = route(async (request) => {
  const body = await readJson(request);
  const order = await store.getOrder(Number(body.orderId));
  if (!order || !orderKeyMatches(order, body.key)) throw new HttpError(404, "Order not found.");

  if (
    !order.razorpayOrderId ||
    body.razorpay_order_id !== order.razorpayOrderId ||
    !paymentSignatureValid(order.razorpayOrderId, body.razorpay_payment_id, body.razorpay_signature)
  ) {
    throw new HttpError(400, "We could not verify this payment. If money was taken, please call us with your order number.");
  }

  const paid = await store.markOrderPaid(order.id, String(body.razorpay_payment_id));
  if (paid) {
    await sendOrderEmails(paid, `${siteUrl(request)}/checkout/order-received/${paid.id}?key=${paid.key}`);
  }
  return json({ ok: true, orderId: order.id, key: order.key });
});
