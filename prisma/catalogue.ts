/**
 * The real Scentelle Love catalogue: categories, 14 products and their size options.
 *
 *   npm run db:catalogue                 first load, and later to attach new photos
 *   npm run db:catalogue -- --overwrite  also re-apply titles, texts, prices and families from this file
 *
 * Safe to run again. Without --overwrite it only adds what is missing and attaches photos; it never
 * touches prices, texts or stock you have changed in /admin. Stock is only ever set when a size is
 * first created, and never overwritten.
 *
 * PHOTOS: put image files in  public/products/<product-slug>/  (1.jpg, 2.jpg, ...), then run this
 * script again. Every size of that product gets those photos. Products with no photos yet show a
 * neutral placeholder on the shop.
 */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

import { Prisma, PrismaClient } from "@prisma/client";

import { categories, items, WAX, type CategorySlug } from "./catalogue-data";

const db = new PrismaClient();
const overwrite = process.argv.includes("--overwrite");

/** Units in stock for every size when it is first created. Change real numbers in /admin. */
const STARTING_STOCK = 10;

/* ── Photos ─────────────────────────────────────────────────────────────── */

const PHOTO_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

/** Photo paths found in public/products/<slug>/, in natural order (1.jpg, 2.jpg, 10.jpg). */
function photosFor(slug: string): string[] {
  const folder = path.join(process.cwd(), "public", "products", slug);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((file) => PHOTO_EXTENSIONS.has(path.extname(file).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .slice(0, 8)
    .map((file) => `/products/${slug}/${file}`);
}

/* ── Load ───────────────────────────────────────────────────────────────── */

async function main() {
  const categoryIds = new Map<CategorySlug, string>();
  for (const category of categories) {
    const categoryUpdate: Prisma.CategoryUpdateInput = overwrite ? { name: category.name, description: category.description } : {};
    const row = await db.category.upsert({
      where: { slug: category.slug },
      update: categoryUpdate,
      create: category,
      select: { id: true },
    });
    categoryIds.set(category.slug, row.id);
  }

  let withPhotos = 0;
  for (const item of items) {
    const categoryId = categoryIds.get(item.category);
    if (!categoryId) throw new Error(`Missing category ${item.category}`);

    const fields = {
      title: item.title,
      description: item.description,
      shortDesc: item.shortDesc,
      categoryId,
      isFeatured: item.featured ?? false,
      scentFamilies: item.families,
      burnTime: item.burnTime ?? "",
      waxType: WAX,
      wickType: item.wick ?? "",
      topNotes: [],
      heartNotes: [],
      baseNotes: [],
    };

    const productUpdate: Prisma.ProductUncheckedUpdateInput = overwrite ? fields : {};
    const product = await db.product.upsert({
      where: { slug: item.slug },
      update: productUpdate,
      create: { slug: item.slug, ...fields },
      select: { id: true },
    });

    const photos = photosFor(item.slug);
    if (photos.length > 0) withPhotos += 1;

    for (const size of item.sizes) {
      const sku = `${item.skuPrefix}-${size.code}`;
      const priceInCents = size.rupees * 100;
      const existing = await db.productVariant.findUnique({ where: { sku }, select: { id: true } });

      if (!existing) {
        await db.productVariant.create({
          data: { productId: product.id, sku, title: size.title, priceInCents, inventoryCount: STARTING_STOCK, images: photos },
        });
        continue;
      }

      const variantUpdate: Prisma.ProductVariantUncheckedUpdateInput = {};
      if (overwrite) {
        variantUpdate.title = size.title;
        variantUpdate.priceInCents = priceInCents;
        variantUpdate.productId = product.id;
      }
      // Only replace images when photos were found: photos uploaded through /admin are kept otherwise.
      if (photos.length > 0) variantUpdate.images = photos;
      await db.productVariant.update({ where: { id: existing.id }, data: variantUpdate });
    }
  }

  console.log(`Catalogue ready: ${categories.length} categories, ${items.length} products.`);
  console.log(`${withPhotos} of ${items.length} products have photos in public/products/.`);
  if (withPhotos < items.length) {
    console.log("Add photos to public/products/<product-slug>/ and run this command again.");
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
