import { json, route } from "../../../../lib/server/api";
import { endAdminSession, readJson } from "../../../../lib/server/auth";

export const runtime = "nodejs";

export const POST = route(async (request) => {
  await readJson(request);
  await endAdminSession();
  return json({ ok: true });
});
