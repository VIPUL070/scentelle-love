"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createCategory, deleteCategory, updateCategory } from "@/app/actions/admin-categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { slugify } from "@/lib/utils";
import { categorySchema, type CategoryFormInput } from "@/lib/validations/product";

interface CategoryFormProps {
  /** Present when editing. */
  category?: { id: string; name: string; slug: string; description: string | null; imageUrl: string | null; productCount: number };
}

export function CategoryForm({ category }: CategoryFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const idBase = category?.id ?? "new";

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, dirtyFields },
  } = useForm<CategoryFormInput>({
    defaultValues: { name: category?.name ?? "", slug: category?.slug ?? "", description: category?.description ?? "", imageUrl: category?.imageUrl ?? "" },
  });

  function onSubmit(values: CategoryFormInput) {
    const parsed = categorySchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "name" || field === "slug" || field === "description" || field === "imageUrl") setError(field, { message: issue.message });
      }
      return;
    }
    startTransition(async () => {
      const result = category ? await updateCategory(category.id, values) : await createCategory(values);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(category ? "Category saved" : "Category created");
      if (!category) reset({ name: "", slug: "", description: "", imageUrl: "" });
      router.refresh();
    });
  }

  function remove() {
    if (!category || !window.confirm(`Delete “${category.name}”?`)) return;
    startTransition(async () => {
      const result = await deleteCategory(category.id);
      if (result.success) {
        toast.success("Category deleted");
        router.refresh();
      } else toast.error(result.error);
    });
  }

  const name = register("name");

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`${idBase}-name`} className="mb-1.5 block text-sm">
          Name
        </label>
        <Input
          id={`${idBase}-name`}
          {...name}
          onChange={(event) => {
            void name.onChange(event);
            if (!category && !dirtyFields.slug) setValue("slug", slugify(event.target.value));
          }}
        />
        {errors.name && <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.name.message}</p>}
      </div>
      <div>
        <label htmlFor={`${idBase}-slug`} className="mb-1.5 block text-sm">
          URL slug
        </label>
        <Input id={`${idBase}-slug`} {...register("slug")} />
        {errors.slug && <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.slug.message}</p>}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={`${idBase}-desc`} className="mb-1.5 block text-sm">
          Description (optional)
        </label>
        <Input id={`${idBase}-desc`} {...register("description")} />
        {errors.description && <p role="alert" className="mt-1.5 text-sm text-destructive">{errors.description.message}</p>}
      </div>
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <Button type="submit" loading={isPending}>
          {category ? "Save" : "Add category"}
        </Button>
        {category && (
          <Button type="button" variant="ghost" loading={isPending} onClick={remove} disabled={category.productCount > 0} title={category.productCount > 0 ? "Move its products first" : undefined}>
            Delete
          </Button>
        )}
      </div>
    </form>
  );
}
