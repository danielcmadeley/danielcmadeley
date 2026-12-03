# HUMAN.md reference → Field Book art and motion

The next pass is in [astra-handoff.md](astra-handoff.md): keep the scroll film, add a history-of-computational-engineering scene, Hairline for the living drawing, Magnific for the stills.

[HUMAN.md](https://www.human-md.ai/) by Briana (Mazzio) May feels playful because the type, set, motion and navigation all use the same visual language. The reference starts as a cobalt room with a striped figure, a pink boot planter and an orange lamp. The earlier Field Book study picked up the outsized type; this pass uses the full set and its props as the more useful reference.

## What makes it work

- **The opener is a scene.** The floor, wall and props establish a space before the first reading section. The transition into text keeps the blue room colour, which makes it feel like the same scene being cleared. Field Book opens on an orange bolted steel specimen, with a cutting mat, pencil and graph paper establishing the workshop.
- **Each chapter has a visual cue.** The source can switch from large type to an object on a table, or change the wall colour as a cut. Field Book can use paint colours, cropped models and workshop objects to distinguish chapters. Use the wind bench as the first complete example: one statement, one drawing, one gesture.
- **The index is a gallery of destinations.** The persistent pink button has a clear open/close state. On desktop, slightly skewed, illustrated cards arrive in a broad grid; on mobile, two columns form a scrollable list. The labels remain visible, and the chapter illustration previews what the reader will get. When a card is selected, a circular wipe leads into the destination. The Field Book equivalent is six illustrated specimen tags: the opener’s steel, a check diagram, a frame, a notebook, the night village and a stamped envelope.
- **A chapter jump changes the scene.** The desktop clip goes straight from the index to “seek delight, not delivery”; the mobile clip lands on “the actual job” and its table of objects. The tested source jumps changed scroll position without updating the fragment. Field Book should preserve working anchors and browser history, then add a short transition if motion is enabled.
- **One piece of genuine play is worth several decorative loops.** The Hairline wind bench lets visitors reverse the apparent upwind side; the first roof lifts, then the neighbouring bays follow. It is an illustration of sequence, with the wind article carrying the engineering explanation.

## Recordings and design assets

The captures and working files are in `~/Downloads/HUMAN-md-motion-reference/`. Approximate times are offsets into these local recordings, including browser startup.

- `01-desktop-opening-and-scroll.webm` (1440 × 900, 21s): scrub to around **9s** for the complete set and **15s** for its handoff to the first reading section.
- `02-desktop-index-and-jump.webm` (1440 × 900, 16s): **8–11s** shows the cards arriving; **12–15s** shows the wipe and destination.
- `03-mobile-index-and-scroll.webm` (390 × 844, 16s): **5–8s** shows the two-column index; **9–14s** shows the destination and the touch scroll.
- `field-book-index-motion.mp4`: exported native Figma desktop timeline. Both index frames have card animation tracks. The Figma desktop and mobile flows open and close the index; some cards use current site destinations, with the desktop Field Notes card opening the wind chapter study.
- `field-book-workshop-motion.mp4`: [Magnific’s five-second workshop study](https://www.magnific.com/app/creation/s7vqy4bl8e). `field-book-hero-desktop.jpg` and `field-book-hero-mobile.jpg` are crops of the [original hero still](https://www.magnific.com/app/creation/rgIuSakxtc).
- `hairline-wind-spans.html`: self-contained, browser-checked pointer study. Its figure source is [wind-spans.js](wind-spans.js).

The [Figma storyboard](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-165) puts reference stills next to the proposed beats. The source footage is a design reference; the portfolio should use its own art.

## Where the Figma Chrome extension fits

[Capture design](https://www.figma.com/downloads/chrome-extension/) is useful for editable layout comparisons. In signed-in Chrome, open the source at the desired viewport, let the state settle, then select the elements for that state and paste the capture next to the Figma storyboard. Repeat with the index open and from a chapter destination. **Capture code** offers an interactive import, but Figma documents that functionality may not be reproduced in full. The videos remain the reference for the canvas imagery, scroll pacing, card entrance and wipes. This pass used Chromium recordings and Figma MCP; the Chrome extension did not have an accessible session here.
