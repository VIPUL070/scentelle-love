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

import { Prisma, PrismaClient, type ScentFamily } from "@prisma/client";

const db = new PrismaClient();
const overwrite = process.argv.includes("--overwrite");

/** Units in stock for every size when it is first created. Change real numbers in /admin. */
const STARTING_STOCK = 10;

const WAX = "Soy wax";

interface Size {
  /** Short code used to build the SKU, e.g. "S". */
  code: string;
  title: string;
  rupees: number;
}

interface Item {
  title: string;
  slug: string;
  /** Prefix for SKUs, e.g. "WOJ" gives WOJ-S, WOJ-M, WOJ-L. */
  skuPrefix: string;
  category: CategorySlug;
  shortDesc: string;
  description: string;
  featured?: boolean;
  families: ScentFamily[];
  burnTime?: string;
  wick?: string;
  sizes: Size[];
}

type CategorySlug = "jar-candles" | "shaped-candles" | "charm-jars";

const categories: { slug: CategorySlug; name: string; description: string }[] = [
  { slug: "jar-candles", name: "Jar candles", description: "Hand-poured soy wax candles in clear glass jars, in six fragrances." },
  { slug: "shaped-candles", name: "Shaped candles", description: "Sculpted soy wax candles: teddies and butterflies." },
  { slug: "charm-jars", name: "Charm jars", description: "Jar candles topped with a hand-made wax flower or butterfly charm." },
];

/* ── Fragrances ─────────────────────────────────────────────────────────── */

const fragrances = {
  whiteOudh: {
    name: "White Oudh",
    tag: "Woody, elegant, luxurious.",
    text: "A rich, captivating blend of precious oudh, soft florals and warm woods.",
    families: ["WOODY", "FLORAL"] as ScentFamily[],
  },
  roseOudh: {
    name: "Rose Oudh",
    tag: "Rich, elegant, enchanting.",
    text: "A luxurious blend of fresh rose and deep oudh.",
    families: ["FLORAL", "WOODY"] as ScentFamily[],
  },
  sandalwood: {
    name: "Sandalwood",
    tag: "Warm, woody, timeless.",
    text: "A rich and soothing blend of pure sandalwood.",
    families: ["WOODY"] as ScentFamily[],
  },
  fountainBlue: {
    name: "Fountain Blue",
    tag: "Fresh, aquatic, uplifting.",
    text: "A refreshing blend of oceanic notes, crisp florals and soft musk.",
    families: ["FRESH", "FLORAL"] as ScentFamily[],
  },
  berryBliss: {
    name: "Berry Bliss",
    tag: "Sweet, juicy, irresistible.",
    text: "A delicious fusion of ripe berries bursting with sweetness, freshness and fruity elegance.",
    families: ["SWEET_FRUITY"] as ScentFamily[],
  },
  strawberrySwirl: {
    name: "Strawberry Swirl",
    tag: "Creamy berry dessert.",
    text: "A playful, dessert-inspired fragrance that feels like a creamy strawberry treat in candle form.",
    families: ["SWEET_FRUITY"] as ScentFamily[],
  },
};

type Fragrance = (typeof fragrances)[keyof typeof fragrances];

const fragranceLine = (f: Fragrance) => `Fragrance: ${f.name}. ${f.tag} ${f.text}`;

/* ── Jar candles (one product per fragrance, three sizes) ───────────────── */

const jarIntro =
  "Bring warmth, elegance and a soothing ambience to your space with our beautifully handcrafted soy wax jar candles by Scentelle Love.\n\n" +
  "Made with love using soy wax, these hand-poured candles come in elegant transparent glass jars that add a touch of minimal luxury to any corner of your home. Their soft, warm glow creates the perfect atmosphere for relaxing evenings, self-care moments, romantic dinners, or simply unwinding after a long day.\n\n" +
  "Each candle is thoughtfully handcrafted to make your everyday moments feel a little more special.";

const jarSizes: Size[] = [
  { code: "S", title: "Small · 1.5 inch shot jar · 147 g", rupees: 159 },
  { code: "M", title: "Medium · 2 × 3 inch jar · 204 g", rupees: 199 },
  { code: "L", title: "Large · 230 ml jar · 368 g", rupees: 249 },
];

