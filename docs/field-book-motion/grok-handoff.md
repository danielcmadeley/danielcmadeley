# Handover: refine the Field Book homepage and its Index menu

You're picking up work on Daniel Madeley's portfolio, a static Astro site. The homepage is the **Field Book**: a scroll film built with GSAP and Lenis. Visitors scrub through an opener, a manifesto that dives through a giant word, and five coloured "rooms" holding props they can pick up. The **Index** is a modal contents menu of six specimen tags, and every page shares it.

The job is to **refine both**. Concentrate on the small details: easing, timing, how things hand over, how they feel under the pointer, and keyboard and screen-reader behaviour. Pacing and finish were studied from [HUMAN.md](https://www.human-md.ai/) by Briana May, who is credited in the colophon. **Translate ideas; never copy** its scenes, art, copy or code. Field Book's visual language is a workshop: orange steel, graph paper, specimen tags, isometric drawings and a pixel village.

Read [`scroll-film.md`](scroll-film.md) next. It records every scene's timings and the reasons behind them.

---

## 1. Ground rules

- **Do not commit, push or deploy** unless Daniel asks. All of this work is still uncommitted on `main`.
- **CSP:** production sends `script-src 'self'`.
  - No inline executable `<script>`. Use Astro module scripts, which bundle to files.
  - `style-src` allows inline styles, so GSAP's inline transforms are fine.
  - A test enforces this.
- **Accessibility is part of the design, not a follow-up.** Keep all of these working:
  - focus order
  - visible focus
  - `aria-label` on split text
  - Escape and focus return for the Index
  - the reduced-motion tier
  - no-JS rendering
- **Three tiers must all keep working** (details in §4): static (no JS or reduced motion), lite (phones and short screens) and film (desktop).
- Keep the HUMAN.md reference footage local. It lives in `~/Downloads/HUMAN-md-motion-reference/` and must never be added to `public/` or the repo.
- Don't recreate HUMAN.md's look (its fonts, colours, mug character, page structure). Borrow principles only.

## 2. Running it

```bash
npm run dev -- --host 0.0.0.0     # port 4321; Daniel usually already has this running in a terminal pane
npx astro check                   # expect 0 errors
npm run build && npm test         # node test runner over dist/; expect 53/53
```

- Daniel views dev over Tailscale at `http://homelab.taild9f64d.ts.net:4321/`. `astro.config.mjs` allows `.ts.net` hosts.
- `astro.config.mjs` pre-bundles `gsap`, `lenis` and `phaser` through `optimizeDeps.include`. If you add another lazily imported dependency, add it there too. Otherwise dev serves `504 Outdated Optimize Dep` and the village game breaks.
- Playwright is available for visual checks:
  - `NODE_PATH=$(mise where playwright)/node_modules` or the global install.
  - Launch Chromium with `--use-angle=swiftshader`.
  - Software rendering makes frame timing unreliable, so judge layout and state from it, not smoothness.

## 3. File map

| File | What it is |
| --- | --- |
| `src/pages/index.astro` | Homepage markup: masthead, opener, manifesto, the five rooms (data-driven), marquee, footer, `<FieldIndex home />`. |
| `src/layouts/FieldBookLayout.astro` | `<html class="fb-html">` shell for the homepage. |
| `src/styles/field-book.css` | Homepage styles: base/static, then `.fb-film` and `.fb-lite` tier rules, then toys. |
| `src/styles/field-parts.css` | Parts shared by every page: tokens, pills, buttons, bench, **Index dialog styles**, icons, search dialog. |
| `src/styles/field-theme.css` | Theme for the content pages (Studio, Work, Writing, Contact, Colophon, 404). |
| `src/scripts/field-book.ts` | Entry. Forwards legacy `?place` links. In reduced motion, only wires the Index; otherwise lazy-loads the film. Exports `currentChapter()`. |
| `src/scripts/fb/film.ts` | **The film**: Lenis setup, tiers, hero, manifesto and dive, rooms, prop entrances, drag/stamp, wind, marquee, HUD, Watch, focus settling. |
| `src/scripts/fb/split.ts` | `splitWords` / `splitChars`. The original text goes into `aria-label`; spans are `aria-hidden`. |
| `src/scripts/fb/pointer.ts` | Cursor dot (ring, label, press) and magnetic buttons (`[data-magnetic]`). Fine pointers only. |
| `src/components/FieldIndex.astro` | **Index markup**: `<dialog data-fb-index>` holding six `.fb-tag` links. `home` keeps chapter links in-page. |
| `src/scripts/field-index.ts` | **Index behaviour**: `setupIndex(hooks)`, which handles open/close, "You are here", same-page jumps and focus. |
| `src/layouts/Layout.astro` | Content-page layout. Also mounts `FieldIndex` and calls `setupIndex()` (no hooks). |
| `src/lib/field-pieces.json` | Positions of the cut-out props for each room (% of a 1600×904 composition). |
| `public/field-book/` | Art: hero/mat webp, room props, `pieces/*.webp` cut-outs. |
| `src/lib/iso.ts`, `PageArt.astro`, `ProjectArt.astro`, `Icon.astro` | Isometric drawing kit, page art and icons used by the content pages. |
| `scripts/site.test.mjs` | Build-output tests. The homepage test checks chapter ids, heading label, Index dialog, links and no inline scripts. |
| `docs/field-book-motion/scroll-film.md` | Motion spec for the film (keep it updated). |

## 4. How the homepage works

**Tiers** (chosen with `gsap.matchMedia` in `startFilm()`):

- **static:** no JS, or `prefers-reduced-motion`. A plain stacked page; the masthead scrolls away (`position:absolute`).
- **`html.fb-lite`:** ≤899px wide or ≤639px tall.
  - Lenis, one-shot reveals, scrubbed manifesto words, prop entrances.
  - No pinning or drag.
  - The masthead takes the room colour.
- **`html.fb-film`:** everything else.
  - Sticky 100vh `.fb-stick` scenes and scrubbed timelines.
  - Rooms overlap with `margin-top:-100vh`, so each covers the last.

**Scenes in film mode** (timeline units are vh of scroll):

1. **Opener** (200vh). A load intro plays, then the image is scrubbed from scale 1 to 2.3 while the mat portal opens with `clip-path: circle()`.
2. **Manifesto** (430vh).
   - Words light from 14% to 100% opacity.
   - Highlights wipe in and the scribble draws.
   - **SHOW** rises, then the camera dives through the O. Its scale is computed from the counter size and recomputed on refresh.
3. **Rooms** (270vh, last 210).
   - Heading words rise, then fades follow, then parallax.
   - Studio's checks tick.
   - The room recedes as it is covered.
   - Props arrive with a played (not scrubbed) timeline when the room's top passes 45%.
4. **Marquee and footer.**

**HUD** (`setupHud`). On every Lenis scroll event it does all of this:

- Finds the scene whose top is ≤40px from the viewport top.
- Sets `html[data-tone]` (ink or paper masthead) and `--route` (the progress-rule colour).
- Updates the breadcrumb `[data-fb-crumb]`.
- Updates `--progress`.
- During the end of the dive, switches early to Studio's sage colour and light tone.

**Gotchas already solved** (don't regress these):

- A staggered `fromTo` only pre-renders the first target, so use `staggerIn()`, which sets every start state first.
- Room fades use `opacity`, **not** `autoAlpha`. `visibility:hidden` would remove links from the tab order.
- `lenis.scrollTo(lenis.scroll)` does nothing mid-animation. To cancel, call `lenis.stop(); lenis.start()`.
- Index jumps must wait for Lenis to restart after the dialog's `close` event, otherwise the scroll is cancelled. `jump` polls `lenis.isStopped`.
- Astro trims whitespace after inline elements across line breaks. Use `{' '}` after `</mark>`.
- The `.fb mark` reset is `:where()`-wrapped so the highlight classes can win.
- The manifesto's mat background sits on the sticky layer so it lines up with the opener's portal.

## 5. How the Index works today

**Markup** (`FieldIndex.astro`):

- `<dialog class="fb-index" data-fb-index data-current>` containing:
  - a head (mark or book SVG, and a Close pill)
  - eyebrow "Contents / six routes through the site"
  - `h2#fb-index-title` "Find your way."
  - a lede
  - `ol.fb-tags` with six `li.fb-tag[data-tag]`, each one `<a>` holding a hole, an art thumbnail, a number, a name, a sub-line and "You are here"
  - a keyboard hint
- **Routes:** start, studio, work, writing, village, contact.
- With `home`, chapter links are in-page anchors (`#start`, `#methods`, `#work`, `#field-notes`, `#contact`). **Village always goes to `/village/`.**

**Behaviour** (`field-index.ts`):

- **Open:**
  - `showModal()`.
  - Marks the current tag: `getCurrent()` → `data-current` plus `aria-current="location"`.
  - Restarts the CSS `is-entering` animation.
  - Adds `body.fb-index-open` and `aria-expanded=true`.
  - Calls `onOpen`.
  - Focuses the current tag.
- **Close:**
  - `is-closing` (a 150ms opacity fade), then `close()`.
  - The `close` event clears state, calls `onClose` and returns focus to the opener, unless the close came from a jump.
  - Escape uses the dialog's native close.
  - A click on the backdrop closes it.
- **Jump:**
  - `pushState`, then `hooks.jump(target)`. On the homepage that's a Lenis glide with `duration 1.8`; elsewhere it's `scrollIntoView`.
  - Then focuses the chapter's heading.
- **On the homepage** the hooks are `getCurrent: currentChapter`, `jump` (Lenis), `onOpen: lenis.stop`, `onClose: lenis.start`.
- **The opener** is `.fb-index-btn` in the masthead. Its `.fb-burger` lines morph into × through `body.fb-index-open`.

**Styles:** `field-parts.css` around `.fb-index` and `.fb-tag`.

- 3-column grid, 2 columns at ≤899px.
- Tags tilt ±2°, hang from a string (`a::before`) and lift on hover/focus.
- Entrance is the CSS keyframe `fb-tag-in`, staggered by `--i`.
- Backdrop is green at .96.
- Reduced motion removes the entrance and transitions.

## 6. What to refine

These are suggestions in rough priority order. Check each against the real page before changing anything, and say what you changed and why.

### Index menu
1. **Make the entrance feel physical.** Tags are specimen labels on strings, so they should swing in from the hole (`transform-origin` at the string point) with a little elastic settle, not just fade and slide. GSAP is already loaded on the homepage. Content pages only have CSS, so either keep it CSS (`linear()` easing can approximate a spring) or lazy-load GSAP there. **Don't make content pages heavier for this without saying so.**
2. **Make the close feel like a reverse, not a 150ms fade.** For example, tags lift off in reverse stagger and the backdrop wipes away. Keep it fast (≤300ms); people close menus to get somewhere.
3. **Make the jump feel like travel.** At the moment the dialog closes, then the page glides. Try letting the chosen tag scale and fade while the others drop, so the motion reads as "going there". The breadcrumb could also update on arrival.
4. **Consider a pointer detail.** Tags could lean slightly toward the cursor (the same quickTo pattern as `setupMagnets`), and the cursor dot could label tags "Go".
5. **Fix the "You are here" mismatch:**
   - `currentChapter()` in `field-book.ts` uses a probe at 40% of the viewport height.
   - The HUD uses a 40px probe.
   - So mid-handover the Index and the breadcrumb can disagree.
   - Pick one rule. The HUD's is probably right, because the crumb is what people see.
6. **Village leaves the page.** On the homepage the Village tag navigates to `/village/`, while the others glide. Mark that difference: an ↗ icon, sub-copy, or a tag style.
7. **Mobile:** check the 2-column grid at 360–390px wide, tap targets ≥44px, and that the dialog scrolls when the screen is short (landscape phone).
8. **Keep:**
   - native `<dialog>` (focus trap and Escape for free)
   - focus return
   - `aria-current="location"`
   - the reduced-motion path
   - Lenis stop/start

   The content pages share this component, so test it on `/work/` and `/writing/` too.

### Homepage
1. **Dive tuning.**
   - The O dive (`manifestoFilm`) is the signature moment. Check it at 1280×720, 1440×900, 1920×1080 and an ultrawide.
   - The sage counter should cover the screen exactly as Studio arrives, with no flash of green mat or a hard cut.
   - The masthead tone flip is at 90% of the manifesto. Make sure it lines up.
2. **Handover between rooms.** Watch for moments where a room's heading is still rising while the next room starts covering it, especially Work, which is tall because of the bench. Adjust room heights (CSS `.fb-film .fb-room`, `H` in `roomFilm`) together; they must match.
3. **Work room density.** The props, bench (3 specimen cards) and heading compete at 1280×800. Consider giving the bench its own beat (cards deal in one by one as you scroll).
4. **Small details in HUMAN.md's spirit:**
   - the breadcrumb could animate its text change (an out/in mask rather than an instant swap)
   - the progress rule could tick at chapter boundaries
   - the grain could pause while the Index is open
   - a quiet "scroll" hint could return if the user idles on the opener
   - hover states on props could hint they're draggable (slight lift and shadow)
5. **Watch mode.**
   - It runs at a linear ~260px/s.
   - Consider easing in and out, slowing for the manifesto words (so they can be read) and briefly pausing at each settled room.
   - Any wheel, touch or scroll key must still hand control back immediately.
6. **Performance.**
   - The opener scales a large image, and the dive scales giant type.
   - Check on a mid-range laptop for jank.
   - Use `will-change` only during active scenes.
   - The wind and marquee tickers already run only while visible. Keep any new per-frame work in that pattern.
7. **Lite tier polish.**
   - Phones get reveals but no film.
   - Small touches that cost little are welcome: a tap-to-stamp, the wind button.
   - Avoid pinning on mobile.

## 7. How to verify

- **Desktop film:** wheel through the whole page with Playwright (step 450px, screenshot every few steps). Also jump to exact scroll positions with `window.scrollTo` to check scrubbed frames. Look for overlaps, flashes, half-hidden headings and masthead contrast.
- **Interactions to script-check:**
  - cursor dot rings links
  - magnetic button moves
  - stamp leaves marks
  - a prop drags
  - wind toggles (label, `aria-pressed`, model flips)
  - crumb and tone are right per room
  - Index open sets `html.lenis-stopped`
  - Index "You are here" is right
  - an Index jump lands with `top≈0`, updates the hash and focuses the heading
  - search (Ctrl+K) pauses and resumes Lenis
  - Watch starts and Stop halts
  - focusing a link in an entering room settles it
- **Also:**
  - lite tier at 390×844
  - reduced motion (`reducedMotion: 'reduce'`)
  - JS disabled
  - every content page and `/village/` loads with no console errors
- **Finish with** `npx astro check`, `npm run build` and `npm test`. Report anything you couldn't verify, especially real-device smoothness.

## 8. Hand back

- A short list of what you changed, with file paths.
- Before/after screenshots of the Index and of any homepage scene you touched.
- Anything left undone or uncertain.
- Updates to `scroll-film.md` (and a short Index section in it) so the next person inherits the reasoning.
