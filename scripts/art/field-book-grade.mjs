// Field Book colour grade for the village art.
//
// The Aseprite sources keep the original village palette (scripts/art/palette.lua). This grade runs
// after export (`npm run art:export`) and moves every exported sheet onto the Field Book palette:
// ink-green darks, paper lights, the orange accent for terracotta and brick, and lime, lilac and
// blue for the chapter colours. It works colour by colour in OKLCH, so pixel edges stay exact.
//
//   node scripts/art/field-book-grade.mjs            grade the exported sheets in public/village
//   node scripts/art/field-book-grade.mjs --check    exit 1 if any sheet has not been graded
//   node scripts/art/field-book-grade.mjs --preview in.png out.png
//
// Each graded file is recorded by hash in scripts/art/field-book-grade.json, so running the grade
// twice never grades a sheet twice. A fresh export changes the hash and is graded again.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import sharp from "sharp";

const root = "public/village";
const ledgerPath = "scripts/art/field-book-grade.json";
export const sheets = [
  "tiles.png", "city-tiles.png", "engineer.png", "robots.png", "villagers.png", "souvenirs.png", "vehicles.png",
  ...["cardiff", "cotswolds", "derby", "leeds", "london", "nottingham", "oxford", "peak-district", "reading"]
    .map((city) => `landmarks/${city}.png`),
  "poster.png",
];

// ---------------------------------------------------------------- OKLCH
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function oklch([r, g, b]) {
  [r, g, b] = [r, g, b].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
function rgb([L, C, h]) {
  const A = C * Math.cos((h * Math.PI) / 180), B = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const out = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return out.map((v) => Math.round(Math.min(1, Math.max(0, toGamma(Math.max(0, v)))) * 255));
}
/** Reduce chroma until the colour fits in sRGB, so hues never clip into a different colour. */
function fit([L, C, h]) {
  for (let c = C; c > 0; c -= 0.004) {
    const [r, g, b] = rgb([L, c, h]);
    const back = oklch([r, g, b]);
    if (Math.abs(back[0] - L) < 0.01 && Math.abs(back[1] - c) < 0.012) return [r, g, b];
  }
  return rgb([L, 0, h]);
}
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const mixHue = (from, to, t) => from + ((((to - from) % 360) + 540) % 360 - 180) * t;
const smooth = (edge0, edge1, x) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------- Field Book palette
// Anchors from src/styles/field-parts.css and the chapter routes in Layout.astro.
const INK = oklch(hex("#12291f")); // darks and outlines
const PAPER = oklch(hex("#f5efde")); // limewash, paper and lights
const ORANGE = oklch(hex("#ff572c")); // terracotta, brick, post boxes, pins
const LIME = oklch(hex("#dced94")); // fresh grass and leaves
const LILAC = oklch(hex("#d6bdf8")); // plums and purples
const BLUE = oklch(hex("#6f93d8")); // slate roofs, Royal Mail blue, overalls

/**
 * One colour, graded. Exported for tests and for the colours drawn in code (game.ts, bootstrap.ts).
 *
 * The world is painted in the Field Book's own colours, the way the painted heads are: lime ground,
 * paper paths and limewash, blue water, deep book-cover greens for leaves, orange for brick and
 * the post box, lilac for flowers, and ink for every dark. Each hue family is pulled most of the way
 * onto its anchor, so the village reads as part of the same book rather than a separate game.
 */
export function grade(rgbIn) {
  let [L, C, h] = oklch(rgbIn);
  const chromatic = smooth(0.015, 0.05, C);
  const neutral = 1 - smooth(0.02, 0.06, C);

  if (h >= 10 && h < 58) {
    // Terracotta, brick, post boxes and pins: onto the Field Book orange.
    const t = smooth(10, 22, h) * (1 - smooth(48, 58, h)) * chromatic;
    h = mixHue(h, ORANGE[2], 0.85 * t);
    C *= 1 + 0.7 * t;
  } else if (h >= 58 && h < 100) {
    // Timber, straw and stone. Pale, quiet stone and paths become paper; timber stays warm.
    const pale = smooth(0.62, 0.78, L) * neutral;
    h = mixHue(h, PAPER[2], 0.7 * pale);
    C = C + (PAPER[1] * 1.15 - C) * 0.75 * pale;
    L += (0.93 - L) * 0.4 * pale;
    C *= 1 + 0.15 * chromatic * (1 - pale);
  } else if (h >= 100 && h < 175) {
    // Greens. Grass and lawns go lime, like the Writing backdrop; leaves and hedges go to the deep cover green.
    const light = smooth(0.62, 0.8, L);
    h = mixHue(h, light * LIME[2] + (1 - light) * (INK[2] - 8), (0.35 + 0.45 * light) * chromatic);
    C *= 1 + (0.15 + 0.95 * light) * chromatic;
    L += (0.05 * light - 0.05 * (1 - light)) * chromatic;
  } else if (h >= 175 && h < 290) {
    // Water, glass and slate: Field Book blue. Teal water swings most of the way over.
    const t = chromatic * (0.55 + 0.25 * smooth(200, 235, h));
    h = mixHue(h, BLUE[2], t);
    C *= 1 + 0.6 * t;
  } else {
    // Plums, lavender and every purple: lilac.
    h = mixHue(h, LILAC[2], 0.75 * chromatic);
    C *= 1 + 0.45 * chromatic;
    L += 0.03 * chromatic;
  }

  // Lights settle onto paper; darks onto ink. Greys pick up the paper or ink tint.
  const lightT = smooth(0.84, 0.95, L);
  const darkT = 1 - smooth(0.3, 0.5, L);
  if (lightT > 0) {
    L += (PAPER[0] - L) * 0.45 * lightT;
    if (C < PAPER[1] * 1.5) { C += (PAPER[1] - C) * 0.85 * lightT; h = mixHue(h, PAPER[2], lightT * (1 - chromatic * 0.6)); }
  }
  if (darkT > 0) {
    L += (INK[0] - L) * 0.55 * darkT;
    h = mixHue(h, INK[2], 0.75 * darkT * (1 - chromatic * 0.4));
    C = C + (Math.max(C, INK[1]) - C) * darkT;
  }
  // Mid greys (stone roofs, steel, pavements) take the ink-green tint, like pencil on the book's paper.
  const midGrey = (1 - smooth(0.008, 0.025, C)) * (1 - lightT) * (1 - darkT);
  if (midGrey > 0) { h = mixHue(h, INK[2], midGrey); C = Math.max(C, 0.024 * midGrey); }
  // More contrast than the old soft palette, so the world holds its own next to the ink-outlined HUD.
  L = 0.6 + (L - 0.6) * 1.14;
  return fit([Math.min(1, Math.max(0, L)), C, h]);
}

/** Grades an RGBA buffer in place, caching by colour: sheets use a few hundred colours at most. */
function gradePixels(data) {
  const cache = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    let out = cache.get(key);
    if (!out) cache.set(key, (out = grade([data[i], data[i + 1], data[i + 2]])));
    [data[i], data[i + 1], data[i + 2]] = out;
  }
}

