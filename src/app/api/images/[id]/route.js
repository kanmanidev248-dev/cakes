import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

// Cake photos uploaded in the admin page. A photo never changes once
// uploaded (a new one gets a new number), so browsers may keep it for a year.
export async function GET(request, { params }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) return new Response("Not found", { status: 404 });
  let image = null;
  try {
    image = await store.getImage(id);
  } catch (err) {
    console.error("[images]", err);
    return new Response("Unavailable", { status: 503 });
  }
  if (!image || !ALLOWED.has(image.mime)) return new Response("Not found", { status: 404 });
  return new Response(image.data, {
    headers: {
      "Content-Type": image.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
