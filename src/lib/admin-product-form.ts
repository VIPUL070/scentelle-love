import type { ScentFamilyValue } from "@/lib/scent";
import type { ProductFormInput } from "@/lib/validations/product";

/**
 * The product form edits friendlier values than the database stores: prices in rupees (not paise) and
 * notes as comma-separated text. These pure helpers convert both ways, and map validation errors back
 * onto the form's field names.
 */

export interface VariantFormValues {
  id?: string;
  title: string;
  sku: string;
  priceRupees: string;
  compareAtRupees: string;
  inventoryCount: string;
  images: string[];
}

export interface ProductFormValues {
  title: string;
  slug: string;
  description: string;
  shortDesc: string;
  categoryId: string;
  isFeatured: boolean;
  isArchived: boolean;
  scentFamilies: ScentFamilyValue[];
  burnTime: string;
  waxType: string;
  wickType: string;
  topNotes: string;
  heartNotes: string;
  baseNotes: string;
  variants: VariantFormValues[];
}

/** "1499", "1,499.50" → paise. Empty → null. Anything unreadable → NaN (the schema then rejects it). */
export function rupeesToPaise(text: string): number | null {
  const cleaned = text.replace(/[,\s₹]/g, "");
  if (cleaned === "") return null;
  const rupees = Number(cleaned);
  return Number.isFinite(rupees) ? Math.round(rupees * 100) : Number.NaN;
}

export function paiseToRupees(paise: number | null | undefined): string {
  return paise === null || paise === undefined ? "" : String(paise / 100);
}

export function splitNotes(text: string): string[] {
  return text
    .split(/[,\n]/)
    .map((note) => note.trim())
    .filter((note) => note.length > 0);
}

function wholeNumber(text: string): number {
  const cleaned = text.trim();
  return cleaned === "" ? Number.NaN : Number(cleaned);
}

export function toProductPayload(values: ProductFormValues): ProductFormInput {
  return {
    title: values.title,
    slug: values.slug,
    description: values.description,
    shortDesc: values.shortDesc,
    categoryId: values.categoryId,
    isFeatured: values.isFeatured,
    isArchived: values.isArchived,
    scentFamilies: values.scentFamilies,
    burnTime: values.burnTime,
    waxType: values.waxType,
    wickType: values.wickType,
    topNotes: splitNotes(values.topNotes),
    heartNotes: splitNotes(values.heartNotes),
    baseNotes: splitNotes(values.baseNotes),
    variants: values.variants.map((variant) => ({
      id: variant.id,
      title: variant.title,
      sku: variant.sku,
      priceInCents: rupeesToPaise(variant.priceRupees) ?? Number.NaN,
      compareAtPrice: rupeesToPaise(variant.compareAtRupees),
      inventoryCount: wholeNumber(variant.inventoryCount),
      images: variant.images,
    })),
  };
}

export const EMPTY_VARIANT: VariantFormValues = {
  title: "",
  sku: "",
  priceRupees: "",
  compareAtRupees: "",
  inventoryCount: "0",
  images: [],
};

export const EMPTY_PRODUCT: ProductFormValues = {
  title: "",
  slug: "",
  description: "",
  shortDesc: "",
  categoryId: "",
  isFeatured: false,
  isArchived: false,
  scentFamilies: [],
  burnTime: "",
  waxType: "",
  wickType: "",
  topNotes: "",
  heartNotes: "",
  baseNotes: "",
  variants: [EMPTY_VARIANT],
};

interface ProductRow {
  title: string;
  slug: string;
  description: string;
  shortDesc: string | null;
  categoryId: string;
  isFeatured: boolean;
  isArchived: boolean;
  scentFamilies: readonly ScentFamilyValue[];
  burnTime: string;
  waxType: string;
  wickType: string;
  topNotes: readonly string[];
  heartNotes: readonly string[];
  baseNotes: readonly string[];
  variants: readonly {
    id: string;
    title: string;
    sku: string;
    priceInCents: number;
    compareAtPrice: number | null;
    inventoryCount: number;
    images: readonly string[];
  }[];
}

export function fromProduct(product: ProductRow): ProductFormValues {
  return {
    title: product.title,
    slug: product.slug,
    description: product.description,
    shortDesc: product.shortDesc ?? "",
    categoryId: product.categoryId,
    isFeatured: product.isFeatured,
    isArchived: product.isArchived,
    scentFamilies: [...product.scentFamilies],
    burnTime: product.burnTime,
    waxType: product.waxType,
    wickType: product.wickType,
    topNotes: product.topNotes.join(", "),
    heartNotes: product.heartNotes.join(", "),
    baseNotes: product.baseNotes.join(", "),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      title: variant.title,
      sku: variant.sku,
      priceRupees: paiseToRupees(variant.priceInCents),
      compareAtRupees: paiseToRupees(variant.compareAtPrice),
      inventoryCount: String(variant.inventoryCount),
      images: [...variant.images],
    })),
  };
}

const FIELD_RENAMES: Record<string, string> = {
  priceInCents: "priceRupees",
  compareAtPrice: "compareAtRupees",
  topNotes: "topNotes",
};

/** Schema issue path (["variants", 0, "priceInCents"]) → form field name ("variants.0.priceRupees"). */
export function issuePathToField(path: readonly (string | number)[]): string {
  // Note lists are one text box: an error on note #3 belongs to the whole box.
  if (path[0] === "topNotes" || path[0] === "heartNotes" || path[0] === "baseNotes") return String(path[0]);
  return path.map((part, index) => (index === path.length - 1 && typeof part === "string" ? (FIELD_RENAMES[part] ?? part) : part)).join(".");
}
