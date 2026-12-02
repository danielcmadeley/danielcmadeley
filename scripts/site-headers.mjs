/** Cloudflare Workers Assets `_headers` for security + indexing controls. */

const SECURITY = [
  "X-Content-Type-Options: nosniff",
  "Referrer-Policy: strict-origin-when-cross-origin",
  "X-Frame-Options: DENY",
  "Strict-Transport-Security: max-age=31536000; includeSubDomains; preload",
  "Permissions-Policy: accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy: same-origin",
  "Cross-Origin-Resource-Policy: same-origin",
  // Same-origin fonts + Astro CSS. No third-party script/style hosts.
  "Content-Security-Policy: default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; img-src 'self' data: blob:; font-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; worker-src 'self' blob:; media-src 'self'; upgrade-insecure-requests",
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
/favicon.svg
  Cache-Control: public, max-age=604800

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
  // Crawlers must be able to read a draft page's noindex directive.
  return `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap-index.xml\n`;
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
        const { writeFile } = await import("node:fs/promises");
        const indexable = Boolean(site);
        await writeFile(
          new URL("_headers", dir),
          buildHeaders({ indexable }),
          "utf8",
        );
      },
    },
  };
}
