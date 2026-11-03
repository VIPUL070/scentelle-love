import { z } from "zod";

import { SCENT_FAMILIES } from "@/lib/scent";
import { dedupeCaseInsensitive, optionalText, slugSchema } from "@/lib/validations/common";

const MAX_PRICE_IN_CENTS = 100_000_00; // ₹1,00,000: a sanity cap against typos (extra zeros)

/** One fragrance note chip, e.g. "Smoked Vanilla". */
const noteTag = z.string().trim().min(1, "Notes can't be blank.").max(40, "Keep each note under 40 characters.");

const noteList = z
  .array(noteTag)
  .max(8, "Up to 8 notes per layer.")
  .transform(dedupeCaseInsensitive);

export const variantSchema = z
  .object({
    /** Present when editing an existing variant; absent for new ones. */
    id: z.string().optional(),
    title: z.string().trim().min(1, "Give the variant a name, e.g. “250g / Amber Glass Jar”.").max(80),
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9_-]{1,39}$/, "SKU: 2–40 characters: letters, numbers, - or _."),
    priceInCents: z
      .number({ invalid_type_error: "Enter a price." })
      .int("Price must be a whole number of paise.")
      .min(1, "Price must be greater than zero.")
      .max(MAX_PRICE_IN_CENTS, "That price looks too high: check for extra zeros."),
    compareAtPrice: z
      .number()
      .int()
      .positive("Compare-at price must be greater than zero.")
      .max(MAX_PRICE_IN_CENTS)
      .nullish()
      .transform((value) => value ?? null),
    inventoryCount: z
      .number({ invalid_type_error: "Enter the stock count." })
      .int("Stock must be a whole number.")
      .min(0, "Stock can't be negative.")
      .max(100_000),
    images: z
      .array(
        z
          .string()
          .refine((value) => /^https?:\/\//.test(value) || value.startsWith("/"), "Image must be a valid URL."),
      )
      .min(1, "Add at least one image.")
      .max(8, "Up to 8 images per variant."),
  })
  .refine((variant) => variant.compareAtPrice === null || variant.compareAtPrice > variant.priceInCents, {
    message: "Compare-at price must be higher than the selling price.",
    path: ["compareAtPrice"],
  });

export const productSchema = z
  .object({
    title: z.string().trim().min(2, "Title is required.").max(120),
    slug: slugSchema,
    description: z.string().trim().min(20, "Write at least a couple of sentences.").max(5000),
    shortDesc: optionalText(200),
    categoryId: z.string().min(1, "Choose a category."),
    isFeatured: z.boolean(),
    isArchived: z.boolean(),

    // Candle sensory specs
    scentFamilies: z.array(z.enum(SCENT_FAMILIES)).max(SCENT_FAMILIES.length),
    burnTime: z.string().trim().min(1, "Burn time is required, e.g. “45–50 hours”.").max(60),
    waxType: z.string().trim().min(1, "Wax type is required, e.g. “100% natural soy wax”.").max(80),
    wickType: z.string().trim().min(1, "Wick type is required, e.g. “Crackling wood wick”.").max(80),
    topNotes: noteList,
    heartNotes: noteList,
    baseNotes: noteList,

    variants: z.array(variantSchema).min(1, "Add at least one variant.").max(12, "Up to 12 variants."),
  })
  .superRefine((product, ctx) => {
    const skus = new Map<string, number>();
    const titles = new Map<string, number>();

    product.variants.forEach((variant, index) => {
      if (skus.has(variant.sku)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "SKUs must be unique.",
          path: ["variants", index, "sku"],
        });
      }
      skus.set(variant.sku, index);

      const titleKey = variant.title.toLowerCase();
      if (titles.has(titleKey)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Variant names must be unique.",
          path: ["variants", index, "title"],
        });
      }
      titles.set(titleKey, index);
    });
  });

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required.").max(60),
  slug: slugSchema,
  description: optionalText(300),
  imageUrl: z
    .string()
    .trim()
    .url("Image must be a valid URL.")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type VariantInput = z.infer<typeof variantSchema>;
export type VariantFormInput = z.input<typeof variantSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type ProductFormInput = z.input<typeof productSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type CategoryFormInput = z.input<typeof categorySchema>;
