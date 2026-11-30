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

const card = ({ kicker, title, text }) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Fraunces; src: ${font("fraunces-latin-400-normal.woff2")}; }
@font-face { font-family: Plex; src: ${font("ibm-plex-sans-latin-400-normal.woff2")}; }
@font-face { font-family: Plex; font-weight: 500; src: ${font("ibm-plex-sans-latin-500-normal.woff2")}; }
@font-face { font-family: PlexMono; src: ${font("ibm-plex-mono-latin-500-normal.woff2")}; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; display: grid; grid-template-columns: 1fr 420px; background: #faf9f6; color: #21201c; font-family: Plex; }
.copy { display: flex; flex-direction: column; padding: 72px 64px 64px 80px; }
.kicker { font: 22px PlexMono; color: #8d8d86; }
h1 { margin-top: 36px; font: 400 ${title.length > 48 ? 58 : 68}px/1.08 Fraunces; letter-spacing: -0.02em; text-wrap: balance; }
p { margin-top: 28px; font-size: 26px; line-height: 1.45; color: #63635e; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.by { margin-top: auto; display: flex; flex-direction: column; gap: 2px; font-size: 24px; line-height: 1.35; }
.by b { font-weight: 500; }
.by span { color: #8d8d86; }
.world { background: url("file://${join(root, "public/village/poster.png")}") 38% 42% / auto no-repeat; image-rendering: pixelated; border-left: 1px solid #e4e2dc; }
</style>
<div class="copy">
  <div class="kicker">${escape(kicker)}</div>
  <h1>${escape(title)}</h1>
  ${text ? `<p>${escape(text)}</p>` : ""}
  <div class="by"><b>Daniel Madeley</b><span>Computational engineer · danielcmadeley.com</span></div>
</div>
<div class="world"></div>`;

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

render("default", card({
  kicker: "danielcmadeley.com",
  title: "Checkable software for structural engineering",
  text: "Frame editors, geospatial tools and interactive models. Notes on how I build them, test them and design the screen that explains the result.",
}));
const notes = join(root, "src/content/writing");
for (const file of readdirSync(notes).filter((f) => f.endsWith(".md"))) {
  const data = frontmatter(join(notes, file));
  if (data.status !== "published") continue;
  const date = new Date(data.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  render(file.replace(/\.md$/, ""), card({ kicker: `Writing · ${date}`, title: data.title, text: data.summary }));
}
