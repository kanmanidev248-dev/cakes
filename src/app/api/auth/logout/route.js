import { json, route } from "../../../../lib/server/api";
import { endSession, readJson } from "../../../../lib/server/auth";

export const runtime = "nodejs";

export const POST = route(async (request) => {
  await readJson(request);
  await endSession();
  return json({ ok: true });
});
