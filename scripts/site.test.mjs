import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { assertReleaseReady } from "./release-gate.mjs";

const files = readdirSync("dist", { recursive: true }).filter((p) =>
  p.endsWith(".html"),
);
const read = (file) => readFileSync(join("dist", file), "utf8");

// Ten fixed pages (including the Making Structures index), plus one per case
// study and one per published article.
const caseStudies = readdirSync("src/content/work").filter((name) => name.endsWith(".md")).length;
const publishedPosts = readdirSync("src/content/writing").filter(
  (name) =>
    name.endsWith(".md") &&
    /^status:\s*published\s*$/m.test(readFileSync(join("src/content/writing", name), "utf8")),
).length;

test("every page has initial HTML content and unique metadata", () => {
  assert.equal(files.length, 10 + caseStudies + publishedPosts);
  const titles = new Set();
  for (const file of files) {
    const html = read(file);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, file);
    assert.match(html, /name="description" content="[^"]+"/, file);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title, file);
    assert.ok(!titles.has(title), `Duplicate title: ${title}`);
    titles.add(title);
  }
});

test("content pages offer studio navigation, shortcuts, and the village", () => {
  for (const file of [
    "studio/index.html",
    "work/index.html",
    "writing/index.html",
    "contact/index.html",
    "work/ai-structures/index.html",
    "404.html",
  ]) {
    const html = read(file);
    assert.match(html, /href="\/studio\/"/, file);
    assert.match(html, /aria-keyshortcuts="V"[^>]*href="\/village\/"|href="\/village\/"[^>]*aria-keyshortcuts="V"/, file);
    assert.match(html, /aria-keyshortcuts="W"/, file);
    assert.match(html, /aria-keyshortcuts="R"/, file);
    assert.match(html, /aria-keyshortcuts="C"/, file);
    assert.match(html, /data-console-open/, file);
    assert.match(html, /id="site-console"/, file);
    assert.match(html, /content-nav/, file);
    assert.match(html, /aria-label="Site"/, file);
  }
  assert.match(read("404.html"), /Back to the start/);
  assert.match(read("404.html"), /href="\/village\/"/);
  assert.doesNotMatch(read("index.html"), /content-nav/);
});

test("workshop, library and post office pages carry their place framing", () => {
  assert.match(read("work/index.html"), /Work/);
  assert.match(read("work/index.html"), /project-list|work-index/);
  assert.match(read("writing/index.html"), /class="page column"/);
  assert.match(read("writing/index.html"), /blog-side/);
  assert.match(read("writing/index.html"), /writing-index-title/);
  assert.match(read("writing/index.html"), /src="\/writing-filter\.js"/);
  assert.doesNotMatch(read("writing/index.html"), /<script type="module">/);
  assert.match(read("writing/index.html"), /Building this Cotswolds portfolio/);
  assert.match(read("contact/index.html"), /Contact|Work with me/);
  assert.match(read("contact/index.html"), /mailto:daniel@madeleydesignstudio\.com/);
  assert.match(read("contact/index.html"), /work-with/);
});

test("no page relies on an inline module, which the site policy blocks", () => {
  for (const file of files) {
    assert.doesNotMatch(read(file), /<script type="module">/, file);
    assert.match(read(file), /data-command-root/, file);
    assert.match(read(file), /data-search-open/, file);
  }
});

test("writing articles use the same page shell as Work and Contact", () => {
  for (const file of files.filter((name) => /^writing\/[^/]+\/index\.html$/.test(name))) {
    const html = read(file);
    assert.match(html, /class="page column"/, file);
    assert.doesNotMatch(html, /article-shell editorial/, file);
    assert.match(html, /class="page-head"/, file);
  }
  assert.match(read("work/index.html"), /class="page column(?: [^"]+)?"/, "the shared shell, with room for a page scope class");
  assert.match(read("contact/index.html"), /class="page wrap(?: [^"]+)?"/, "the shared shell, with room for a page scope class");
});

test("the first library article is published and linked from the writing index", () => {
  const article = read("writing/building-this-site/index.html");
  assert.match(article, /Building this Cotswolds portfolio/);
  assert.match(article, /game-first/);
  assert.match(article, /Astro/);
  assert.match(article, /Phaser/);
  assert.match(article, /class="page column"/);
  assert.match(article, /village-day\.webp/);
  assert.match(article, /village-dusk\.webp/);
  assert.match(article, /workshop\.webp/);
  assert.match(article, /library\.webp/);
  assert.match(article, /min read/);
  assert.match(read("writing/index.html"), /href="\/writing\/building-this-site\/"/);
});

test("every local HTML link and fragment resolves in the build", () => {
  for (const file of files) {
    const html = read(file);
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      if (href.startsWith("#")) {
        assert.ok(html.includes(`id="${href.slice(1)}"`), `${file}: ${href}`);
      } else if (href.startsWith("/")) {
        const [withQuery, fragment] = href.split("#");
        const path = withQuery.split("?")[0];
        const target = path.endsWith("/")
          ? `${path.slice(1)}index.html`
          : path.slice(1);
        assert.ok(existsSync(join("dist", target)), `${file}: ${href}`);
        if (fragment)
          assert.ok(read(target).includes(`id="${fragment}"`), href);
      }
    }
  }
});

