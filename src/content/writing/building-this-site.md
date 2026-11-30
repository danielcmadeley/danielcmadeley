---
title: Building this Cotswolds portfolio
summary: Why I made a walkable pixel village the front door to a static Astro portfolio, and how the site still works when someone skips the game.
date: 2026-10-11
tags: [Astro, Phaser, Cloudflare, Pixel art]
status: published
---

<figure class="article-hero pixel-figure">
  <img src="/writing/building-this-site/village-day.webp" alt="Top-down pixel Cotswolds village at 2pm, with cottages, a river bridge, villagers, and Workshop, Library, and Post office links" width="1440" height="900" loading="eager" />
  <figcaption>The homepage at mid-afternoon — navigation by walking into buildings, with HTML destinations as a fallback.</figcaption>
</figure>

## Why a village, not a landing page

Most portfolios open with a hero and a grid of cards. This one opens in a small Cotswolds village. You walk into the Workshop for case studies, the Library for writing, or the Post office to get in touch.

The HTML pages still exist — they have to, for accessibility, search engines, and anyone who turns JavaScript off — but the intended path is the map. The village is navigation with atmosphere, not a game that traps the content inside a canvas. From writing, work, or contact, the studio mark opens a notes home; `[V]` returns to the square.

<figure class="pixel-figure">
  <img src="/writing/building-this-site/village-dusk.webp" alt="The same village at dusk with lit windows, street lamps, and a moon clock reading 7:45 PM" width="1440" height="900" loading="lazy" />
  <figcaption>Same square at dusk. Lighting follows solar elevation for a time-zone-derived location; <code>?time=HH:MM</code> previews any hour.</figcaption>
</figure>

## Stack choices

**Astro** builds the site as static HTML. Case studies and articles live as Markdown with validated frontmatter. There is no client router and no React shell around the portfolio; Phaser mounts only on the homepage when the village boots.

**Phaser 4** runs the top-down village: tiled maps, collisions, interiors, villagers, day/night lighting from the visitor’s local time, and construction robots that patrol the church and workshop. Leaving a content page is an ordinary link back to the village, not a custom SPA history layer.

**Aseprite** and **Tiled** own the art and maps. Generators under `scripts/art/` can scaffold tilesets and maps; once the `.aseprite` and `.tmj` files exist they are the source of truth. Robot and drone sprites were iterated the same way — regenerate, export, look at them in the square.

**Alchemy** deploys the static build to Cloudflare Workers Assets. Preview and production are separate: preview builds ask search engines to stay away, while production exposes the published pages and keeps the draft case studies out of the index.

<figure class="pixel-figure">
  <img src="/writing/building-this-site/village-map.webp" alt="Full village map poster showing cottages, church scaffolding, sheep pasture, river, and robots" width="1024" height="1024" loading="lazy" />
  <figcaption>A full map render of the square — workshop, library, post office, church works, and the sheep pasture across the bridge.</figcaption>
</figure>

## What “game-first” actually means

The homepage is the overlay. If Phaser fails to load, a short HTML fallback lists Workshop, Library, and Post office so the site remains usable. The studio welcome is only on the content side, opened from the mark on writing, work, and contact.

At launch, Work, Writing and Contact were the village's three destinations. They still have normal URLs, so a reader can go straight to a note or send someone a case study. The [Studio page](/studio/) now gives someone arriving that way a little more context about who made the site.

<figure>
  <img src="/writing/building-this-site/workshop.webp" alt="Workshop page listing draft case studies with technical diagrams and Back to village link" width="1280" height="1200" loading="lazy" />
  <figcaption>The Workshop at launch. The current work pages still distinguish draft case studies from approved work.</figcaption>
</figure>

## Content and honesty

The Workshop pages don't have to fill a grid or hit a launch date. A case study can explain the design problem while its results and any client details are still being reviewed. Writing is different: each note can go live as soon as it stands on its own. This one was the first.

<figure>
  <img src="/writing/building-this-site/library.webp" alt="Library writing index showing this article On the shelf and upcoming reading-list topics" width="1280" height="1200" loading="lazy" />
  <figcaption>The Library at launch, when it held just this article.</figcaption>
</figure>

## Coming back to it

The [Library](/writing/) now has engineering notes, including [a week building Abacus](/writing/abacus-week-of-frames-and-grids/). The map has also grown beyond the original square. Neither change makes the original test any less useful: can someone get what they came for, even if they have no interest in playing?

I'd still like to spend more time measuring the first Phaser download on slower phones. The village can be the front door without making every visitor wait at it.
