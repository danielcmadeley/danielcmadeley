# Daniel Madeley — Portfolio build brief for an AI coding agent


## Revision and current execution plan — 11 October 2026

The folder has now been inspected: it started with this brief only, with no existing app, Git repository, assets, or deployment. Local implementation is underway. The user confirmed **warm editorial with pixel-art details** as the visual direction.

Read [the refined implementation plan](docs/implementation-plan.md) for the actionable backlog, evidence gates, approval deadlines, risk triggers, and status. It supplements this specification with the following refinements:

- Deliver a static HTML foundation and **one stationary clickable workshop** before committing to traversal or production map art. Original SVG block art is acceptable for this first prototype; final Aseprite/Tiled assets remain a later milestone.
- Separate local draft review from public release. Draft case studies are clearly labelled; default builds carry noindex controls. Do not publicly host client drafts merely because noindex is present. Public release is blocked until content and metadata are ready.
- Treat content approval as a parallel critical path. Identify risky cases by 6 November, select substitutes by 20 November, and have publishable content ready by 27 November.
- Reallocate the original 79 hours to **64 planned + 15 contingency**, subject to confirmed capacity. Walking and animation are optional within that budget; four clickable destinations and the HTML portfolio take priority.
- Use explicit acceptance evidence for every delivery. Separate local browser verification from physical-device QA, and initial game download from the ordinary page budget.

Current handoff files: [README](README.md), [QA record](docs/qa.md), [asset register](docs/assets.md), [release checklist](docs/release-checklist.md).

## 1. Mission and source of truth

Build Daniel Madeley's personal portfolio: a fast, accessible Astro website with an optional explorable top-down pixel-art engineering village powered by Phaser.

Positioning: **Computational engineer building software, automation, and geospatial tools for the construction industry.**

The village is a distinctive navigation experience, not the container for the portfolio content. The HTML website must remain useful without JavaScript, WebGL, movement or gameplay.

Source planning page: https://app.notion.com/p/374695625a4080c486f1e24dd36de07b

Public launch target: **18 December 2026**. Hard deadline: **24 December 2026**. Planning starts 12 October; reserve 19–24 December for fixes, not new features.

This file is implementation guidance, not evidence that a repository, assets, deployment or approved case studies already exist. Inspect the actual project before making changes. The user has confirmed Phaser; do not reopen the engine decision unless a concrete blocker emerges.

## 2. Engine decision and rationale

Use **Phaser**, the JavaScript/TypeScript game framework, not Phaser Editor as a required tool.

- Official website: https://phaser.io/
- Stable release/download page: https://phaser.io/download/stable
- Recommended starting version: **4.2.1**, verified as the official stable release when this brief was prepared on 11 October 2026.
- For a new npm-based project: `npm install --save-exact phaser@4.2.1`.
- In an existing repository, use its package manager and lockfile conventions. Inspect existing dependencies before changing versions; pin the chosen version and commit the lockfile. Avoid upgrades during the release freeze.
- Check documentation and examples against the installed major version. Do not blindly copy Phaser 3-specific renderer/pipeline examples into Phaser 4.

Why Phaser: it keeps the village in the website's TypeScript workflow and makes browser navigation, lifecycle management and on-demand loading straightforward. This compact 2D experience does not need a general-purpose standalone game engine.

Godot was considered and is viable inside Astro. It does not inherently prevent good SEO: Astro can still render all important HTML content around an embedded Godot web export. Its WebAssembly/WebGL 2.0 runtime and exported game assets introduce additional integration, download/startup and mobile-optimisation work. This is a project-fit decision, not a claim that Godot cannot run on iOS or that Phaser guarantees better rankings.

Alternatives considered: Excalibur.js (TypeScript-first web game engine), PixiJS (rendering library requiring more custom gameplay logic), Construct 3 and GDevelop (visual-authoring options). They are not additional dependencies or parallel implementations.

## 3. Agreed launch stack

