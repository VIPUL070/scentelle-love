/**
 * Sample data for local development: categories, candles, variants, a few reviews and two coupons.
 *
 *   npm run db:seed
 *
 * Safe to run repeatedly (everything is upserted by slug / SKU / code). It refuses to run in
 * production because the reviews are made-up sample content, and the images are the
 * placeholder artwork in public/seed/. Replace both with real ones through the admin.
 */
import { PrismaClient, type ScentFamily } from "@prisma/client";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed sample data with NODE_ENV=production.");
  process.exit(1);
}

const db = new PrismaClient();

interface SeedVariant {
  title: string;
  sku: string;
  priceInCents: number;
  compareAtPrice?: number;
  inventoryCount: number;
}

interface SeedProduct {
  title: string;
  slug: string;
  category: "candles" | "gift-sets";
  shortDesc: string;
  description: string;
  isFeatured: boolean;
  scentFamilies: ScentFamily[];
  burnTime: string;
  waxType: string;
  wickType: string;
  topNotes: string[];
  heartNotes: string[];
  baseNotes: string[];
  variants: SeedVariant[];
}

const WOOD_WICK = "Crackling wood wick";
const SOY = "100% natural soy wax";

const products: SeedProduct[] = [
  {
    title: "Amber Woods",
    slug: "amber-woods",
    category: "candles",
    shortDesc: "Resinous amber and cedar with a peppery lift.",
    description:
      "A deep, grounding candle for long evenings. Bright bergamot and pink pepper open onto warm cedarwood and amber resin, settling into sandalwood and a soft, dark musk. Hand-poured into amber glass and set with a crackling wood wick.",
    isFeatured: true,
    scentFamilies: ["WOODY", "WARM_SPICY"],
    burnTime: "40–65 hours",
    waxType: SOY,
    wickType: WOOD_WICK,
    topNotes: ["Bergamot", "Pink pepper"],
    heartNotes: ["Cedarwood", "Amber resin"],
    baseNotes: ["Sandalwood", "Dark musk"],
    variants: [
      { title: "180g / 40 hrs", sku: "AMW-180", priceInCents: 129900, inventoryCount: 24 },
      { title: "300g / 65 hrs", sku: "AMW-300", priceInCents: 189900, compareAtPrice: 219900, inventoryCount: 12 },
    ],
  },
  {
    title: "Smoked Vanilla",
    slug: "smoked-vanilla",
    category: "candles",
    shortDesc: "Creamy vanilla bean wrapped in a thread of woodsmoke.",
    description:
      "Sea salt and cardamom open this candle, then smoked vanilla and tonka bean take over the room. Birch tar keeps the base dry and a little wild, so the sweetness never turns sugary.",
    isFeatured: true,
    scentFamilies: ["WARM_SPICY"],
    burnTime: "40–65 hours",
    waxType: SOY,
    wickType: WOOD_WICK,
    topNotes: ["Sea salt", "Cardamom"],
    heartNotes: ["Smoked vanilla", "Tonka bean"],
    baseNotes: ["Birch tar", "Cedar"],
    variants: [
      { title: "180g / 40 hrs", sku: "SMV-180", priceInCents: 139900, inventoryCount: 18 },
      { title: "300g / 65 hrs", sku: "SMV-300", priceInCents: 199900, inventoryCount: 4 },
    ],
  },
  {
    title: "Citrus Grove",
    slug: "citrus-grove",
    category: "candles",
    shortDesc: "Sicilian lemon, mandarin and green tea.",
    description:
      "Clean and sunny without being sharp. Sicilian lemon and mandarin sparkle over neroli and green tea, with white musk and vetiver keeping the finish soft. Good for kitchens, desks and mornings.",
    isFeatured: true,
    scentFamilies: ["CITRUS"],
    burnTime: "40 hours",
    waxType: SOY,
    wickType: WOOD_WICK,
    topNotes: ["Sicilian lemon", "Mandarin"],
    heartNotes: ["Neroli", "Green tea"],
    baseNotes: ["White musk", "Vetiver"],
    variants: [{ title: "180g / 40 hrs", sku: "CTG-180", priceInCents: 119900, inventoryCount: 30 }],
  },
  {
    title: "Jasmine Dusk",
    slug: "jasmine-dusk",
    category: "candles",
    shortDesc: "Night-blooming jasmine over soft cashmere woods.",
    description:
      "A floral that turns quiet as the evening goes on. Pear and green leaves lead into night jasmine and tuberose, resting on a warm, powdery base of cashmere woods.",
    isFeatured: true,
    scentFamilies: ["FLORAL"],
    burnTime: "40–65 hours",
    waxType: SOY,
    wickType: WOOD_WICK,
    topNotes: ["Pear", "Green leaves"],
    heartNotes: ["Night jasmine", "Tuberose"],
    baseNotes: ["Cashmere woods"],
    variants: [
      { title: "180g / 40 hrs", sku: "JSD-180", priceInCents: 134900, inventoryCount: 15 },
      { title: "300g / 65 hrs", sku: "JSD-300", priceInCents: 194900, inventoryCount: 9 },
    ],
  },
  {
    title: "Rose & Oud",
    slug: "rose-and-oud",
    category: "candles",
    shortDesc: "Damask rose and smoky oud, rounded with amber.",
    description:
      "Saffron opens the candle, damask rose and oud carry it, and amber with patchouli leave a long, resinous trail. Rich, but never heavy.",
    isFeatured: false,
    scentFamilies: ["FLORAL", "WOODY"],
    burnTime: "40 hours",
    waxType: SOY,
    wickType: WOOD_WICK,
    topNotes: ["Saffron"],
    heartNotes: ["Damask rose", "Oud"],
    baseNotes: ["Amber", "Patchouli"],
    variants: [{ title: "180g / 40 hrs", sku: "RAO-180", priceInCents: 159900, compareAtPrice: 189900, inventoryCount: 10 }],
  },
  {
    title: "Wild Fig",
    slug: "wild-fig",
    category: "candles",
    shortDesc: "Green fig leaf, grapefruit and cedar.",
    description:
      "The smell of a fig tree in the sun: green leaf and grapefruit on top, ripe fig and coconut milk in the heart, and cedar with moss underneath.",
    isFeatured: false,
    scentFamilies: ["CITRUS", "WOODY"],
    burnTime: "40 hours",
    waxType: SOY,
    wickType: WOOD_WICK,
    topNotes: ["Fig leaf", "Grapefruit"],
    heartNotes: ["Ripe fig", "Coconut milk"],
    baseNotes: ["Cedar", "Moss"],
    variants: [{ title: "180g / 40 hrs", sku: "WLF-180", priceInCents: 124900, inventoryCount: 20 }],
  },
  {
    title: "Evening Chai",
    slug: "evening-chai",
    category: "candles",
    shortDesc: "Black tea, ginger, cinnamon and clove.",
    description:
      "Spiced black tea with a bite of ginger, warmed by cinnamon and clove and finished with vanilla bean. Currently between batches.",
    isFeatured: false,
    scentFamilies: ["WARM_SPICY"],
    burnTime: "40 hours",
    waxType: SOY,
    wickType: WOOD_WICK,
    topNotes: ["Black tea", "Ginger"],
    heartNotes: ["Cinnamon", "Clove"],
    baseNotes: ["Vanilla bean"],
    variants: [{ title: "180g / 40 hrs", sku: "EVC-180", priceInCents: 129900, inventoryCount: 0 }],
  },
  {
    title: "Travel Tin Trio",
    slug: "travel-tin-trio",
    category: "gift-sets",
    shortDesc: "Three 40g tins: one woody, one citrus, one floral.",
    description:
      "A small way to find your scent family, or a gift that suits almost anyone. Three hand-poured soy candles in lidded tins, in a gift box.",
    isFeatured: false,
    scentFamilies: ["WOODY", "CITRUS", "FLORAL"],
    burnTime: "12 hours each",
    waxType: SOY,
    wickType: "Cotton wick",
    topNotes: ["Bergamot", "Mandarin", "Pear"],
    heartNotes: ["Cedarwood", "Neroli", "Jasmine"],
    baseNotes: ["Sandalwood", "White musk", "Cashmere woods"],
    variants: [{ title: "3 × 40g tins", sku: "TTT-3", priceInCents: 179900, inventoryCount: 25 }],
  },
];