function jar(key: keyof typeof fragrances, slug: string, skuPrefix: string): Item {
  const f = fragrances[key];
  return {
    title: `${f.name} Jar Candle`,
    slug,
    skuPrefix,
    category: "jar-candles",
    shortDesc: f.tag,
    description: `${jarIntro}\n\n${fragranceLine(f)}`,
    families: f.families,
    sizes: jarSizes,
  };
}

/* ── Shaped candles ─────────────────────────────────────────────────────── */

const teddyIntro =
  "Add a touch of love, elegance and warmth to your space with our beautifully handcrafted Teddy Bear Candle. Made with premium soy wax and delicately designed with intricate rose details, this adorable teddy is a perfect blend of art and fragrance.\n\n" +
  "Featuring a charming bow and a beautifully sculpted floral texture, this candle makes a thoughtful gift for birthdays, anniversaries, Valentine's Day, baby showers, or simply to surprise someone special.\n\n" +
  "Each teddy is lovingly handmade, making every piece unique and special.";

const teddySizes: Size[] = [
  { code: "S", title: "Small · 133 g · 6.5 × 6 × 8 cm", rupees: 299 },
  { code: "L", title: "Large · 256 g · 9.6 × 8 × 6.5 cm", rupees: 349 },
];

function teddy(colour: string, key: keyof typeof fragrances, slug: string, skuPrefix: string, featured: boolean): Item {
  const f = fragrances[key];
  return {
    title: `${colour} Bow Teddy Candle (${f.name})`,
    slug,
    skuPrefix,
    category: "shaped-candles",
    shortDesc: `${colour} bow teddy candle, scented ${f.name}. ${f.tag}`,
    description: `${teddyIntro}\n\nColour: ${colour.toLowerCase()}.\n\n${fragranceLine(f)}`,
    featured,
    families: f.families,
    wick: "Premium cotton wick",
    sizes: teddySizes,
  };
}

/* ── Charm jars ─────────────────────────────────────────────────────────── */

const butterflyCharmIntro =
  "Add a little magic, beauty and warmth to your space with our enchanting Butterfly Charm soy wax candles by Scentelle Love.\n\n" +
  "Beautifully hand-poured with soy wax, these elegant candles feature a delicate butterfly-shaped floral wax charm placed on top, making each candle a gorgeous little masterpiece. Set in a premium-looking transparent glass jar, it combines minimal elegance with adorable detailing.\n\n" +
  "Designed to make your space feel cosy, aesthetic and full of love. Light it for a warm, soothing glow or simply display it as a beautiful décor piece.";

const hibiscusIntro =
  "Add a touch of floral beauty and elegance to your space with our handcrafted Hibiscus soy wax candle. Made with love using soy wax, this candle features a beautiful hibiscus flower charm that makes it as delightful to look at as it is to light.\n\n" +
  "Its vibrant floral detailing and soft, warm glow create a cosy and inviting ambience, making it a perfect addition to your home or a thoughtful gift for someone special.";

const sunflowerIntro =
  "Bring warmth, beauty and a little sunshine into your space with our handcrafted sunflower soy wax candle. Made with natural soy wax and lovingly hand-poured, this candle features a beautiful sunflower charm that adds a touch of elegance to any setting.\n\n" +
  "Its delicate floral design makes it perfect for gifting, decorating your home, or creating a cosy and relaxing ambience.";

const butterflySetIntro =
  "Add a touch of elegance, warmth and charm to any space with our beautifully handcrafted butterfly soy wax candles. Delicately designed with intricate floral details, these adorable candles feature a stunning butterfly shape that makes them as beautiful to display as they are to light.\n\n" +
  "Made with natural soy wax and lovingly handcrafted, this set comes in two gorgeous pastel shades: dreamy baby blue and soft coral pink. When lit, they create a warm, cosy glow, making every moment feel a little more special.\n\n" +
  "Perfect for home décor, gifting, birthdays, anniversaries, baby showers, festive celebrations, or simply treating yourself.";

