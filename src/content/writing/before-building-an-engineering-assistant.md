---
title: "Before building an engineering assistant, build the standards register"
seoTitle: "Build the standards register before the engineering assistant"
summary: "A standards register, reviewed notes and worked examples give an engineering assistant something worth retrieving. The useful test is whether an engineer can follow the answer back to the right source."
description: "A standards register, reviewed notes and worked examples give an engineering assistant something worth retrieving, and let engineers trace answers to source."
date: 2026-11-30
tags: [Structural engineering, Knowledge management, SharePoint, AI]
status: published
---

I spent part of last week working through two questions that kept getting tangled together. Where should an engineering team keep its technical references? And what should a chat tool be allowed to answer from them?

The useful starting point turned out to be a standards register. If I can't tell which edition a worked example uses, whether the UK National Annex applies, or whether the example has been reviewed, I haven't given the assistant enough to work with. A better search engine might surface the example more often. It can't supply the missing judgement.

<figure>
  <img src="/writing/before-building-an-engineering-assistant/standards-register.webp" width="1200" height="600" loading="lazy" decoding="async" alt="An open reference binder linked by a dotted line to a checked calculation sheet" />
  <figcaption>A worked example should lead back to a reference that someone can open and check. Editorial illustration.</figcaption>
</figure>

## Flat sites can still have structure

[Microsoft's guidance for modern SharePoint](https://learn.microsoft.com/en-us/sharepoint/information-architecture-modern-experience) favours independent sites connected through hubs and navigation over a deep tree of subsites. That doesn't mean putting every document in one library. I'd use a technical site with a register for standards, a library for worked examples and a set of short topic notes. Each serves a different purpose: which document applies, how a calculation was done, and how the team approaches a recurring design question.

Take punching shear. A topic note could say what cases it covers, point to the governing clauses and National Annex, and link to a checked example. I'd record the edition, review status and owner on that note and on the example. If the standard changes, the old example can still explain an old calculation, but it should be easy to distinguish it from the current guidance.

I would link to restricted standards through the approved access route. Being able to read a PDF doesn't by itself tell me whether I can copy it into a shared library or process it for AI retrieval. Those are separate permissions to check with the licence holder. Meanwhile, the register and the material the team is allowed to share can already make the library easier to use.

## Test the hard questions first

I'd start by asking a few engineers what they'd actually type. “Where is the checked punching shear example?” is a useful search task. “Which UK provision governs this case?” is harder: the answer needs to distinguish the standard from the annex, say what assumptions it made and point to the source. If it can't establish those things, it should ask for more information or say what it couldn't verify.

I'd turn those questions into a small test set before choosing between a managed tool and a custom retrieval service. Give both the same approved sources and include a superseded example, a question with missing inputs and one the library simply can't answer. See which one cites the right edition and which one knows when to stop. If a managed tool handles the navigation tasks well, that's useful. If the harder questions need edition filters or more precise control over which passages are retrieved, there's a concrete reason to build that part separately.

I'd still want the register if the assistant never got built. An engineer should be able to open the reference, see why it applies and inspect the workings without having to ask a chat tool to explain itself.

The same principle applies to calculations. In the [wind load engine note](/writing/a-wind-engine-you-can-check/), the drawing and the load schedule play the role of the register: they tell a checker where to start.
