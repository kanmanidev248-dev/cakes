import { getPublicSite } from "../../../lib/server/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The shop's current cakes and settings (visible cakes only). An open shop
// page loads this when /api/site-version says something changed, and shows
// the new data straight away, without reloading.
export async function GET() {
  return Response.json(await getPublicSite(), { headers: { "Cache-Control": "no-store" } });
}
