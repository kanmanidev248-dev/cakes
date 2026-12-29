// The shop's live menu and settings: the built-in ones from src/lib/data.js,
// with whatever was changed in the admin page (saved in the database) on top.
//
// The result is cached and shared by every page; saving in the admin page
// clears the cache (refreshSite), so changes show on the site straight away.
// If the database cannot be reached, the built-in menu and settings are used,
// so the shop never goes down because of it.

import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { BRAND, BRANCHES, POLICIES, PRODUCTS } from "../data";
import { slugify } from "../catalog";
import { isEmail } from "./auth";
import { StoreUnavailableError, store } from "./store";

const SITE_TAG = "site-data";

export const DEFAULT_SETTINGS = {
  announcement:
    "Welcome to CallforCake. Kindly note, currently we only delivery to Coimbatore location!. Thank you for your love and support.",
  email: BRAND.email,
  phones: BRAND.phones.map((p) => p.display),
  address: BRAND.governingAddress,
  facebookUrl: BRAND.social.find((s) => s.name === "Facebook")?.url || "",
  instagramUrl: BRAND.social.find((s) => s.name === "Instagram")?.url || "",
  deliveryNote: POLICIES.shipping.points[0],
  branches: BRANCHES.map(({ id, name, tag, address, phone, mapUrl, pincode }) => ({ id, name, tag, address, phone, mapUrl, pincode })),
};

export const telHref = (phone) => `tel:${String(phone).replace(/[^\d+]/g, "")}`;

function mergeProducts(rows) {
  const saved = new Map(rows.map((r) => [r.id, r]));
  const builtIn = PRODUCTS.map((p) =>
    saved.has(p.id) ? { ...p, ...saved.get(p.id).data, id: p.id, edited: true } : p
  );
  const added = rows
    .filter((r) => !PRODUCTS.some((p) => p.id === r.id))
    .map((r) => ({ ...r.data, id: r.id, custom: true }))
    .sort((a, b) => String(b.addedAt || "").localeCompare(String(a.addedAt || "")));
  return [...added, ...builtIn]; // newest added cakes first
}

function brandFrom(s) {
  return {
    ...BRAND,
    email: s.email,
    phones: s.phones.filter(Boolean).map((display) => ({ display, href: telHref(display) })),
    governingAddress: s.address,
    announcement: s.announcement,
    social: [
      { name: "Facebook", url: s.facebookUrl },
      { name: "Instagram", url: s.instagramUrl },
    ],
  };
}

async function loadSiteData() {
  let rows = [];
  let saved = null;
  try {
    [rows, saved] = await Promise.all([store.listProductRows(), store.getSetting("site")]);
  } catch (err) {
    if (!(err instanceof StoreUnavailableError)) {
      console.error("[site] could not load saved cakes and settings; using the built-in ones", err);
    }
  }
  const settings = { ...DEFAULT_SETTINGS, ...(saved || {}) };
  return {
    products: mergeProducts(rows),
    settings,
    brand: brandFrom(settings),
    branches: settings.branches.map((b) => ({ ...b, tel: telHref(b.phone) })),
  };
}

// Every cake (hidden ones too), the settings, and the brand/branches built from them
export const getSiteData = unstable_cache(loadSiteData, ["cfc-site-data-v1"], {
  tags: [SITE_TAG],
  revalidate: 300,
});

const PUBLIC_FIELDS = [
  "id", "name", "category", "categoryLabel", "flavor", "minPrice", "maxPrice", "variantType",
  "exactPrices", "isNew", "isBestSeller", "description", "image", "addedAt",
];

// The same, read straight from the database without the cache. The admin
// routes use this: they must see their own changes at once, and a cached read
// made just before a save could otherwise be stored after the save cleared
// the cache, bringing back the old cakes for up to 5 minutes.
export const readSiteData = loadSiteData;

// What the browser needs: visible cakes only, and no admin-only fields
export async function getPublicSite() {
  const data = await getSiteData();
  return {
    products: data.products
      .filter((p) => !p.hidden)
      .map((p) => Object.fromEntries(PUBLIC_FIELDS.filter((k) => p[k] !== undefined).map((k) => [k, p[k]]))),
    brand: data.brand,
    branches: data.branches,
    deliveryNote: data.settings.deliveryNote,
  };
}

// Call after saving a cake or the settings, so every page shows the change
export function refreshSite() {
  revalidateTag(SITE_TAG);
  revalidatePath("/", "layout");
}

const PHONE = /^\+?[\d][\d\s-]{5,18}$/;
const PIN = /^\d{6}$/;
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const httpsUrl = (v) => {
  const s = str(v, 300);
  if (!s) return "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
};

// Checks the Site settings form. Returns { settings, errors }; error keys
// match the form fields, e.g. "phone1" or "branches.2.pincode".
export function validateSettings(input) {
  const errors = {};
  const settings = {
    announcement: str(input?.announcement, 300),
    email: str(input?.email, 120).toLowerCase(),
    phones: [str(input?.phones?.[0], 20), str(input?.phones?.[1], 20)].filter(Boolean),
    address: str(input?.address, 300),
    facebookUrl: httpsUrl(input?.facebookUrl),
    instagramUrl: httpsUrl(input?.instagramUrl),
    deliveryNote: str(input?.deliveryNote, 300),
    branches: [],
  };
  if (settings.announcement.length < 5) errors.announcement = "Enter the message for the top bar.";
  if (!isEmail(settings.email)) errors.email = "Enter a valid email address.";
  if (!PHONE.test(str(input?.phones?.[0], 20))) errors.phone1 = "Enter a phone number.";
  if (str(input?.phones?.[1], 20) && !PHONE.test(str(input?.phones?.[1], 20))) errors.phone2 = "Enter a valid phone number, or leave it empty.";
  if (!settings.address) errors.address = "Enter the address.";
  if (settings.facebookUrl === null) errors.facebookUrl = "Enter a link starting with https://, or leave it empty.";
  if (settings.instagramUrl === null) errors.instagramUrl = "Enter a link starting with https://, or leave it empty.";
  if (!settings.deliveryNote) errors.deliveryNote = "Enter the delivery note.";

  const list = Array.isArray(input?.branches) ? input.branches.slice(0, 20) : [];
  if (list.length === 0) errors.branches = "Add at least one outlet.";
  const ids = new Set();
  list.forEach((b, i) => {
    const branch = {
      name: str(b?.name, 60),
      tag: str(b?.tag, 60),
      address: str(b?.address, 300),
      phone: str(b?.phone, 20),
      mapUrl: httpsUrl(b?.mapUrl),
      pincode: str(b?.pincode, 6),
    };
    let id = slugify(branch.name) || `outlet-${i + 1}`;
    while (ids.has(id)) id += "-2";
    ids.add(id);
    if (branch.name.length < 2) errors[`branches.${i}.name`] = "Enter the outlet name.";
    if (!branch.address) errors[`branches.${i}.address`] = "Enter the address.";
    if (!PHONE.test(branch.phone)) errors[`branches.${i}.phone`] = "Enter a phone number.";
    if (branch.mapUrl === null) errors[`branches.${i}.mapUrl`] = "Enter a link starting with https://, or leave it empty.";
    if (!PIN.test(branch.pincode)) errors[`branches.${i}.pincode`] = "Enter a 6-digit PIN code.";
    settings.branches.push({ id, ...branch, mapUrl: branch.mapUrl || "" });
  });
  return { settings, errors };
}
