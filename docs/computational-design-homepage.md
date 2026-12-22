# Field Book · A history of computational design

Implementation brief for GPT-6.2-sol · 18 December 2026 · Proposed design, ready to build locally

**Build two routes.** Turn `/` into a scroll-driven illustrated history of computational design in architecture, engineering and construction (AEC). Give Daniel Madeley's existing personal story its own permanent home at `/about/`. The other site destinations keep their URLs and purpose. Preserve the look and feel of Field Book. Use Magnific MCP for new illustrative artwork.

This plan follows the proposed six-chapter structure and the hall story. The copy, maths example, timings and implementation choices below are working defaults. Refine them in the browser. This brief supersedes the old instruction in [the Astra handoff](field-book-motion/astra-handoff.md) to tuck history into one room after Studio. Read [the existing film notes](field-book-motion/scroll-film.md) for mechanics and [the reference review](field-book-motion/field-book-review.md) for pacing. Inspect the current source whenever those older documents disagree.

**First build milestone** — Get the cover, the first force drawing and the final discrepancy working together on desktop and phone. Then finish the intervening chapters and the migration. The milestone is a way to test the idea early. Continue through the full implementation and verification. Leave deployment, release controls, unrelated files and draft publication status alone.

## How to use this brief

| When working on… | Read |
| --- | --- |
| Copy and scene composition | [1. Reader experience](#1-what-a-visitor-should-remember) · [2. Storyboard](#2-cover-and-storyboard) |
| Diagrams, evidence and calculations | [3. Hall model](#3-the-shared-drawing-and-calculation) · [4. Sources](#4-historical-sources-and-how-to-use-them) |
| Look and feel | [5. Artwork and Magnific](#5-art-direction-and-assets) · [6. Motion and controls](#6-responsive-layout-movement-and-controls) |
| Preserving the existing site | [7. About and old links](#7-about-navigation-and-old-links) · [8. File-by-file implementation](#8-implementation-map-for-gpt-62-sol) |
| Build order, automated tests and visual review | [9. Verification](#9-build-sequence-and-verification) |

**One important refinement from the first storyboard.** The workshop chapter now compares three roof profiles and follows a marked part into a schedule. This keeps the geometry consistent with the other five chapters and avoids using a rough mass estimate as a design decision. The original truss ranking remains available on About.

## 1. What a visitor should remember

A drawing was once a way of doing the calculation. The computer let designers give that drawing rules, ask it questions and send parts of it to the workshop. When the brief changed, someone still had to check which drawing everyone was working from.

Use one fictional commission throughout. An architect needs a hall with a clear floor. The engineer sketches a roof. The architect revises the span from 20 to 24 metres. A fabricator reads the changed geometry. A simulated assistant confidently hands back a calculation from the old drawing. The reader has seen enough to catch it.

Three ways to enjoy the page should work equally well.

- **Read straight through.** A curious visitor who has never heard of a truss can tell what changed, why the numbers changed and what the robot was trying to do.
- **Explore one idea.** A student can send someone a link to the spreadsheet, change one cell and follow the workings without playing the previous scenes.
- **Find Daniel.** A prospective client can reach About, Work, Writing or Contact without scrubbing through six chapters. Daniel's voice and authorship are present from the opening. The biography belongs on About.

### Editorial rules

Use British English and short physical verbs. Define a technical term when the reader can point to it. Show the designer's question before the name of the software. Each chapter gets one dated piece of history, a small working example and a line connecting them. Put longer notes and references in normal document flow after the ending. Aim for 35–65 words in each main scene, excluding controls and labels.

Distinguish historical evidence, the invented hall and today's interactive reconstruction by typography and wording. Give historical notes a date and a linked source number. Label the teaching drawing “Hall study” with a revision. Use project names only on the historical notes. The hall was never designed by Culmann, Utzon, Sutherland or Arup. Avoid a succession of “first ever” claims. The tools overlap and many are still used together.

## 2. Cover and storyboard

### Cover · `/#start`

> FIELD BOOK / A HISTORY OF COMPUTATIONAL DESIGN
>
> **Can we lose that *column?***
>
> An architect wants a clear hall. An engineer has to span it. A fabricator needs to know what to cut. How would they have worked it out in 1866? How would we do it today?
>
> **Start the story ↓** **Choose a chapter**  
> By Daniel Madeley (link to `/about/`)

Keep the subject line legible above the question. Give “column?” the same italic treatment as “workings.” The masthead says Field Book. Keep the byline linked, including below the width where the desktop links disappear.

**Frame A.** A front-facing open model of a hall on the familiar orange set. Show two outer supports and one unmistakable post on the centreline. At model scale, the cream robot carries a timber across the floor. The timber meets the post. This is the still the user sees before touching anything. Make the obstruction comprehensible even with the robot cropped out.

**Frame B.** A carpenter's pencil loops once around the post. As the ring fills the screen, the bench turns to graph paper. The model stays intact on the previous sheet. The new drawing proposes a clear span. Reserve a beat for the sentence “Before a computer could draw a roof, a drawing could do the sums.” Let the pencil continue into the first line of the diagram.

**Actions.** Start goes to `#forces`. Choose a chapter opens the same Index as the masthead with JavaScript, and links to an ordinary contents list without it. Keep one H1. Keep the first paint readable while fonts, images and scripts load.

### 01 · 1866 · Draw the forces · `#forces`

> A pencil line can tell you how hard a roof is pulling. Draw the forces to scale, then put a ruler against the line.
>
> In 1866, Karl Culmann published *Graphic Statics*. A drawing could give an engineer the answer. [1]

**Question.** What's keeping the feet of the roof from spreading apart?

**Stage.** Warm drafting paper. Put the familiar triangle on the left of a single sheet, its force diagram on the right. In the elevation, highlight the horizontal tie AC and label it “Tie · holds the feet together”. In the force diagram, match that member to the horizontal line. Keep architecture dimensions in metres on the first drawing and forces in kilonewtons on the second. Add a small key “kN = kilonewtons, a measure of force”.

**Action.** “Measure the tie force” slides a ruled edge against the force line, with six intervals of 2 kN. A click or keypress suffices. Let a fine pointer scrub the ruler as optional polish. The result reads “6 divisions × 2 kN = 12 kN in tension.” Show “Measure again” after completion. In the static version, print the scale and result together. Keep this sheet recognisable enough to return in chapter 6.

**Handover.** Three pencil marks at the joints darken into numbered dots. The punched holes in the next prop line up with those dots.

### 02 · 1958–62 · Give the machine the sums · `#analysis`

> A computer needs to know where each bar starts and ends. Give every joint a number and the drawing becomes a list the machine can use.
>
> In Sydney, Jørn Utzon and his collaborators explored several roof shapes. Arup used early computers to help realise the Opera House shells. [2, 3]

**Question.** How do you describe a roof to a machine that cannot see the drawing?

**Stage.** Mint wall, wide strip of paper, input table on the left and the same triangle on the right. Introduce the idea of structural analysis in plain language. “With the connections, loads, supports and material properties, a program can work out how a structure responds.” The table deliberately shows only the connections. Keep the real shell geometry in a small dated field note, separate from the truss demonstration.

**Action.** “Pick a member.” Use three labelled choices for the left rafter, right rafter and tie. Selecting a row emphasises the corresponding line and both ends. Selecting a line does the same. Default to the tie. Example output “03 · Tie · Joint 1 to joint 3 · 20.00 m”. Print all rows in the static version. The table must explain the relationship even without highlighting.

**Handover.** The centre joint glows like a dot on a screen. The paper feed settles. A light pen arrives at the dot. Leave the roof at the same scale for the change of medium.

### 03 · 1963 · Teach a line a rule · `#constraints`

> Move the wall. Where should the ridge go?
>
> Ivan Sutherland's Sketchpad let people draw on a screen with a light pen and define relationships between shapes. Our rule is simple. Keep the ridge halfway between the walls. [4]

**Stage.** A dark green screen inset into a periwinkle wall. Frame the drawing closer than in chapter 2. Show two dimension strings below the tie and a dashed centreline. Label the fixed left wall and movable right wall. The ridge is the highest point. A small note introduces computer-aided design (CAD).

**Action.** A native range control labelled “Hall width” runs from 16 to 28 m, step 1 m, initially 20 m. The right wall can also be dragged horizontally. The left wall stays fixed, the ridge moves half the distance and its height above the supports stays 5 m. Show “10 m + 10 m = 20 m” changing to “12 m + 12 m = 24 m”. Offer “Reset to 20 m”. Keep keyboard arrows, Home and End native to the range. The experiment belongs to this chapter only.

**Static reading.** Show the 20 m drawing and a small 24 m outline labelled “What if?” Distinguish them with solid and dashed lines. The example illustrates the idea behind constraints, without claiming this is a reproduction of Sketchpad.

**Handover.** Extend the dimension leaders into spreadsheet gridlines. One cell gets a pencil border. Briefly show the architect's note, “Could we have another four metres?” This starts the formal revision, whatever width the visitor tried.

### 04 · 1979 · Change one cell · `#spreadsheet`

> The architect needs another four metres. That changes the roof, the length of each rafter and the pull in the tie.
>
> VisiCalc brought automatic spreadsheet recalculation to the Apple II. A whole sheet could answer a “what if?” question in one edit. [5]

**Stage.** Lime wall. Bring the sheet forward. Give the changed cell the visual weight of the headline. Use ordinary HTML table markup and large numerals with aligned decimals. Put the revision label above it. The reader should be able to trace the altered width to the resulting force.

**Action.** Use one two-position switch made from labelled native radios, “A · 20 m” and “B · 24 m”. Initially A. Switching to B marks changed values with a short pencil stroke and permanent text deltas. Keep the unchanged 5 m rise and 12 kN load visible. The tie rises from 12.0 to 14.4 kN. “Show the formula” explains the tie calculation with the current values substituted. Reserve room for it or put the explanation below the sticky part.

**Static reading.** Print both revisions side by side or stack them on phones. Always finish the chapter with the agreed dimension, “The architect chooses B. The hall will span 24 m.” This is a fictional decision about dimensions only.

**Handover.** The 24 m dimension leaves the cell and lands below the model. Keep “Rev B” visible in the next two chapters. If a visitor was exploring A, show the change to the agreed drawing explicitly.

### 05 · 2000s · Get it built · `#fabrication`

> The workshop needs a list of parts. What happens to that list when the shape changes?
>
> At Melbourne's AAMI Park, the design team compared roof geometries with parametric models and prepared geometry for fabrication and construction. [6]

**Stage.** Mustard wall. Pull back to the workbench with an exploded view of the roof above a paper schedule. Give the fabricator a voice, “Which piece goes where?” Explain the two ideas separately. A parametric model redraws the geometry from rules. Building information modelling (BIM) connects that geometry to information people use, such as a part mark and its revision.

**Action.** Compare three roof profiles at the same 24 m span. Change only the rise. Use a labelled radio group “4 m / 5 m / 6 m”, default 5. A tiny profile above each label makes the choice visible. Update the selected elevation and schedule together. Keep the left rafter marked R-01 on both, draw its dimension and include a leader from the tag to the row. “Find R-01” can emphasise both. Label variations “Study” and the middle one “Rev B”. No ranking or implied structural approval.

**Takeaway.** “A higher ridge means longer rafters. The tie stays the same length.” In a note, explain why a centreline length still needs connection details and allowances before cutting. Use the word “schedule” on the prop. The model provides geometry, never fabrication instructions.

**Handover.** The chosen brief returns in full, “Rev B · span 24 m · rise 5 m”. The robot slides a second sheet beside it. Its corner is folded over the revision letter. Keep the numbers visible.

### 06 · Today · Check the answer · `#check`

> The sums look tidy. Which drawing did the assistant use?
>
> A convincing answer can still be wrong. Here the arithmetic works perfectly for an earlier version of the hall. [7]

**Stage.** Pink wall. Put two sheets at equal scale, with no chat interface. On the left, “Current brief · B / span 24 m / rise 5 m / ridge load 12 kN”. On the right, “Simulated AI draft / span 20 m / rise 5 m / ridge load 12 kN / tie force 12.0 kN”. Use a local scripted example. Label it visibly. No network request, prompt box or personal data.

**Action.** Ask “Which input needs checking?” Provide three buttons, “Span”, “Rise”, “Load”. Rise and load respond with the two matching values and allow another try. Span reveals the stale value. A fourth plain link “Show the check” always reaches the worked comparison. Do not hide the explanation behind a correct choice. Focus stays on the active control for feedback. Announce a short result politely. Once solved, allow “Try again”.

**Resolution, always present below the question.** Reuse the original diagram, extend the tie line on the same force scale and align the two revisions.

> **The roof spans 24 metres. The answer on the screen was for 20.**
>
> With the same load and rise, the pull in the tie goes from 12.0 to 14.4 kN. That's 20% more. We can check it with the same pencil we started with.

The error is a deliberately scripted mismatch, not an allegation about any tool or project. Keep the changed **input** as prominent as the answer. A correct force in the example does not establish that a roof is safe.

### Coda · `#ending` and `#sources`

Return to the orange set from the same angle. The second study model has a clear floor. The robot finally carries the timber across. A small caption does the work, “One clear hall. Two revisions. Six ways to ask a question.” Let the audience see the completed action before the footer enters. No automatic loop.

Offer “Read Making Structures” and “About Daniel Madeley”, then a short numbered bibliography with return links to the relevant chapters. End with the familiar Field Book footer, with Work, Writing, Studio, Village and Contact accessible directly. Avoid a second personal introduction. An extra jump to `#start` is enough for replay.

## 3. The shared drawing and calculation

Use one pure TypeScript module for geometry, values and display data. Both Astro and the enhanced controls must call it. The reader can reproduce the entire story with a ruler and the following assumptions. Keep the worked note in HTML by the sources and give it a permanent `#workings` anchor.

### Drawing convention

- A symmetric, idealised, three-bar pin-jointed triangle. A is the left pin at (0, 0), B the ridge at (L/2, h), C the right roller at (L, 0). The roller reacts vertically. Joint IDs 1, 2, 3 correspond to A, B, C. Members 01 AB and 02 BC are rafters. Member 03 AC is the horizontal tie.
- One vertical downward point load P = 12 kN at B. Fixed rise h = 5 m except in the profile experiment. No self-weight, distributed load, buckling, connection design, movement or out-of-plane behaviour. Caption “Illustrative model · one load · self-weight omitted”. The model explains equilibrium only. Avoid member sizes, safety verdicts and green approval stamps.
- The open space for the robot is **below** AC. In an elevation, draw the supporting walls faintly below that level. The old centre post only appears in the initial concept model. The analytical triangle represents the proposed replacement. The original column-supported scheme is never analysed.
- Use the same units per metre horizontally and vertically. Invert y once at the drawing boundary. Allow room for labels, support symbols, arrows and the largest 28 m preview. Within the width experiment use a fixed scale and x origin. Auto-fitting every value would make the wall appear stationary.
- Use a different scale for the force polygon. At A the reaction is upward, the tie pulls right and the compressed rafter pushes down and left. In mathematical force coordinates draw (0,0) → (0,6) → (T,6) → (0,0), with arrows head to tail. The hypotenuse must be parallel to AB. The horizontal distance gives the tie force. Use 2 kN per division in both revisions, so the second line extends to 7.2 divisions. Do not measure the physical tie in metres with a force scale.

### Workings and expected values

Use [Engineering Statics, method of joints](https://engineeringstatics.org/pdf/statics.pdf#page=206) for the equilibrium principle. The specific example here is original. Each support takes P/2 by symmetry. At the left joint, the horizontal and vertical components of the rafter force have the same ratio as its run and rise. Thus T / (P/2) = (L/2) / h.

~~~text
run                 = L / 2                         m
rafter length       = hypot(run, h)                 m
each vertical force = P / 2                         kN
tie tension T       = P * L / (4 * h)               kN
rafter compression  = hypot(T, P / 2)               kN, magnitude
change from A to B  = (14.4 - 12.0) / 12.0 * 100   %
~~~

| State | Span | Rise | One rafter | Tie tension | Rafter compression |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 20 m | 5 m | 11.18 m | 12.0 kN | 13.4 kN |
| B | 24 m | 5 m | 13.00 m | 14.4 kN | 15.6 kN |
| Minimum width preview | 16 m | 5 m | 9.43 m | 9.6 kN | 11.3 kN |
| Maximum width preview | 28 m | 5 m | 14.87 m | 16.8 kN | 17.8 kN |
| Low profile study | 24 m | 4 m | 12.65 m | 18.0 kN | 19.0 kN |
| High profile study | 24 m | 6 m | 13.42 m | 12.0 kN | 13.4 kN |

Retain full precision during calculations. Round lengths to two decimals in schedules and forces to one decimal in results. Whole numbers can omit trailing zeroes in prose. The repeated 12 is deliberate. Always distinguish the **ridge load** from **tie tension**. The tension increases by 2.4 kN relative to A. Do not call the old result “20% below B”.

**Spreadsheet labels.** Use column A for labels, B for values and C for units. Use B2 span, B3 rise, B4 load, B5 one rafter length `=SQRT((B2/2)^2+B3^2)` and B6 tie tension `=B4*B2/(4*B3)`. Show a readable substitution alongside the cell formula. “12 × 24 ÷ (4 × 5) = 14.4 kN”. B5 increases by 1.82 m. Render formulas as text from known expressions. No expression evaluator is needed.

**Schedule labels.** R-01 · A–B · left rafter, R-02 · B–C · right rafter, T-03 · A–C · tie. Each has quantity 1. Preserve the same marks when a dimension changes. At B the lengths are 13.00, 13.00 and 24.00 m. Use a “Centreline length” heading. A mark and a dimension travelling from the drawing to the schedule are the important detail.

**State boundaries.** Freeze A and B as source data. Chapter 3 changes a local width, 4 changes a local comparison and 5 changes a local profile. Every scene renders correctly in isolation. Keep edits during ordinary reverse scrolling. Scroll timelines own presentation only. They must never reset controls or override a reader's answer. Reset buttons act locally. No saved session or backend is required.

## 4. Historical sources and how to use them

Cite the historical note in each scene with an accessible link such as “Source 4, Sketchpad”. Link to `#source-4` in a short annotated list, then to the original publisher. Supply a return link. Verify the link and the wording again when implementing. No archival image rights are assumed.

| No. | Source | Supported use |
| --- | --- | --- |
| 1 | [ETH Zurich · Graphic statics](https://ethz.ch/en/the-eth-zurich/portrait/history/scientific-milestones.html) | Culmann's 1866 publication and deriving forces graphically. Avoid assigning him sole invention of the technique. |
| 2 | [Sydney Opera House · The spherical solution](https://www.sydneyoperahouse.com/our-story/the-spherical-solution) | The changing roof geometry between 1958 and 1962. These dates refer to shape exploration, not the opening of the building. |
| 3 | [Arup · Work on the Sydney Opera House](https://www.arup.com/en-us/campaigns/partnering-with-clients-celebrating-60-years-of-work-with-the-sydney-opera-house/) | The role of early computers in creating the roof shells. Keep the member connectivity table clearly labelled as an example from the hall. |
| 4 | [Ivan Sutherland · Sketchpad paper](https://www.cl.cam.ac.uk/~pr10/iui/sutherland63.pdf) and [Computer History Museum · 1963](https://www.computerhistory.org/timeline/1963/) | The light pen, drawing relationships and publication date. The centred ridge is our teaching example. |
| 5 | [Computer History Museum · VisiCalc, 1979](https://www.computerhistory.org/timeline/software-languages/) | Automatic recalculation on the Apple II. No claim about the date a specific engineering practice adopted it. |
| 6 | [Arup · AAMI Park Stadium](https://www.arup.com/en-us/projects/aami-park-stadium/) | Parametric exploration, geometry and fabrication. Our three profile choices simplify the idea. Omit unsupported cost, carbon and steel savings. |
| 7 | [NIST · Generative AI Profile, section 2.2](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf#page=10) | Context on confident but erroneous output. The Rev A / B mix-up is fictional. A person, spreadsheet or script could make the same mistake. |

Optional depth belongs after the story. If the existing 1956 aircraft paper or the term “finite element” is retained, check the original paper and cite it separately. A connectivity table on its own does not demonstrate a finite element analysis. Keep the original [HUMAN.md](https://www.human-md.ai/) credit in the colophon.

## 5. Art direction and assets

### Keep the Field Book identity

Read the actual cover at `public/field-book/hero-duo-1600.webp` first. It has a strongly lit orange wall, a warm pale floor, a cream plinth, a lilac work suit and a small cream robot with amber eyes. The left side is quiet enough to carry a large headline. Keep that scale, light, wit and negative space. The current full portrait continues to open About.

Use the existing local fonts, CSS custom properties, grain, pill controls, specimen tags and green cutting mat. Use `--fb-ink` #12291f, `--fb-green` #102921, `--fb-paper` #f5efde and `--fb-card` #fff8e8. Sample the painted wall for the edge of the cover. The button orange #ff572c is an accent. Check foreground contrast against the actual art.

| Scene | Wall | Dominant composition | Index specimen |
| --- | --- | --- | --- |
| 01 Forces | #f2d7a2 | Large sheet with two diagrams, pencil from lower right | Ruler |
| 02 Analysis | #86d3c3 | Table on left, elevation on right | Punched card |
| 03 Constraints | #9db4f7 | Wide dark screen, handle at right wall | Light pen |
| 04 Spreadsheet | #dced94 | Paper grid fills the centre, revision at the edge | Folded cell strip |
| 05 Fabrication | #f4c542 | Three small profiles above one physical model and parts list | Tied member tag |
| 06 Check | #f7a6cf | Side-by-side sheets, then an overlay of force lines | Red pencil |

Keep colours consistent across wall, progress cue and Index. Use the room colour and a short label together. The sketches should look like precise drawings made for this particular story. Avoid a succession of identical split panels, floating dashboard widgets or a generic horizontal timeline. Vary how closely the reader looks at the same desk. Retain enough stillness to study each tool.

### Asset sequence for Magnific MCP

1. Inventory `public/field-book/act/`, `pieces/` and the existing cover crops. Try the pencil, tag, sheet, stamp, cutting mat and character cutouts at their intended sizes before requesting anything. Use the existing artwork as references for colour and character consistency. Keep all HUMAN.md captures outside the repo.
2. Prototype the first and last frames with the same camera. Implement the structure, force vectors, rulers, arrows, dimensions, diagrams and type in SVG/HTML. Generated text or generated technical geometry must never be the source of a measurement.
3. If new paintings or prop cutouts are needed, use **Magnific MCP**. Discover available tools in the implementation session. Follow `magnific_start` if exposed, including usage and credit rules. Check before spending credits as described in the prior art handoff. If unavailable, continue with existing assets, finish the functional scenes and report the specific missing artwork. Do not silently switch image providers.
4. First priority is a matching cover and ending. Prefer one empty set plus registered layers for the model, centre post and robot. Do not animate a load-bearing post disappearing from the occupied scene. Change sheets before revealing the revised model. Use a separate illustrated pose or a still for the closing beat if a convincing movement cannot be achieved.
5. Second priority is a small period prop set. Generate only missing physical objects such as a punched card or light pen. The six Index thumbnails can crop the actual scene props. No need for six new hero paintings.
6. Export local responsive WebP files to `public/field-book/history/`. Keep source masters outside the served tree. Log creation IDs, references, crops, intended use and final paths in `docs/assets.md`. Inspect at 1×, 2× and phone size against the old cover. Check fingers, handle contact, legibility, shadows, repeated supports, transparent fringes and the same robot proportions across shots.

**Suggested cover art brief for Magnific**

> Original Field Book workshop painting. Match the supplied orange studio wall, warm floor, quiet directional light, subtle painted texture and gently absurd sense of scale. A small architectural model of a gabled exhibition hall on a pale plinth, seen almost straight on. The open floor and a single central post are easy to read. The familiar cream workshop robot is trying to carry a long piece of timber past it. A single, perfectly deadpan moment. Compose the action in the right half of a wide 16:9 frame. Leave the left 46% as uninterrupted orange wall for live typography. No lettering, dimensions, watermarks or embedded interface.

For the narrow art direction, keep the entire post, timber and robot in one frame below the text. Compose a distinct crop if necessary. For an isolated object, request the same light and viewing angle with a clean silhouette and no lettering. For the ending, match the camera and plinth exactly. Use the revised clear-span **model** and position the robot beyond the old obstruction. Keep the original character designs.

## 6. Responsive layout, movement and controls

### Structure on screen

- **Wide desktop.** Use the current masthead, image-led cover, progress rule and floor plane. At 1440 × 900 allow about 48 px at the sides, a 72 px masthead reserve and roughly 44% of the cover for type. Try “Can we lose / that *column?*” or “Can we lose / that / *column?*” according to actual font metrics. Avoid clipping the question mark or wrapping the eyebrow awkwardly. Keep the exact old cover on About.
- **Desktop near the threshold.** At 900 × 640 and 1024 × 768, account for the masthead, caption, controls and floor before sizing the image. If a scene cannot fit its meaningful content, fall back to the flowing layout for the experience. A short laptop must never have an unreachable button. Measure again when fonts settle or zoom changes.
- **Phone.** Order the content as date, heading, explanation, drawing, control, answer, source. Move decorative items to the margins or omit them. Stack the two sheets and let labels wrap. Keep input controls at least 44 CSS px high. Prefer 16–18 px body text and a larger figure over a reduced desktop composition. Preserve one obvious link into About on the cover. Test the full masthead at 320 px.
- **Motion is optional.** Start from the real static page. Show the static comparison figures and results before scripts run. Replace only redundant static elements when the corresponding enhancement is ready. No invisible words waiting for the next scroll, motion-only answers or duplicated focus targets.

### Timing guide

Take the continuity, rhythm, small physical reactions and illustrated navigation from [HUMAN.md](https://www.human-md.ai/). Keep original art, type, scenes, code and copy. The green mat and the roof are the visual constants. Use one major transition at a time. Preserve native scrolling, browser find, selection and back navigation.

| Beat | Desktop starting point | End condition |
| --- | --- | --- |
| Cover | Hold the still for the first 15% of travel, circle the post over 15–45%, open onto paper over 45–85%, settle by 100% | The pencil finishes precisely on a drawing line |
| Chapter entry | About 25% of scene travel for the new wall and prop, then 10% for copy | The prop lands before the reader needs to use it |
| Reading | Hold roughly 45–55% still, with all explanatory content and controls usable | No constant drifting beneath a pointer |
| Exit | The remaining travel carries just one element across | Incoming text stays legible, outgoing controls cannot cover it |
| Final check | Keep the worked comparison as its own readable beat, reachable by anchor | Even a skipped interaction shows both answers |
| Coda | Settle on the completed model and return to ordinary flow | Sources and footer are never trapped in the animation |

Treat percentages as tuning guides. Start around one viewport of extra scroll per chapter, then adjust for the actual reading time. Avoid applying the old 300vh template six times by default. Keep an uninterrupted path when scrolling backwards. Avoid snapping, wheel interception that forces one step per gesture, continuous character loops and long empty transitions.

### Motion modes

| Mode | Trigger | Behaviour |
| --- | --- | --- |
| Full | ≥1024 px wide and ≥640 px tall, motion allowed, all content fits | Sticky workshop, transitions tied to scroll, optional Watch. Pointer cues only on a fine pointer. |
| Flow | Narrow, short or overflowing layout | Natural document scroll, simple entrances around 200–350 ms, no pinning, dragging requirement or automatic playback. |
| Reduced | `prefers-reduced-motion: reduce` | Static poses and instant state changes. Keep working buttons, sliders, Index and Search. Avoid importing GSAP, Lenis or inertia plugins. |
| HTML | JavaScript disabled or enhancement fails | Working chapter links, visible comparisons and answers, readable source notes, normal website navigation. Hide or replace inactive controls. |

**Watch.** Keep the name and position. Hide it until full mode works. Explicit activation starts at the current position. Let it pause at settled scenes long enough to read the copy and the default illustration. Start with about 12–18 seconds per chapter, more for the two calculations. Show both spreadsheet states through presentation layers or the static comparison. Do not change a reader's inputs. Include the worked answer and stop at the coda before sources. The control becomes “Stop” with an accurate pressed state. Stop on manual wheel, touch, navigation key, pointer interaction, modal opening, focus entering an exercise, tab hiding or motion-mode change. Exempt the Watch button's own activation. Never resume without a new request. Starting from the end can replay from the cover.

**Focus and timing.** Every interactive scene must have a known settled scroll position. Use it for explicit chapter jumps, keyboard focus entering an off-screen exercise, search, initial hashes and Back/Forward. A raw section top may still show the previous room when sections overlap. Ordinary scrolling updates the breadcrumb and progress bar silently. It must never move focus or add history entries. Provide a visible focus style independent of the custom cursor. Handle pointer cancellation and vertical touch scrolling. Keep the visible controls usable even if background artwork fails.

## 7. About, navigation and old links

### About is the personal Field Book

Start by preserving the current `src/pages/index.astro` experience on `src/pages/about.astro`. Take baseline screenshots before extracting shared pieces. Keep the personal route as complete as possible.

| About anchor | Keep | Change |
| --- | --- | --- |
| `#start` | Orange duo portrait, name, location, “Show the workings.”, introduction, work and village links | Brand goes home to `/`. Use “How I work” for the local jump to the personal manifesto. |
| `#manifesto` | Highlighted statement of practice and SHOW dive | The transition still lands on the original yellow parametric scene. |
| `#parametric`, `#computation`, `#software`, `#ai` | All four personal demonstrations in `JobAct.astro`, including their painted cutouts, controls and illustrative labels | Frame these as Daniel's present-day practice. Keep the existing beam and options examples separate from the new hall calculation. |
| `#methods` | Studio checks, draggable props and Studio link | Keep `/studio/` as the deeper practice page. |
| `#lineage` | A compact invitation to explore the history with the existing truss artwork | Replace the five historical paragraphs with one link to `/#forces`. Remove the dedicated long Watch slowdown if the insert is now short. |
| `#work`, `#field-notes` | Work bench, project status labels, stamp, reversible wind diagram, writing links | Keep draft disclaimers and standalone destinations. |
| `#village`, `#contact` | Pixel cottage, contact details, envelope, marquee and footer | Allow ordinary access to the map and email. Retain the Village as a separate playable page. |

This preserves the personal demonstrations even where the new history covers a related idea. The new home teaches through one consistent hall. About can show the original variety of projects and tools. Keep Studio's useful content and visual design. Resolve the competing “About Daniel” page title and profile metadata as described below.

### Index and site navigation

- **Homepage masthead.** Brand links to `#start`. Show About, Work and Writing in the desktop link area, then Watch when available, Search and Index. The indexed chapter number is the chronology, never the site section number. “Start” and “Sources” have their own labels without a false current chapter.
- **Homepage Index.** Six specimen tags in historical order with chapter number, era, short title, image and location indicator. Use the short titles “Forces”, “Analysis”, “Constraints”, “Spreadsheet”, “Fabrication”, “Check”. Place a distinct list of site links below, including About, Studio, Work, Writing, Making Structures, Village and Contact. Include Cover and Sources as utility links. Only one current location per navigation group.
- **Mobile Index.** Present six compact chapter links first, then website links under “Elsewhere”. Retain actions for Search and Console where supported. `mobile-site.css` currently hides `.fb-tags` at small widths. Provide actual mobile chapter links or restyle the one existing list. Avoid competing hidden focus targets. Ensure an internally scrollable dialog with visible Close and safe-area padding.
- **About Index.** Keep the original six portfolio tags and behaviour, including the direct Village link. Label the local start “About”. Make the history page reachable through the brand and a clear site link. On regular content pages keep the existing destination Index, add an explicit About link and describe Home as the history. No global renumbering of old site folios is needed. Keep the W/R/V/C shortcuts.
- **No JavaScript.** Include real in-document links, for example a native `details` contents list with an addressable wrapper `#chapters`. Hide or replace opener buttons until the corresponding UI works. Avoid a dead Search button if the feature fails. In short viewports keep the whole list scrollable.
- **Modal behaviour.** Open from the masthead or cover, focus the current item or Close, contain focus and close on Escape. Restore focus to the actual opener on dismissal. If a destination was chosen, focus its visible heading instead. Do not restart smooth scrolling while another dialog or search still has the page locked. Honour modified clicks and new tabs.

### URL compatibility

| Incoming URL | Destination |
| --- | --- |
| `/` or `/#start` | New history cover |
| `/#forces`, `/#analysis`, `/#constraints`, `/#spreadsheet`, `/#fabrication`, `/#check` | Corresponding settled chapter |
| `/#ending`, `/#workings`, `/#sources`, `/#source-1` through `/#source-7` | Respective visible block in normal flow |
| `/#manifesto`, `/#parametric`, `/#computation`, `/#software`, `/#ai` | Same fragment at `/about/` |
| `/#methods`, `/#work`, `/#field-notes`, `/#village`, `/#contact` | Same fragment at `/about/` |
| `/#lineage` | `/#forces`, where the full history now starts |
| `/?place=…` or `/?time=…` | Keep the existing Village forwarding, including combined parameters and readable HH:MM values |
| Unknown fragment | Keep the requested URL and a readable page. No redirect loop or catch-all. |

Handle Village parameters first, then allowlisted legacy fragments on the root route only. Preserve unrelated query parameters for portfolio moves. Fragments are client-side, so use a small same-origin script and `location.replace` before film setup for legacy links. For no-script visitors place static legacy anchors with concise destination links in a compatibility block, shown when targeted. Keep normal links, refresh and native jumps working. Avoid intercepting the shared structured-data identifiers `#person`, `#studio` or `#website`. Search for old hash links in the repository and update those under our control directly.

Use exactly one history push per intentional new local jump. Opening a dialog, ordinary scrolling and Back/Forward add none. Test direct links after late font loads, browser restoration, repeated jumps to the same chapter and resizing while the Index is open.

## 8. Implementation map for GPT-6.2-sol

Suggested file organisation follows the existing Astro and TypeScript patterns. Use the smallest sensible changes. The names of new modules are proposals. Preserve existing render paths for unrelated pages and avoid a new framework or a second animation library.

### Model and templates

| File | Work |
| --- | --- |
| `src/pages/index.astro` | Render the new cover, six ordered sections, answer, ending, source notes, navigation and route-specific SEO. Use ordinary semantic HTML and meaningful headings. |
| `src/pages/about.astro` | House the existing personal film and all its original sections. Reuse its current entry point. |
| `src/layouts/FieldBookLayout.astro` | Separate story vs portfolio styling and image preloads. Add an explicit route variant and cover slot or prop. The three existing responsive `hero-duo` preloads belong only to About. Pass the correct footer state. |
| `src/lib/history.ts` | Typed chapter records in reading order and the numbered references. Source of truth for slugs, short labels, dates, titles, introduction, historical note, room colour, source IDs, search terms and Index art. Derive the number from order. |
| `src/lib/hall.ts` | Immutable revisions, joint geometry, tie and rafter outputs, schedule, validation, units and display formatting. No DOM, randomness or remote calls. |
| `src/components/history/` | A shared elevation figure, the force polygon and six small scene templates. Keep each exercise's distinctive HTML near its figure. Use a per-instance prefix for SVG defs, markers, labels and output IDs. |
| `src/components/Lineage.astro` | Adapt to the compact About invitation. Extract reusable grid/diagram styles. Its current multi-member truss is different from the three-bar teaching model. |
| `src/components/JobAct.astro`, `src/lib/act-toys.ts`, `src/scripts/fb/act.ts` | Retain on About. Borrow the server-rendered initial state and native input pattern. The bowstring, approximate weight ranking and beam check have different assumptions. Do not substitute them for `hall.ts`. |
| `src/styles/field-parts.css`, `field-book.css`, `field-act.css`, `mobile-site.css` | Keep existing design tokens, mast, pills and Index. Scope old cover and scene rules to the personal route as needed. Check load order, especially `field-act.css` overriding `.fb-hero`. Add scoped history styles. |

Suggested shape for the data boundary, with actual numbers and text derived from the same source at build time and in the browser.

~~~ts
type ChapterId = 'forces' | 'analysis' | 'constraints' |
  'spreadsheet' | 'fabrication' | 'check'

type Chapter = {
  id: ChapterId
  short: string
  title: string
  era: string
  room: string
  intro: string
  note: string
  sourceIds: readonly number[]
  keywords: readonly string[]
  specimen: string
}

type HallInput = Readonly<{
  spanM: number
  riseM: number
  loadKN: number
}>

const A = { spanM: 20, riseM: 5, loadKN: 12 } as const
const B = { ...A, spanM: 24 } as const
~~~

Use `satisfies readonly Chapter[]` and test uniqueness and completeness. Keep source-only prose and large templates out of the client bundle. HTML can carry a chapter ID and short crumb label. Client code should enhance the rendered elements directly.

### Scripts and existing assumptions

1. **Keep the two films independent at entry.** `src/scripts/field-book.ts` calls `setupActToys`, owns the old Village query forwarding and imports `fb/film.ts`. Keep the personal toys and SHOW dive on About. Move the Village forwarding to the new root entry. Extract shared helpers where they genuinely match. The history entry should initialise exercises before optional motion.
2. **Avoid coupling to absent markup.** The existing `fb/film.ts` expects `.fb-say`, `.fb-manifesto`, `.fb-marquee`, `#lineage` and the robot-face coordinates. `currentPlace()` hard-codes “01 / Parametric” and returns Contact at the footer. Give history its own scene lookup and playback stops. A missing selector on either route must not disable the Index. Keep About's shorter lineage affordance compatible with the old animation and Watch.
3. **One scroll owner.** Reuse the GSAP and Lenis approach for full mode. Keep a single frame callback, one set of triggers and one handler per action. Clean up ticker, observers, pointer capture, event listeners, scene styles, custom cursor and pending timers on mode change. Refresh measurements after fonts and significant asset changes. If the film fails midway, remove animation-only classes and hidden states and retain normal navigation.
4. **One navigation path.** `src/scripts/field-index.ts` currently binds the first opener only and handles `.fb-tag a[href^="#"]`. Extend it for either opener, mobile links and focus return. Use the same destination resolver for links, Index, search and browser history. `CommandMenu.tsx` currently calls `scrollIntoView` for same-page results. Integrate the settled position once the search lock releases while retaining native behaviour outside the film.
5. **One active scene.** Calculate the current ID from the visible settled frame. Let the crumb, wall colour, progress and “You are here” use the same answer. In static mode use ordinary visible section positions. Avoid an aria-live announcement per scroll tick.
6. **Accessible controls.** Use real buttons, tables with scoped headers, fieldsets and legends, range labels and text outputs. Give SVG figures an accessible name and a concise conclusion in the caption. Draw decorative flourishes with `aria-hidden`. Do not expose two equivalent tab stops for a line and its table button. Update text with `textContent`. Announce a completed choice once, not every animation frame.
7. **Protect existing capabilities.** Keep the existing production content security policy and ship local, same-origin assets. No inline executable scripts, CDN dependencies, live model calls, new cookies or mandatory WebGL. Phaser stays at `/village/`. The reading page must not download the portfolio toys or village runtime.

### Navigation, search and metadata audit

| Surface | Specific requirement |
| --- | --- |
| `FieldIndex.astro`, `MobileSiteLinks.astro`, `ContentNav.astro`, `FieldFooter.astro` | Distinguish site destinations, homepage chapters and About's portfolio jumps. The current `home` flag combines several behaviours. Give the page mode an explicit name. Footer identity links to About, brand links to Home, back-to-top targets a real local ID. |
| `src/layouts/Layout.astro` | Preserve standard content pages and their existing section colours. Review the current `home` to `studio` mapping. Keep ordinary pages free of the new history runtime. |
| `src/components/SearchMenu.astro` | Replace the personal Home summary. Add About with Daniel, profile, background and portfolio keywords. Remove the misleading About alias from Studio. Use the chapter records as the homepage outline. |
| `src/pages/search-index.json.ts` | Add six sections with parent `/`, actual fragment URLs, titles and searchable text. Keep the full writing and case-study index. Avoid duplicate chapter hits from both shallow and deep entries. |
| `src/scripts/site-chrome.ts` | Replace the Studio command's “about” alias with a real About command. Retain Studio. Verify the `home`, `about` and `studio` destinations and help text. |
| `src/lib/seo.ts`, `src/pages/studio.astro` | Keep shared Person, WebSite, Blog and Studio IDs stable. Point the Person's profile URL and main page to `/about/`. Give About the `ProfilePage` with Daniel as its main entity. Reclassify Studio as a practice `WebPage` with its own title, summary and breadcrumb. Keep the root WebSite URL. |
| `src/components/SeoHead.astro`, `src/lib/markdown.ts`, `src/lib/llms.ts` | Change author/profile links currently hard-coded to Studio where they mean Daniel. Preserve practice and external studio links. Describe the history and About separately in the site summaries. |
| `scripts/og.mjs`, `public/og/` | Add a 1200 × 630 history card using the same cover assets and live type. Keep the existing personal default for other pages unless intentionally changed. Avoid rewriting unrelated article cards. Verify image files, dimensions and alt text. |
| `astro.config.mjs`, `src/pages/colophon.astro`, `PRODUCT.md` and current development notes | Check route inclusion, sitemap dating logic and provenance. Update current descriptions of the homepage and About. Keep historical design records intact. No change to release policy or crawler protections. |

**Metadata drafts**

| Path | Title before automatic suffix | Description |
| --- | --- | --- |
| `/` | A history of computational design | Follow one roof from pencil drawings to parametric models and AI. An interactive history of computation in architecture, engineering and construction. |
| `/about/` | About Daniel Madeley | Meet Daniel Madeley, a computational engineer building software for structural engineers. Explore his methods, projects, writing and illustrated village. |
| `/studio/` | Studio and working methods | Explore Daniel Madeley's engineering software practice, the tools he builds and how he makes their results easier to check. |

Use a WebPage for the homepage with Daniel as author and computational design as its subject. Keep one H1 and one structured-data graph per route. Give About profile Open Graph metadata. Keep review builds noindex. Check site titles after the automatic suffix in `pageTitle()`.

## 9. Build sequence and verification

### Order of work

1. **Record the baseline.** Check the current worktree. Save local views of the current desktop and phone cover, personal rooms, Index, Watch and mobile navigation. Run the normal build and tests once to distinguish existing failures. Do not change lockfiles or unrelated user changes casually.
2. **Prove the story.** Build the shared A/B geometry with tests first. Render a rough cover, matching first and last diagrams, correct force scale, static explanation and a keyboard-operable reveal. Check at 1440 × 900 and 390 × 844. If the stale input is not obvious after the reveal, improve the comparison before adding motion.
3. **Preserve the personal experience.** Capture the current page in About before replacing the root. Isolate cover preloads, footer, script entry and Index mode. Verify the personal film still plays from start to finish.
4. **Build the static story.** Complete all chapters, sources, author links and old-link handling. Test a fresh load with JavaScript disabled. Read it top to bottom. Every change of width, rise and revision must make sense without touching a control.
5. **Add active diagrams.** Wire the six experiments, keyboard equivalents, touch, feedback and resets. Check their numerical outputs. Make the Index, search, shortcuts, article links, About and metadata agree.
6. **Finish art and movement.** Confirm missing assets, use Magnific MCP as needed, place the final art and check every crop. Add the desktop timeline, flow enhancements and Watch. Tune entry, settling and reverse scroll in the browser. Check the first-to-last framing again.
7. **Verify from a production-like review build.** Run the commands below, fix regressions, inspect network and console, then repeat critical browser checks on the built preview. Report results and any specific outstanding limitations. No deployment is part of this handoff.

### Local commands

Use the current project's Node/npm setup and existing installed dependencies where suitable. Check the actual Astro engine requirement if starting fresh. The HTML tests read `dist/`, so build **before** running them. Use the local development server for iteration and preview for final checks.

~~~sh
npm run check
npm run build
npm test
npm run preview
~~~

If generating social previews, the existing generator expects a local Chromium executable and built HTML. Rebuild afterwards so the final `dist/` contains the new image. Do not remove draft protections, disable assertions or run a release deployment to make the checks pass.

### Automated regression work

- **`scripts/site.test.mjs`.** With the proposed addition, the fixed HTML page count goes from 9 to 10, plus projects and published posts. Move the “Show the workings”, named tools, personal room IDs and manifesto assertions to `about/index.html`. Add root-specific checks for the question, six ordered IDs, A/B result, bibliography, ordinary chapter links, Watch hidden initially and the author route. Preserve checks for one H1, unique titles, valid local links, scripts, draft handling and Phaser isolation. Assert the root does not preload the duo images.
- **`scripts/seo.test.mjs`.** Change the current Studio ProfilePage expectation to About and assert Studio's new page type. Test stable shared IDs, homepage subject, Person's main page, short unique titles, descriptions, linkable sources, author metadata and both site summaries.
- **Village.** `scripts/site.test.mjs` currently rejects an About link anywhere in Village HTML. If shared navigation now includes About, scope that assertion to the actual game destinations. Preserve `scripts/village-map.test.mjs` coverage that the studio cottage remains scenery. Update its stale “about page is gone” explanation. Do not add a new playable doorway.
- **New hall tests.** Check every row of the expected-values table, continuous symmetry for each integer width 16–28, identical rafter lengths, horizontal tie, closed force triangle, balanced vertical reactions, fixed 12 kN applied load and exact 20% change within floating-point tolerance. Reject non-finite values and non-positive spans/rises. Ensure changing a study cannot mutate A or B.
- **Links and data.** Test all chapter IDs once each, matching Index labels, valid reference IDs, unique per-instance SVG fragment IDs, correct source backlinks, allowlisted old URLs and the presence of direct About links. Search for “Culmann”, “Sketchpad”, “VisiCalc”, “BIM” and “Daniel”. The first four should expose their respective chapters and Daniel should expose About.

### Browser acceptance checklist

| Test | Pass condition |
| --- | --- |
| 1440 × 900 and 1920 × 1080 | The hero text has quiet space, the post and timber clearly meet, the wall fills the frame and both opening and ending share the same camera. |
| 900 × 640, 899 × 640, 1024 × 639, 1024 × 768 | Crossing either threshold does not duplicate event handlers, jump to the top, lose the user's input or trap a control off screen. |
| 320 × 568, 390 × 844, 430 × 932, 844 × 390 | No horizontal page scrolling, clipped copy, microscopic labels, blocked vertical touch gestures or hidden chapter links. Test drawer scrolling and close. |
| Keyboard and zoom | Navigate with Tab, Shift+Tab, Enter, Space, arrow keys and Escape. Focus remains visible, never lands under another scene, and returns to the correct opener. Check 200% zoom and reflow at 320 CSS px. |
| Assistive technology | Read figure names, table headings, revision, units, updated results and solution in sensible order. Verify decorative motion is silent and the visible label matches the accessible name. Run an accessibility scan plus manual checks. |
| Reduced motion, scripts disabled, film import failure | Read all six lessons, both revisions, sources and author links. With reduced motion, controls still work. No motion packages on the reduced path. With scripts disabled, no empty modal or stranded Watch control. |
| Direct navigation | Visit `/#check` cold, refresh, select `#spreadsheet` in Index, use Back, Forward, search “Sketchpad”, open a source and return. The intended heading is visible after fonts settle. Repeat a jump from another page. |
| Story consistency | Try width 28, leave the spreadsheet on A and choose a 6 m profile. The closing brief still reads 24 m / 5 m / 12 kN. Test all three answer buttons and skip directly to the solution. |
| Watch | Start mid-story, stop manually, interrupt with a slider and Search, switch tabs, resize, replay from the end. No unexpected resumption or auto-submission of an exercise. |
| About and site routes | Check every prior personal section, mobile cover and Index, personal Watch, stamp, wind reversal, email, shortcuts, old hashes, Village query forwarding, standalone pages, RSS and article author links. |
| Loading and performance | Verify a single appropriate high-priority cover image per viewport, lazy below-fold assets, reserved dimensions, no external runtime requests, no missing assets, no CSP errors and no uncaught exceptions. Compare against the current site on the same device. |

Use the existing cover files as a weight reference. Aim for a selected cover under 250 KB and individual compressed prop cutouts under 200 KB where quality permits. These are tuning targets. Measure before cutting detail. Prefer transforms, opacity and simple SVG path changes. Recalculate layout on resize and font load instead of doing repeated measurements per animation frame. Avoid invisible images loading the other route's hero.

### What to return after implementation

Provide the local preview links for Home and About, a concise change summary, command results, browser modes and viewports actually checked, and the paths to representative screenshots. Include the desktop opening, one transition, the spreadsheet change, the resolved final check, mobile Index and About cover. Record Magnific IDs and any outstanding temporary art. Identify unverified items explicitly. A code review alone cannot establish that the timing feels right.

**Final design test.** After one uninterrupted read, a visitor should be able to explain why the tie force increased, how the drawing reached the workshop and which dimension the assistant got wrong. They should also know who made Field Book and how to find Daniel's work.
