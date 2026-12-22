# Five ways to tell the history of computational design

**Daniel chose E. It is now the homepage at `/`.** A to D stay as local previews. Run the Astro development server and use their **A / B / C / D / E** control, which keeps the current chapter. E opens the homepage, which has no control of its own. The [homepage before it](http://localhost:4321/previews/previous/) is there too. None of the preview routes is included in a production build.

| | Version | What the reader does |
| --- | --- | --- |
| A | [The workbench](http://localhost:4321/previews/bench/) | Follows a builder who wants a post out of the way |
| B | [The drawing](http://localhost:4321/previews/drawing/) | Changes one drawing directly as its medium changes |
| C | [Six storeys](http://localhost:4321/previews/storeys/) | Picks a number, drops it down a chimney and watches six machines use it |
| D | [One small change](http://localhost:4321/previews/change/) | Makes the same edit six times with six generations of tool |
| E | [The painted house](http://localhost:4321/) | Drops a number through C’s house and changes B’s drawing on every floor |

## The reference, revisited

Observed on the live [HUMAN.md](https://www.human-md.ai/) at 1440 × 900 and 390 × 844, by scrolling, reversing, jumping, and using Watch and Index:

- **Makes me continue:** a row of mannequins lifts domes off ever more elaborate puddings while the sentence says machines are “getting better every day”. The last plate only says “taste?”. The joke is the argument.
- **Gets in the way:** some stops show an empty wall with no hint of what comes next. The desktop page measured about 480,000 px tall, so scrolling gives little sense of progress.
- **Used here:** give each idea one physical consequence, hold still for reading, and let one object cross every cut. C’s ball does that job. Every stop in C and D shows its subject at once.

## A and B, before and after

| | Strongest | Weakest | Highest-impact change |
| --- | --- | --- | --- |
| A | Six robots on one bench double as the contents | The cover asked about a middle post that nobody could see. Each chapter was a robot beside a paragraph | “Bonk.” The plank hits the red post before the history starts, and the ending repays it. A small roof on the cutting mat now changes with every tool |
| B | One object stays in view for 160 years | 1866 and 1963 looked almost identical. The interesting actions were inside dialogs | The controls act on the big drawing: drag the wall, switch the span, pick a bar, choose the roof behind the wrong answer. Forces, joint numbers and phosphor lines distinguish the dates |

Both: the final paragraph no longer runs underneath the navigation, and the keyboard can stop Watch while its button has focus.

## C · Six storeys

A house in section, one floor per era, above the hall they all serve. The ball carries the span, so cause and effect is something you can see: it pulls the pencil, feeds the computer, moves the wall, types the cell and sets the saw. On the first floor the assistant answers while your ball is still outside, because yesterday’s ball is stuck in its window. Every room runs backwards and stops anywhere. There is a cat on every floor.

Storyboard: ball over the chimney → three bounces, three cells → take out the old ball.

## D · One small change

The architect’s request arrives by letter, memo, telephone, note, email and message. The page becomes the tool of the day and you do the work: five pencil moves in 1866, one typed number in 1979. By the time the assistant says 12.0 kN you have already found 14.4. The receipt counts your own moves.

Storyboard: 20 crossed out for 24 → the wall drags the ridge with it → “Hold on. That’s the old roof.”

## E · The painted house

Made after Daniel chose B and C. The layout, falling ball and old-number ending come from C. The live hall, bar and part pickers, rotation and draggable wall come from B. Magnific painted the rooms in the Field Book style, with the robot back in every scene.

- One drawing crosses five media: pencil, printout, phosphor, blueprint and the assistant’s display. Turn it on one floor and it turns on all of them.
- The third floor has no drawing. VisiCalc handled numbers, so the screen only shows numbers.
- The assistant now draws the old 20 m hall as well as quoting its answer. Take out the old ball and both correct themselves.
- The brick walls and timber floors are strips cut from the paintings. Every number, label and drawing is live HTML or SVG.
- The painted timber hall on the ground floor does not change width. Its labels do.
- The robots move. Each head follows the ball, and each robot has one gesture: it springs the rod, conducts the pencil, shuffles the cards, draws with the light pen, taps on every bounce, saws, raises the lens, and dances in the hall. See [the frames](homepage-studies/house-robots.jpg).
- Poses are functions of time in `house.ts`, like everything else in the room, so they run backwards and stop anywhere. Every robot finishes exactly as it was painted. That is also what you see with reduced motion or without JavaScript.
- The homepage does not depend on the previews. `story.css` holds the shared navigation, type and dialog, `building.css` the layout it shares with C, and `house.css` the paintings. To delete the previews, remove `src/pages/previews`, `src/components/history/previews`, `src/scripts/previews`, `src/styles/previews`, `history-preview.css` and `src/lib/previews.ts`.

## Comparison of A to D

My scores out of five. They are a designer’s judgement and have not been tested with readers.

| | Historical clarity | Delight | Motion | Usability | Phone legibility |
| --- | --- | --- | --- | --- | --- |
| A | 3 | 4 | 4 | 5 | 4 |
| B | 4 | 3 | 4 | 4 | 3 |
| C | 4 | 5 | 5 | 4 | 4 |
| D | 5 | 4 | 3 | 4 | 4 |

**Recommendation among the first four: C.** It explains the thread through all six eras, that a number goes in and consequences come out, without asking anyone to read first. It also works for a visitor who only scrolls. The main trade-off is that it leaves the painted robot behind, so it needs a decision about how it sits beside About. D teaches the history best, but it asks for effort before it gives anything back.

## Limits

- The hall is a three-bar model with pinned joints and no self-weight. C and D use `src/lib/hall.ts` for their results. The drawings are not engineering drawings.
- D’s move counts describe this toy. They are not historical timings.
- Tested in headless Chromium only. Safari, Firefox and a physical phone still need a check.
- The large cream headings on orange (A’s “Bonk.” and the endings of A, B and D) measure 2.8:1 on a phone. WCAG AA asks for 3:1 at that size. C has no automated accessibility failures.
- C’s and D’s artwork is SVG drawn in code. A chosen direction would deserve another illustration pass.
- `src/scripts/history-preview.ts` is no longer used. `src/scripts/previews/` and `story-shell.ts` replace it.

Captures: [laptop](homepage-studies/laptop.jpg), [phone](homepage-studies/phone.jpg), [E on a laptop](homepage-studies/house-laptop.jpg), [E on a phone](homepage-studies/house-phone.jpg), [A and B before](homepage-studies/before.jpg).
