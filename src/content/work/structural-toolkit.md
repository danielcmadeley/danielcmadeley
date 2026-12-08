---
title: A structural engineering toolkit
summary: "Six connected tools I designed and built, solo, for a structural engineering team: scheme carbon, standards, calculations, frame analysis, load takedown and pad foundations."
description: "Six connected structural engineering tools, designed and built solo: scheme carbon, standards, calculations, frame analysis, load takedown and pads."
category: Engineering software
tags: [Product design, Structural engineering, Full-stack]
order: 0
status: approved
visual: frame
visualCaption: "Concept sketch: repeated portal frames, the kind of structure the toolkit's tools model, check and take down to the ground."
---
## What I built

While employed at an engineering consultancy, I designed and built an internal toolkit for its structural engineering team, as its sole designer and developer. It brings six tools together: a scheme designer that compares embodied carbon and cost, a knowledge base of the design standards, a library of calculations, 2D frame analysis, a load takedown and pad foundation sizing. I'm not naming the consultancy or the toolkit here.

Several of the tools are in beta or internal use, and their methods await engineering sign-off. The software says so wherever their results appear, and so does this page.

<figure>
  <img src="/work/structural-toolkit/toolkit.webp" width="2000" height="1188" loading="lazy" decoding="async" alt="The toolkit's tool page: six tools, each with a drawing, a short description and its status." />
  <figcaption>The six tools, each with its status stated plainly. Captured on invented demo data.</figcaption>
</figure>

## Built around the project and the checker

Every piece of work belongs to a project, so an engineer can see the state of a job without opening each tool. And engineering work is drafted by one engineer and checked by another, so that is the main thread: the home page shows your drafts, the work waiting for your sign-off and how much of the team's work has been verified.

## Show the working

The tools share one idea: the answer should never be separated from how it was reached. Frame analysis keeps the drawing and the diagrams on one screen, so changing a support or a load redraws the result. A calculation sheet puts the inputs, the result and a diagram side by side, then writes out every step in the order it runs, each tied to its clause.

<figure>
  <img src="/work/structural-toolkit/moment-design.webp" width="2000" height="1188" loading="lazy" decoding="async" alt="A portal frame in the 2D analysis tool, with its bending moment diagram drawn over it and the design checks marked as a preview." />
  <figcaption>Frame analysis: the bending moment diagram on the frame itself, with unverified checks labelled as a preview.</figcaption>
</figure>

<figure>
  <img src="/work/structural-toolkit/overview.webp" width="2000" height="1188" loading="lazy" decoding="async" alt="A punching shear calculation sheet: named inputs with units on the left, a table of checks in the middle and a plan of the control perimeters on the right." />
  <figcaption>A calculation sheet: inputs, result and diagram on one screen. This calculation has not been verified by an engineer.</figcaption>
</figure>

## Follow the load to the ground

The load takedown lets an engineer draw columns and slabs level by level and follow every column's load down to its base. Before it calculates, it lists what would make the answer wrong, such as a column not under a slab, and refuses to run until those are fixed. The pad foundation tool takes reactions like those and sizes a schedule of pads, showing which check governs each one.

<figure>
  <img src="/work/structural-toolkit/takedown-3d.webp" width="2000" height="1188" loading="lazy" decoding="async" alt="A two-storey arrangement of columns and slabs in 3D, with each column's load marked floor by floor." />
  <figcaption>Load takedown in 3D: each column's load, floor by floor, down to its base. Shown on invented demo data.</figcaption>
</figure>

## What I did, and what I didn't

I designed the toolkit, its information architecture and its interface, and built the software across all six tools. The engineering judgement belongs to the engineers who use it: the tools support their review, they don't replace it. I'm not claiming any project outcome or saving for them.

## The full case studies

Each tool has a longer case study, with screen recordings, on [Madeley Design Studio](https://madeleydesignstudio.com/work/): [Stage 2 Carbon](https://madeleydesignstudio.com/work/stage-2-carbon), [Frame 2D](https://madeleydesignstudio.com/work/frame-2d-analysis), [calculation sheets](https://madeleydesignstudio.com/work/calculation-sheets), [load takedown and pad foundations](https://madeleydesignstudio.com/work/load-takedown-and-pad-foundations) and [the toolkit as a whole](https://madeleydesignstudio.com/work/structural-toolkit).
