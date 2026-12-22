# Developing danielcmadeley.com

An Astro site with an illustrated history of computational design on the homepage, Daniel’s original Field Book on About and an explorable Phaser world at `/village/` containing Derby, Nottingham, Leeds, Cardiff, Reading, London, Oxford and the Cotswolds. Each place occupies a full 64 × 36 tile district, with its own streets, architecture, residents and landmarks. Enter the Workshop for work, the Library for writing, and the Post office for contact. Content pages stay as ordinary HTML with a Back to village link. Construction technology runs through village life: survey drones, material robots, and a robot maintenance bench. Content is draft; public release remains blocked.

## Run

Requires Node >=22.12 and npm >=9.6.5 (developed with Node 26.11.1).

```sh
npm ci
npm run dev
```

Open http://localhost:4321. Other commands:

```sh
npm run check
npm run build
npm test
npm run preview
npm run plan -- --stage preview
npm run deploy -- --stage preview --yes
npm run deploy -- --stage prod --yes
```

`npm test` checks the built HTML, so build first. `npm run build:release` intentionally fails while the release checklist is incomplete. A noindex build is not private: client drafts must stay local or behind access protection.

Deploy uses Alchemy (`alchemy.run.ts`) to Cloudflare Workers Assets. See [docs/deployment.md](deployment.md). Copy `.env.example` to `.env` with `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`, or run `npx alchemy profile edit --add cloudflare`. Preview stage → `workers.dev`; prod → https://danielcmadeley.com.

## Architecture

- `src/pages/`: `/` is the computational design history (`House.astro`, `src/scripts/house.ts`, `src/lib/house.ts`, and `story.css`, `building.css` and `house.css`), `/about/` is the personal Field Book and `/village/` is the game. `/previews/*` holds earlier homepage designs. They load on the development server and are never built. `/work/`, `/writing/`, `/contact/` are content.
- `src/layouts/`: village shell vs content pages (Back to village only).
- `src/content/work/`: schema-validated Markdown case studies, all currently drafts.
- `src/components/`: project cards and village overlay.
- `src/village/bootstrap.ts`: village boot, loading/error fallback.
- `src/village/game.ts`: walkable Phaser world, three building interiors, villagers, grazing sheep, stream ripples, day/night lighting, resize/pause/cleanup and reduced-motion support.
- `src/lib/destinations.ts`: shared HTML destination routes and workshop case-study route.
- `scripts/art/cotswolds.lua`: native pixel-art architecture and scenery; applied by the tileset generator. Regional scenery uses rows 63–90; sheep animation frames are read directly from the tileset.
- `scripts/art/construction-tech.lua`: church scaffolding, roof repairs, digital site board, surveying and robot maintenance props; applied after the regional art.
- `art/*.aseprite`: village tileset (including interiors), engineer, villagers and construction robots/drones; edit in Aseprite, then run `npm run art:export` to write `public/village/tiles.png`, `engineer.png`, `villagers.png`, `robots.png` and `poster.png`.
- `public/village/interiors/*.tmj`: Workshop, Library and Post office. Rectangles with a `link` open that page; the `exit` rectangle on the door mat leads back outside. Village building rectangles carry an `interior` naming the map to enter. The design studio cottage is scenery only.
- Villagers: polylines with `npc` (a character in `villagers.png`), `speed` and `lines` (what they say, separated by `|`).
- `public/village/village.tmj`: the Tiled map (open it in Tiled; the tileset is embedded). `collides`/`walkable` tile properties drive movement, the `Objects` layer holds the spawn point, destination rectangles and construction-site workers (polylines with an `actor` property: `rover`, `welder`, `drone`, `cargo` or `crane`, plus `speed` and optional `loop`/`drop`), and the Path/Water terrain sets autotile. Re-run `npm run art:export` after editing so the poster matches.
- Day/night: the village is lit from the real sun position for the visitor's local time, with location estimated from their time zone (no permission prompt). Tiles and point objects with a `light` radius and `color` glow from dusk. Preview any time with `/village/?time=23:00`.
- `npm run art:generate` re-creates the first drafts from `scripts/art/` and refuses to overwrite existing sources.

Content destinations are available as ordinary links without JavaScript (homepage fallback and HUD). The playable map lives at `/village/`. Workshop, Library and Post office have enterable interiors; the design studio, church, inn and residential cottages are scenery. Leaving a content page returns via Back to village. Standard document navigation; no client router.

## City areas

- `public/village/village.tmj` preserves the original Cotswolds area.
- `public/village/cities/*.tmj` contains seven equally sized city areas.
- `public/village/world.tmj` combines the areas and countryside into the playable world.
- `scripts/art/city-tiles.lua` authors the city architecture and street furniture.
- `scripts/art/osm-districts.mjs` builds the seven city districts from cached OpenStreetMap data in `scripts/art/osm/data` (`npm run art:osm` refetches it from Overpass); `compose-world.mjs` lays out the country between them.
- `scripts/art/compose-world.mjs` composes their tiles, residents, landmarks and arrivals into one world.
- `src/village/landmarks.json` holds the place names, personal stories and minimap positions.

Use the minimap to travel directly to a place, or explore on foot. Tap-to-walk routes around obstacles. The Cotswolds retains the Workshop, Library and Post office interiors.

Social cards for sharing (`public/og/*.png`, 1200×630) are rendered by `npm run og` with a local Chromium. Run it after publishing a note.

`npm run art:cities` regenerates the city atlas, city maps and combined world. This overwrites generated city layouts; make layout changes in the generator. It preserves the original Cotswolds area.

See [the district overview](world-previews/districts.png) for all eight areas at the same scale. `node scripts/art/render-map.mjs <map.tmj> <out.png> [x0 y0 w h scale]` renders any map, or part of one, to a PNG for review; the previews in `docs/world-previews/` are made with it.

## Planning and handoff

Start with [the revised plan](implementation-plan.md) and [original brief](../personal-site-agent-build-brief.md). See [QA](qa.md), [assets](assets.md), and [release requirements](release-checklist.md).

Next: authenticate Cloudflare for Alchemy and deploy preview/prod; review the design and turn one case-study outline into approved, evidence-backed content.

## GitHub profile

`README.md` is the profile page at github.com/danielcmadeley. `.github/workflows/profile.yml` runs daily: `scripts/profile/activity.mjs` draws the activity card and `Platane/snk` the contribution snake, both into the `output` branch the README links to. The Writing list between the `BLOG-POST-LIST` markers follows the RSS feed once the repository variable `SITE_LIVE` is `true` (set it after the first production deploy). Preview the card locally with `GITHUB_TOKEN=$(gh auth token) node scripts/profile/activity.mjs dist`.