- **Astro + TypeScript:** prerendered pages, layouts, routing, metadata and content.
- **Markdown/MDX:** case studies and writing, preferably via Astro content collections and validated schemas appropriate to the installed Astro version.
- **Phaser + TypeScript:** optional village, movement, collisions, camera, destination hotspots and animation. Mount directly through an Astro client-side script/component; React is not required.
- **Aseprite:** original pixel-art sprites, tiles, palette and animation.
- **Tiled:** compact village map, collision layers and destination objects exported for Phaser.
- **HTML + CSS:** readable, responsive, accessible content and persistent normal navigation.
- **Cloudflare Pages:** preview and production hosting, custom domain and HTTPS; no backend required for launch.
- **Git:** source, map exports, sprites, diagrams and Markdown content; keep an asset/licence register.

Do not add Three.js, React Three Fiber, Blender/glTF pipelines, Motion, MapLibre, live AI compute, a database or authentication for the launch. Do not ship Construct/Godot alongside Phaser.

## 4. Routes and village destinations

Proposed routes; confirm against any existing repository and domain configuration before finalising:

| Route | Content | Village destination |
| --- | --- | --- |
| `/` | Positioning, featured work, introduction, explore/skip choices | Village entrance |
| `/work/` | Work index and case-study summaries | Workshop |
| `/work/ai-structures/` | AI Structures case study | Workshop link |
| `/work/stage-2-carbon-tool/` | Stage 2 Carbon Tool case study | Workshop link |
| `/work/heathrow-surveying-app/` | Heathrow Surveying App case study | Workshop link |
| `/writing/` | Writing index and RSS discovery | Library |
| `/writing/<slug>/` | Individual technical article | Library link |
| `/about/` | Narrative CV, skills and professional background | Design studio |
| `/contact/` | Verified email, GitHub and LinkedIn links | Noticeboard |

Map room/training area may be scenery only. Deeper geospatial and hobby interactions are post-launch.

For this Phaser implementation, initially mount the village on the homepage behind an explicit **Explore village** action and static poster. A separate `/explore/` route is optional, not a requirement. Keep the conventional homepage visible and useful. The earlier separate-page/iframe suggestion was for a possible Godot approach; it is not a Phaser requirement.

Every building opens a real Astro route also available through normal HTML navigation. Do not substitute modals or canvas panels for indexable case-study pages.

## 5. Content and confidentiality

Launch content: three publishable case studies, one substantial technical article, About and Contact.

Priority case studies:

1. AI Structures — Graph-RAG Eurocode knowledge and OpenSeesPy natural-language analysis.
2. Stage 2 Carbon Tool — concept design and embodied carbon for portal frames, pads and piles.
3. Heathrow Surveying App — Laravel-based RAAC assessment data platform.

Case-study structure: **problem → personal contribution → approach → tooling → outcome**, with approved diagrams/screenshots and links where available. Never invent outcomes, metrics, employment dates, qualifications, client permissions or URLs.

Article candidates: engineering automation, AI for structural engineering, geospatial workflows, or graphic statics/technical art. Select one supported by real source material; do not silently publish fabricated technical claims.

Before publishing employer/client work, obtain Ridge approval for names, descriptions, diagrams and imagery. Even relationship-level client names can be restricted. Do not combine client identities with identifiable project details, locations or imagery without explicit approval. Do not use third-party logos without permission. Never commit confidential source documents or credentials.

If approval is unavailable, substitute an anonymised or personal/open-source example before the content deadline. During development, use explicitly marked draft placeholders; do not present them as approved final content.

Contact email from current user context: daniel@madeleydesignstudio.com. Confirm the intended public email, GitHub, LinkedIn, CV details and production domain before launch. The existing Linear project is named danielcmadeley.com; inspect rather than assume domain ownership/configuration.

## 6. Visual and interaction direction

An original, compact top-down engineering village inspired by the feel of classic Pokémon, Stardew Valley and Terraria—not copied characters, artwork, maps or protected assets.

