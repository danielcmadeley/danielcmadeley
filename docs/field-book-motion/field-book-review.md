# Field Book review against HUMAN.md — 2 December 2026

A read-only review of the [Field Book · Art & Motion](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=50-190) proposal. No Figma or Astro changes were made. HUMAN.md references point to the local capture in `~/Downloads/HUMAN-md-motion-reference/2026-12-02-capture/` (see its `MANIFEST.md`). Times are offsets into those recordings. `D/` = `desktop-1440x900/clips/`, `M/` = `mobile-390x844/clips/`.

**How this was checked.** Figma frames were read as static screenshots, layer metadata and keyframe data through Figma MCP. Prototype connections and Smart Animate transitions were **not** exercised: MCP cannot click through a prototype, and the Figma Chrome extension had no signed-in session. Anything below about open, close, back or jump in Figma is design intent read from the frames, not observed behaviour. HUMAN.md behaviour was observed in headless Chromium.

## Verdict

**What works.** The hero is genuinely strong: “Build. Check. *Repeat.*” over the orange bolted connection on graph paper says *engineer* and *maker* in one glance, and the dark green / paper / orange / lilac palette is distinctive. The wind article is the best page in the set: a real interactive figure, a clear contents block, an honest “implementation plan” ending. Draft labelling is scrupulous. The Index has a sensible six-route structure, keyboard hints and “all links work without motion”. The village frame wraps the pixel world in Field Book chrome without spoiling it.

**Where it is still generic.** Everything below the hero is one template repeated five times: a flat colour band, a mono eyebrow, a bold headline, a spot illustration on the right, a cream button. The interior pages repeat it again: a tinted hero band and a stack of tinted rows. The tactile workshop of the hero (steel, cutting mat, pencil, paper) disappears after the first screen and is replaced by flat vector spot art. HUMAN.md’s lesson is the opposite: the *set* persists and changes, and props carry you between chapters (`D/02-full-walkthrough-beat-by-beat.webm` 99–115 s, 417–424 s).

**Trust gap.** The landing never names a project. “Tools for the work” leads to a Work page where all three entries are drafts “awaiting review”. Struxure, the Abacus toolkit and Madeley Design Studio — the most credible evidence — are on Studio, not on the front door.

**Ready for Astro?** **Not yet for the landing and Work; yes for the article and Writing layouts.** Fix the five changes below in Figma first. The village, Contact, 404 and Colophon can go to Astro with small fixes.

## Five changes, in priority order

### 1. Put named, checkable work on the landing — [Landing desktop](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-3) · [mobile](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-21) · [Work](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=45-130)

**Issue.** Section 03 “Tools for the work” is a generic sentence and a portal-frame icon. A first-time visitor cannot tell what Daniel has shipped. The Astro plan asks for “two selected projects and two field notes”; the design has neither. Work lists only drafts, with “awaiting review” as its first line.

**Fix.** Replace 03 with a *workbench* chapter: two or three specimen cards, each a real object on the mat — Struxure (a calc sheet with a ticked check), Abacus (a steel table and frame), the wind engine (the article figure). Each card states *what it is · status · one proof* (“Published write-up”, “Public beta”, “Draft — awaiting review”). Lead Work with what is live (Struxure, Abacus, the wind note) and move the three drafts under a “On the bench — drafts” subheading. HUMAN.md’s “the actual job” table, where every chapter’s character sits at one long table before you meet them, is the model for a contents-as-set (`D/02-full-walkthrough-beat-by-beat.webm` 99–115 s; `M/02-full-walkthrough-beat-by-beat.webm` 73–80 s).

### 2. Keep the workshop set alive after the hero — [Landing desktop](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-3) · [storyboard](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-165)

**Issue.** Sections 02–06 drop the photographic, tactile art for flat spot illustrations in identical layouts. The personality stops at 716 px.

**Fix.** Make the cutting mat the floor of every chapter and change one thing per chapter: the wall colour, plus one prop from the hero world photographed or rendered in the same light (a set square and check-marked calc sheet for “How I work”; the steel frame model for the workshop; the wind bench model for the library; a tin-roofed pixel house as a physical toy for the village; a stamped envelope for the post office). Vary the composition per chapter (full-bleed prop, prop cropped at the edge, type over the prop) instead of always text-left / art-right. For the transition, borrow HUMAN.md’s *prop bridge*: the camera pushes into the last prop, the wall cuts to the next colour, the next scene settles (`D/02-full-walkthrough-beat-by-beat.webm` 417–424 s, ch4 → ch5; on mobile `M/02b-walkthrough-from-ch4.webm` 80–84 s). Keep all copy in HTML and readable from the start.

