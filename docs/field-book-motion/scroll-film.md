# The homepage scroll film

`src/scripts/fb/film.ts` (entry: `src/scripts/field-book.ts`). Pacing and small-detail care studied from
[HUMAN.md](https://www.human-md.ai/) by Briana May (credited in the colophon). Nothing is copied: the scenes,
art and toys are the Field Book's own. Reference footage stays local, outside the repo.

## Stack
- **Lenis** smooths native scroll (`duration 1.35`, expo easing). Sticky scenes, focus, anchors and the
  browser's find-in-page keep working because the document still scrolls.
- **GSAP** ticker drives Lenis (`lagSmoothing(0)`); **ScrollTrigger** maps scroll to scrubbed timelines;
  **Draggable + InertiaPlugin** for the props.
- Lenis stops while the Index dialog or the search menu (Radix `data-scroll-locked`) is open.

## Tiers (`gsap.matchMedia`)
| Tier | When | What runs |
| --- | --- | --- |
| static | no JS, or `prefers-reduced-motion` | Plain stacked page. Masthead scrolls away with the opener. |
| `html.fb-lite` | ≤899px wide or ≤639px tall | Lenis, one-shot reveals, scrubbed manifesto words, prop entrances. No pinning, no dragging. Masthead takes the room colour. |
| `html.fb-film` | wider and taller | Everything below. |

## Scenes (film tier). Timeline units are vh of scroll.
1. **Opener**, 200vh. From 900px wide the front cover is the whole set: a young engineer in a lilac work suit and his
   small cream robot, painted in a deadpan old-master style on a flat orange wall, with a timber gridshell model
   ([Magnific](https://www.magnific.com/app/creation/nVwDX67YQD); local 2400px and 1600px WebP). The copy sits on the
   empty wall, top left. Scrolling pushes the camera in on the robot (scale 1 → 3.4, origin at its screen face, worked
   out from the cover crop in `robotFace()`), and the face opens as a circle onto the manifesto's mat. Below 900px the
   framed folded-card bridge stays, as before ([Magnific](https://www.magnific.com/app/creation/ksoq3lE16B)).
2. **Manifesto**, 430vh (330 stuck). Words light from 14% to 100% across 6–130. Highlights wipe in once their words are
   lit, and the scribble draws. The copy leaves at 160; **SHOW** rises at 186. At 234–330 the camera dives into the O:
   the scale is the distance from the counter's centre to the farthest corner ÷ its radius × 1.08. The centre is read
   with the live transform cleared (offset positions miss the baseline shift, and a centred diagonal left a paper corner
   because the O sits low). S, H and W fade as the dive starts, or their letter-spacing overlap fills that corner.
   The masthead flips to ink when the counter reaches it, not at a fixed 90%.
3. **The act, “The job, now”** (`JobAct.astro`, toys in `src/lib/act-toys.ts` and `src/scripts/fb/act.ts`). Four
   scenes start the bench, before the rooms: Parametric (mustard), Computation (mint), Software (periwinkle) and AI
   (pink). The dive's O is filled with the first scene's mustard, and the breadcrumb hands over to “01 / Parametric”.
   Each scene has one toy, and a cutout of the engineer and robot (Magnific, background removed) standing on the mat:
   - A1, a bowstring roof redrawn from two sliders, span and rise. Bays, members and rise update.
   - A2, 32 truss options for one 24 m roof, the lightest marked by a rough steel-weight proxy. “Run it again” reseeds.
   - A3, a 203 × 133 × 25 UB bending check that prints its sums (M = wL²/8 against M_c,Rd = 91.6 kNm); over 1.0 it fails orange.
   - A4, “Ask the robot”: three canned questions, an answer typed out, then “Check it and sign” stamps it. Nothing is sent anywhere.
   The first state of every toy is rendered on the server; JavaScript only unhides the controls. The toys run on
   every tier, including reduced motion (no typing animation there). The duo walks on from the right with a bounce.
   Each scene has its own grid: A1 copy left and board right, A2 mirrored, A3 the duo large on the left, A4 a full-width headline.
4. **Rooms: one long bench.** The five rooms and the Lineage insert are one set, not a stack of cards. Every room
   stands on the same green cutting mat (`.fb-floor`, 15vh, a tilted grid whose x-offset is `--pan`, set from scroll on
   `.fb-rooms`), so only the wall colour changes from room to room. Sections are 300vh (the last 240), overlapping by
   100vh. In each section's first 100 units the held frame is counter-translated (`y` −100vh → 0, linear) so it stays
   still while the section rises, and it is `visibility: hidden` until its trigger starts. A wipe (`clip-path` inset
   from the right, 8–92) pans the camera onto the new wall, with a corner shadow (`.fb-seam`) riding the edge, while
   the outgoing room's contents drift left (−40vw) and dim to .28. The first scene has no wipe: the dive has already
   filled the screen with its mustard, so the bench rises into frame (14–74) and the wall's light (`--light`) fades up so the
   hand-over does not jump. Headings rise at 70 (the first scene 44); eyebrow, lede and actions at +18. Studio's checks tick
   from +56. Props arrive (played, not scrubbed) when a room's top passes 45%, i.e. mid-pan. Work's cards deal from
   +14, 14 apart. The breadcrumb hands over halfway through each pan, not when the section reaches the top.
   The masthead has no colour band on this tier: nothing scrolls under it.
   Each room is composed differently (`field-act.css`): Studio copy left and prop right; Lineage a list; Work copy and
   cards on the bench; Writing mirrored; Village a centred title card with the cottage centre stage; Contact one huge
   line across the wall with the envelope low on the right.
5. **Marquee and footer** overlap the last room by 100vh and rise over it while it sinks back (scale .96, dim .45); Watch stops once they have covered it. The marquee follows scroll direction and leans with velocity.

**Studio insert: “Who did the sums?”** `#lineage` sits between Studio and Work. Its five illustrated
specimens cover graphical statics, the aircraft stiffness method, Sketchpad, VisiCalc and a modern
hand check. It belongs to Studio in the six-tag Index. In the 300vh film room the rows come into
ink at 114 + 18i over 12 units; all five settle before Work starts panning in at 208. Watch slows
to 40px/s through the reading beat. A single roof drawing stays in place: at 130, 148, 166 and 184
its members, joints, centre load and reactions appear alongside the corresponding row. Scroll back to
remove each annotation. On phones rows reveal individually; the complete drawing, including the
6 + 6 = 12 kN check, is available there and in the static HTML.
Historical references: [Turner et al., 1956](https://doi.org/10.2514/8.3664),
[Sketchpad, 1963](https://www.cl.cam.ac.uk/techreports/UCAM-CL-TR-574.html),
and [Dan Bricklin’s VisiCalc history](https://www.bricklin.com/visicalc.htm).

## Toys
- Drag any prop (inertia, bounded by its room). Click the **rubber stamp** to stamp the wall (at most 9 marks).
- **Wind**: streaks cross the Writing room, faster with scroll velocity; the button reverses them and turns the model.
- **Cursor dot** (fine pointers): trails, rings links, labels draggables and Index tags. **Magnetic** buttons lean toward the pointer.
- Props lift a little on hover, as a hint that they can be picked up. On the lite tier a tap still stamps; there is no drag.
- The scroll hint returns if you idle on the opener. Grain pauses while the Index is open.
- **Watch**: eases in from rest, holds about 220px/s, slows to ~72px/s while the manifesto words are on screen, and pauses
  about 0.7s as each room settles. Any wheel, touch or scroll key hands control back immediately. A modal (Index, search)
  stops it too, because Lenis is stopped and a leftover ticker would fight that.

## Details that matter
- Split text keeps the original as `aria-label`; spans are `aria-hidden`.
- Room fades use opacity, not `autoAlpha`, so links stay focusable. Tabbing into a room that is still entering,
  or one that is covered, glides it to rest first.
- Staggered `from`/`fromTo` only pre-renders the first target, so `staggerIn()` sets every start state first.
- Lenis `scrollTo(current)` is a no-op mid-animation. Watch no longer uses one long `scrollTo` (it steps), so stopping it is just removing the ticker. A smooth `scrollTo` still has to be cancelled with `stop()` + `start()`.
- Index jumps wait for Lenis to restart after the dialog closes.
- The breadcrumb and the Index share `currentPlace()`: a 40px probe in film, and 74px in the flow layouts so it
  clears their 72px anchor inset. During the dive both switch to “01 / Parametric” when the mustard reaches the masthead.
- `will-change` is only on a scene while its ScrollTrigger is active (`.is-live`), not for the whole page.
- `astro.config.mjs` pre-bundles gsap, lenis and phaser so dev never serves a stale-hash 504.

## Index

Same dialog on every page (`FieldIndex.astro`, `field-index.ts`, styles in `field-parts.css`). Motion is CSS, including the
spring, so content pages do not download GSAP for a menu. The lean is a `--lean` custom property eased with a transition,
not `quickTo`, for the same reason.

- **Open.** Tags swing in from the top of the string (`transform-origin: 50% -30px`), staggered 55ms. `linear()` eases
  past the resting tilt and settles. A plain ease-out is the fallback if `linear()` is unsupported. Reduced motion skips it.
- **Close.** The swing runs backwards, reverse stagger, and the backdrop fades. Last tag is gone by 280ms. Escape uses
  the `cancel` event so it gets the same close instead of an instant native one. Focus returns to the opener.
- **Jump.** The chosen tag scales toward you and the others drop, then the dialog closes and Lenis glides (1.8s). The
  breadcrumb masks its text out and in when the chapter changes, and the progress rule ticks.
- **Pointer.** Tags lean a few degrees toward the cursor, from the pin. The homepage cursor labels a tag "Go" (Village:
  "Leave"). The dot sits under the modal top layer, so opening the Index promotes it to a manual popover for that moment.
- **Village, on the homepage only,** is marked with an ↗ and "Leaves this page", because the other five tags glide and
  this one navigates to `/village/`.
- **Phone.** Two columns from 720px and a sticky Close control on the homepage. `data-lenis-prevent` lets the
  dialog scroll natively while Lenis is stopped; `overflow-y: auto` alone doesn't let touch gestures through. Below
  520px tall the title shrinks so a landscape phone can reach the tags.
