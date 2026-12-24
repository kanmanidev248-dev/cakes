import { json, route } from "../../../../lib/server/api";
import {
  HttpError,
  adminConfigured,
  adminPasswordMatches,
  rateLimited,
  readJson,
  startAdminSession,
} from "../../../../lib/server/auth";

export const runtime = "nodejs";

export const POST = route(async (request) => {
  if (!adminConfigured()) throw new HttpError(503, "The orders page is not set up yet (ADMIN_PASSWORD is missing).");
  if (rateLimited(request, "admin-login", 8, 15 * 60)) throw new HttpError(429, "Too many attempts. Please wait 15 minutes.");
  const body = await readJson(request);
  if (!adminPasswordMatches(body.password)) return json({ error: "Wrong password." }, 401);
  await startAdminSession();
  return json({ ok: true });
});
