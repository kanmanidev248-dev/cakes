import { json, route } from "../../../../lib/server/api";
import { HttpError, isAdmin, readJson } from "../../../../lib/server/auth";
import { slugify, validateProduct } from "../../../../lib/catalog";
import { readSiteData, refreshSite } from "../../../../lib/server/site";
import { store } from "../../../../lib/server/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Every cake, hidden ones included, for the admin page's Cakes tab
export const GET = route(async () => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const { products } = await readSiteData();
  return json({ products });
});

// Add a new cake
export const POST = route(async (request) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const { products } = await readSiteData();
  const { product, errors } = validateProduct(await readJson(request), products.map((p) => p.name));
  if (Object.keys(errors).length) return json({ error: "Please check the highlighted fields.", fields: errors }, 400);

  const base = slugify(product.name) || "cake";
  let id = base;
  for (let n = 2; products.some((p) => p.id === id); n++) id = `${base}-${n}`;

  await store.saveProductRow(id, { ...product, addedAt: new Date().toISOString() });
  refreshSite();
  return json({ product: { ...product, id, custom: true } });
});
