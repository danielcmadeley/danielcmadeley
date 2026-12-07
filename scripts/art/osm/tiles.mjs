// Tile ids and autotiling shared by the map generators. Village atlas gids start at 1; city atlas
// local ids are offset by C. See scripts/art/village-tiles.lua, city-tiles.lua and city-blocks.lua.
import { readFileSync } from "node:fs";

export const C = 1489;
/** Front-facing town buildings drawn by city-houses.lua, packed from atlas row 105. */
export const houses = JSON.parse(readFileSync(new URL("./houses.json", import.meta.url), "utf8"));
export const CITY_ROWS = Math.max(105, ...houses.map(h => h.row + h.h));

// Blob autotiles keyed by neighbours: N=1 NE=2 E=4 SE=8 S=16 SW=32 W=64 NW=128. A diagonal only
// counts when both adjacent sides match. The order matches the Lua generators.
export const canonical = m => {
  if (!(m & 1 && m & 4)) m &= ~2;
  if (!(m & 4 && m & 16)) m &= ~8;
  if (!(m & 16 && m & 64)) m &= ~32;
  if (!(m & 64 && m & 1)) m &= ~128;
  return m;
};
export const blob = [...new Set(Array.from({ length: 256 }, (_, m) => canonical(m)))];
export const neighbours = [[0, -1, 1], [1, -1, 2], [1, 0, 4], [1, 1, 8], [0, 1, 16], [-1, 1, 32], [-1, 0, 64], [-1, -1, 128]];
/** Blob index from a same-kind test. */
export const blobIndex = same => {
  let m = 0;
  for (const [dx, dy, bit] of neighbours) if (same(dx, dy)) m |= bit;
  return blob.indexOf(canonical(m));
};
/** 4-bit N=1 E=2 S=4 W=8 mask. */
export const mask4 = same => (same(0, -1) ? 1 : 0) | (same(1, 0) ? 2 : 0) | (same(0, 1) ? 4 : 0) | (same(-1, 0) ? 8 : 0);

export const village = {
  grass: n => 1 + (n % 4), flowers: n => 5 + (n % 3), path: 17, water: 65,
  plaza: n => 737 + (n % 2), bench: [5, 7], bed: 120, // bench is [col,row] 2×1
  tree: [0, 8], fruitTree: [2, 8], lampTop: [14, 11], lampPost: [14, 12], stall: [2, 47], fountain: [0, 47],
};
// City atlas, local ids.
export const city = {
  road: 768, pave: 770, rail: 772, deck: 803, cobble: 1120, flags: 1121, veg: 1122, hedgeOld: 1123,
  railing: 1124, wall: 1125, bed: 1126, washing: 1128, bins: 1129, lawn: 1131, planter: 1133, cycles: 1134,
  crates: 1135, bollards: 1118, bikes: 1119, heather: 1184, stoneWallOld: 1187, picnic: [0, 77], tent: [0, 75],
  hay: [2, 75], phone: [6, 68], tube: [7, 68], stop: [8, 68], statue: [9, 68], cars: { red: 1088, blue: 1090, cab: 1092 },
  boat: [4, 49], punt: [14, 68],
  // city-blocks.lua
  roof: (material, index) => 1280 + material * 48 + index,
  wall: (material, variant) => [1472, 1480, 1488, 1496][material] + variant,
  kerb: mask => 1504 + mask,
  tarmac: 1520, dashX: 1521, dashY: 1522, zebraAcrossY: 1523, zebraAcrossX: 1524, railX: 1525, railY: 1526,
  parking: 1527, busLane: 1528, platform: 1529, motorwayX: 1530, motorwayY: 1531,
  // Two-lane town road: the lane tile's edge that carries half the centre line.
  laneS: 1532, laneN: 1533, laneE: 1534, laneW: 1535,
  hedge: mask => 1536 + mask, stoneWall: mask => 1552 + mask,
  crops: kind => 1568 + kind, runway: (alongX, part) => 1576 + (alongX ? 0 : 4) + part,
  coolingTower: [0, 99], pylon: [2, 99], turbine: [3, 99],
  lane: index => 1632 + index,
};
export const ROOF = { slate: 0, clay: 1, flat: 2, copper: 3 };
export const WALL = { brick: 0, stone: 1, render: 2, glass: 3 };

/** Local ids in the city atlas that block movement. */
export function citySolids() {
  const solid = new Set();
  for (let i = 0; i < 16; i++) for (let y = 1; y < 6; y++) for (let x = 0; x < 6; x++) solid.add((Math.floor(i / 2) * 6 + y) * 16 + (i % 2) * 6 + x);
  for (const top of [56, 62]) for (let y = 1; y < 6; y++) for (let x = 0; x < 16; x++) solid.add((top + y) * 16 + x);
  for (let y = 49; y < 51; y++) for (let x = 0; x < 8; x++) solid.add(y * 16 + x);
  solid.add(800); solid.add(801);
  for (let id = 1088; id < 1094; id++) solid.add(id);
  for (let id = 1110; id < 1120; id++) solid.add(id);
  for (const id of [1122, 1123, 1124, 1125, 1126, 1128, 1129, 1133, 1134, 1135]) solid.add(id);
  for (const id of [1152, 1153, 1154, 1155]) solid.add(id);
  for (const id of [1186, 1187, 1189, 1200, 1201, 1216, 1217, 1202, 1203, 1218, 1219, 1232, 1233, 1234]) solid.add(id);
  // Roofs and front walls, hedges and stone walls, and the bases of tall sights.
  for (let id = 1280; id < 1504; id++) solid.add(id);
  for (let id = 1536; id < 1568; id++) solid.add(id);
  for (const id of [1584 + 32, 1585 + 32, 1586 + 32, 1587 + 32]) solid.add(id);
  // Town buildings: solid wherever they are painted on the Detail layer.
  for (const h of houses) for (let y = 0; y < h.h; y++) for (let x = 0; x < h.w; x++) solid.add((h.row + y) * 16 + h.col + x);
  return solid;
}
export const prop = (name, value) => ({ name, type: typeof value === "number" ? "float" : typeof value === "boolean" ? "bool" : "string", value });
export function cityTileset() {
  const solid = citySolids();
  return {
    firstgid: C, name: "city", image: "../city-tiles.png", tilewidth: 16, tileheight: 16, imagewidth: 256, imageheight: CITY_ROWS * 16, tilecount: CITY_ROWS * 16,
    columns: 16, margin: 0, spacing: 0,
    tiles: [...solid].sort((a, b) => a - b).map(id => ({ id, properties: [prop("collides", true)] }))
      .concat([{ id: 803, properties: [prop("walkable", true)] }, { id: 1188, properties: [prop("walkable", true)] }]),
  };
}
export const hash = (x, y, seed = 0) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653)) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return (n ^ (n >>> 16)) >>> 0;
};
