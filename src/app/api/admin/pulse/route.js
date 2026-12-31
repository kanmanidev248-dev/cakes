import { json, route } from "../../../../lib/server/api";
import { HttpError, isAdmin } from "../../../../lib/server/auth";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A small, quick answer the admin page asks for every 20 seconds: how many
// orders are in each status (for the number beside "Orders" in the menu).
export const GET = route(async () => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  return json({ byStatus: await store.countOrdersByStatus() });
});
