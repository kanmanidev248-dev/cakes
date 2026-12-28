import { json, route } from "../../../../../lib/server/api";
import { HttpError, isAdmin, readJson } from "../../../../../lib/server/auth";
import { store } from "../../../../../lib/server/store";

export const runtime = "nodejs";

// Turn a coupon on or off ({ active }), or delete it ({ delete: true })
export const POST = route(async (request, { params }) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const id = Number((await params).id);
  const body = await readJson(request);
  if (body.delete === true) {
    await store.deleteCoupon(id);
    return json({ ok: true });
  }
  if (typeof body.active !== "boolean") throw new HttpError(400, "Nothing to change.");
  const coupon = await store.setCouponActive(id, body.active);
  if (!coupon) throw new HttpError(404, "Coupon not found.");
  return json({ coupon });
});
