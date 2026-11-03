"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";

import { createProduct, deleteProduct, setProductArchived, updateProduct } from "@/app/actions/admin-products";
import { ImageUploader } from "@/components/admin/image-uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EMPTY_PRODUCT, EMPTY_VARIANT, issuePathToField, toProductPayload, type ProductFormValues } from "@/lib/admin-product-form";
import { SCENT_FAMILIES, SCENT_FAMILY_LABELS } from "@/lib/scent";
import { cn, slugify } from "@/lib/utils";
import { productSchema } from "@/lib/validations/product";

interface ProductFormProps {
  /** Present when editing. */
  productId?: string;
  initialValues?: ProductFormValues;
  categories: { id: string; name: string }[];
}

function Field({ label, htmlFor, error, hint, className, children }: { label: string; htmlFor: string; error?: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-candle-muted">{hint}</p>}
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

const sectionTitle = "font-display text-2xl";

export function ProductForm({ productId, initialValues, categories }: ProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [slugTouched, setSlugTouched] = useState(Boolean(productId));

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductFormValues>({ defaultValues: initialValues ?? EMPTY_PRODUCT });
  const { fields, append, remove } = useFieldArray({ control, name: "variants" });

  const title = register("title");
  const message = (name: FieldPath<ProductFormValues>): string | undefined => {
    const parts = name.split(".");
    let node: unknown = errors;
    for (const part of parts) node = (node as Record<string, unknown> | undefined)?.[part];
    return (node as { message?: string } | undefined)?.message;
  };

  function onSubmit(values: ProductFormValues) {
    const payload = toProductPayload(values);
    const parsed = productSchema.safeParse(payload);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        setError(issuePathToField(issue.path) as FieldPath<ProductFormValues>, { message: issue.message });
      }
      toast.error("Please fix the highlighted fields.");
      return;
    }

    startTransition(async () => {
      const result = productId ? await updateProduct(productId, payload) : await createProduct(payload);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(productId ? "Product saved" : "Product created");
      if (!productId && result.data) router.push(`/admin/products/${result.data.id}`);
      else router.refresh();
    });
  }

  function archive(archived: boolean) {
    if (!productId) return;
    startTransition(async () => {
      const result = await setProductArchived(productId, archived);
      if (result.success) {
        toast.success(archived ? "Product archived" : "Product restored");
        setValue("isArchived", archived);
        router.refresh();
      } else toast.error(result.error);
    });
  }

  function remove_() {
    if (!productId || !window.confirm("Delete this product permanently? This can't be undone.")) return;
    startTransition(async () => {
      const result = await deleteProduct(productId);
      if (result.success) {
        toast.success("Product deleted");
        router.push("/admin/products");
      } else toast.error(result.error);
    });
  }

  const archived = watch("isArchived");

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-4xl space-y-12">
      <section aria-labelledby="basics" className="space-y-4">
        <h2 id="basics" className={sectionTitle}>
          Basics
        </h2>
        <Field label="Title" htmlFor="title" error={message("title")}>
          <Input
            id="title"
            {...title}
            onChange={(event) => {
              void title.onChange(event);
              if (!slugTouched) setValue("slug", slugify(event.target.value));
            }}
          />
        </Field>
        <Field label="URL slug" htmlFor="slug" error={message("slug")} hint="The product's web address: /shop/your-slug. Changing it breaks old links.">
          <Input id="slug" {...register("slug", { onChange: () => setSlugTouched(true) })} />
        </Field>
        <Field label="Category" htmlFor="categoryId" error={message("categoryId")}>
          <Select id="categoryId" {...register("categoryId")}>
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Short description" htmlFor="shortDesc" error={message("shortDesc")} hint="One line shown under the title (optional).">
          <Input id="shortDesc" {...register("shortDesc")} />
        </Field>
        <Field label="Description" htmlFor="description" error={message("description")} hint="Separate paragraphs with a blank line.">
          <Textarea id="description" rows={7} {...register("description")} />
        </Field>
        <div className="flex flex-wrap gap-x-8">
          <label className="flex min-h-touch cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" className="size-4 accent-candle-primary" {...register("isFeatured")} />
            Featured (shown first and on the home page)
          </label>
        </div>
      </section>

      <section aria-labelledby="scent" className="space-y-4">
        <h2 id="scent" className={sectionTitle}>
          Scent and burn
        </h2>
        <fieldset>
          <legend className="mb-2 text-sm">Scent families</legend>
          <Controller
            control={control}
            name="scentFamilies"
            render={({ field }) => (
              <div className="flex flex-wrap gap-2">
                {SCENT_FAMILIES.map((family) => {
                  const selected = field.value.includes(family);
                  return (
                    <button
                      key={family}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => field.onChange(selected ? field.value.filter((item) => item !== family) : [...field.value, family])}
                      className={cn("min-h-touch border px-4 text-sm transition-colors", selected ? "border-candle-primary bg-candle-primary text-candle-canvas" : "border-candle-border hover:border-candle-primary")}
                    >
                      {SCENT_FAMILY_LABELS[family]}
                    </button>
                  );
                })}
              </div>
            )}
          />
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Burn time" htmlFor="burnTime" error={message("burnTime")}>
            <Input id="burnTime" placeholder="45–50 hours" {...register("burnTime")} />
          </Field>
          <Field label="Wax" htmlFor="waxType" error={message("waxType")}>
            <Input id="waxType" placeholder="100% natural soy wax" {...register("waxType")} />
          </Field>
          <Field label="Wick" htmlFor="wickType" error={message("wickType")}>
            <Input id="wickType" placeholder="Crackling wood wick" {...register("wickType")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Top notes" htmlFor="topNotes" error={message("topNotes")} hint="Separate with commas.">
            <Textarea id="topNotes" rows={2} className="min-h-0" {...register("topNotes")} />
          </Field>
          <Field label="Heart notes" htmlFor="heartNotes" error={message("heartNotes")} hint="Separate with commas.">
            <Textarea id="heartNotes" rows={2} className="min-h-0" {...register("heartNotes")} />
          </Field>
          <Field label="Base notes" htmlFor="baseNotes" error={message("baseNotes")} hint="Separate with commas.">
            <Textarea id="baseNotes" rows={2} className="min-h-0" {...register("baseNotes")} />
          </Field>
        </div>
      </section>

      <section aria-labelledby="variants" className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id="variants" className={sectionTitle}>
            Sizes and stock
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={() => append({ ...EMPTY_VARIANT })}>
            <Plus aria-hidden="true" /> Add size
          </Button>
        </div>
        {message("variants" as FieldPath<ProductFormValues>) && (
          <p role="alert" className="text-sm text-destructive">
            {message("variants" as FieldPath<ProductFormValues>)}
          </p>
        )}

        {fields.map((field, index) => (
          <fieldset key={field.id} className="space-y-4 border border-candle-border p-5">
            <legend className="px-2 text-sm text-candle-muted">Size {index + 1}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor={`v-title-${index}`} error={message(`variants.${index}.title`)}>
                <Input id={`v-title-${index}`} placeholder="250g / Amber glass jar" {...register(`variants.${index}.title`)} />
              </Field>
              <Field label="SKU" htmlFor={`v-sku-${index}`} error={message(`variants.${index}.sku`)}>
                <Input id={`v-sku-${index}`} placeholder="AMB-250" {...register(`variants.${index}.sku`)} />
              </Field>
              <Field label="Price (₹)" htmlFor={`v-price-${index}`} error={message(`variants.${index}.priceRupees`)}>
                <Input id={`v-price-${index}`} inputMode="decimal" {...register(`variants.${index}.priceRupees`)} />
              </Field>
              <Field label="Compare-at price (₹)" htmlFor={`v-compare-${index}`} error={message(`variants.${index}.compareAtRupees`)} hint="The crossed-out price. Optional.">
                <Input id={`v-compare-${index}`} inputMode="decimal" {...register(`variants.${index}.compareAtRupees`)} />
              </Field>
              <Field label="Stock" htmlFor={`v-stock-${index}`} error={message(`variants.${index}.inventoryCount`)}>
                <Input id={`v-stock-${index}`} inputMode="numeric" {...register(`variants.${index}.inventoryCount`)} />
              </Field>
            </div>

            <Controller
              control={control}
              name={`variants.${index}.images`}
              render={({ field: images }) => <ImageUploader label="Images" value={images.value} onChange={images.onChange} />}
            />
            {message(`variants.${index}.images`) && (
              <p role="alert" className="text-sm text-destructive">
                {message(`variants.${index}.images`)}
              </p>
            )}

            {fields.length > 1 && (
              <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)}>
                <Trash2 aria-hidden="true" /> Remove this size
              </Button>
            )}
          </fieldset>
        ))}
      </section>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-candle-border bg-candle-canvas/95 px-4 py-4 backdrop-blur-md sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
        <Button type="submit" size="lg" loading={isPending}>
          {productId ? "Save changes" : "Create product"}
        </Button>
        {productId && (
          <>
            <Button type="button" variant="outline" loading={isPending} onClick={() => archive(!archived)}>
              {archived ? "Restore to shop" : "Archive"}
            </Button>
            <Button type="button" variant="ghost" loading={isPending} onClick={remove_} className="ml-auto text-destructive">
              Delete
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
