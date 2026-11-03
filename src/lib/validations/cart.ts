import { z } from "zod";

import { siteConfig } from "@/lib/config";

/**
 * What the browser is allowed to tell the server about a cart: *only* which variant and how many.
 * Prices, titles and stock are always re-read from the database server-side, so a tampered
 * localStorage cart can never change what a customer is charged.
 */
export const cartLineSchema = z.object({
  variantId: z.string().min(1, "Missing product variant."),
  quantity: z
    .number({ invalid_type_error: "Quantity must be a number." })
    .int("Quantity must be a whole number.")
    .min(1, "Quantity must be at least 1.")
    .max(
      siteConfig.maxQuantityPerLine,
      `You can order up to ${siteConfig.maxQuantityPerLine} of each item.`,
    ),
});

export const cartLinesSchema = z
  .array(cartLineSchema)
  .min(1, "Your cart is empty.")
  .max(50, "Your cart has too many items.")
  .superRefine((lines, ctx) => {
    const seen = new Set<string>();
    lines.forEach((line, index) => {
      if (seen.has(line.variantId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "The same item appears twice in your cart.",
          path: [index, "variantId"],
        });
      }
      seen.add(line.variantId);
    });
  });

export type CartLineInput = z.infer<typeof cartLineSchema>;
