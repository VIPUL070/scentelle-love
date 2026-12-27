/**
 * The Scentelle Love catalogue as plain data: no database, no I/O.
 * Loaded into the database by prisma/catalogue.ts, and checked by tests/unit/catalogue-data.test.ts.
 */
import type { ScentFamilyValue } from "../src/lib/scent";

type ScentFamily = ScentFamilyValue;

export const WAX = "Soy wax";

export interface Size {
  /** Short code used to build the SKU, e.g. "S". */
  code: string;
  title: string;
  rupees: number;
}

export interface Item {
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

export type CategorySlug = "jar-candles" | "shaped-candles" | "charm-jars";

export const categories: { slug: CategorySlug; name: string; description: string }[] = [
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

export const items: Item[] = [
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