async function gradeFile(input, output) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  gradePixels(data);
  await sharp(data, { raw: info }).png({ compressionLevel: 9, palette: false }).toFile(output);
}

const sha = (file) => createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 16);

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === "--preview") return gradeFile(args[1], args[2]);
  const ledger = existsSync(ledgerPath) ? JSON.parse(readFileSync(ledgerPath, "utf8")) : {};
  const pending = sheets.filter((sheet) => ledger[sheet] !== sha(`${root}/${sheet}`));
  if (args[0] === "--check") {
    if (pending.length) {
      console.error(`Not graded for the Field Book palette: ${pending.join(", ")}. Run node scripts/art/field-book-grade.mjs.`);
      process.exit(1);
    }
    return;
  }
  for (const sheet of pending) {
    const file = `${root}/${sheet}`;
    const tmp = `${file}.grading.png`;
    await gradeFile(file, tmp);
    writeFileSync(file, readFileSync(tmp));
    (await import("node:fs")).rmSync(tmp);
    ledger[sheet] = sha(file);
    console.log(`graded ${file}`);
    if (sheet === "poster.png") {
      // The poster's web copies follow the graded PNG.
      await sharp(file).jpeg({ quality: 88 }).toFile(`${root}/poster.jpg`);
      await sharp(file).webp({ quality: 88 }).toFile(`${root}/poster.webp`);
      await sharp(file).resize({ width: 768, kernel: "nearest" }).webp({ quality: 85 }).toFile(`${root}/poster-768.webp`);
    }
  }
  writeFileSync(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
