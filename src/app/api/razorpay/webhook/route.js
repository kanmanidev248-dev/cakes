import { json, route } from "../../../../lib/server/api";
import { siteUrl } from "../../../../lib/server/mail";
import { sendOrderEmails } from "../../../../lib/server/orders";
import { webhookSignatureValid } from "../../../../lib/server/razorpay";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";

// Razorpay calls this directly (set it up in Razorpay Dashboard > Webhooks,
// events "payment.captured" and "order.paid"). It marks the order paid even if
// the customer closed the browser before the checkout page could.
export const POST = route(async (request) => {
  const raw = await request.text();
  if (!webhookSignatureValid(raw, request.headers.get("x-razorpay-signature"))) {
    return json({ error: "invalid signature" }, 400);
  }
  const event = JSON.parse(raw);
  const payment = event?.payload?.payment?.entity;
  const rzpOrderId = payment?.order_id || event?.payload?.order?.entity?.id;

  if ((event.event === "payment.captured" || event.event === "order.paid") && rzpOrderId) {
    const order = await store.findOrderByRazorpayId(rzpOrderId);
    if (order && payment?.amount === order.total * 100) {
      const paid = await store.markOrderPaid(order.id, String(payment.id));
      if (paid) {
        await sendOrderEmails(paid, `${siteUrl(request)}/checkout/order-received/${paid.id}?key=${paid.key}`);
      }
    }
  }
  return json({ ok: true });
});
