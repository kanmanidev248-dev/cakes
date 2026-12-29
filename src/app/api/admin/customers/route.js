import { json, route } from "../../../../lib/server/api";
import { HttpError, isAdmin } from "../../../../lib/server/auth";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Everyone who registered or ordered (guests too, by email), with their
// number of orders, money spent on confirmed orders and last order date.
export const GET = route(async () => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const [users, stats] = await Promise.all([store.listUsers(), store.customerOrderStats()]);
  const byEmail = new Map();
  for (const s of stats) {
    const c = s.latest || {};
    byEmail.set(s.email, {
      email: s.email,
      name: `${c.firstName || ""} ${c.lastName || ""}`.trim(),
      phone: c.phone || "",
      registered: false,
      since: null,
      orders: s.orders,
      spent: s.spent,
      lastOrderAt: s.lastOrderAt,
    });
  }
  for (const u of users) {
    const c = byEmail.get(u.email) || { email: u.email, name: "", phone: "", orders: 0, spent: 0, lastOrderAt: null };
    byEmail.set(u.email, { ...c, name: u.name || c.name, phone: u.phone || c.phone, registered: true, since: u.createdAt });
  }
  const customers = [...byEmail.values()].sort((a, b) =>
    String(b.lastOrderAt || b.since || "").localeCompare(String(a.lastOrderAt || a.since || ""))
  );
  return json({ customers });
});
