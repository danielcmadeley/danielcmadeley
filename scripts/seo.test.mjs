// Search and answer-engine metadata: one connected schema.org graph per page, llms.txt, Markdown
// copies and a crawler policy that welcomes AI assistants. Runs against the review build in dist/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { AI_CRAWLERS, buildRobotsTxt, markdownHeaders } from "./site-headers.mjs";

const pages = readdirSync("dist", { recursive: true }).filter((p) => p.endsWith(".html"));
const read = (file) => readFileSync(join("dist", file), "utf8");
const published = readdirSync("src/content/writing")
  .filter((name) => /^status:\s*published\s*$/m.test(readFileSync(join("src/content/writing", name), "utf8")))
  .map((name) => name.replace(/\.md$/, ""));
const graphOf = (html) => {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)];
  assert.equal(blocks.length, 1, "one JSON-LD graph per page");
  return JSON.parse(blocks[0][1])["@graph"];
};

test("every page publishes one graph that names the same Person, Studio and WebSite", () => {
  for (const file of pages) {
    const nodes = graphOf(read(file));
    const ids = nodes.map((node) => node["@id"]);
    for (const id of ["https://danielcmadeley.com/#person", "https://danielcmadeley.com/#website", "https://danielcmadeley.com/#studio"])
      assert.ok(ids.includes(id), `${file} is missing ${id}`);
  }
});

test("pages describe themselves with the right schema type", () => {
  const types = (file) => graphOf(read(file)).flatMap((node) => [node["@type"]].flat());
  assert.ok(types("about/index.html").includes("ProfilePage"));
  assert.ok(types("studio/index.html").includes("WebPage"));
  const homepage = graphOf(read("index.html"));
  assert.match(homepage.find(node => node["@type"] === "WebPage").about.name, /Computational design/);
  assert.match(homepage.find(node => node["@type"] === "Person").mainEntityOfPage, /\/about\/$/);
  assert.ok(types("contact/index.html").includes("ContactPage"));
  assert.ok(types("writing/index.html").includes("Blog"));
  assert.ok(types("village/index.html").includes("VideoGame"));
  for (const id of published) {
    const nodes = graphOf(read(`writing/${id}/index.html`));
    const post = nodes.find((node) => node["@type"] === "BlogPosting");
    assert.ok(post, id);
    assert.equal(post.author["@id"], "https://danielcmadeley.com/#person");
    assert.ok(post.datePublished && post.dateModified, id);
    assert.ok(nodes.some((node) => node["@type"] === "BreadcrumbList"), id);
  }
});

test("search descriptions fit a result and titles stay readable", () => {
  for (const file of pages) {
    const html = read(file);
    const description = html.match(/name="description" content="([^"]+)"/)[1].replaceAll("&amp;", "&");
    assert.ok(description.length <= 170, `${file}: description is ${description.length} characters`);
    const title = html.match(/<title>([^<]*)<\/title>/)[1].replaceAll("&amp;", "&");
    assert.ok(title.length <= 65, `${file}: title is ${title.length} characters`);
  }
});

test("every page names the Field Book favicon set, and the files are there", () => {
  for (const file of ["favicon.ico", "favicon-96.png", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"])
    assert.ok(readdirSync("public").includes(file), `public/${file}`);
  for (const file of pages) {
    const html = read(file);
    assert.match(html, /<link rel="icon" href="\/favicon\.ico"/, file);
    assert.match(html, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png"/, file);
  }
  const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
  assert.ok(manifest.icons.some((icon) => icon.purpose === "maskable"), "a maskable icon for Android");
});

test("every published note shares its own social card", () => {
  const cards = readdirSync("public/og");
  for (const id of published) assert.ok(cards.includes(`${id}.png`), `public/og/${id}.png (run npm run og)`);
});

test("each published note has a Markdown copy that credits the author and links the canonical page", () => {
  for (const id of published) {
    const md = readFileSync(`dist/writing/${id}.md`, "utf8");
    assert.match(md, /^# /);
    assert.match(md, /Author: Daniel Madeley/);
    assert.match(md, new RegExp(`Canonical URL: https://danielcmadeley\\.com/writing/${id}/`));
    assert.match(read(`writing/${id}/index.html`), new RegExp(`rel="alternate" type="text/markdown"[^>]*href="/writing/${id}\\.md"`));
  }
  assert.match(markdownHeaders(["a-note"], "https://danielcmadeley.com"), /\/writing\/a-note\.md\n {2}Content-Type: text\/markdown; charset=utf-8\n {2}Link: <https:\/\/danielcmadeley\.com\/writing\/a-note\/>; rel="canonical"/);
});

test("llms.txt follows the llmstxt.org shape and lists only published writing", () => {
  const llms = readFileSync("dist/llms.txt", "utf8");
  assert.match(llms, /^# Daniel Madeley\n\n> .+\n/);
  for (const section of ["## About", "## Writing", "## Work", "## Optional"]) assert.ok(llms.includes(section), section);
  for (const id of published) assert.ok(llms.includes(`/writing/${id}.md`), id);
  assert.doesNotMatch(llms, /reading-room/, "drafts stay out");
  const full = readFileSync("dist/llms-full.txt", "utf8");
  assert.ok(full.startsWith(llms));
  assert.equal(full.split("\n- Author: Daniel Madeley").length - 1, published.length);
});

test("production robots.txt welcomes search and AI crawlers, with content signals", () => {
  const robots = buildRobotsTxt({ indexable: true, site: "https://danielcmadeley.com" });
  assert.doesNotMatch(robots, /Disallow/);
  assert.match(robots, /Content-Signal: search=yes, ai-input=yes, ai-train=yes/);
  for (const agent of ["OAI-SearchBot", "GPTBot", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended"]) {
    assert.ok(AI_CRAWLERS.includes(agent), agent);
    assert.match(robots, new RegExp(`^User-agent: ${agent}$`, "m"));
  }
  assert.equal(buildRobotsTxt({ indexable: false }), "User-agent: *\nDisallow: /\n", "review builds stay closed");
});

test("the IndexNow key file matches the key the script submits", () => {
  const key = readFileSync("scripts/indexnow.mjs", "utf8").match(/const KEY = "([0-9a-f]{32})"/)[1];
  assert.equal(readFileSync(`public/${key}.txt`, "utf8"), key);
});
