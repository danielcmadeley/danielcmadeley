---
title: "What beta means in Abacus"
summary: "Preparing a talk about my structural engineering toolkit forced me to separate the workflows I wanted engineers to try from the prototypes they were there to help shape."
description: "Preparing a talk on my structural engineering toolkit made me separate the workflows I wanted engineers to try from the prototypes they were there to shape."
date: 2026-11-30
figure: frame
tags: [Structural engineering, Abacus, Product design]
status: published
---

While preparing a computational engineering talk last week, I kept coming back to one slide: the picture of the Abacus toolkit. Six tools were sitting on it in six equally finished-looking cards. If you were seeing the software for the first time, you'd have had no reason to think they were at different stages.

They were. In the talk, I described three workflows as beta: **Stage 2 Carbon for steel portal frames**, **Frame 2D**, and **reference navigation in the Knowledge Base**. Pad foundations, punching shear and load takedown were internal prototypes. The qualifiers matter. “Stage 2 Carbon” on its own sounds like a claim about every structural system in the tool. “Knowledge Base” can sound like something that answers design questions. The beta scope I was describing was narrower.

That also applies inside an individual tool. I can ask someone to try drawing, loading and solving a frame without saying the steel member checks are ready for them to rely on. Those checks were a separate, unverified preview in [my earlier Abacus note](/writing/abacus-week-of-frames-and-grids/). A badge on the tool's home screen can't do the job of a status label on the calculation itself.

> A useful beta invitation says what to try, what to compare it with and where the result stops being ready to use.

## Give someone a decision to make

One example did more to explain Stage 2 Carbon than a tour of the interface. Take the same building envelope and compare two steel portal-frame schemes. One has more frames with lighter members; the other has fewer frames with heavier members. Keep the loading and design basis the same, then put steel weight, embodied carbon and cost side by side.

There's no universal winner in that example, which is why I like it. If a colleague asks why one scheme came out better, I want to be able to open the assumptions with them and see where the difference came from. And if the comparison is missing something they'd normally allow for at concept stage, that's a useful beta finding. They don't have to find a broken button to have found a problem.

## Ask people to look for mistakes

The other change was to the closing slide. I wanted to say plainly that there could be mistakes in the beta, and to ask engineers to go looking for them. “Tell me what you think” is an easy question to answer politely. “Run a frame you already know and tell me where my result differs” gives us something we can work on together.

For a frame report, I'd want enough detail to run the same check: what model and load case you used, what you expected, and where Abacus differed. The same goes for a reference that takes someone to the wrong place, or a warning they only notice after opening a report. Put the status where the engineer is making a decision, so they can tell whether they're checking a beta workflow or looking at a prototype.
