import { json, route } from "../../../../lib/server/api";
import { HttpError, getSessionUser } from "../../../../lib/server/auth";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const user = await getSessionUser();
  if (!user) throw new HttpError(401, "Please log in.");
  const orders = await store.listOrdersByUser(user.id);
  return json({
    orders: orders.map((o) => ({
      id: o.id,
      key: o.key,
      number: o.number,
      createdAt: o.createdAt,
      status: o.status,
      paymentMethod: o.paymentMethod,
      total: o.total,
      itemCount: o.items.reduce((s, i) => s + i.qty, 0),
    })),
  });
});
