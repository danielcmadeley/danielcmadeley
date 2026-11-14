# Figma ↔ code

Design file: [danielcmadeley.com](https://www.figma.com/design/kr3llx4tOBafmEcky8Pxwk) (file key `kr3llx4tOBafmEcky8Pxwk`, madeleydesignstudio team).

The file mirrors the content pages (studio, work, case study, writing, article, contact). The village homepage is a live Phaser canvas and is not in Figma.

| Figma page | Contents | Code |
| --- | --- | --- |
| Foundations | Colour, Space, Size and Radius variables; text styles | `src/styles/global.css` `:root` and `src/styles/content.css` `:root` |
| Components | Header, Tab Bar, Nav Link, Tab Item, Button, Chip, Tag, Section Title, Row, Row Feature, Card, Page Head, Page Note, Draft Notice, Place Column, Footer, icons, project art | `src/components/ContentNav.astro`, `ProjectArt.astro`, `src/layouts/Layout.astro`, classes in `content.css` |
| Desktop / Mobile | The six content pages at 1280px and 390px, built from component instances | `src/pages/**` |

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
