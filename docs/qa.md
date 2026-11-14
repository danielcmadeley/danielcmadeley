# First-slice QA — 11 October 2026

## Environment and scope

Local static build served by `astro preview` on port 4322, tested using the T3 collaborative Chromium/Electron browser. Desktop viewport 1280×800; mobile layout viewport 390×844 (iPhone preset, **not** an actual iPhone or Safari). Node 26.11.1 / npm 11.20.0.

## Verified

- `npm run check`: no errors, warnings or hints.
- `npm run build`: nine static pages generated successfully.
- `npm test`: four passing tests covering initial HTML/unique metadata, internal routes and fragments, consistent draft/indexing restrictions, and ordinary destination links without eager Phaser references.
- `npm run build:release`: exits 1 with the intended explicit release-blocked message.
- Browser resource list before Explore: no Phaser/game chunk request.
- Opt-in initializes one canvas. Close removes it; reopen plus repeat activation leaves exactly one canvas.
- Desktop-to-mobile resize: canvas matches container (333.75×208.59 CSS px in the mobile browser viewport); no horizontal overflow.
- Workshop mouse-event activation navigates to `/work/ai-structures/`. DOM-dispatched activation and spaced mouse events were used because the preview's native click tool intermittently reported success without activating the target. Physical touch and native pointer coverage are still required.
- Renderer-failure simulation: replaced canvas `getContext` with a throwing function before loading. Error message appears, canvas count stays zero, poster and all four links remain, and button is enabled.
- No-script check: homepage loaded in a sandboxed frame with scripts prohibited. Heading and four destination links present, zero canvases, Explore button hidden.
- axe-core WCAG 2 A/AA and 2.1 AA scan: no detected violations on homepage and all eight other generated pages at the mobile viewport. A low-contrast desktop strip caption found in the initial scan was corrected. Automated scans are not full accessibility certification; the corrected desktop scan remains to be repeated.
- All nine pages checked for horizontal overflow at mobile width: none found.

## Bundle baseline

Measured from built files using Node `gzipSync` (not actual hosting transfer):

| Resource | Raw | Gzip |
| --- | ---: | ---: |
| Shared CSS | 11,718 B | 3,320 B |
| Village bootstrap | 2,885 B | 1,344 B |
| On-demand Phaser + scene | 1,375,616 B | 356,493 B |

The game is excluded from initial page requests. No external fonts are loaded. These numbers are a baseline, not a mobile performance pass or measured network budget.

## Remaining coverage

Physical iOS/Android, desktop Safari/Firefox, real keyboard traversal/focus and touch, reduced-motion emulation, hidden-tab pause and back/forward cache behaviour, explicit asset/network failure and startup timeout, orientation changes, full desktop accessibility rescan, mobile throttled LCP/CLS, and game startup/frame timings.

The T3 automation host disconnected intermittently. A final 320px-width check and saved desktop screenshot could not be completed; no claims are made for those checks. Earlier 1280px/390px visual and functional checks completed. The preview server remained available over HTTP.

## Current product limitations

All case studies are drafts. Writing has an honest empty state. The village is a stationary one-destination prototype; the other three buildings are scenery, with working HTML destination links. Public deployment, approved content, canonical/discovery/social metadata, Aseprite/Tiled assets, character movement, and release-device QA are later milestones.
