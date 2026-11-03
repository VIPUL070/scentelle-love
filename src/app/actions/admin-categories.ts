"use server";

import { revalidatePath } from "next/cache";

import { ActionError, handleActionError, ok, type ActionResult } from "@/lib/action-result";
import { assertAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { categorySchema, type CategoryFormInput } from "@/lib/validations/product";

function refresh() {
  revalidatePath("/admin/categories");
  revalidatePath("/shop");
  revalidatePath("/");
}

export async function createCategory(input: CategoryFormInput): Promise<ActionResult> {
  try {
    await assertAdmin();
    await db.category.create({ data: categorySchema.parse(input) });
    refresh();
    return ok();
  } catch (error) {
    return handleActionError(error, "createCategory");
  }
}

export async function updateCategory(id: string, input: CategoryFormInput): Promise<ActionResult> {
  try {
    await assertAdmin();
    const data = categorySchema.parse(input);
    // Emptied optional boxes arrive as undefined: write null so the old values are cleared.
    await db.category.update({ where: { id }, data: { ...data, description: data.description ?? null, imageUrl: data.imageUrl ?? null } });
    refresh();
    return ok();
  } catch (error) {
    return handleActionError(error, "updateCategory");
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    await assertAdmin();
    const products = await db.product.count({ where: { categoryId: id } });
    if (products > 0) throw new ActionError("This category still has products. Move or delete them first.");
    await db.category.delete({ where: { id } });
    refresh();
    return ok();
  } catch (error) {
    return handleActionError(error, "deleteCategory");
  }
}
