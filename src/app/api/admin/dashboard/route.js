import { json, route } from "../../../../lib/server/api";
import { HttpError, isAdmin } from "../../../../lib/server/auth";
import { todayInIndia } from "../../../../lib/server/coupons";
import { CONFIRMED_STATUSES } from "../../../../lib/server/orders";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Sales count confirmed orders only: being prepared, out for delivery or delivered (not cancelled,
// not waiting for an online payment). Days and months follow India time.
const confirmed = (o) => CONFIRMED_STATUSES.includes(o.status);
const sum = (list) => list.reduce((s, o) => s + o.total, 0);

export const GET = route(async () => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const today = todayInIndia();
  const dayStart = new Date(`${today}T00:00:00+05:30`).toISOString();
  const monthStart = new Date(`${today.slice(0, 7)}-01T00:00:00+05:30`).toISOString();

  const [monthOrders, byStatus, latest] = await Promise.all([
    store.listOrders({ since: monthStart, limit: 10000 }),
    store.countOrdersByStatus(),
    store.listOrders({ limit: 6 }),
  ]);
  const todayOrders = monthOrders.filter((o) => o.createdAt >= dayStart);

  // Best sellers this month, by number of cakes sold
  const cakes = new Map();
  for (const o of monthOrders.filter(confirmed)) {
    for (const i of o.items) {
      const c = cakes.get(i.productId) || { id: i.productId, name: i.name, image: i.image, qty: 0, revenue: 0 };
      c.qty += i.qty;
      c.revenue += i.lineTotal;
      cakes.set(i.productId, c);
    }
  }

  return json({
    today: { sales: sum(todayOrders.filter(confirmed)), orders: todayOrders.filter((o) => o.status !== "cancelled").length },
    month: { sales: sum(monthOrders.filter(confirmed)), orders: monthOrders.filter((o) => o.status !== "cancelled").length },
    byStatus,
    bestSellers: [...cakes.values()].sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, 5),
    latest: latest.map(({ key, ...o }) => o),
  });
});
