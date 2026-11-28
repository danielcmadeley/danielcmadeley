---
title: Turning the Library into a reading room
summary: The village gets you to the content; this week was about what happens once you arrive. Paper, a serif reading column, a memo-style header, and fewer boxes on the Writing and Work pages.
date: 2026-11-28
tags: [Astro, CSS, Typography]
status: draft
---

## The problem with arriving

The homepage is a village you walk through. Step into the Library or the Workshop and you used to land on pages that looked like a different site — the same green-tinted chrome as the rest of the content side, tag pills, a featured card with a thumbnail, a pager that only ever had one page, and case-study rows each carrying a small illustration.

None of it was wrong. It was just built for browsing a catalogue, and there is no catalogue yet: one published note and three draft case studies. All that apparatus around so little content made the pages feel emptier, not fuller.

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

The article header used to be eyebrow, title, lede, tag pills. It is now closer to the top of a memo:

```
The library / Field note
Turning the Library into a reading room

From:          Daniel Madeley
Date:          28 November 2026
Reading time:  4 min read
Topics:        Astro, CSS, Typography
```

It is a `<dl>` laid out as a two-column grid, with a rule underneath. The summary that used to sit in the header moves down into the body as a deck paragraph, so the header is pure metadata and the article starts with words, not chrome.

Case studies use the same pattern — Category, Status, Topics. A draft now says so in the Status line (*Draft · Not approved for publication*) and, separately, in a single ruled note in mono. Before, it was a tinted callout box with a bold heading, which made the warning the loudest thing on the page.

## Indexes as lists, not cards

Both index pages now use one shared entry: a date or category in the left margin, the title and a one-line summary in the middle, an arrow on the right. On narrow screens the margin label moves above the title.

On Writing, that meant removing the featured card and the pager. With one post, "featured" just meant "the same post twice". The topic filter stays, restyled as plain mono text that underlines when active rather than a row of chip buttons.

On Work, the per-row illustrations went. They were concept art, not project diagrams, and at thumbnail size they read as decoration. The drawing still appears inside each case study, captioned honestly as a concept illustration. Draft status becomes a small label under the category, and the page-level draft note only renders if any draft exists — so it will disappear on its own once the case studies are approved.

## What it cost

Overall the change came to about 190 lines added and 180 removed across six files, most of it in `content.css`. Several things were deleted outright: the tag styles, the featured-card variants, the pager, the row-with-picture layout, the old draft notice and two colour tokens nothing uses any more.

I like that balance. A redesign that ends up roughly the same size as what it replaced, while doing less on screen, usually means the old version had decisions in it that nobody was still making.

## Still to do

- Check the new palette against the village pages in both directions, since walking in and out of buildings is now a visible change of paper.
- Run contrast checks on the sepia greys, particularly the label ink on paper.
- Decide whether the contact page belongs in the reading room or stays with the village.
- Write the next note — one from a real engineering project, as promised last time.
