import { json, route } from "../../../../lib/server/api";
import { getSessionUser, publicUser } from "../../../../lib/server/auth";
import { StoreUnavailableError } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  try {
    return json({ user: publicUser(await getSessionUser()) });
  } catch (err) {
    if (err instanceof StoreUnavailableError) return json({ user: null });
    throw err;
  }
});
