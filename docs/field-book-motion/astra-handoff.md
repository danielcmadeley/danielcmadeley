# Handover: keep refining the Field Book, and add a history scene

You're picking up Daniel Madeley's portfolio, a static Astro site. The homepage is the **Field Book**: a Lenis + GSAP scroll film. Visitors scrub an opener, a manifesto that dives through a giant word, and five coloured rooms. The **Index** is a modal of six specimen tags, shared by every page.

The job is to make the homepage a **fully featured smooth-scroll experience**, and to add one new scene: a fun, funky history of computational engineering. Study pacing and care from [HUMAN.md](https://www.human-md.ai/) by Briana May, and the way a diagram can do the reading from [Making Software](https://www.makingsoftware.com/) by Dan Hollick. **Translate ideas. Never copy** scenes, art, copy, type, colour or code. Field Book's language stays a workshop: orange steel, graph paper, specimen tags, isometric drawings, a pixel village.

Read these before changing anything, in this order:

1. [`scroll-film.md`](scroll-film.md) — every scene's timings, and why.
2. [`grok-handoff.md`](grok-handoff.md) — file map, gotchas, how to run it. Still true.
3. [`README.md`](README.md) — what was borrowed from HUMAN.md, and where the local footage lives.

---

## 1. Ground rules

- **Do not commit, push or deploy** unless Daniel asks. This work is still uncommitted on `main`.
- **CSP.** Production sends `script-src 'self'`. A test enforces it.
  - No inline executable `<script>`. Astro module scripts are fine: they bundle to files.
  - `style-src` allows inline styles, so GSAP's inline transforms are fine.
  - **Hairline's generated HTML is full of inline script.** Do not put `hairline-*.html` in `public/`, in `dist/`, or inside an Astro template. The site headers would block it, and the homepage test would fail. How to use the skill anyway is in §5.
- **Three tiers must keep working:** static (no JS, or reduced motion), lite (≤899px wide or ≤639px tall) and film (desktop). No pinning on phones.
- **Accessibility is part of the design.** Focus order, visible focus, `aria-label` on split text, Escape and focus return for the Index, reduced motion, no-JS rendering.
- Keep HUMAN.md footage local, in `~/Downloads/HUMAN-md-motion-reference/`. Never add it to `public/` or the repo.
- Don't recreate either reference's look. HUMAN.md: its fonts, colours, mug, striped figure, page structure. Making Software: its manual's chapters, diagrams, palette and voice. Borrow principles only. Briana May is already credited in the colophon. If you lean on Making Software's *idea* of an illustrated manual, credit Dan Hollick there too, in the same quiet way. Don't imply either site was copied.

## 2. What the last pass already did

Don't revert these. Details are in `scroll-film.md`.

- **Index** (`field-index.ts`, `FieldIndex.astro`, `field-parts.css`). Tags swing in from the string pin, with a CSS `linear()` spring (ease-out is the fallback). Close is the swing reversed, ≤280ms, including Escape via `cancel`. A same-page jump scales the chosen tag and drops the others, then Lenis glides. Village, on the homepage only, is marked with an ↗ and "Leaves this page". Tags lean via `--lean` (no GSAP on content pages). The cursor says "Go", or "Leave" on Village. It is promoted to a manual popover while the Index is open, because a modal sits in the top layer and would otherwise hide the dot.
- **One chapter rule.** `currentPlace()` in `field-book.ts` uses a 40px probe. The breadcrumb and "You are here" both call it. During the dive both switch to Studio when the sage counter reaches the masthead, not at a fixed 90%.
- **Dive.** `diveCover()` measures the counter with the live transform cleared, then scales to the farthest corner × 1.08. S, H and W fade at `DIVE.start`, or letter-spacing leaves a paper corner. `DIVE` in `field-book.ts` is the only set of numbers. The timeline in `film.ts` must keep using it.
- **Work room.** Bench cards are scrubbed (from timeline 46, finished by 100), not played with the props. Below 820px tall the bench zooms to .72. Default film zoom is .82.
- **Watch** eases in, slows to ~72px/s through the manifesto words, pauses ~0.7s as each room settles. Wheel, touch and scroll keys are listened for in the capture phase, because Lenis swallows the bubble. A stopped Lenis (Index or search) stops Watch too.
- **Small things.** Crumb text masks out and in. The progress rule ticks at a chapter change. Grain pauses while the Index is open. Props lift on hover. The scroll hint returns if you idle on the opener. `will-change` only while a scene's ScrollTrigger is active (`.is-live`). Lite: a tap still stamps.

`npx astro check` was clean. `npm test` was 53/53. Smoothness on a real laptop was not judged: Playwright here is software-rendered. Judge layout and state from it, not frame timing.

## 3. What "fully featured smooth scroll" means here

The film already exists. Do not rebuild it, and do not add a second scroll library.

A finished homepage, in this project's terms:

- Every scene hands over. No heading still rising while the next room covers it. No flash of the wrong colour. Room height in CSS (`.fb-film .fb-room`, last child 210vh) and `H` in `roomFilm` stay equal.
- The masthead (tone, crumb, route colour, progress) agrees with the Index at every probe, including inside a new scene. If you add a scene, teach `currentPlace()` about it. Don't invent a second probe.
- Keyboard, reduced motion and no-JS still read the whole page in the same order. New play is an extra, not the only way to get the point.
- Watch still plays the new scene at a reading pace, and still gives control back on the first wheel, touch or scroll key.
- New per-frame work runs only while its scene is on screen, the way wind and the marquee already do.
- Phone and short screens get the content and a little motion. They do not get pinning, dragging, or a stuck 100vh that clips the new copy.

Pacing to steal, as ideas:

- **HUMAN.md.** One scene, then a clear handover. The index feels like travelling, not like a menu that vanishes. Small things (a label, a tilt, a tick) are finished. Delight is one toy done well, not five loops.
- **Making Software.** The picture is the explanation. Scroll reveals the next fact when the reader is ready for it, not as decoration. One idea per beat. Number it like a figure in a manual. That already matches specimen tags and "Fig. 01". Use that, don't import his chapters.

## 4. The new scene: a history of computational engineering

Add **one** scene. Not a blog post, not a Wikipedia timeline, not a seventh Index route unless Daniel asks. Six tags is a designed set. The history is a chapter in the film, with an `id` the crumb and `currentPlace()` understand.

**Where it goes.** After Studio, before Work. The dive is built to land on Studio's sage. Putting anything between the manifesto and Studio breaks that handoff. A room in the existing stack (270vh, `margin-top: -100vh`, its own `--room` colour) is the path that already works. Give it a crumb like `02b / Lineage` or, cleaner, renumber only if you also update every tag, test and piece of copy. Prefer a crumb that doesn't pretend it is a new Index route: `Fig. / Lineage` is enough if you don't want to renumber 03–06.

**Voice.** The Field Book already says the workings are part of the interface, and that the engineer at the other end has to be able to check the tool. The history should land on that. Funny and physical, not cute-startup. A specimen, a fig number, one sentence a person can say out loud.

**Beats.** Five is enough. Each beat is one prop or one drawing, one line, then the scroll moves on. Suggested spine, which you should check before you write it, not recite as gospel:

1. **The drawing office.** Graphical statics, a slide rule, a check by eye. The assumption lived on the sheet.
2. **The machine that didn't get bored.** Matrices and the stiffness method. A structure becomes a sum a computer can repeat. (Finite elements: the 1956 aircraft paper by Turner, Clough, Martin and Topp; Clough's phrase "finite element" in 1960. Say it lightly. Don't lecture.)
3. **The picture on the screen.** Sketchpad, 1963, then CAD. You could orbit the model. You could also stop being able to see the assumption.
4. **The spreadsheet era.** The unofficial analysis tool. Fast, and terrible at showing its workings.
5. **The check.** Parametric models and scripts, then the point of this site: leave the path back to the source. End on Studio's question, so the next room feels earned.

**Fun, in this workshop.** A punched card that is also a specimen tag. A mesh that grows out of a bolt. A plotter line that draws itself as you scroll. A wrong answer that the pointer can correct. Not confetti, not a cartoon mascot, not a stock "evolution of man" gag.

**Tiers.**

- Static / no-JS: the five beats are readable headings and sentences, in order, with the art as `<img>` that has a real `alt` if it carries meaning (decorative props stay `alt=""`).
- Lite: the beats reveal. One tap toy is enough (the stamp pattern). No pin.
- Film: scrub the sequence. One beat settles before the next starts. The heading is not still moving when Work begins to cover the room.

**Copy.** British spelling, the site's voice (see the manifesto and the Studio lede). Short lines. No "leveraging", no "journey", no "revolutionised the industry". If a fact is fuzzy, say so or cut it. Don't invent a date.

## 5. Art: Hairline for the living drawing, Magnific for the stills

Use both. They do different jobs. Don't make them look like two sites.

### Hairline — the thing the pointer answers

Load the skill `hairline-create` (and `hairline-adopt` only if you are rebuilding an existing SVG). Follow it. The short version, so you don't skip the parts that matter:

- One figure, one idea. For this scene, the strongest candidate is **the mesh that grows out of a bolt**, or **a beam the pointer loads**, with the read-out saying what changed. Not a timeline drawn as a chart. A chart needs labels; Hairline's rule 10 says say it with geometry, and put names in the read-out.
- Read `rules.md` and the kernel index. Do not edit `kernel.js` or `bench.html`. Do not paste a changed copy of the kernel.
- Write the figure as its own `.js`, build with the skill's `build.mjs`, and run `look.mjs` until it exits 0. Read the contact sheet. The skill's hand-over is part of the job.
- The existing study is `docs/field-book-motion/wind-spans.js`, with a local HTML in the reference folder. Match that ambition. Don't restyle it to look like HUMAN.md or Making Software.

**Getting it onto the homepage without breaking CSP.**

The skill's HTML is a design artifact. It is not a drop-in component.

- Keep `hairline-<name>.html` out of `public/` and out of any page template.
- To embed: put the figure's `mount` in `src/scripts/fb/` as an Astro-bundled module. If you need the kernel on the site, copy `kernel.js` **unchanged** into the repo and import it from that module. Say in the hand-back that you added an unchanged kernel, and where. Do not rewrite it to "make the embed work". If the figure can't be mounted without editing the kernel, the figure is wrong.
- The figure is `aria-hidden` if the adjacent sentence already says the point. If the read-out is the only place a fact appears, that fact also has to be in the HTML.
- Reduced motion: the figure sits on its rest pose. No `requestAnimationFrame` of your own. The kernel's springs are the motion. If the visitor prefers reduced motion, don't start the tour.
- One Hairline figure in this scene is plenty. A second one needs a reason.

### Magnific — stills, icons, props

Call `tools.magnific.magnific_start` first, every time, and follow what it returns (plan, free uses, rules, where files land). Don't guess tool names.

Use it for the props and icons the scroll film needs as images: a slide rule, a punched card, a plotter sheet, a mesh bolt, small line icons if the existing `Icon.astro` set is not enough. The existing set is `arrow-up-right`, `arrow-right`, `arrow-left`, `index`, `close`, `search`, `console`, `mail`. Prefer extending `Icon.astro` with the same 20px, 1.8 stroke, round caps, before generating an icon. Generate a picture when the thing is a prop, not a UI glyph.

Match the workshop that is already in `public/field-book/`: warm paper, ink green `#12291f`, orange `#ff572c`, sage and the other room colours, cut-out objects on a transparent or simple ground, not a glossy 3D render and not a photograph of a real office. Look at `prop-studio-800.webp` and the piece cut-outs before you prompt.

- Ask Daniel before a generation that spends credits, if `magnific_start` says the tool is paid. Free tools, use them.
- Download into `public/field-book/` with the existing naming (`prop-…`, `pieces/…`). Wire positions through `src/lib/field-pieces.json` if the prop sits in a room composition.
- `alt=""` when the sentence next to it carries the meaning. A generated image is not a source of truth for a date or a name.
- Do not generate anything that imitates HUMAN.md's characters or Making Software's specific diagrams.

## 6. How to build the scene without breaking the film

Files you will touch, if you do this properly:

| File | Why |
| --- | --- |
| `src/pages/index.astro` | The scene's HTML. Real headings, real sentences. `data-fb-chapter`, `data-tone`, `data-crumb`, `--room`. |
| `src/styles/field-book.css` | Static layout first, then `.fb-film` height. Height must match `H` in `roomFilm`. |
| `src/scripts/fb/film.ts` | Only if the room needs a beat the generic `roomFilm` doesn't give. Prefer the generic path. |
| `src/scripts/field-book.ts` | Only if `currentPlace()` must name the new scene. The 40px probe already picks up `[data-fb-room]`. A special case (like the dive) is the exception, not the habit. |
| `src/lib/field-pieces.json` | Prop positions, if you add cut-outs. |
| `scripts/site.test.mjs` | If you add an `id` the homepage test should know, or a heading it asserts. Don't weaken the inline-script test. |
| `docs/field-book-motion/scroll-film.md` | Record the new scene's timings and why, the way the others are recorded. |

Gotchas that are still live:

- A staggered `fromTo` only pre-renders the first target. Use `staggerIn()`.
- Room fades use `opacity`, not `autoAlpha`. `visibility: hidden` pulls links out of the tab order.
- `lenis.scrollTo(lenis.scroll)` does nothing mid-animation. Watch no longer needs `stop()` + `start()` because it steps. A smooth `scrollTo` still does.
- Index jumps wait until Lenis has restarted after the dialog's `close` event.
- Astro trims whitespace after inline elements across line breaks. Use `{' '}` after `</mark>`.
- `astro.config.mjs` pre-bundles `gsap`, `lenis` and `phaser`. A new lazily imported dependency goes in `optimizeDeps.include`, or dev serves `504 Outdated Optimize Dep`.

Running it:

```bash
npm run dev -- --host 0.0.0.0     # port 4321; often already running
npx astro check                   # 0 errors
npm run build && npm test         # 53/53, plus any test you added
```

Daniel views dev over Tailscale at `http://homelab.taild9f64d.ts.net:4321/`.

## 7. How to know it's done

- Wheel the whole film, including the new scene, at 1280×720, 1440×900 and 1920×1080. Look for a colour flash, a heading caught mid-rise, a clipped line, a masthead with the wrong tone.
- The new scene makes its point with JavaScript off, and with `prefers-reduced-motion: reduce`.
- At 390×844 the beats stack, tap targets are at least 44px, and nothing is pinned.
- The Index still opens, closes, returns focus, and jumps. "You are here" still matches the crumb, including during the dive.
- Watch plays through the new scene and a wheel stops it at once.
- No console errors on `/`, `/work/`, `/writing/`, `/village/`.
- Hairline's `look.mjs` exited 0, and you looked at the sheet.
- Magnific stills match the existing props in weight and colour. Put one next to `prop-studio-800.webp` before you call it done.

## 8. Hand back

- What you changed, with paths.
- The history scene: the five lines you actually used, and any fact you were unsure of.
- Before/after of the new scene, and of the dive if you touched it.
- Where the Hairline figure lives, and whether the kernel was copied unchanged.
- Which Magnific creations you made, and their ids, so they can be found again.
- Anything you could not verify, especially real-device smoothness.
- An update to `scroll-film.md` so the next person inherits the reasoning.
