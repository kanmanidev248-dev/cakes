import { json, route } from "../../../../../lib/server/api";
import { HttpError, isAdmin, readJson } from "../../../../../lib/server/auth";
import { validateProduct } from "../../../../../lib/catalog";
import { PRODUCTS } from "../../../../../lib/data";
import { readSiteData, refreshSite } from "../../../../../lib/server/site";
import { store } from "../../../../../lib/server/store";

export const runtime = "nodejs";

const EDITABLE = [
  "name", "description", "category", "categoryLabel", "flavor", "variantType",
  "exactPrices", "minPrice", "maxPrice", "isBestSeller", "isNew", "hidden", "image",
];
const pick = (p) => Object.fromEntries(EDITABLE.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]));

// One cake:
//   { hidden: true|false }  show or hide it in the shop
//   { reset: true }         put a built-in cake back as it was
//   { delete: true }        remove a cake that was added in the admin page
//   anything else           save the edit form
export const POST = route(async (request, { params }) => {
  if (!(await isAdmin())) throw new HttpError(401, "Please log in.");
  const { id } = await params;
  const body = await readJson(request);
  const { products } = await readSiteData();
  const current = products.find((p) => p.id === id);
  if (!current) throw new HttpError(404, "Cake not found.");
  const builtIn = PRODUCTS.some((p) => p.id === id);
  const keep = current.custom ? { addedAt: current.addedAt } : {};

  if (body.reset === true) {
    if (!builtIn) throw new HttpError(400, "Only cakes from the original menu can be reset.");
    await store.deleteProductRow(id);
  } else if (body.delete === true) {
    if (builtIn) throw new HttpError(400, "Cakes from the original menu cannot be deleted; hide them instead.");
    await store.deleteProductRow(id);
  } else if (typeof body.hidden === "boolean" && Object.keys(body).length === 1) {
    await store.saveProductRow(id, { ...pick(current), ...keep, hidden: body.hidden });
  } else {
    const others = products.filter((p) => p.id !== id).map((p) => p.name);
    const { product, errors } = validateProduct(body, others);
    if (Object.keys(errors).length) return json({ error: "Please check the highlighted fields.", fields: errors }, 400);
    await store.saveProductRow(id, { ...product, ...keep });
  }
  refreshSite();
  return json({ ok: true });
});