- One character and four primary destinations: Workshop, Library, Design studio, Noticeboard.
- Engineering identity through original structural forms, workshop details and graphic-statics motifs.
- Establish tile size, palette, sprite scale and map footprint before drawing production assets. These are design decisions, not yet fixed values.
- Nearest-neighbour rendering and integer scaling where practical; avoid blurred or inconsistently scaled sprites.
- Pixel fonts only for short decorative headings; readable body typography for substantive content.
- Desktop: keyboard movement plus clickable destinations. Do not capture movement keys while a link, input or other control has focus; scope controls to deliberate game interaction and provide an escape back to HTML navigation.
- Mobile: direct building taps. Tap-to-move is optional; no mandatory joystick, platforming or precise traversal.
- Responsive camera and usable touch targets, not a desktop map shrunk to fit a phone.

## 7. Astro/Phaser implementation contracts

- Keep Phaser imports and browser globals out of server-rendered module execution. Use client-side dynamic import after the visitor opts in.
- Define one central destination-to-route mapping shared by game interactions and HTML destination links. Do not scatter route strings across scene code.
- Create one owned game instance for the mounted container. Prevent duplicate instances on repeated clicks or Astro navigation.
- Implement loading, ready and failure states. On import, asset or renderer failure, retain the static poster and HTML links with a clear non-blocking message.
- Reserve the village container's dimensions/aspect ratio before loading to prevent layout shift.
- Keep a static poster available before game initialisation. Avoid fetching the Phaser bundle or full game assets before exploration unless a measured, intentional prefetch strategy justifies it.
- Resize the scene/camera against the container and test orientation changes and mobile browser UI resizing.
- Pause animation when hidden. Clean up game instances, resize observers, timers, input handlers and visibility listeners when the component/page is left. Check Astro's actual navigation lifecycle if client-side transitions are enabled.
- Use a compact Tiled map with explicit collision and destination layers; document export settings and test them with the pinned Phaser version.
- Use only the physics/features needed for simple movement and collisions. Avoid speculative engine abstractions.
- Keep HTML navigation outside the canvas and always available. Treat canvas interaction as optional; do not claim canvas gameplay itself is accessible merely because equivalent links exist.
- Honour reduced motion in both page effects and the village. Do not autoplay audio; launch does not require audio.

Suggested conceptual separation, adapted to repository conventions: layouts/pages; content collections; reusable HTML components; client village bootstrap; Phaser scenes; route mapping; static game assets; asset/licence register.

## 8. SEO, accessibility and performance

### SEO

- Meaningful visible HTML in the initial response for the homepage, indexes, case studies and articles.
- Unique page titles and descriptions, correct production canonical URLs, consistent heading hierarchy and descriptive image alt text.
- Sitemap, robots.txt, RSS and static Open Graph/social cards.
- Appropriate Person and BlogPosting structured data; use CreativeWork or SoftwareApplication only when the content supports it. Do not invent structured-data credentials or claims.
- Interlink case studies, relevant writing and About.
- Production must have no accidental `noindex`; ensure preview indexing controls do not leak into production.
- Verify rendered HTML and production discovery/indexing in Google Search Console. Technical SEO does not guarantee rankings.

### Accessibility

- Persistent conventional navigation, skip link, visible focus and keyboard-operable HTML controls.
- Visible **Skip to portfolio** / **Explore village** choice and equivalent HTML destination list.
- Readable contrast/type, labelled controls, usable touch targets and reduced-motion support.
- Core pages and links work with JavaScript disabled. No essential text exists only in canvas.

### Performance

- Protect the homepage from game runtime/startup cost through explicit on-demand loading.
- Optimise sprites and content images, specify image dimensions and use Astro's supported image tooling where appropriate.
- Mobile lab targets: LCP ≤2.5 seconds and CLS ≤0.1 under documented representative test conditions.
- Assess responsiveness during exploration; monitor field INP ≤200 ms once enough real-user data exists. Do not claim field Core Web Vitals pass from lab results alone.
- Measure game download size, startup time and frame responsiveness on representative devices; agree practical game-specific budgets after the first slice rather than inventing a guaranteed budget.

## 9. Implementation order and delivery gates