### 3. One name and one colour per destination — [Index desktop](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-35) · [Writing](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=45-216) · [Landing](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-3)

**Issue.** Each section has three or four names: Writing / Field notes / The library; Work / Selected work / The workshop; Contact / Get in touch / The post office / Let’s talk; Village / The village / The field map / “The places that made me”. Colours change meaning too: the library is **lime** on the landing (04) but **lilac** on Writing and on Index tag 04; lilac is also the village (05) and the Index background; the 404 is lime. HUMAN.md gives each chapter one room colour that appears on its card, its wall and its breadcrumb (`D/stills/01-index-open.png`, `index-destinations.json`).

**Fix.** Pick one public label per route (keep the nav words: Studio, Work, Writing, Village, Contact) and use the metaphor only as the small eyebrow (“04 / The library”). Fix a colour per route and use it everywhere: hero band, Index tag, nav underline, article accents. Suggested: Studio sage, Work powder blue, Writing lime, Village lilac at night, Contact pink. Give the Index its own neutral (paper or deep green) so it does not read as a page.

### 4. Make the Index a set of tags that feels in-place — [Index desktop](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-35) · [mobile](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-97) · [Search](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=45-503)

**Issue.** The six destinations are clear, but the panel replaces the page (lilac full screen, “Find your way.”), so it feels like navigating away. The cards are rectangles, not specimen tags: there is no hole, string or stamp. The keyframes (32 px rise, ±3° tilt, 45 ms stagger, 400 ms ease-out) settle to **0°**, so the tilt is lost at rest, and the Figma timeline **loops every 2 s**. There is no “you are here” marker. The mobile Index loses the sub-labels. The Search modal sits on an empty dark field rather than over the page, and its Close uses the same lilac as the Index trigger. Observed in HUMAN.md: its Index keeps the HUD and breadcrumb visible, and its cards **rest** at ±1–2.4°; Escape closes it; but a jump never changes the URL, and **browser Back leaves the site** (`D/03-index-open-close-escape-jumps.webm`: opens 15.8 s, card hovers 29–37 s, Escape 43.8 s, jump to ch5 46–53 s, Back leaves the site 66.9–69.4 s; `M/03-index-open-close-escape-jumps.webm`: opens 18.3 s, list scroll 26 s, Escape 37.2 s, jump 39–50 s, Back 64.8–67.6 s).

**Fix.** Draw the six as real tags (punched hole, string, stamped number, slight paper texture) that rest at alternating ±2° over a dimmed page. Keep the masthead with the trigger visibly in its “Close ×” state. Mark the current route on its tag (“You are here” stamp). Set the timeline to play once. Restore the sub-labels on mobile as a second line. Put Search over a dimmed page and give its Close a neutral style. Requirements for Astro (not yet testable in Figma): real `href`s with fragments, history entries that Back can undo, focus to the target heading after a same-page jump, focus back to the trigger on Escape, and reduced motion showing the final layout instantly.

### 5. Add the missing figures and give each case study one drawing that explains — [Carbon case study](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=48-146) · [mobile](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=48-199) · [Heathrow](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=48-252) · [Wind bench study](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-152)

**Issue.** The carbon and Heathrow case studies have a caption, “Concept sketch: …”, with no figure under it, on desktop and mobile (text node `48:176` / `48:229`). The only art is the hero spot illustration, reused from the landing and Work list. “Draft” is said three times per page (meta line, peach callout, closing section). The wind story has two drawings of the same roof in two styles: the article figure (ink lines, orange bays — good) and the Hairline bench (grey hairline on white, a slider panel — foreign to the palette).

**Fix.** Give each case study one explanatory figure in the article-figure style: two portal-frame options side by side with the carbon bar that changes, and a survey grid with one observation traced to one assessment. Drop the repeated draft callout; keep the meta-line label and a single closing “Where this stands”. Redraw the wind bench in the article’s ink-and-orange language with visible **From left / From right** controls, and use one drawing for the landing teaser, the Writing thumbnail and the article.

## Notes by area

