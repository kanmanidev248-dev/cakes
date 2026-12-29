import { json, route } from "../../../../lib/server/api";
import { HttpError, isAdmin, readJson } from "../../../../lib/server/auth";
import { readSiteData, refreshSite, validateSettings } from "../../../../lib/server/site";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const { settings } = await readSiteData();
  return json({ settings });
});

// Save the Site settings form
export const POST = route(async (request) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const { settings, errors } = validateSettings(await readJson(request));
  if (Object.keys(errors).length) return json({ error: "Please check the highlighted fields.", fields: errors }, 400);
  await store.saveSetting("site", settings);
  refreshSite();
  return json({ settings });
});
