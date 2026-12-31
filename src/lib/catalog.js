// Shared rules for cakes edited in the admin page: the choices offered and the
// checks a cake must pass before it is saved. Used by the admin form (browser)
// and the admin API (server), so both agree.

import { getVariantOptions } from "./data";

export const CATEGORY_CHOICES = [
  ["4-hrs", "4 Hrs Delivery"],
  ["christmas", "Christmas & New Year Cakes"],
];

export const FLAVOUR_CHOICES = [
  ["chocolate", "Chocolate"],
  ["forest", "Forest"],
  ["fusion", "Desi Fusion"],
  ["fruit", "Fruit"],
  ["classic", "Classic"],
  ["festive", "Festive"],
];

export const OPTION_CHOICES = [
  ["egg", "Egg / Eggless"],
  ["icing", "Without / With icing"],
  ["eggless-only", "Eggless only"],
];

// "Red Velvet Cake" -> "red-velvet-cake"
export function slugify(name) {
  return String(name || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

// The price boxes a cake needs: one per weight and option, e.g. "500 gm|Egg"
export function priceKeys(variantType) {
  const opts = getVariantOptions({ variantType });
  return opts.weights.flatMap((w) => opts.seconds.map((s) => `${w}|${s}`));
}

const IMAGE_PATH = /^\/(images\/[\w.-]+|api\/images\/\d+)$/;
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
// Text as typed (spaces at the ends removed), so a long entry is refused with
// a message instead of being cut short without a word
const text = (v) => (typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "");

// Limits shared by the admin form and the server. The shop's cake card shows
// about 3 lines of the description; the full text shows when a cake is opened.
export const NAME_MAX = 80;
export const DESCRIPTION_MIN = 10;
export const DESCRIPTION_MAX = 300;
export const PRICE_MAX = 100000;
// Longest text each Site settings box takes (form and server use the same numbers)
export const SETTINGS_LIMITS = {
  announcement: 300, email: 120, address: 300, url: 300, deliveryNote: 300,
  outletName: 60, outletTag: 60, outletAddress: 300, phone: 20,
};
export const sameName = (a, b) => text(a).toLowerCase() === text(b).toLowerCase();

// Returns { product, errors }. product holds only the fields the shop uses.
// otherNames: the names of the other cakes, so two cakes cannot share a name.
export function validateProduct(input, otherNames = []) {
  const errors = {};
  const name = text(input?.name);
  const description = text(input?.description);
  const category = CATEGORY_CHOICES.find(([v]) => v === input?.category);
  const flavor = FLAVOUR_CHOICES.find(([v]) => v === input?.flavor);
  const variantType = OPTION_CHOICES.find(([v]) => v === input?.variantType)?.[0];
  const image = str(input?.image, 200);

  if ((name.match(/[\p{L}\p{N}]/gu) || []).length < 2) errors.name = "Enter the cake's name (at least 2 letters or numbers).";
  else if (name.length > NAME_MAX) errors.name = `Keep the name to ${NAME_MAX} characters (it has ${name.length}).`;
  else if (otherNames.some((n) => sameName(n, name))) errors.name = `Another cake is already called "${name}". Choose a different name.`;
  if (description.length < DESCRIPTION_MIN) errors.description = `Add a short description (at least ${DESCRIPTION_MIN} characters).`;
  else if (description.length > DESCRIPTION_MAX) errors.description = `Keep the description to ${DESCRIPTION_MAX} characters (it has ${description.length}).`;
  if (!category) errors.category = "Choose a category.";
  if (!flavor) errors.flavor = "Choose a flavour.";
  if (!variantType) errors.variantType = "Choose the options.";
  if (!IMAGE_PATH.test(image)) errors.image = "Add a photo.";

  const exactPrices = {};
  if (variantType) {
    for (const key of priceKeys(variantType)) {
      const v = input?.prices?.[key];
      const n = v === "" || v == null ? NaN : Number(v);
      if (!Number.isInteger(n) || n < 1 || n > PRICE_MAX) {
        // one message for the group, and each wrong box is marked
        errors.prices = "Enter every price as a whole number of rupees, from ₹1 to ₹1,00,000.";
        errors[`prices.${key}`] = Number.isNaN(n) ? "Enter a price." : "Whole rupees, ₹1 to ₹1,00,000.";
      } else {
        exactPrices[key] = n;
      }
    }
  }
  const values = Object.values(exactPrices);

  return {
    errors,
    product: {
      name,
      description,
      category: category?.[0],
      categoryLabel: category?.[1],
      flavor: flavor?.[0],
      variantType,
      exactPrices,
      minPrice: values.length ? Math.min(...values) : 0,
      maxPrice: values.length ? Math.max(...values) : 0,
      isBestSeller: input?.isBestSeller === true,
      isNew: input?.isNew === true,
      hidden: input?.hidden === true,
      image,
    },
  };
}
