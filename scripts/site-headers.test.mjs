import { test } from "node:test";
import assert from "node:assert/strict";
import { buildHeaders, buildRobotsTxt } from "./site-headers.mjs";

test("review headers keep noindex and include the security suite", () => {
  const headers = buildHeaders({ indexable: false });
  assert.match(headers, /X-Robots-Tag: noindex, nofollow/);
  assert.match(headers, /Strict-Transport-Security: max-age=31536000/);
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /script-src 'self'/);
  assert.doesNotMatch(headers, /unsafe-eval/);
  assert.doesNotMatch(headers, /fonts\.googleapis|fonts\.gstatic/);
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /Permissions-Policy:/);
  assert.match(headers, /Cross-Origin-Opener-Policy: same-origin/);
  assert.match(headers, /\/_astro\/\*/);
  assert.match(headers, /max-age=31536000, immutable/);
});

test("production headers drop the blanket noindex tag", () => {
  const headers = buildHeaders({ indexable: true });
  assert.doesNotMatch(headers, /X-Robots-Tag/);
  assert.match(headers, /Strict-Transport-Security:/);
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /\/fonts\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/);
});

test("robots.txt allows indexing only when the site is public", () => {
  assert.equal(
    buildRobotsTxt({ indexable: false }),
    "User-agent: *\nDisallow: /\n",
  );
  const prod = buildRobotsTxt({
    indexable: true,
    site: "https://danielcmadeley.com",
    draftPaths: ["/work/ai-structures/"],
  });
  assert.match(prod, /Allow: \//);
  assert.match(prod, /Disallow: \/work\/ai-structures\//);
  assert.match(prod, /Sitemap: https:\/\/danielcmadeley\.com\/sitemap-index\.xml/);
});
