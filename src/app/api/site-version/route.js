import { getPublicSite } from "../../../lib/server/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Open shop pages ask this every 30 seconds; when the answer differs from the
// version they were drawn with, they fetch the new cakes and settings. It is
// read from the shared cache, so asking costs no database query.
export async function GET() {
  const { version } = await getPublicSite();
  return Response.json({ version }, { headers: { "Cache-Control": "no-store" } });
}
