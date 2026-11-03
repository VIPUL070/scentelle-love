// Generates the placeholder product artwork in public/seed/ (SVG, 4:5).
// Sample imagery for local development: replace it with real photography via the admin uploader.
// Run: node scripts/generate-seed-images.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "seed");
mkdirSync(OUT, { recursive: true });

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "Helvetica, Arial, sans-serif";

/** Single-jar candles. `glass` is [light, dark], `bg` the daylight backdrop [top, bottom]. */
const jars = [
  { slug: "amber-woods", label: "AMBER WOODS", bg: ["#F3EBDD", "#E2D3BB"], glass: ["#8A5530", "#3A2212"], lid: "wood" },
  { slug: "smoked-vanilla", label: "SMOKED VANILLA", bg: ["#EEE6DB", "#D6C8B4"], glass: ["#3A322E", "#14110F"], lid: "wood" },
  { slug: "citrus-grove", label: "CITRUS GROVE", bg: ["#F6F0DE", "#E7DCB2"], glass: ["#C39A47", "#7C5B22"], lid: "none" },
  { slug: "jasmine-dusk", label: "JASMINE DUSK", bg: ["#F5EAE6", "#E3CEC6"], glass: ["#9C7F78", "#523F3B"], lid: "wood" },
  { slug: "rose-and-oud", label: "ROSE & OUD", bg: ["#F1E4E0", "#DDC3BC"], glass: ["#6E3A3A", "#2E1717"], lid: "wood" },
  { slug: "wild-fig", label: "WILD FIG", bg: ["#EDEBDD", "#D3D1B5"], glass: ["#6F7459", "#33382A"], lid: "none" },
  { slug: "evening-chai", label: "EVENING CHAI", bg: ["#F2E6D6", "#DEC6A3"], glass: ["#A5622E", "#512B12"], lid: "wood" },
];

