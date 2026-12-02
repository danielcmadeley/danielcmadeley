# Deployment (Alchemy + Cloudflare)

The site is a static Astro build deployed as Cloudflare Worker static assets via [Alchemy](https://alchemy.run) (`alchemy.run.ts`). This replaces a separate Cloudflare Pages project; custom domains and `_headers` still work through Workers Assets.

## Stages

| Stage | Command | URL |
| --- | --- | --- |
| `preview` | `npm run deploy -- --stage preview` | `*.workers.dev` review URL |
| `prod` | `npm run deploy -- --stage prod --yes` | https://danielcmadeley.com (`www` → apex) |

Default local and preview builds stay `noindex` (meta robots, `robots.txt`, and `X-Robots-Tag`). Production Alchemy deploys set `astro.site` to `https://danielcmadeley.com`, which enables indexing for public pages, emits `sitemap-index.xml` + `rss.xml`, and drops the blanket `X-Robots-Tag`. Draft case studies are omitted from the sitemap but remain crawlable so search engines can read their `noindex` directive. Security headers (HSTS, CSP, frame denial, Permissions-Policy, COOP/CORP) ship on every stage via `_headers`.

## One-time auth

Credentials live in ignored `.env` (see `.env.example`) or in the Alchemy profile:

```sh
cp .env.example .env
# fill CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN
```

Or interactively:

```sh
npx alchemy profile edit --add cloudflare
```

Token permissions needed: Workers Scripts Edit, Workers Routes Edit, Zone DNS Edit + Zone Read on `danielcmadeley.com`, Account Settings Read, Secrets Store Edit (Alchemy state).

`danielcmadeley.com` is already on Cloudflare Registrar (nameservers `bristol` / `wells`). Prod attach adopts the zone DNS for the apex Worker custom domain; remove any stale Vercel/Pages records if the plan reports a conflict (`--adopt` on first prod deploy if needed).

## Commands

```sh
npm ci
npm run plan -- --stage preview
npm run deploy -- --stage preview --yes
npm run deploy -- --stage prod --yes --adopt
npm run destroy -- --stage preview --yes
```

After a production deploy, run `npm run indexnow` to notify Bing and the other IndexNow engines. Search setup and the answer-engine files are described in [seo.md](seo.md).

Rollback: redeploy the previous known-good commit (`git checkout <sha> && npm run deploy -- --stage prod --yes`) or destroy and redeploy.

## Cloudflare dashboard checklist

The deploy token can edit Workers but not zone settings. In the Cloudflare dashboard for `danielcmadeley.com`, confirm:

| Setting | Recommended | Why |
| --- | --- | --- |
| SSL/TLS mode | **Full (strict)** | End-to-end TLS to the Worker |
| Minimum TLS | **1.2** (or 1.3) | Drop legacy protocols |
| Always Use HTTPS | **On** | Force HTTPS at the edge |
| HTTP/3 (QUIC) | **On** | Faster mobile connections |
| 0-RTT | Optional On | Slightly faster repeat visits |
| Brotli | **On** | Smaller HTML/CSS/JS |
| Early Hints | **On** | Speeds font/CSS preload |
| Rocket Loader | **Off** | Breaks module/Phaser scripts |
| Auto Minify JS | **Off** | Avoid rewriting bundled modules |
| Hotlink Protection | Optional On | Stops hotlinking village art |
| AI Crawl Control: block AI bots, managed robots.txt | **Off** | Otherwise AI search and assistants cannot read the site; see [seo.md](seo.md) |
| Bot Fight Mode | Optional On | Cheap bot friction on Free |
| Email Address Obfuscation | **Off** if mailto breaks | Contact uses a real mailto |

Edge caching for `/_astro/*`, `/fonts/*`, and `/village/*` is already set in `_headers` (long TTL / immutable). HTML stays `max-age=0, must-revalidate`.

Optional later (needs broader API token or Pro): Cache Rules UI mirroring those paths, Image Resizing/Polish, WAF custom rules, DNSSEC, and submitting HSTS to [hstspreload.org](https://hstspreload.org) once you are sure every subdomain speaks HTTPS.

## Updating assets on an existing production domain

When the production domains are already attached, use:

```sh
ALCHEMY_ASSETS_ONLY=true npm run deploy -- --stage prod --yes --no-input
```

This preserves the existing domain attachments and redirect rules. Full domain
reconciliation also needs Cloudflare permission to manage dynamic redirect rules;
the current deployment token cannot perform that operation.
