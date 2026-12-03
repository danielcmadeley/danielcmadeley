# Figma ↔ code

Design file: [danielcmadeley.com](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk) (file key `kr3llx4tOBafmEcky8Pxwk`, madeleydesignstudio team).

The original screens and foundation components are retained. The current-site frames are editable reference views of the live routes. The village reference records the surrounding HUD and uses existing map art; the live Phaser canvas is not reproduced in Figma.

- Current site: [desktop](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=22-1010) and [mobile](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=22-383).
- Field Book proposal: [desktop landing](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=22-1249), [mobile landing](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=22-1342), and [motion notes](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=22-1668). The [Astro handoff](field-book-plan.md) describes how to implement the proposal.
- **Field Book · Art & Motion** is the newer direction for the landing: [desktop](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-3), [mobile](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-21), [desktop index](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-35), [mobile index](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-97), [wind bench](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-152), and [storyboard](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk?node-id=32-165). See the [reference review and capture notes](field-book-motion/README.md).

| Figma page | Contents | Code |
| --- | --- | --- |
| Foundations | Colour, Space, Size and Radius variables; text styles | `src/styles/global.css` `:root` and `src/styles/content.css` `:root` |
| Components | Header, Tab Bar, Nav Link, Tab Item, Button, Chip, Tag, Section Title, Row, Row Feature, Card, Page Head, Page Note, Draft Notice, Place Column, Footer, icons, project art | `src/components/ContentNav.astro`, `ProjectArt.astro`, `src/layouts/Layout.astro`, classes in `content.css` |
| Desktop / Mobile | Original screens and separate current-site reference frames | `src/pages/**` |
| Field Book · Concept | Landing, Work, case study, Writing, article, Contact, and search direction | Proposed; see [Astro handoff](field-book-plan.md) |
| Field Book · Art & Motion | Art-led landing, illustrated visual index, wind chapter and motion studies | Proposed; see [Astro handoff](field-book-plan.md) |

## How the two map

- **Variables → CSS custom properties.** Each variable's WEB code syntax is its CSS name: `color/paper` → `var(--paper)`, `space/4` → `var(--space-4)`, `size/measure` → `var(--measure)`, `radius/sm` → `var(--radius)`. `gutter/mobile` and `gutter/desktop` are both `--gutter` (16px below 760px, 24px above). `radius/tag` (3px) and `radius/pill` (999px) are literal values in the CSS.
- **Text styles → selectors.** Each style's description names the selector it describes, such as `Display/Card` → `.card-title` or `Mono/Eyebrow` → `.eyebrow, .section-title`.
- **Components → classes.** Each component's description names its class or markup, such as `Row` → `.row` and `Card` → `.card`. Variant names match the responsive states in the CSS (`Layout=Desktop|Mobile`, `State=Default|Current`).
- **Breakpoints:** 760px (tab bar, gutters, page head), 900px (cards go horizontal), 560px (wide card stacks), 1024px (nav key hints).

## Sync workflow

1. Edit in Figma. Change variable values, text styles or components, and keep names stable so they still map.
2. Ask Claude to "sync the Figma file into the code". It reads the variables, styles and changed frames through the Figma connector, updates `content.css` (and markup where structure changed), then runs `npm run check`, `npm run build` and `npm test`.
3. Review the diff and deploy as usual.

To go the other way, ask Claude to "update the Figma file from the code" after code changes. It updates the affected variables and components in place.

## Limits

- Code Connect needs a Figma Organization or Enterprise plan, so components link to code through their descriptions rather than Code Connect.
- Article and case-study text in Figma is a snapshot. The Markdown in `src/content/` stays the source of truth for words.
- Images in Figma are PNG copies of `public/writing/building-this-site/*.webp` and `public/village/poster.webp`.
