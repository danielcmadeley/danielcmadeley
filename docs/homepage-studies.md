# Two ways to tell the history of computational design

Open [A · One roof. Six eras.](http://localhost:4321/previews/bench/) or [B · From pencil to code.](http://localhost:4321/previews/drawing/) with the local Astro development server running. The A/B control carries the current chapter across. Both previews reuse the same historical sources, six working exercises, example calculation and bridge footer. The production build omits both routes.

## What to compare

1. Read the opening without scrolling. Can you tell what you'll learn?
2. Jump to 1963 in the Index. Move a wall. Does the motion explain a constraint?
3. Continue to 1979. Widen the hall to 24 m. Compare the same chapter in the other version.
4. In the last chapter, identify the outdated input before revealing the answer.

**A tells the story through the builder.** The six characters on the cutting mat double as the contents. When you choose a date, the camera moves to that part of the bench. Each tool gets a wall colour and a small drawn gesture. The tablet and phone layouts group the cast on two shelves. This version gives newcomers a reason to care about the roof. The reader opens a study to see the numbers.

**B tells the story through the drawing.** The roof stays in view. It picks up numbered joints, widens, separates into parts and finally shows the earlier revision in dashed lines. Rotate the model to see how the flat triangle repeats along the hall. The drawing makes the geometry easier to follow, but the opening asks the reader to be curious about a technical drawing.

## Motion study

I reviewed the public [HUMAN.md](https://www.human-md.ai/) page, artwork, styles and animation code alongside the [project's earlier timed walkthrough notes](field-book-motion/field-book-review.md). The timing observations below describe the reference implementation. The walkthrough timings refer to that earlier review.

| Observation | Design decision |
| --- | --- |
| The reference opens through a circular mask. Groups of words rise in sequence, with starts about 50 ms apart in one of the opening sequences. The title lands before the supporting text. | A draws a loose underline under the italic phrase. B traces the front triangle and builds up the rest of the frame. The reader can see the subject immediately. |
| At roughly 99–115 seconds in the earlier desktop walkthrough, a long table introduces the cast. A prop carries the transition between chapters four and five around 417–424 seconds. | A uses the table to establish time and place. B keeps the same roof through six changes of method. Each change ends in a stable view, even if the reader stops between two scroll positions. |
| The character art includes separate poses. Small changes of angle, shadow and height give the illustrated index cards a physical quality. | A uses the existing Field Book robot studies with drawn accents. The index borrows each room's colour and raises the selected illustration. B uses real changes in the projected geometry. |
| The interface pairs heavy sans lettering with an italic serif and small monospaced labels. It keeps Watch and Index in view and provides a reading mode. | Both versions use the site's own Plex and Fraunces fonts. Chapter links support browser history, keyboard navigation and direct URLs. Reduced motion removes automatic playback. |

My starting point would be A for the homepage. If readers want to see the structure change without opening an exercise, B's model would be especially useful for the 1979 revision and the final check.
