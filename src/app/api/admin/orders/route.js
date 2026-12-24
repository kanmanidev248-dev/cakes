import { json, route } from "../../../../lib/server/api";
import { HttpError, isAdmin } from "../../../../lib/server/auth";
import { ORDER_STATUSES } from "../../../../lib/server/orders";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async (request) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const status = new URL(request.url).searchParams.get("status");
  const orders = await store.listOrders({
    limit: 200,
    status: ORDER_STATUSES.includes(status) ? status : undefined,
  });
  return json({ orders: orders.map(({ key, ...o }) => o) });
});
