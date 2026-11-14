# Public release gate

`npm run build` generates a local review build. `npm run build:release` currently fails deliberately. This is an explicit milestone lock, not a completed automated publication system. Replace it with enforceable checks when the following dependencies are satisfied.

- [ ] Three case studies have complete, factual copy and permission for names, descriptions, visuals and links, or reviewed safe substitutes.
- [ ] One substantial article based on real source material is ready.
- [ ] Public email, GitHub/LinkedIn URLs, professional background and domain are confirmed.
- [ ] Production build excludes drafts from pages, indexes, sitemap, RSS and structured data. Approved flags alone do not constitute permission evidence.
- [ ] Configure production origin and validated canonical URLs; generate sitemap, RSS and social cards; add evidence-supported Person/BlogPosting metadata.
- [ ] Replace preview `robots.txt`, robots meta and Cloudflare `_headers` consistently for production; preserve preview noindex independently.
- [ ] Protected review hosting or anonymised preview content is in place. Noindex does not provide privacy.
- [ ] Git remote and Alchemy/Cloudflare deploy configured (`alchemy.run.ts`); use `npm ci`, `npm run check`, `npm run build`, then `npm run deploy -- --stage preview|prod`. Configure Node >=22.12. See [deployment.md](deployment.md).
- [ ] Validate domain, HTTPS, redirects, 404, contact, and privacy choices. Current prototype has no analytics or cookies by design.
- [ ] Verify physical iPhone Safari and Android Chrome, desktop Safari/Firefox/Chrome, reduced motion and keyboard navigation.
- [ ] Record mobile lab LCP/CLS and game transfer/startup measurements under explicit test conditions. Do not claim field INP or Core Web Vitals from local testing.
- [ ] Document a rollback to the previous successful deployment; rehearse before launch.

No public deployment or domain configuration has been performed.
