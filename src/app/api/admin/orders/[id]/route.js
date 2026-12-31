import { json, route } from "../../../../../lib/server/api";
import { HttpError, isAdmin, readJson } from "../../../../../lib/server/auth";
import { mailConfigured, siteUrl } from "../../../../../lib/server/mail";
import { ORDER_STATUSES, sendStatusEmail } from "../../../../../lib/server/orders";
import { store } from "../../../../../lib/server/store";

export const runtime = "nodejs";

// Change an order's status (Being prepared / Out for delivery / Delivered / Cancelled ...)
export const POST = route(async (request, { params }) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const { id } = await params;
  const body = await readJson(request);
  if (!ORDER_STATUSES.includes(body.status)) throw new HttpError(400, "Unknown status.");
  const order = await store.getOrder(Number(id));
  if (!order) throw new HttpError(404, "Order not found.");
  const { key, ...updated } = await store.updateOrder(order.id, { status: body.status });
  // As in WooCommerce, a cancelled order gives its coupon use back
  if (order.couponCode && order.status !== body.status) {
    if (body.status === "cancelled") await store.releaseCoupon(order.couponCode);
    else if (order.status === "cancelled") await store.claimCoupon(order.couponCode, { ignoreLimit: true });
  }
  // The customer gets an email whenever the status really changes.
  // emailed: "sent" | "not-set-up" (no SMTP_HOST or RESEND_API_KEY) | "failed" | null (no change)
  let emailed = null;
  if (order.status !== body.status) {
    try {
      const sent = await sendStatusEmail(updated, `${siteUrl(request)}/checkout/order-received/${order.id}?key=${key}`);
      emailed = sent ? "sent" : mailConfigured() ? "failed" : "not-set-up";
    } catch (err) {
      console.error("[mail] status email failed", err);
      emailed = "failed";
    }
  }
  return json({ order: updated, emailed });
});