1. **Inspect and plan:** repository, package manager, installed versions, deployment, existing content/assets. Record assumptions and only ask about blockers. Confirm capacity (planning assumption: 8–10 hours/week).
2. **HTML foundation:** Astro layout, navigation, homepage, Work/Writing indexes, About/Contact and one real case-study route. Establish content schemas and metadata defaults. Deploy a preview.
3. **Minimal vertical slice:** static poster → Explore action → client-only Phaser load → one destination opens the same working HTML case study. Prove desktop and mobile behaviour before building a large map.
4. **Art and map:** original style guide, compact Tiled map, approved assets and licence register.
5. **Village MVP:** four destinations, one character, movement/collisions, camera/resize, touch and keyboard controls, failure fallback and lifecycle cleanup.
6. **Content:** finish three approved case studies and one article; replace unavailable material with safe alternatives.
7. **SEO and beta:** validate discovery files, metadata, structured data, performance and accessibility; log feedback and prioritise blockers.
8. **Release:** freeze content, perform real-device QA, fix blockers, verify domain/HTTPS/redirects/404/contact/privacy, rehearse rollback, launch and stabilise.

| Phase | 2026 window | Exit gate |
| --- | --- | --- |
| Scope and foundation | 12–23 October | MVP fixed, permission requests sent, preview live, route/content contracts agreed |
| Art and vertical slice | 24 October–6 November | Original style guide, compact map, one destination opens real HTML on desktop/mobile |
| Playable world and content | 7–27 November | Four destinations, responsive interaction/fallback, three approved cases and article ready |
| SEO and beta | 28 November–4 December | Metadata/discovery validated, performance/accessibility review complete |
| Release candidate | 5–11 December | Content frozen, real-device tests passed, blockers fixed, rollback rehearsed |
| Launch and stabilise | 12–24 December | Public launch 18 December; verification and regression fixes through 24 December |

The existing plan estimates 79 baseline hours across 19 tasks, excluding unexpected rework. This is not a confirmed commitment. Do not add features to fill the schedule. If behind on 27 November, cut character traversal/custom animations first; retain clickable destinations and the HTML portfolio.

## 10. Testing and definition of done

Use the repository's existing test/build tooling; add focused tests where useful. Report actual commands and outcomes, not invented passes.

- Production build and TypeScript checks pass using commands supported by the repository.
- All routes, contact links and navigation work; core HTML is present with JavaScript disabled.
- Three approved case studies and one technical article are published with original/licensed/approved visuals.
- Destination links are consistent between HTML and game; no essential content is game-gated.
- Keyboard/touch interaction, focus escape, resizing, reduced motion, loading failures, hidden-tab pause and navigation cleanup are checked.
- Test real iPhone Safari and Android Chrome, plus desktop Chrome, Safari and Firefox. Emulation is supplementary; explicitly report unavailable device coverage.
- Check performance under recorded conditions; distinguish lab measurements from field data.
- Titles, canonicals, sitemap, robots, RSS, social cards and applicable structured data validate.
- Domain, HTTPS, redirects, 404, privacy/analytics configuration and rollback are verified.
- No unresolved release-blocking functional, accessibility, confidentiality or performance defect remains.

Fallback release: **static pixel-art homepage with clickable HTML destinations plus the complete HTML portfolio** if Phaser threatens the deadline. This is a successful scoped launch, not a reason to delay publication.

## 11. Out of scope

Quests, inventory, combat, multiplayer, saves, procedural worlds, large maps, expensive 3D scenes, live AI demos, flagship interactive GIS and mandatory game progression. Graphic statics experiments, geospatial showcases and expanded hobbies can follow after launch.

## 12. Tracking and agent handoff

Existing Linear project: https://linear.app/madeleydesignstudios/project/danielcmadeleycom-210238b85fd5

Reuse the existing project/tasks rather than creating duplicates. Do not modify external tracking or publish/deploy production solely because this file mentions them; follow the user's current authorisation and available tools.

At each handoff, report: changes made, build/tests actually run, remaining blockers, assumptions and next smallest useful step. Keep documentation aligned with the implemented architecture. Do not claim asset approvals, device QA, production deployment or indexing that have not been verified.

**Current action:** iterate on the local HTML foundation and Phaser-to-Astro navigation slice in this supplied folder. Deployment follows only after choosing a Git remote, hosting configuration, and safe review content. See the refined implementation plan for the next incomplete delivery.
