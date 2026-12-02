import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import react from "@astrojs/react";
import { assertReleaseReady } from "./scripts/release-gate.mjs";
import { siteHeadersIntegration } from "./scripts/site-headers.mjs";

if (process.env.SITE_RELEASE === "true") assertReleaseReady();

/** Draft case-study URLs stay out of the sitemap even when the site is indexable. */
const draftWorkPaths = [
  "/work/ai-structures/",
  "/work/heathrow-surveying-app/",
  "/work/stage-2-carbon-tool/",
];

export default defineConfig({
  // Dev server reachable over Tailscale (MagicDNS names end in .ts.net).
  server: { allowedHosts: [".ts.net"] },
  output: "static",
  trailingSlash: "always",
  site: process.env.PUBLIC_SITE_URL || undefined,
  // Never inline scripts, however small: the production CSP allows only same-origin script files.
  vite: {
    build: { chunkSizeWarningLimit: 1600, assetsInlineLimit: (file) => (/\.[cm]?[jt]sx?$/.test(file) ? false : undefined) },
    // Lazily imported (the village game, the homepage film): pre-bundle them so dev never serves a stale-hash 504.
    optimizeDeps: { include: ["phaser", "gsap", "gsap/ScrollTrigger", "gsap/Draggable", "gsap/InertiaPlugin", "lenis"] },
  },
  integrations: [
    react(),
    siteHeadersIntegration(),
    sitemap({
      filter: (page) =>
        !draftWorkPaths.some((path) => page.includes(path)),
    }),
  ],
});