const flame = (x, y, s = 1) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 -92 C 26 -48 42 -16 24 22 C 14 42 -14 42 -24 22 C -42 -16 -26 -48 0 -92 Z" fill="url(#fl)"/>
    <path d="M0 -40 C 12 -16 16 2 8 20 C 4 28 -4 28 -8 20 C -16 2 -12 -16 0 -40 Z" fill="#FFF6D8" opacity=".92"/>
  </g>`;

const defs = (id, bg, glass) => `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient>
    <linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${glass[1]}"/><stop offset=".45" stop-color="${glass[0]}"/><stop offset="1" stop-color="${glass[1]}"/></linearGradient>
    <linearGradient id="wx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7E4B4"/><stop offset="1" stop-color="#D2B98F"/></linearGradient>
    <linearGradient id="wd" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B98D5E"/><stop offset=".5" stop-color="#D3AA79"/><stop offset="1" stop-color="#A57A4D"/></linearGradient>
    <linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE9B0"/><stop offset=".55" stop-color="#F4B04F"/><stop offset="1" stop-color="#D9822B"/></linearGradient>
    <radialGradient id="gw" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F2C47A" stop-opacity=".6"/><stop offset=".5" stop-color="#C49A6C" stop-opacity=".18"/><stop offset="1" stop-color="#C49A6C" stop-opacity="0"/></radialGradient>
  </defs>`;

const svg = (id, body, bg, glass) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000" role="img" aria-label="${id}">${defs(id, bg, glass)}${body}</svg>\n`;

function label(text, cx, cy, w, h, ink = "#2B2623") {
  return `
  <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" fill="#FDFBF7"/>
  <rect x="${cx - w / 2 + 6}" y="${cy - h / 2 + 6}" width="${w - 12}" height="${h - 12}" fill="none" stroke="${ink}" stroke-width="1" opacity=".35"/>
  <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="${SERIF}" font-size="${text.length > 12 ? 19 : 23}" font-weight="700" letter-spacing="3" fill="${ink}">${text.replace("&", "&amp;")}</text>
  <text x="${cx}" y="${cy + 24}" text-anchor="middle" font-family="${SANS}" font-size="11" letter-spacing="3" fill="#786F66">SOY WAX CANDLE</text>`;
}

// Image 1: daylight, jar beside its lid on a table.
function unlit(j) {
  const lid = j.lid === "wood"
    ? `<ellipse cx="632" cy="775" rx="78" ry="12" fill="#000" opacity=".18"/><rect x="560" y="712" width="144" height="62" rx="9" fill="url(#wd)"/><ellipse cx="632" cy="712" rx="72" ry="10" fill="#E2BE91"/>`
    : "";
  const body = `
  <rect width="800" height="1000" fill="url(#bg)"/>
  <rect y="760" width="800" height="240" fill="#000" opacity=".06"/>
  <ellipse cx="380" cy="772" rx="190" ry="20" fill="#000" opacity=".2"/>
  ${lid}
  <rect x="230" y="420" width="300" height="352" rx="14" fill="url(#gl)"/>
  <rect x="240" y="452" width="280" height="312" rx="8" fill="url(#wx)"/>
  <rect x="246" y="436" width="9" height="320" rx="4" fill="#fff" opacity=".16"/>
  <rect x="505" y="440" width="4" height="310" rx="2" fill="#fff" opacity=".09"/>
  <rect x="377" y="372" width="6" height="86" rx="1" fill="#2B2623"/>
  ${label(j.label, 380, 612, 200, 112)}`;
  return svg(`${j.label} candle`, body, j.bg, j.glass);
}

// Image 2: evening, lit candle close up.
function lit(j) {
  const body = `
  <rect width="800" height="1000" fill="#241C17"/>
  <circle cx="400" cy="330" r="360" fill="url(#gw)"/>
  <ellipse cx="400" cy="832" rx="230" ry="22" fill="#000" opacity=".5"/>
  <rect x="215" y="470" width="370" height="362" rx="16" fill="url(#gl)"/>
  <rect x="227" y="506" width="346" height="318" rx="9" fill="url(#wx)"/>
  <ellipse cx="400" cy="508" rx="170" ry="9" fill="#FBE9BE" opacity=".95"/>
  <rect x="233" y="488" width="10" height="330" rx="5" fill="#fff" opacity=".16"/>
  <rect x="397" y="402" width="6" height="104" rx="1" fill="#2B2623"/>
  <rect x="397" y="402" width="6" height="12" rx="1" fill="#E0792B"/>
  ${flame(400, 398, 1.05)}
  ${label(j.label, 400, 668, 214, 118)}`;
  return svg(`${j.label} candle, lit`, body, ["#241C17", "#241C17"], j.glass);
}

for (const j of jars) {
  writeFileSync(join(OUT, `${j.slug}-1.svg`), unlit(j));
  writeFileSync(join(OUT, `${j.slug}-2.svg`), lit(j));
}

// Gift set: three travel tins.
function tins(litShot) {
  const tin = (x, y, w, fill, dark, text) => `
    <ellipse cx="${x + w / 2}" cy="${y + 112}" rx="${w / 2 + 12}" ry="12" fill="#000" opacity="${litShot ? ".5" : ".2"}"/>
    <rect x="${x}" y="${y}" width="${w}" height="112" rx="10" fill="${fill}"/>
    <rect x="${x}" y="${y}" width="${w}" height="26" rx="10" fill="${dark}"/>
    <text x="${x + w / 2}" y="${y + 72}" text-anchor="middle" font-family="${SERIF}" font-size="17" font-weight="700" letter-spacing="3" fill="#FDFBF7">${text}</text>`;
  const body = litShot
    ? `<rect width="800" height="1000" fill="#241C17"/><circle cx="400" cy="520" r="380" fill="url(#gw)"/>
       ${tin(120, 560, 170, "#3A322E", "#1E1916", "WOODY")}${tin(315, 500, 170, "#B7893C", "#7C5B22", "CITRUS")}${tin(510, 560, 170, "#9C7F78", "#523F3B", "FLORAL")}
       ${flame(400, 480, 0.55)}`
    : `<rect width="800" height="1000" fill="url(#bg)"/><rect y="740" width="800" height="260" fill="#000" opacity=".06"/>
       ${tin(120, 580, 170, "#3A322E", "#1E1916", "WOODY")}${tin(315, 520, 170, "#B7893C", "#7C5B22", "CITRUS")}${tin(510, 580, 170, "#9C7F78", "#523F3B", "FLORAL")}
       <text x="400" y="860" text-anchor="middle" font-family="${SERIF}" font-size="26" font-weight="700" letter-spacing="8" fill="#2B2623" opacity=".8">TRAVEL TIN TRIO</text>`;
  return svg("Travel tin trio", body, ["#F3EBDD", "#E2D3BB"], ["#8A5530", "#3A2212"]);
}
writeFileSync(join(OUT, "travel-tin-trio-1.svg"), tins(false));
writeFileSync(join(OUT, "travel-tin-trio-2.svg"), tins(true));

console.log(`Wrote ${jars.length * 2 + 2} images to ${OUT}`);
