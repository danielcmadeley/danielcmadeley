# Delivery plan — revised 11 October 2026

This turns the original build brief into small, reviewable deliveries. The brief remains the product specification; this file records sequencing and current status.

## Decisions and inspected starting point

- Starting folder contained only `personal-site-agent-build-brief.md`; no app, Git repository, assets, deployment configuration, or approved source material.
- Confirmed visual direction: warm editorial with pixel-art details. Use paper, ink, muted green, generous space, readable body text, and original diagrams.
- Astro 7.3.8, TypeScript 6.0.3, Phaser 4.2.1, npm lockfile. No UI framework or backend.
- Keep normal document navigation; defer Astro client routing to avoid unnecessary lifecycle complexity.
- **Game-first site (11 October):** `/` is the village. Content is only Work, Writing and Contact, reached by entering buildings (or HTML destination links as no-JS / failure fallback). Content pages have a Back to village control and no site nav. About / Design studio page removed; the studio cottage is scenery. Phaser downloads on every homepage visit.
- **Walking (11 October):** WASD/arrow keys move the engineer; Enter at a door opens that building's route; tapping a building still works for touch. Collision, spawn and destinations come from the Tiled map via `src/village/tiled.ts`; `scripts/village-map.test.mjs` proves every door is reachable.
- **Art pipeline (11 October):** 16px tiles, 16×24 player, 40×25-tile map, integer camera zoom. Sources are `art/*.aseprite` and `public/village/village.tmj`; see README. Scripts in `scripts/art/` drafted them and won't overwrite hand edits.
- **Construction site (11 October):** map widened to 64×25 tiles. East of the bridge, a fenced futurist site with a skyscraper under construction, tower crane, rovers, welders and drones animated along Tiled polylines (still under reduced motion). Scenery only, not a destination yet.
- **Clock and daylight (11 October):** top-left device-time clock; colour grade and lamp/window glows follow the sun's elevation (NOAA formula) at a time-zone-derived location. `?time=HH:MM` previews. Logo, skip button and on-screen hint removed from the overlay; Esc and the destination links remain the exits.
- **Interiors and villagers (11 October):** Workshop (work), Library (writing), Post office (contact). Enter at a door loads the interior; objects inside open pages; the door mat leads out. Returning from a page restores position (sessionStorage, this tab). Villagers, animals, smoke, butterflies/fireflies, and construction robots as before.
- First slice uses an original SVG block-art poster and stationary, clickable Phaser workshop. This is an interaction prototype, not the final Aseprite/Tiled map.
- Default output is a **local review build**, including explicitly marked draft content. `noindex` is not access control: do not upload client drafts to public preview URLs. A hosted review needs access protection or anonymised content first.
- `build:release` is intentionally blocked while the launch requirements are incomplete. Production metadata and discovery files must be implemented together with the release gate, rather than removing indexing controls piecemeal.

## Priorities

**P0:** useful HTML portfolio, truthful approved content, accessible navigation, contact, release controls.

**P1:** optional village with reliable startup/fallback, four destinations, responsive pointer interaction.

**P2:** walking character, collisions, animation, deeper scene detail. These are the first cuts if time is tight.

## Small deliveries and acceptance criteria

