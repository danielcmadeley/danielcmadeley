---
title: Turning the Library into a reading room
summary: How I gave Writing and Work a quieter reading layout while keeping the pixel village as the front door.
date: 2026-11-28
tags: [Astro, CSS, Typography]
status: draft
---

## The problem with arriving

The homepage is a village you walk through. Step into the Library and you used to land on a list built for a catalogue: topic pills, a featured card and a pager. There was one article. “Featured” meant showing it twice, and the pager had nowhere to go.

The Workshop had a similar problem. Every row carried a small drawing, but none was large enough to tell you much about the project. The article itself was a better place to give a drawing room and explain what it showed.

So this week's change was to stop decorating and make Writing and Work feel like somewhere you read.

## Paper, not interface

Writing and Work now share an `editorial` treatment. The layout sets an `editorial-body` class for those two sections only, and that swaps the page tokens for warmer ones: an off-white paper (`#f8f5ee`), a brown-black ink, and muted greys pulled towards sepia. The browser `theme-color` follows, so the mobile toolbar matches the page rather than the village green.

Because it is all custom properties scoped to the body class, nothing else in the stylesheet had to know. Contact and the studio pages keep the original palette.

## A column you can read in

The reading column is now 720px wide and the prose is set in a system serif — Georgia, falling back to Times — at a fluid 18–20px with a 1.65 line height. Headings stay in Fraunces, and labels, captions and metadata move to IBM Plex Mono at 12px.

That gives three clear voices: display type for titles, serif for reading, mono for anything that is information about the text rather than the text itself. Figure captions, the back link and the footer links all moved into the mono voice, which quietens them without shrinking them into illegibility.

A few smaller fixes rode along:

- Code blocks get a tinted background, a hairline border and horizontal scroll, so long lines no longer push the column wider on a phone.
- Links in prose are dotted underlines that turn solid on hover — visible as links, but not shouting.
- `overflow-wrap: anywhere` on titles and prose, because engineering writing is full of long identifiers.
- The wide hero image that broke out of the column is gone. Everything sits on the same measure now.

## A header like a memo

The article header used to repeat much of the index: headline, summary and tag pills. I tried something closer to a memo:

```
The library / Field note
Turning the Library into a reading room

From:          Daniel Madeley
Date:          28 November 2026
Reading time:  4 min read
Topics:        Astro, CSS, Typography
```

It is a `<dl>` laid out as a two-column grid. The summary moves down into the body, where it reads as the opening rather than another line of metadata.

Case studies use the same pattern — Category, Status, Topics. A draft now says so in the Status line (*Draft · Not approved for publication*) and, separately, in a single ruled note in mono. Before, it was a tinted callout box with a bold heading, which made the warning the loudest thing on the page.

## Indexes as lists, not cards

Both index pages now use one shared entry: a date or category in the left margin, the title and a one-line summary in the middle, an arrow on the right. On narrow screens the margin label moves above the title.

On Writing, that meant removing the featured card and the pager. With one post, "featured" just meant "the same post twice". The topic filter stays, restyled as plain mono text that underlines when active rather than a row of chip buttons.

On Work, the per-row illustrations went. They were concept art, not project diagrams, and at thumbnail size they read as decoration. The drawing still appears inside each case study, captioned honestly as a concept illustration. Draft status becomes a small label under the category, and the page-level draft note only renders if any draft exists — so it will disappear on its own once the case studies are approved.

## Where an illustration belongs

I don't want the reading room to be unillustrated. I want the picture to turn up at the point where it can do some work. A [roof that responds to a change in wind direction](/writing/a-wind-engine-you-can-check/) can carry a point the text would otherwise have to spell out. A tiny crop of the same roof in the index would tell you less than the title.

That's the distinction I want to keep: the index helps you choose what to read, and the article gives the text and the pictures enough space to explain it.
