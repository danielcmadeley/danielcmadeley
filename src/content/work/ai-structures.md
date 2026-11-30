---
title: AI Structures
summary: Two experiments in making structural engineering tools easier to query — one for finding technical references, one for setting up an analysis model.
category: AI & structural engineering
tags: [Graph-RAG, OpenSeesPy, Python]
order: 1
status: draft
visual: network
visualCaption: "Concept sketch: a network of references and relationships. It does not show an implemented knowledge graph."
---
## Two jobs, two kinds of evidence

Finding the clause that applies to a design question and analysing a frame are different jobs. The first needs a traceable reference; the second needs a model another engineer can inspect and run. A natural-language interface might help with either, but it can't make them the same workflow.

## From a question to a reference

A graph-based retrieval experiment would connect design topics to references, editions, National Annexes and worked examples. A useful result would show which edition it found, what the retrieved passage covers and what the engineer still needs to check. Start with a question that a superseded document seems to answer, and see whether the retrieval step notices the difference.

## From a description to a model

The OpenSeesPy experiment poses a different question: can a description become a model an engineer can verify? An elementary frame would be enough to test it. Show the nodes, supports, units and loads before solving, then compare reactions and deflections against a known example. If the prompt leaves a support unspecified, ask rather than quietly choosing one.

## Where this case study stands

These are proposed workflows and acceptance checks. Implementation details, individual contributions and validation results are still to be confirmed. The [standards register note](/writing/before-building-an-engineering-assistant/) goes into more detail on the retrieval question.
