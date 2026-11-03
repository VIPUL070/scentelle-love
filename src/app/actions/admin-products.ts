"use server";

import { revalidatePath } from "next/cache";

import { ActionError, handleActionError, ok, type ActionResult } from "@/lib/action-result";
import { assertAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { productSchema, type ProductFormInput } from "@/lib/validations/product";

function revalidateStorefront(slug: string) {
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath(`/shop/${slug}`);
  revalidatePath("/admin/products");
}

/** Create a product with its variants. Returns the new product's id so the form can move to its edit page. */
export async function createProduct(input: ProductFormInput): Promise<ActionResult<{ id: string }>> {
  try {
    await assertAdmin();
    const { variants, ...product } = productSchema.parse(input);

    const created = await db.product.create({
      data: {
        ...product,
        variants: {
          create: variants.map(({ id: _id, ...variant }) => variant),
        },
      },
      select: { id: true, slug: true },
    });

    revalidateStorefront(created.slug);
    return ok({ id: created.id });
  } catch (error) {
    return handleActionError(error, "createProduct");
  }
}

/**
 * Update a product and reconcile its variants: ones with an id are updated, new ones are created, and
 * ones left out are deleted: unless customers have already ordered them, in which case the order history
 * must stay intact and the admin is told to set the stock to 0 instead.
 */
export async function updateProduct(id: string, input: ProductFormInput): Promise<ActionResult> {
  try {
    await assertAdmin();
    const { variants, ...product } = productSchema.parse(input);

    const slug = await db.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({
        where: { id },
        select: { slug: true, variants: { select: { id: true, title: true, _count: { select: { orderItems: true } } } } },
      });
      if (!existing) throw new ActionError("That product no longer exists.");

      const existingIds = new Set(existing.variants.map((variant) => variant.id));
      const keptIds = new Set(variants.flatMap((variant) => (variant.id ? [variant.id] : [])));

      for (const id of keptIds) {
        if (!existingIds.has(id)) throw new ActionError("A variant doesn't belong to this product. Reload the page and try again.");
      }

      const removed = existing.variants.filter((variant) => !keptIds.has(variant.id));
      const blocked = removed.find((variant) => variant._count.orderItems > 0);
      if (blocked) {
        throw new ActionError(`“${blocked.title}” has been ordered, so it can't be deleted. Set its stock to 0 instead.`);
      }
      if (removed.length > 0) {
        await tx.productVariant.deleteMany({ where: { id: { in: removed.map((variant) => variant.id) } } });
      }

      // `shortDesc` is undefined when the box was emptied: write null so the old text is cleared.
      await tx.product.update({ where: { id }, data: { ...product, shortDesc: product.shortDesc ?? null } });

      for (const { id: variantId, ...data } of variants) {
        if (variantId) {
          await tx.productVariant.update({ where: { id: variantId }, data });
        } else {
          await tx.productVariant.create({ data: { ...data, productId: id } });
        }
      }
      return existing.slug;
    });

    revalidateStorefront(product.slug);
    if (slug !== product.slug) revalidatePath(`/shop/${slug}`);
    return ok();
  } catch (error) {
    return handleActionError(error, "updateProduct");
  }
}

/** Archiving hides a product from the shop without losing it or its order history. */
export async function setProductArchived(id: string, archived: boolean): Promise<ActionResult> {
  try {
    await assertAdmin();
    const product = await db.product.update({ where: { id }, data: { isArchived: archived }, select: { slug: true } });
    revalidateStorefront(product.slug);
    return ok();
  } catch (error) {
    return handleActionError(error, "setProductArchived");
  }
}

/** Permanent delete: only for products that were never ordered. Anything else should be archived. */
export async function deleteProduct(id: string): Promise<ActionResult> {
  try {
    await assertAdmin();
    const ordered = await db.orderItem.count({ where: { variant: { productId: id } } });
    if (ordered > 0) throw new ActionError("This product has been ordered, so it can't be deleted. Archive it instead.");

    const product = await db.product.delete({ where: { id }, select: { slug: true } });
    revalidateStorefront(product.slug);
    return ok();
  } catch (error) {
    return handleActionError(error, "deleteProduct");
  }
}
