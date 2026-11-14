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
  output: "static",
  trailingSlash: "always",
  site: process.env.PUBLIC_SITE_URL || undefined,
  vite: { build: { chunkSizeWarningLimit: 1600 } },
  integrations: [
    react(),
    siteHeadersIntegration(),
    sitemap({
      filter: (page) =>
        !draftWorkPaths.some((path) => page.includes(path)),
    }),
  ],
});
