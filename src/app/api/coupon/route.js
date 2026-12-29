import { json, route } from "../../../lib/server/api";
import { HttpError, rateLimited, readJson } from "../../../lib/server/auth";
import { checkCoupon, cleanCode } from "../../../lib/server/coupons";
import { priceCart } from "../../../lib/server/orders";
import { store } from "../../../lib/server/store";

export const runtime = "nodejs";

// "Add a coupon" on the checkout: checks a code against the cart and returns
// the discount. Nothing is used up here; that happens when the order is placed.
export const POST = route(async (request) => {
  if (rateLimited(request, "coupon", 30, 10 * 60)) {
    throw new HttpError(429, "Too many attempts. Please wait a few minutes and try again.");
  }
  const body = await readJson(request);
  const code = cleanCode(body.code);
  if (!code) throw new HttpError(400, "Please enter a coupon code.");
  const { subtotal } = await priceCart(body.items);
  const coupon = await store.findCouponByCode(code);
  const discount = checkCoupon(coupon, code, subtotal);
  return json({ code: coupon.code, discount, subtotal, total: subtotal - discount });
});
