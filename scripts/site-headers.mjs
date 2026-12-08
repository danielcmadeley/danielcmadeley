/** Cloudflare Workers Assets `_headers` for security + indexing controls. */

const SECURITY = [
  "X-Content-Type-Options: nosniff",
  "Referrer-Policy: strict-origin-when-cross-origin",
  "X-Frame-Options: DENY",
  "Strict-Transport-Security: max-age=31536000; includeSubDomains; preload",
  "Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy: same-origin",
  "Cross-Origin-Resource-Policy: same-origin",
  // Same-origin fonts + Astro CSS. The one third-party host is Cloudflare Web Analytics
  // (cookieless beacon script, and the endpoint it reports to).
  "Content-Security-Policy: default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; img-src 'self' data: blob:; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; worker-src 'self' blob:; media-src 'self'; upgrade-insecure-requests",
];

const ASSET_TYPES = `
# Fingerprinted Astro assets — cache hard at the edge.
/_astro/*
  Cache-Control: public, max-age=31536000, immutable

# Village art (not the /village/ page itself), fonts, and writing screenshots.
/village/*.png
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
/village/*.webp
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
/village/*.jpg
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
/village/*.js
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
/field-book/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/writing/*.webp
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
/llms.txt
  Content-Type: text/plain; charset=utf-8
/llms-full.txt
  Content-Type: text/plain; charset=utf-8
/favicon.ico
  Cache-Control: public, max-age=604800
/favicon-*.png
  Cache-Control: public, max-age=604800
/icon-*.png
  Cache-Control: public, max-age=604800
/apple-touch-icon.png
  Cache-Control: public, max-age=604800
# The search menu's full-text index; short-lived so new writing shows up in search the same day.
/search-index.json
  Content-Type: application/json; charset=utf-8
  Cache-Control: public, max-age=3600, stale-while-revalidate=86400

# Tiled maps are JSON; label them so Cloudflare compresses them.
/village/*.tmj
  Content-Type: application/json; charset=utf-8
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
/village/interiors/*.tmj
  Content-Type: application/json; charset=utf-8
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
`.trim();

/**
 * @param {{ indexable?: boolean }} [opts]
 * @returns {string}
 */
export function buildHeaders({ indexable = false } = {}) {
  const lines = ["/*", ...SECURITY.map((h) => `  ${h}`)];
  if (!indexable) {
    lines.push("  X-Robots-Tag: noindex, nofollow");
  }
  // Do not set Cache-Control on `/*` — Cloudflare merges matching rules, which
  // would concatenate with the long-lived asset TTLs below. HTML keeps the
  // Workers Assets default: public, max-age=0, must-revalidate.
  return `${lines.join("\n")}\n\n${ASSET_TYPES}\n`;
}

/**
 * @param {{ indexable?: boolean, site?: string | URL }} [opts]
 * @returns {string}
 */
export function buildRobotsTxt({
  indexable = false,
  site,
} = {}) {
  if (!indexable || !site) {
    return "User-agent: *\nDisallow: /\n";
  }
  const origin = String(site).replace(/\/$/, "");
  // Crawlers must be able to read a draft page's noindex directive, so nothing is disallowed.
  return [
    "# Search engines and AI assistants are welcome to read, cite and learn from this site.",
    "# Content signals (https://contentsignals.org): search, answers (ai-input) and training (ai-train).",
    "# A guide for language models: " + origin + "/llms.txt",
    "",
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
    "Allow: /",
    "",
    "# Named so that a stricter upstream default (a CDN's managed robots.txt) never shuts them out.",
    ...AI_CRAWLERS.map((agent) => `User-agent: ${agent}`),
    "Content-Signal: search=yes, ai-input=yes, ai-train=yes",
    "Allow: /",
    "",
    `Sitemap: ${origin}/sitemap-index.xml`,
    "",
  ].join("\n");
}

/** Answer-engine, AI search and training crawlers, by their published user-agent tokens. */
export const AI_CRAWLERS = [
  "OAI-SearchBot", "ChatGPT-User", "GPTBot",
  "Claude-SearchBot", "Claude-User", "ClaudeBot",
  "PerplexityBot", "Perplexity-User",
  "Google-Extended", "Applebot", "Applebot-Extended",
  "bingbot", "DuckAssistBot", "Amazonbot", "meta-externalagent", "MistralAI-User", "CCBot",
];

/**
 * Markdown copies of the writing share their article's canonical URL (an HTTP Link header, as a
 * text file has no <head>), so search engines credit the HTML page and never index both.
 * @param {string[]} slugs
 * @param {string | URL | undefined} site
 */
export function markdownHeaders(slugs, site) {
  const origin = String(site ?? "https://danielcmadeley.com").replace(/\/$/, "");
  return slugs
    .map((slug) => `/writing/${slug}.md\n  Content-Type: text/markdown; charset=utf-8\n  Link: <${origin}/writing/${slug}/>; rel="canonical"`)
    .join("\n");
}

/** @returns {import('astro').AstroIntegration} */
export function siteHeadersIntegration() {
  /** @type {URL | undefined} */
  let site;
  return {
    name: "site-headers",
    hooks: {
      "astro:config:done": ({ config }) => {
        site = config.site;
      },
      "astro:build:done": async ({ dir }) => {
        const { readdir, writeFile } = await import("node:fs/promises");
        const indexable = Boolean(site);
        const slugs = (await readdir(new URL("writing/", dir))).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3));
        await writeFile(
          new URL("_headers", dir),
          `${buildHeaders({ indexable })}\n${markdownHeaders(slugs, site)}\n`,
          "utf8",
        );
      },
    },
  };
}
