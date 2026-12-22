import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import react from "@astrojs/react";
import { assertReleaseReady } from "./scripts/release-gate.mjs";
import { siteHeadersIntegration } from "./scripts/site-headers.mjs";
import { readdirSync, readFileSync } from "node:fs";

if (process.env.SITE_RELEASE === "true") assertReleaseReady();

/** Draft case-study URLs stay out of the sitemap even when the site is indexable. */
const draftWorkPaths = [
  "/work/ai-structures/",
  "/work/heathrow-surveying-app/",
  "/work/stage-2-carbon-tool/",
];

/**
 * Real change dates for the sitemap: each published note's `updated` (or `date`), and the newest
 * of those for the pages that list them. Pages without a dated source get no lastmod, as a
 * guessed one teaches search engines to ignore the field.
 */
function writingDates() {
  const dir = "./src/content/writing/";
  const dates = new Map();
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
    const front = readFileSync(dir + file, "utf8").split(/^---$/m)[1] ?? "";
    const field = (name) => front.match(new RegExp(`^${name}:\\s*["']?([^"'\\n]+)`, "m"))?.[1]?.trim();
    if (field("status") !== "published") continue;
    dates.set(`/writing/${file.replace(/\.md$/, "")}/`, new Date(field("updated") ?? field("date")));
  }
  const newest = new Date(Math.max(...[...dates.values()].map(Number)));
  for (const path of ["/", "/about/", "/writing/", "/studio/"]) dates.set(path, newest);
  return dates;
}
const lastmod = writingDates();

export default defineConfig({
  // Dev server reachable over Tailscale (MagicDNS names end in .ts.net).
  server: { allowedHosts: [".ts.net"] },
  output: "static",
  trailingSlash: "always",
  site: process.env.PUBLIC_SITE_URL || undefined,
  // Never inline scripts, however small: the production CSP allows only same-origin script files.
  vite: {
    // Astro runs check, sync and build as production. Sharing one cache with them swaps production React in under a
    // running dev server, which breaks site search (504, or "_jsxDEV is not a function"). Keep the two apart.
    cacheDir: `node_modules/.vite/${process.env.NODE_ENV === "production" ? "production" : "development"}`,
    build: { chunkSizeWarningLimit: 1600, assetsInlineLimit: (file) => (/\.[cm]?[jt]sx?$/.test(file) ? false : undefined) },
    // Lazily imported (the village game, the homepage film, site search): pre-bundle them so dev never serves a stale-hash 504.
    optimizeDeps: {
      include: [
        "phaser", "gsap", "gsap/ScrollTrigger", "gsap/Draggable", "gsap/InertiaPlugin", "lenis",
        "react", "react-dom/client", "cmdk", "@radix-ui/react-dialog",
      ],
    },
  },
  integrations: [
    react(),
    siteHeadersIntegration(),
    sitemap({
      filter: (page) =>
        !draftWorkPaths.some((path) => page.includes(path)),
      serialize: (item) => {
        const date = lastmod.get(new URL(item.url).pathname);
        return date ? { ...item, lastmod: date.toISOString() } : item;
      },
    }),
  ],
});