| Delivery                    | Scope                                                                                                                               | Evidence required                                                                                                                         | Status                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 1. Foundation               | Shared shell, homepage, Work, Writing, About, Contact, 404; three labelled draft case routes                                        | Type check and static build; routes and core content in HTML; mobile layout; no fabricated results                                        | Implemented locally                |
| 2. Loading/navigation slice | Static original poster; opt-in Phaser import; one workshop opens AI Structures; matching HTML link; close/reopen and error fallback | No game request before opt-in; one canvas after repeat clicks; pointer route; startup error retains links; resize and keyboard HTML paths | Implemented locally; see QA record |
| 3. First publishable case   | Daniel supplies contribution, methods, outcome evidence, and publishable visuals for one case                                       | Written approval for names/content/assets, or a personal/anonymised substitute; complete problem/contribution/approach/tooling/outcome    | Awaiting source material           |
| 4. Village visual system    | 16px base grid proposal, small palette, four building silhouettes; Aseprite sprites and one Tiled export                            | Review style sheet before asset expansion; one map opens correctly with pinned Phaser; record licences                                    | Next art milestone                 |
| 5. Village MVP              | Four clickable destinations first; traversal only if budget permits                                                                 | Mobile pointer targets; keyboard equivalent links; failure, close/reopen, resize, hidden-tab and navigation lifecycle checks              | Planned                            |
| 6. Remaining content        | Two more approved cases; one article drawn from real material; verified About/Contact                                               | Editorial and permission checklist complete; no draft routes in public output                                                             | Planned                            |
| 7. Release candidate        | Production canonical/domain, sitemap, robots, RSS, OG image, structured data; privacy, accessibility and performance                | Static build checks; real-device review; protected preview; rollback steps; no accidental noindex                                         | Planned                            |

## Content work runs alongside implementation

For each case, collect: problem/context; Daniel's precise responsibilities; technical approach and tradeoffs; tools; outcome and evidence; limitations; image permissions; public links; approval decision and date. Unverified information stays absent.

The names in the brief are **draft labels**, not evidence of permission. By **6 November**, identify any permission risk and a suitable anonymised or personal replacement. By **20 November**, choose the replacement if permission remains unavailable. By **27 November**, all three cases and the article must be ready for editorial review.

The first article should follow the strongest approved case, so that the source material is reused sensibly. Do not write a generic AI-generated article just to fill the route. The Writing page has an honest empty state until then.

## Capacity and schedule correction

The original 79-hour estimate leaves almost no contingency at 8 hours/week over roughly ten weeks. Weekly capacity remains unconfirmed. Use **64 planned hours plus 15 contingency hours** as an initial allocation, not an additional commitment:

| Workstream                                    | Initial cap |
| --------------------------------------------- | ----------- |
| HTML foundation and content architecture      | 12 h        |
| Village loading/navigation slice              | 6 h         |
| Art and clickable four-destination map        | 12 h        |
| Approved content editing and diagrams         | 16 h        |
| SEO, accessibility, performance and device QA | 12 h        |
| Deployment, release and rollback              | 6 h         |
| Contingency, fixes, permission substitutions  | 15 h        |

These are planning caps, not tracked hours or promises. Re-estimate after the first content review and device test. Character traversal must fit within the village cap; otherwise ship clickable buildings.

Keep the original launch windows: foundation by 23 October; art/slice by 6 November; approved content and village MVP by 27 November; beta by 4 December; release candidate by 11 December; target launch 18 December. Reserve 19–24 December for fixes.

## Decision triggers and cuts

- First slice unstable on mobile: keep the static poster with HTML destinations while fixing startup; do not expand the map yet.
- Content approval delayed past 20 November: use a reviewed anonymised/personal substitute.
- Behind on 27 November: cut traversal, custom animation and decorative interactions; retain the four links and complete portfolio.
- Real-device testing reveals startup/download problems: leave the game opt-in and consider shipping the static village for launch.
- Release candidate not ready on 11 December: stop feature work. Review the static fallback against the same content and accessibility gates.

## Next smallest useful step

Review the homepage and the AI Structures outline. Supply its real problem, personal contribution, workflow, outcome evidence, and approval boundaries. In parallel, develop a small village style sheet before producing the Tiled map.

## External dependencies still open

Git repository/remote, confirmed public domain and email/social URLs, verified professional background, content and image approvals, Cloudflare account/project, access-protected review hosting, physical iPhone/Android and Safari/Firefox QA. None blocks local iteration. No external tracker or deployment was changed.

## Technical references checked during setup

[Astro Content Loader API](https://docs.astro.build/en/reference/content-loader-reference/) and [Phaser 4.2.1 release](https://phaser.io/download/release/v4.2.1). Installed package APIs and TypeScript checks were also used to verify the implementation.

A local Git repository has now been initialized on `main` for further work. No commit or remote has been created.
