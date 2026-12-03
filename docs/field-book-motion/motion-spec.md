# Field Book motion spec (for Astro)

Source of truth: Figma file `kr3llx4tOBafmEcky8Pxwk`, page **Field Book · Review pass 1**.
Renders: `docs/field-book-motion/renders/`.

General rules
- Motion only decorates. Every route, link and piece of copy works without it.
- `prefers-reduced-motion: reduce`: no translation or rotation. Swap states with a 150 ms opacity crossfade, or show the end state immediately.
- Animate only `transform` and `opacity` (plus one `background-color` on the route rule). Never animate layout.
- Each animation plays once per trigger and never loops.

## 1. Chapter changeover, “prop bridge” (Studio → Work shown)

Figma frame: **Motion / Changeover · Studio → Work** (1440 × 900, timeline 1.8 s).
Render: `renders/changeover-studio-to-work.mp4`.
Reference: HUMAN.md desktop walkthrough 417–424 s. The set stays fixed while one object leaves and the next arrives, and the copy changes only once the new object has landed.

The set is layered back to front: mat (persistent, never moves), outgoing prop, incoming prop, readability wash, route rule, copy.

Trigger: the next chapter's section crosses 40 % of the viewport (IntersectionObserver, or a scroll-driven `view()` timeline where supported). Scrolling back up plays the same changeover in reverse.

| Layer | Property | From → to | Start | End | Easing |
|---|---|---|---|---|---|
| Outgoing copy | opacity / translateY | 1 → 0 / 0 → −24 px | 0 ms | 350 ms | ease-in |
| Outgoing prop | translateX / rotate | 0 → −1700 px / 0 → −6° (CSS sign) | 100 ms | 800 ms | cubic-bezier(.6,0,.4,1) |
| Outgoing prop | opacity | 1 → 0 | 550 ms | 800 ms | ease-in |
| Route rule | background-color | old route → new route | 400 ms | 900 ms | ease-in-out |
| Incoming prop | translateX / rotate | 1150 px → 0 / 5° → 0 (CSS sign) | 450 ms | 1250 ms | cubic-bezier(.16,1,.3,1) |
| Incoming copy | opacity / translateY | 0 → 1 / 24 px → 0 | 1000 ms | 1400 ms | ease-out |

The 400 ms after 1400 ms is a hold, so the timeline ends at 1.8 s.

Figma rotation is counter-clockwise-positive. CSS `rotate()` is clockwise-positive, so the signs above are already flipped for CSS.

```css
@keyframes prop-out { from { transform: none; opacity: 1 } 64% { opacity: 1 } to { transform: translateX(-1700px) rotate(-6deg); opacity: 0 } }
@keyframes prop-in  { from { transform: translateX(1150px) rotate(5deg) } to { transform: none } }
@keyframes copy-out { to { transform: translateY(-24px); opacity: 0 } }
@keyframes copy-in  { from { transform: translateY(24px); opacity: 0 } }
.changing .prop--out { animation: prop-out 700ms cubic-bezier(.6,0,.4,1) 100ms both }
.changing .prop--in  { animation: prop-in 800ms cubic-bezier(.16,1,.3,1) 450ms both }
.changing .copy--out { animation: copy-out 350ms ease-in both }
.changing .copy--in  { animation: copy-in 400ms ease-out 1000ms both }
.route-rule { transition: background-color 500ms ease-in-out 400ms }
@media (prefers-reduced-motion: reduce) {
  .changing .prop--out, .changing .prop--in, .changing .copy--out, .changing .copy--in { animation: fade 150ms linear both }
}
```

Translate distances are for 1440 px. Use `vw` in production (−118vw / 80vw).

Assets, all Magnific:
- Mat: empty plate generated from the hero. Use it as one fixed `background` behind every chapter.
- Props: cut-outs on transparent PNG, exported as WebP/AVIF at 2× the display width.
- The cut-outs have no contact shadow. Add `filter: drop-shadow(0 18px 24px rgb(0 0 0 / .35))` in CSS, which follows the alpha channel.

## 2. Index tags entrance

Figma frames: Index desktop and mobile on the review page.

- Trigger: Index opens. Each tag starts 32 px lower and 3° further round than its resting tilt, then settles. Stagger is 45 ms, duration 400 ms, ease-out.
- Resting tilt alternates ±2° (±1.5° on mobile). The tilt lives on the element, and the animation is relative to it.
- Plays once. In Figma the timeline loops every 2 s, so set it to play once in the timeline panel; there is no API for this.
- Close (Escape or ×): fade the scrim and tags out over 150 ms, with no per-tag motion.
- Reduced motion: no rise and no rotation. The tags appear at their resting tilt.

### All four desktop changeovers

These use the same timings with a different pair of props:
- **Studio → Work:** `renders/changeover-studio-to-work.mp4`
- **Work → Writing:** `renders/changeover-work-to-writing.mp4`
- **Writing → Village:** `renders/changeover-writing-to-village.mp4`
- **Village → Contact:** `renders/changeover-village-to-contact.mp4`

The Figma frames are named **Motion / Changeover · A → B**. Props sit at different spots in their source images, so each prop has its own CSS anchor and needs no change to its timing. The cottage needs about 12 vw more offset to the right than the others.

### Mobile changeover (below 720 px)

Figma frame: **Motion / Changeover · Studio → Work · Mobile** (390 × 844). Render: `renders/changeover-studio-to-work-mobile.mp4`.

The copy sits on top, the prop in the lower half and the CTA at the bottom. Props move vertically, so nothing crosses the copy column.

| Layer | Property | From → to | Start | End | Easing |
|---|---|---|---|---|---|
| Outgoing copy | opacity / translateY | 1 → 0 / 0 → −16 px | 0 ms | 350 ms | ease-in |
| Outgoing prop | translateY / rotate | 0 → 520 px / 0 → 4° (CSS sign) | 100 ms | 750 ms | cubic-bezier(.6,0,.4,1) |
| Outgoing prop | opacity | 1 → 0 | 500 ms | 750 ms | ease-in |
| Incoming prop | translateY / rotate | 520 px → 0 / −4° → 0 (CSS sign) | 450 ms | 1200 ms | cubic-bezier(.16,1,.3,1) |
| Incoming copy | opacity / translateY | 0 → 1 / 16 px → 0 | 950 ms | 1350 ms | ease-out |
| Route rule | background-color | old → new | 400 ms | 900 ms | ease-in-out |

Mobile scrolls by touch. Trigger the changeover only when the section snaps into view or crosses 50 %, and never scrub it with scroll position. A half-finished prop slide under the thumb reads as jank.

### Static workshop set (no-JS and reduced-motion baseline)

Figma frames: **01 — Opening / Desktop · Workshop set** and **02 — Opening / Mobile · Workshop set**. Each chapter is a band on the shared mat with its prop shown statically. This is what renders before JS loads and under reduced motion. The changeover enhances it and never replaces it.