const sampleReviews: Record<string, { authorName: string; rating: number; comment: string }[]> = {
  "amber-woods": [
    { authorName: "Meera K.", rating: 5, comment: "The wood wick crackles softly and the cedar fills the whole living room within half an hour." },
    { authorName: "Arjun S.", rating: 5, comment: "Bought the large jar. It burned evenly right to the end." },
    { authorName: "Isha P.", rating: 4, comment: "Lovely scent, a touch stronger than I expected in a small room." },
  ],
  "jasmine-dusk": [
    { authorName: "Nandini R.", rating: 5, comment: "Soft and floral without being perfumey. My favourite for the bedroom." },
    { authorName: "Kabir M.", rating: 4, comment: "Gift for my sister and she loved it." },
  ],
  "smoked-vanilla": [{ authorName: "Tara D.", rating: 5, comment: "Warm, not sugary. The birch tar makes it." }],
  "citrus-grove": [{ authorName: "Rohan V.", rating: 4, comment: "Bright and clean. Great on a desk." }],
};

const coupons = [
  { code: "WELCOME10", discountPercent: 10, discountAmount: null, minOrderValue: 0 },
  { code: "FLAT200", discountPercent: null, discountAmount: 20000, minOrderValue: 150000 },
];

async function main() {
  const categories = {
    candles: await db.category.upsert({
      where: { slug: "candles" },
      update: {},
      create: { name: "Candles", slug: "candles", description: "Hand-poured soy candles in amber glass." },
    }),
    "gift-sets": await db.category.upsert({
      where: { slug: "gift-sets" },
      update: {},
      create: { name: "Gift sets", slug: "gift-sets", description: "Boxed sets, ready to give." },
    }),
  };

  for (const item of products) {
    const { variants, category, ...fields } = item;
    const images = [`/seed/${item.slug}-1.svg`, `/seed/${item.slug}-2.svg`];

    const product = await db.product.upsert({
      where: { slug: item.slug },
      update: { ...fields, categoryId: categories[category].id },
      create: { ...fields, categoryId: categories[category].id },
    });

    for (const variant of variants) {
      await db.productVariant.upsert({
        where: { sku: variant.sku },
        update: { ...variant, compareAtPrice: variant.compareAtPrice ?? null, images, productId: product.id },
        create: { ...variant, compareAtPrice: variant.compareAtPrice ?? null, images, productId: product.id },
      });
    }

    const reviews = sampleReviews[item.slug];
    if (reviews && (await db.review.count({ where: { productId: product.id } })) === 0) {
      await db.review.createMany({ data: reviews.map((review) => ({ ...review, productId: product.id })) });
    }
  }

  for (const coupon of coupons) {
    await db.coupon.upsert({ where: { code: coupon.code }, update: coupon, create: coupon });
  }

  console.log(`Seeded ${products.length} products, ${coupons.length} coupons (codes: ${coupons.map((c) => c.code).join(", ")}).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