test("draft pages and default build consistently prevent indexing", () => {
  for (const file of files)
    assert.match(read(file), /name="robots" content="noindex, nofollow"/, file);
  // Drafts carry the notice; approved studies say so instead.
  for (const file of files.filter((f) => /^work\/.+\/index.html$/.test(f))) {
    const slug = file.split("/")[1];
    const source = readFileSync(`src/content/work/${slug}.md`, "utf8");
    const approved = /^status:\s*approved\s*$/m.test(source);
    assert.match(
      read(file),
      approved ? /Status:<\/dt><dd>Approved/ : /Not approved for publication/,
      file,
    );
  }
  assert.match(readFileSync("dist/robots.txt", "utf8"), /Disallow: \//);
  assert.match(
    readFileSync("dist/_headers", "utf8"),
    /X-Robots-Tag: noindex, nofollow/,
  );
  assert.throws(assertReleaseReady, /Release blocked/);
});

test("About preserves the original Field Book, work, and personal sections", () => {
  const html = read("about/index.html");
  assert.match(html, /<h1 id="fb-hero-title"[^>]*>Show the <em[^>]*>workings\.<\/em><\/h1>/);
  assert.match(html, /id="manifesto"/);
  assert.match(html, /data-fb-watch[^>]*hidden|hidden[^>]*data-fb-watch/, "Watch only appears once the film can play");
  for (const id of ["start", "methods", "work", "field-notes", "village", "contact"]) assert.match(html, new RegExp(`id="${id}"`), id);
  for (const name of ["Abacus", "Wind load engine", "Struxure"]) assert.ok(html.includes(name), name);
  assert.match(html, /<dialog class="fb-index"/);
  assert.match(html, /href="\/village\/"/);
  assert.match(html, /href="\/work\/"/);
  assert.match(html, /href="\/contact\/"/);
  assert.match(html, /data-search-open/);
  assert.match(html, /"@type":"WebSite"/);
  assert.doesNotMatch(html, /id="village-overlay"/);
  assert.doesNotMatch(html, /(?:src|href)="[^"]*(?:game\.|phaser)/i);
  assert.doesNotMatch(html, /<script(?![^>]*(?:src=|type="application\/ld\+json"))[^>]*>[^<]/, "no inline executable scripts");
});

test("home tells the history with six floors and a statically readable solution", () => {
  const html = read("index.html");
  assert.match(html, /<h1[^>]*>Going <em[^>]*>down\.<\/em><\/h1>/);
  assert.match(html, /pulls 12\.0 kN\. Yours is 24 m wide and pulls 14\.4 kN/);
  assert.match(html, /href="\/about\/"/);
  assert.match(html, /data-watch[^>]*hidden|hidden[^>]*data-watch/, "Watch only appears once it can play");
  assert.match(html, /data-search-open[^>]*hidden|hidden[^>]*data-search-open/, "search only appears once it can open");
  assert.doesNotMatch(html, /hero-duo|id="village-overlay"|(?:src|href)="[^"]*(?:game\.|phaser)/i);
  const chapters = ["forces", "analysis", "constraints", "spreadsheet", "fabrication", "check"];
  let previous = -1;
  for (const id of chapters) {
    const current = html.indexOf(`id="${id}"`);
    assert.ok(current > previous, id);
    assert.equal(html.split(`id="${id}"`).length, 2, id);
    assert.ok(html.includes(`href="#${id}"`), id);
    previous = current;
  }
  for (let n = 1; n <= 7; n++) assert.ok(html.includes(`id="source-${n}"`));
  const text = html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
  const deep = JSON.parse(read("search-index.json"));
  const floors = deep.sections.filter(section => section.parent === "/");
  assert.deepEqual(floors.map(section => section.href), chapters.map(id => `/#${id}`));
  for (const floor of floors) assert.ok(text.includes(floor.title), `search names a floor as the page does: ${floor.title}`);
});

test("home publishes no local comparison and keeps its old links working", () => {
  const html = read("index.html");
  assert.ok(!existsSync("dist/previews"), "previews stay local");
  assert.doesNotMatch(html, /\/previews\/|Compare homepages/);
  for (const id of ["manifesto", "methods", "work", "field-notes", "village", "contact"])
    assert.match(html, new RegExp(`id="${id}"[^>]*>This section has moved to <a href="/about/#${id}"`), id);
  assert.match(html, /id="lineage"/);
});

test("home paints every floor from local artwork, and the Index reuses it", () => {
  const html = read("index.html");
  const root = "/field-book/history/house/";
  for (const id of ["forces", "analysis", "constraints", "spreadsheet", "fabrication", "check", "hall"])
    assert.ok(html.includes(`${root}${id}-840.webp 840w, ${root}${id}.webp 1500w`), id);
  for (const id of ["forces", "analysis", "constraints", "spreadsheet", "fabrication", "check"])
    assert.ok(html.includes(`src="${root}${id}-840.webp"`), `Index ${id}`);
  const used = new Set(html.match(/\/field-book\/history\/house\/[\w-]+\.webp/g));
  assert.ok(used.size > 20);
  for (const path of used) assert.ok(existsSync(join("dist", path)), path);
});