### Landing and art direction
- First screen: clear on *what* (“I design software for people who design and build”) and *where* (Explore the work / Visit the village). It lacks *why it matters*: add one proof line under the subtitle (for example, “Struxure: Eurocode calculations you can audit”).
- “Fig. 01 / Steel connection study / Illustrative” is a good honest label; carry the figure numbering through the chapters.
- Mobile: the hero art sits between headline and subtitle, pushing the CTAs to around 560 px. Fine, but the crop loses the pencil and paper, which are the workshop cue. Try the crop with the connection lower right and the pencil in frame.
- Mobile sections have large empty gaps between illustration and button (02, 03, 06). Tighten them or let the prop bleed.

### Index and Search
- Six routes are the right number. Search is distinct in content (“Find a page or a place”, village places included) but not in form: both are lilac-accented overlays with Close in the corner. Give Search a compact command-palette form and keep the Index as the illustrated set.
- The `⌘K / Ctrl+K` line is good. Add an empty-results state.
- HUMAN.md is a cautionary reference for accessibility: its HUD buttons have `tabindex=-1`, the Index cards are `aria-hidden` until open, and deep links are impossible. Field Book’s plan already does better; keep it.

### Interior pages
- Articles: the measure, contents block and figure are good on both sizes. The hero drawing duplicates Fig. 01 directly below it; use a different crop or a prop in the hero.
- Masthead and footer differ between pages: the Work, Writing and Studio pages have the primary nav, but articles and case studies only Search and Index. Footers vary (Field Book / Colophon / Contact versus Colophon / Home). Unify them. The plan specifies a dark masthead; the frames use paper.
- No current-page state in the nav.
- Studio carries the best content (“On the bench”: Struxure, Madeley Design Studio, this site). Feed it into change 1.
- Mobile: articles stack well; Topics stays a button; the case-study contents block pushes the first heading below 900 px. Consider collapsing contents on mobile.

### Village
- Day: the palette reads well inside the deep-green frame; paths, water and buildings are distinct.
- Dusk: lamp glows are lovely, but grass, paths and roofs collapse into one blue-violet. Keep paths a warmer, lighter tone at dusk.
- The orange square in the centre of both views is unexplained (player? target?). Label it or use the player sprite.
- Souvenir slot “1” is highlighted lilac while the counter reads “0 / 9 collected”: contradictory.
- Travel map: no labels or “you are here” on the map, and the district list does not connect to map positions. Number the districts on the map to match the list.
- On travel, the Index button loses its lilac fill against the lilac page: an active-control inconsistency.
- “Preview dusk / day” is a design-state toggle; make sure it is not read as a game feature.

### Motion
- **Adds meaning:** the wind flip (which span meets the wind first) and a chapter change that swaps one prop. Both explain something.
- **Adds delight:** Index tags landing with a tilt; a mug-style ambient element (HUMAN.md’s mug eyes follow the pointer and blink, `D/05-hud-mug-file-keyboard.webm`). A Field Book equivalent could be a spirit level in the masthead whose bubble follows the pointer.
- **Better as a still:** the Magnific workshop clip. Its frames show a lilac paper ribbon pouring out of a bolt and the steel offcuts deforming by 4 s. For an engineer’s portfolio, physically wrong motion undermines “check”. Use the still, and animate separate props (pencil rolls, bolt turns a quarter, tag swings) over it.
- **Pacing:** HUMAN.md desktop is beat-by-beat (one wheel gesture = one beat, about 900 px of scroll), and its full read is about 13 minutes of flicking (`D/02-full-walkthrough-beat-by-beat.webm`). That length suits a manifesto, not a portfolio. Field Book should keep native scroll and give each chapter a single 400–600 ms changeover.
- **Roof lifting in the Hairline study:** reads as roof failure in uplift. That is fun, but for an engineering audience say so (“suction lifts the windward bay first”) or show pressure arrows instead.

## Next-pass brief

**Preserve.** The hero image and headline; the palette; the article layout and interactive figure; honest draft labels; six Index routes with keyboard hints; the village frame and day palette; the plan’s rules on real links, native scroll and reduced motion.

