import { json, route } from "../../../../lib/server/api";
import { HttpError, isAdmin, readJson } from "../../../../lib/server/auth";
import { validateNewCoupon } from "../../../../lib/server/coupons";
import { isDuplicateError, store } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  return json({ coupons: await store.listCoupons() });
});

// Add a coupon
export const POST = route(async (request) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const body = await readJson(request);
  const { coupon, errors } = validateNewCoupon(body);
  if (Object.keys(errors).length) return json({ error: "Please check the highlighted fields.", fields: errors }, 400);
  try {
    return json({ coupon: await store.createCoupon(coupon) });
  } catch (err) {
    if (isDuplicateError(err)) {
      return json({ error: "A coupon with this code already exists.", fields: { code: "Already in use." } }, 409);
    }
    throw err;
  }
});
