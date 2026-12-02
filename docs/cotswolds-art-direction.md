# Cotswolds village art direction

The village is an original fictional place, drawing on Blockley's church and narrow streets and the greens and inns around Guiting Power. Reference: [Blockley](https://www.cotswolds.com/listing/village-of-blockley/67528301/) and [Cotswolds Tourism's village guide](https://www.cotswolds.com/blog/post/undiscovered-cotswold-gems/). No reference photographs or third-party sprites are included in the game.

The second design iteration adds varied gables and dormers, attached weavers' cottages, the Woolpack inn and garden, an orchard, a village-green oak and riverside willow. Weathered limestone and grey stone roofs sit against muted meadow greens. Texture is deliberately quieter on grass and paving so doors, people and garden details remain readable at 2× scale.

The 64×36 tile map opens in the square. Roads bend through enclosed cottage gardens, cross an arched bridge and continue towards the inn and weavers' lane. Existing portfolio destinations retain their four interiors. The inn, church and residential cottages are exterior scenery; the innkeeper and orchard gardener can be spoken to.

## Editable sources

- `scripts/art/palette.lua`: shared source colours.
- `scripts/art/field-book-grade.mjs`: the Field Book colour grade, applied to every exported sheet (and the poster) at the end of `npm run art:export`. It moves the art onto the site's palette in OKLCH: ink-green darks, paper lights, orange for brick and terracotta, lilac, lime and blue for the chapter colours. Graded files are recorded by hash in `scripts/art/field-book-grade.json`, so it never grades a sheet twice; `--check` fails if a sheet was exported without it, and `--preview in.png out.png` tries the grade on any image. Colours drawn in code (`minimapColour` and the labels in `game.ts`, the minimap marker in `bootstrap.ts`, the night grade in `daylight.ts`) use the graded values or the Field Book tokens directly. Bump `ART` in `game.ts` and the `?v=` keys in `village.css` whenever the sheets change, as the art is cached for a week.
- `scripts/art/village-tiles.lua`: base terrain, trees, legacy tiles and interiors.
- `scripts/art/cotswolds.lua`: regional architecture and landscape, applied after the base art.
- `scripts/art/scaffold-map.mjs`: terrain, scenery, collisions, lights and NPC routes.
- `art/village-tiles.aseprite` and `public/village/*.tmj`: editable exported sources.

The atlas is 16 columns × 93 rows of 16px tiles. Regional additions use rows 63–90. The inn is at (0,77), 8×7 tiles; weavers' cottages at (0,84), 10×6; oak and willow at (8,77) and (12,77), each 4×5; props at row 76; picnic table, bicycle and sheep frames at row 90. Sheep animation frames are named at runtime from this same atlas; their source positions in `game.ts` must follow any atlas changes. Upper tree rows belong in Above; trunk rows in Detail.

To regenerate from the scripts, first preserve any hand edits in Aseprite or Tiled. These commands intentionally replace those generated sources:

```sh
aseprite -b --script-param force=1 --script scripts/art/village-tiles.lua
node scripts/art/scaffold-map.mjs --force
npm run art:export
npm run check
npm run build
npm test
```

To export hand edits without regeneration, use only `npm run art:export`.

Sheep walk and pause to graze. Butterflies stay near garden areas, moths gather near lamps at night, and ripples animate only open stream tiles. Reduced motion stops ambient effects and holds animals still. The static poster is rendered from the same map and atlas, including the sheep.

Validation covers atlas bounds, entire NPC route segments, access to each interior and outdoor destination, and collisions across the river. Browser checks cover daytime and night, desktop and narrow screens, reduced motion, closing/reopening the village, and entering/exiting all four interiors.


## Construction technology pass

The core theme is technology in construction, within a Cotswolds setting. The church now has a scaffolded tower, a small fixed hoist, roof battens exposed for repair and structural monitoring nodes. Reclaimed slates and matching limestone blocks sit in a temporary work area beside the public porch. A digital site board shows a wireframe church; a total station surveys from across the lane.

Two material-carrying robots work at the church and workshop. Two survey drones patrol the church and bridge, with subtle survey footprints. A site engineer and robotics engineer explain their work through the existing talk interaction. The workshop maintenance bench, laptop and charging dock make the theme visible near the starting square. These are fictional visual references, not a construction method statement.

`scripts/art/construction-tech.lua` paints the church overlay within its original footprint and adds props in atlas rows 91–92. Scaffold overlays stay on the solid church tiles, while the public porch, village lanes, bridge and all four interiors retain access. Ground robot routes are sampled against map collision data in the tests. Existing robot animations respect reduced motion.