**Change in Figma before implementation.**
1. Landing 03 becomes a workbench of named projects with status and proof; Work leads with live work.
2. A persistent mat-and-wall set for chapters 02–06, with one physical prop each, varied composition and a prop-bridge changeover storyboard.
3. A naming and colour map: one label and one colour per route, applied to the bands, Index tags, nav and footer.
4. The Index as stamped tags over a dimmed page, resting tilt, current-route marker, mobile sub-labels, play-once timeline; Search as a distinct palette.
5. A real figure per case study; a single wind drawing style; fewer draft callouts.
6. Village: dusk path contrast, the orange marker, the souvenir state, travel-map labels.
7. Motion in Figma: keyframe the Index tags, one chapter changeover and the hero props as separate layers. Export short videos and compare them with the HUMAN.md timecodes above. Add a note per animation: trigger, duration, easing, reduced-motion state.

**Verify later in Astro.** Fragments and history after Index jumps (Back must not leave the site); focus order and return; `⌘K` / `Ctrl+K`; reduced motion shows final frames; Lenis and GSAP only on the landing with a fine pointer; no layout shift from the hero; contrast of mono eyebrows on the tinted bands; touch behaviour of the wind controls; Phaser loads only on `/village/`; the colophon credit to Briana (Mazzio) May / HUMAN.md.

## Review pass 1 in Figma (2 December 2026)

Branching is not available on this Figma plan, so the pass lives on a duplicated page, **Field Book · Review pass 1**, in the same file. The original **Field Book · Art & Motion** page is untouched. All 448 prototype links on the copy point to the copy's own frames.

**Done**
- **Change 3, names and colours.** One public name per route (Studio, Work, Writing, Village, Contact); the metaphor survives only in eyebrows (“03 / WORK — THE WORKSHOP”). Route colours: Studio sage `#B4D9B1`, Work blue `#B8D5F5`, Writing lime `#DCED94`, Village lilac `#D6BDF8`, Contact pink `#F0AAA6`. Lilac is no longer used for Writing chrome, the Index trigger, Search Close or Heathrow. The Index trigger is a neutral pill (ink on light pages, paper on dark). The nav shows the current route in its colour.
- **Change 1, named work.** New local component **Bench tag** (punched hole, string, status stamp, art, name, what, one check, link). Landing 03 is now a workbench of Abacus (Beta · 3 workflows; grid conversion agrees with PROJ to 0.011 mm), the wind load engine (Plan · published) and Struxure (Starting). Mobile uses a swipe row. Work leads with “What’s live.” above “Case studies in draft”.
- **Change 5, figures.** Illustrative figures replace the orphan “Concept sketch” captions: two steel schemes with a members / foundations / factors split (carbon) and one observation with Seen / Inferred / Unknown records (Heathrow), on desktop and mobile. The duplicate peach draft callout is removed; the meta-line label and “Where this stands” remain. The wind bench, landing 04, Writing thumbnail and Studio row now use the article’s ink-and-orange wind drawing.
- **Change 4, Index.** The six cards are hanging specimen tags (hole, string, ink outline) on deep green, resting at alternating ±2° (±1.5° on mobile), with a “You are here” stamp on Start and the mobile sub-labels restored. Keyframes are unchanged (32 px rise, +3° additive, 45 ms stagger, ease-out), so the tags now land at their tilt; checked with an exported render. Search sits over a dimmed page.
- **Village.** The orange square is now a labelled walk target. Souvenir slot 1 no longer looks collected at 0 / 9.

**Still open**
- The Index timeline still **loops every 2 s**. The Plugin API cannot set loop mode; set it to play once in Figma’s timeline panel.
- **Change 2, the persistent workshop set**: proposal frame **01 — Opening / Desktop · Workshop set** sits left of the landing. Five Magnific props (calc sheet and set square, specimen tag and stamp, card wind-bench model, voxel Cotswold cottage, sealed envelope) were generated from the hero still as reference, so mat, light and camera match. Each chapter band is now the shared mat with its prop anchored right, a deep-green wash behind the copy, and the route colour as a 6 px top rule and the eyebrow. Done since: the lilac paper corner is retouched out of Studio and Writing; there is a mobile version (**02 — Opening / Mobile · Workshop set**); and five keyframed changeover frames (four desktop, one mobile) are rendered to `docs/field-book-motion/renders/` and written up in `motion-spec.md`.
- Dusk path contrast is baked into the map art; this needs a game-art palette change, not a Figma edit. The travel map still needs numbered district markers matched to the list.
- Struxure’s tag uses the methods network drawing as a stand-in; it needs its own art.