test("the village lives at /village/, and the studio welcome lives with the content pages", () => {
  const html = read("village/index.html");
  for (const href of ["/work/", "/writing/", "/contact/"]) {
    assert.ok(html.includes(`href="${href}"`), href);
  }
  assert.match(html, /<noscript>/);
  assert.match(html, /id="village-overlay"[^>]*role="dialog"/);
  assert.match(html, /src="\/village\/early-boot\.js"/);
  assert.doesNotMatch(html, /(?:src|href)="[^"]*(?:game\.|phaser)/i);
  assert.match(html, /class="village-minimap" aria-label="Map of the places from my life"/);
  assert.equal((html.match(/data-visit="/g) ?? []).length, 9, "a travel button for every place");
  assert.equal((html.match(/data-slot="/g) ?? []).length, 9, "a hotbar slot for every souvenir");
  assert.match(html, /class="village-portrait"/);
  for (const city of ["Derby", "Nottingham", "Leeds", "Cardiff", "Reading", "London", "Oxford", "Cotswolds", "Peak District"]) assert.ok(html.includes(city), city);
  assert.doesNotMatch(html, /Welcome to/);
  assert.doesNotMatch(html, /Engineering ideas/);
  assert.doesNotMatch(html, /aria-label="Main navigation"/);
  assert.match(html, /href="\/about\/"/);
  assert.match(html, /href="\/studio\/"/);

  const studio = read("studio/index.html");
  assert.match(studio, /Software an engineer can check/);
  assert.match(studio, /Three ways into my work/);
  assert.match(studio, /https:\/\/madeleydesignstudio\.com\//);
  assert.match(read("writing/index.html"), /href="https:\/\/madeleydesignstudio\.com\/"/);
  assert.match(studio, /id="writing-title"/);
  assert.match(studio, /id="work-title"/);
  assert.match(studio, /href="\/writing\/building-this-site\/"/);
  assert.doesNotMatch(studio, /id="village-overlay"/);
});

test("default review build ships security headers", () => {
  const headers = readFileSync("dist/_headers", "utf8");
  for (const needle of [
    "Strict-Transport-Security:",
    "Content-Security-Policy:",
    "X-Frame-Options: DENY",
    "Permissions-Policy:",
    "Cross-Origin-Opener-Policy: same-origin",
    "Cross-Origin-Resource-Policy: same-origin",
    "X-Robots-Tag: noindex, nofollow",
    "/_astro/*",
    "font-src 'self'",
  ]) {
    assert.match(headers, new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
  assert.doesNotMatch(headers, /fonts\.googleapis|fonts\.gstatic/);
  assert.match(read("index.html"), /href="\/fonts\/fonts\.css"/);
});


test("the game starts behind an accessible loading screen, never a daylight map image", () => {
  const html = read("village/index.html");
  assert.match(html, /id="village-overlay"[^>]*aria-busy="true"/);
  assert.match(html, /class="village-loading"[^>]*role="status"/);
  assert.match(html, /Opening the world/);
  assert.equal((html.match(/data-village-controls inert/g) ?? []).length, 3);
  assert.doesNotMatch(html, /<img[^>]*poster|<source[^>]*poster|<link[^>]*imagesrcset=[^>]*poster/);
});

test("the search panel fills a phone screen instead of keeping the desktop centring", () => {
  // The panel is centred with a transform on wide screens. The phone rule must reset transform itself: the minifier
  // folds separate transform and translate declarations into one transform, so resetting translate alone is not enough.
  const css = readdirSync("dist/_astro").filter((file) => file.endsWith(".css")).map((file) => readFileSync(join("dist/_astro", file), "utf8")).join("\n");
  const phone = css.match(/\.command-dialog\.search-panel\{--search-gap:\.9rem[^}]*\}/);
  assert.ok(phone, "the phone rule for the search panel is in the built CSS");
  assert.match(phone[0], /transform:(none|translate\(0(px)?,\s*0(px)?\))/, "the phone rule resets transform");
});

test('checks and builds never share the dev server\'s dependency cache', () => {
  const config = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
  assert.match(config, /cacheDir: `node_modules\/\.vite\/\$\{process\.env\.NODE_ENV/);
});

test('dev pre-bundles every library the lazily loaded search imports', () => {
  // A library missing here is only found when search first opens, and dev then answers 504 (Outdated Optimize Dep).
  const config = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
  const include = config.match(/optimizeDeps:\s*{\s*include:\s*\[([^\]]*)\]/)?.[1] ?? '';
  const menu = readFileSync(new URL('../src/components/CommandMenu.tsx', import.meta.url), 'utf8');
  const libraries = [...menu.matchAll(/^import .* from '([^'.][^']*)';$/gm)].map(match => match[1]);
  assert.ok(libraries.length >= 4);
  for (const library of libraries) assert.ok(include.includes(`"${library}"`), `${library} is missing from optimizeDeps.include`);
});
