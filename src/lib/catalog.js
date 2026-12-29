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

// Returns { product, errors }. product holds only the fields the shop uses.
export function validateProduct(input) {
  const errors = {};
  const name = str(input?.name, 80);
  const description = str(input?.description, 600);
  const category = CATEGORY_CHOICES.find(([v]) => v === input?.category);
  const flavor = FLAVOUR_CHOICES.find(([v]) => v === input?.flavor);
  const variantType = OPTION_CHOICES.find(([v]) => v === input?.variantType)?.[0];
  const image = str(input?.image, 200);

  if (name.length < 2) errors.name = "Enter the cake's name.";
  if (!description) errors.description = "Add a short description.";
  if (!category) errors.category = "Choose a category.";
  if (!flavor) errors.flavor = "Choose a flavour.";
  if (!variantType) errors.variantType = "Choose the options.";
  if (!IMAGE_PATH.test(image)) errors.image = "Add a photo.";

  const exactPrices = {};
  if (variantType) {
    for (const key of priceKeys(variantType)) {
      const n = Number(input?.prices?.[key]);
      if (!Number.isInteger(n) || n < 1 || n > 100000) {
        errors.prices = "Enter every price as a whole number of rupees.";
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