const items: Item[] = [
  jar("whiteOudh", "white-oudh-jar-candle", "WOJ"),
  jar("roseOudh", "rose-oudh-jar-candle", "ROJ"),
  jar("sandalwood", "sandalwood-jar-candle", "SAJ"),
  jar("fountainBlue", "fountain-blue-jar-candle", "FBJ"),
  jar("berryBliss", "berry-bliss-jar-candle", "BBJ"),
  jar("strawberrySwirl", "strawberry-swirl-jar-candle", "SSJ"),

  teddy("Red", "strawberrySwirl", "red-bow-teddy-candle", "BTR", true),
  teddy("Brown", "whiteOudh", "brown-bow-teddy-candle", "BTB", true),
  teddy("Pink", "berryBliss", "pink-bow-teddy-candle", "BTP", false),

  {
    title: "Butterfly Soy Candles, Set of 2",
    slug: "butterfly-soy-candles-set-of-2",
    skuPrefix: "BFS",
    category: "shaped-candles",
    shortDesc: "Baby blue (Fountain Blue) and coral pink (Strawberry Swirl) butterflies.",
    description:
      `${butterflySetIntro}\n\n` +
      `Pink butterfly: ${fragrances.strawberrySwirl.name}. ${fragrances.strawberrySwirl.tag}\n` +
      `Blue butterfly: ${fragrances.fountainBlue.name}. ${fragrances.fountainBlue.tag}`,
    families: ["SWEET_FRUITY", "FRESH"],
    sizes: [{ code: "SET", title: "Set of 2 · 9 g each · 5 × 3.5 cm each", rupees: 99 }],
  },

  {
    title: "Purple Butterfly Charm Jar Candle (Fountain Blue)",
    slug: "purple-butterfly-charm-jar-candle",
    skuPrefix: "BCP",
    category: "charm-jars",
    shortDesc: `Purple butterfly charm, scented Fountain Blue. ${fragrances.fountainBlue.tag}`,
    description: `${butterflyCharmIntro}\n\nButterfly shade: purple.\n\n${fragranceLine(fragrances.fountainBlue)}`,
    families: fragrances.fountainBlue.families,
    sizes: [{ code: "M", title: "Medium · 2 × 3 inch jar", rupees: 249 }],
  },
  {
    title: "Red Butterfly Charm Jar Candle (Rose Oudh)",
    slug: "red-butterfly-charm-jar-candle",
    skuPrefix: "BCR",
    category: "charm-jars",
    shortDesc: `Red butterfly charm, scented Rose Oudh. ${fragrances.roseOudh.tag}`,
    description: `${butterflyCharmIntro}\n\nButterfly shade: red.\n\n${fragranceLine(fragrances.roseOudh)}`,
    featured: true,
    families: fragrances.roseOudh.families,
    sizes: [{ code: "L", title: "Large · 230 ml jar", rupees: 299 }],
  },
  {
    title: "Hibiscus Charm Jar Candle (Berry Bliss)",
    slug: "hibiscus-charm-jar-candle",
    skuPrefix: "HCJ",
    category: "charm-jars",
    shortDesc: `Hibiscus flower charm, scented Berry Bliss. ${fragrances.berryBliss.tag}`,
    description: `${hibiscusIntro}\n\n${fragranceLine(fragrances.berryBliss)}`,
    featured: true,
    families: fragrances.berryBliss.families,
    sizes: [{ code: "S", title: "Small jar", rupees: 169 }],
  },
  {
    title: "Sunflower Charm Jar Candle (White Oudh)",
    slug: "sunflower-charm-jar-candle",
    skuPrefix: "SCJ",
    category: "charm-jars",
    shortDesc: `Sunflower charm, scented White Oudh. ${fragrances.whiteOudh.tag}`,
    description: `${sunflowerIntro}\n\n${fragranceLine(fragrances.whiteOudh)}`,
    families: fragrances.whiteOudh.families,
    sizes: [{ code: "L", title: "Large jar", rupees: 299 }],
  },
];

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
