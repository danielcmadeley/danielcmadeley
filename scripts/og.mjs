// Renders the social cards LinkedIn, Slack and others show when a page is shared:
// public/og/default.png and one public/og/<post>.png per published note, at 1200×630.
// Run `npm run og` after publishing a note. Needs a local Chromium (or set CHROMIUM).
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const chromium = process.env.CHROMIUM || "chromium";
const font = (file) => `url("file://${join(root, "public/fonts", file)}") format("woff2")`;
const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const frontmatter = (file) => {
  const [, head = ""] = readFileSync(file, "utf8").match(/^---\n([\s\S]*?)\n---/) ?? [];
  const data = {};
  for (const line of head.split("\n")) {
    const match = line.match(/^(\w+):\s*(.*)$/);
    if (match) data[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
  return data;
};

// The band drawing a page shows, lifted from the built HTML so the card always matches the page.
// Run `npm run build` first; without a build the cards are drawn without art.
const pageArt = (path) => {
  try {
    return readFileSync(join(root, "dist", path, "index.html"), "utf8").match(/<svg class="page-art[\s\S]*?<\/svg>/)?.[0] ?? "";
  } catch { return ""; }
};

// The history card uses the homepage's own roof, with the ball drawn where the script hangs it.
const houseArt = () => {
  const roof = readFileSync(join(root, "dist/index.html"), "utf8").match(/<div class="roofline"[^>]*>\s*(<svg[\s\S]*?<\/svg>)/)?.[1];
  if (!roof) throw new Error("Run `npm run build` first: the history card is drawn from the built homepage.");
  const ball = '<image href="/field-book/history/house/ball.webp" x="715" y="240" width="100" height="100"/><text x="765" y="306">24</text>';
  return roof.replace("</svg>", `${ball}</svg>`).replaceAll('"/field-book/', `"file://${join(root, "public/field-book")}/`);
};

const card = ({ kicker, title, text, route = "#dced94", art = "", hero = false, house = false }) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Plex; src: ${font("ibm-plex-sans-latin-400-normal.woff2")}; }
@font-face { font-family: Plex; font-weight: 500; src: ${font("ibm-plex-sans-latin-500-normal.woff2")}; }
@font-face { font-family: Plex; font-weight: 600; src: ${font("ibm-plex-sans-latin-600-normal.woff2")}; }
@font-face { font-family: PlexMono; src: ${font("ibm-plex-mono-latin-500-normal.woff2")}; }
:root { --fb-ink: #12291f; --fb-card: #fff8e8; --fb-paper: #f5efde; --fb-orange: #ff572c; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; display: grid; grid-template-rows: 1fr 84px; background: ${hero ? "#102921" : route}; color: ${hero ? "#f5efde" : "#12291f"}; font-family: Plex; overflow: hidden; }
.band { position: relative; display: grid; grid-template-columns: 1fr ${art ? "430px" : hero ? "380px" : "0"}; align-items: center; gap: 40px; padding: 64px 72px 48px; }
.kicker { font: 22px/1.3 PlexMono; letter-spacing: .08em; text-transform: uppercase; opacity: .8; }
h1 { margin-top: 22px; font: 600 ${hero ? 112 : title.length > 52 ? 60 : 72}px/1 Plex; letter-spacing: -0.045em; text-wrap: balance; }
h1 em { font-style: normal; color: #ff572c; }
p { margin-top: 24px; max-width: 30ch; font-size: 26px; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.art svg { width: 100%; height: auto; }
.hero { position: absolute; inset: 0; background: url("file://${join(root, "public/field-book/hero-1800.webp")}") 70% 50% / cover no-repeat; }
.hero::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, #102921 30%, rgb(16 41 33 / .2) 75%); }
.band > .copy { position: relative; grid-column: 1; }
.band > .art { grid-column: 2; }
footer { display: flex; align-items: center; justify-content: space-between; padding: 0 72px; background: #102921; color: #f5efde; font: 20px PlexMono; letter-spacing: .08em; text-transform: uppercase; border-top: 2px solid #12291f; }
footer b { font: 600 22px Plex; letter-spacing: 0; text-transform: none; padding: 10px 16px; border-radius: 4px; background: #fff8e8; color: #12291f; }
${house ? `
.band { grid-template-columns: 480px 1fr; background: url("file://${join(root, "public/field-book/history/plaster.webp")}") 0 0 / 640px, #a5d2d6; background-blend-mode: soft-light, normal; }
.band h1 { font-size: 60px; }
.band p { max-width: 26ch; }
.band > .art { position: absolute; right: 44px; bottom: 0; width: 640px; }
.art svg { display: block; overflow: visible; }
.art .thread { fill: none; stroke: #5e4a35; stroke-width: 2.4; }
.art .lids { display: none; }
.art text { font: 500 47px PlexMono; letter-spacing: -.04em; text-anchor: middle; fill: #2a2018; }
` : ""}
</style>
<section class="band">
  ${hero ? '<div class="hero"></div>' : ""}
  <div class="copy">
    <div class="kicker">${escape(kicker)}</div>
    <h1>${hero ? title : escape(title)}</h1>
    ${text ? `<p>${escape(text)}</p>` : ""}
  </div>
  ${art ? `<div class="art">${art}</div>` : ""}
</section>
<footer><span>Daniel Madeley · Computational engineer</span><b>danielcmadeley.com</b></footer>`;

const out = join(root, "public/og");
mkdirSync(out, { recursive: true });
const work = mkdtempSync(join(tmpdir(), "og-"));
const render = (name, html) => {
  const page = join(work, `${name}.html`);
  writeFileSync(page, html);
  execFileSync(chromium, ["--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
    "--virtual-time-budget=3000", "--window-size=1200,630", `--screenshot=${join(out, `${name}.png`)}`, `file://${page}`], { stdio: "ignore" });
  console.log(`public/og/${name}.png`);
};

if (process.argv[2] !== "history") render("default", card({
  hero: true,
  kicker: "Computational engineer · England",
  title: "Build. Check.<br><em>Repeat.</em>",
  text: "Software for structural engineering that you can check, with notes on how it is built.",
}));
render("history", card({
  kicker: "Field Book",
  title: "A history of computational design",
  text: "One roof, from pencil drawings to parametric models and AI.",
  art: houseArt(),
  house: true,
}));

const notes = join(root, "src/content/writing");
for (const file of process.argv[2] === "history" ? [] : readdirSync(notes).filter((f) => f.endsWith(".md"))) {
  const data = frontmatter(join(notes, file));
  if (data.status !== "published") continue;
  const date = new Date(data.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const id = file.replace(/\.md$/, "");
  render(id, card({ kicker: `04 / Writing — ${date}`, title: data.title, text: data.summary, art: pageArt(`writing/${id}`) }));
}
