// Composes public/village/world.tmj: the Cotswolds village, the Peak District and the seven city districts,
// laid out in the same order they sit on a map of Britain, with the real country between them. Rivers,
// motorways, main railway lines, towns, airports and forests come from OpenStreetMap (scripts/art/osm/data,
// © OpenStreetMap contributors, ODbL), warped onto the game map with a thin-plate spline pinned at each
// district so the real geography meets the districts where they stand. Run after osm-districts.mjs
// (`npm run art:cities`). The district maps stay the editable truth; this file is generated.
import { readFileSync, writeFileSync } from "node:fs";
import { canStand, findPath, readVillage } from "../../src/village/tiled.ts";
import { souvenirs } from "../../src/village/souvenirs.ts";
import { districts, country } from "./osm/places.mjs";
import { C, blobIndex, mask4, village as V, city as K, ROOF, WALL, houses, prop, hash } from "./osm/tiles.mjs";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const places = read("src/village/landmarks.json");
const osm = read("scripts/art/osm/data/britain.json");

// Top-left tile of each 64×36 area. Rows run north to south and, within and across rows, west to east,
// so every place keeps its real neighbours: Leeds above the Peak, Derby beside Nottingham, the Cotswolds
// beside Oxford, and Cardiff, Reading and London along the bottom.
const regions = {
  leeds: { at: [68, 2] },
  "peak-district": { at: [26, 41] },
  derby: { at: [88, 80] },
  nottingham: { at: [156, 80] },
  cotswolds: { at: [36, 119], map: "public/village/village.tmj" },
  oxford: { at: [106, 119] },
  cardiff: { at: [2, 162] },
  reading: { at: [168, 162] },
  london: { at: [236, 162] },
};
// Real places pinned between the districts so the Severn, Birmingham, Sheffield and the airports land in
// the open country rather than under a district.
const pins = [
  [[-2.70, 51.575], [74, 160]], // Prince of Wales Bridge over the Severn
  [[-2.59, 51.455], [92, 182]], // Bristol
  [[-2.24, 51.865], [24, 140]], // Gloucester
  [[-1.89, 52.48], [52, 100]],  // Birmingham
  [[-1.47, 53.38], [112, 58]],  // Sheffield
  [[-0.454, 51.47], [232, 150]], // Heathrow
  [[-1.328, 52.831], [150, 64]], // East Midlands Airport
];
const centres = Object.fromEntries(districts.map(d => [d.id, d.centre]));
centres.cotswolds = [-1.757, 51.886];
centres["peak-district"] = [-1.81, 53.35];
const AW = 64, AH = 36, W = 300, H = 200;

// Thin-plate spline from real [lon, lat] to world tiles, exact at each district and at the corners.
function spline(from, to) {
  const n = from.length, U = r => (r > 0 ? r * r * Math.log(r) : 0);
  const size = n + 3, A = Array.from({ length: size }, () => Array(size).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) A[i][j] = U(Math.hypot(from[i][0] - from[j][0], from[i][1] - from[j][1]));
    A[i][n] = A[n][i] = 1; A[i][n + 1] = A[n + 1][i] = from[i][0]; A[i][n + 2] = A[n + 2][i] = from[i][1];
  }
  const solve = b => {
    const M = A.map((row, i) => [...row, b[i]]);
    for (let c = 0; c < size; c++) {
      let p = c; for (let r = c + 1; r < size; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      [M[c], M[p]] = [M[p], M[c]];
      for (let r = 0; r < size; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= size; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map((row, i) => row[size] / row[i]);
  };
  const wx = solve([...to.map(p => p[0]), 0, 0, 0]), wy = solve([...to.map(p => p[1]), 0, 0, 0]);
  return ([u, v]) => {
    let x = wx[n] + wx[n + 1] * u + wx[n + 2] * v, y = wy[n] + wy[n + 1] * u + wy[n + 2] * v;
    for (let i = 0; i < n; i++) { const k = U(Math.hypot(u - from[i][0], v - from[i][1])); x += wx[i] * k; y += wy[i] * k; }
    return [x, y];
  };
}
const K_LON = Math.cos((52.5 * Math.PI) / 180);
const real = ([lon, lat]) => [lon * K_LON, lat];
const [bw, bs, be, bn] = country.bbox;
const anchorsReal = [...Object.keys(regions).map(id => real(centres[id])), ...pins.map(([p]) => real(p)), real([bw, bn]), real([be, bn]), real([bw, bs]), real([be, bs])];
const anchorsWorld = [...Object.values(regions).map(({ at: [x, y] }) => [x + AW / 2, y + AH / 2]), ...pins.map(([, w]) => w), [-6, -8], [W + 6, -8], [-6, H + 10], [W + 6, H + 10]];
const forward = spline(anchorsReal, anchorsWorld);
const backward = spline(anchorsWorld, anchorsReal);
const P = p => forward(real(p));
const R = p => { const [u, v] = backward(p); return [u / K_LON, v]; };

const layers = { Ground: Array(W * H).fill(0), Detail: Array(W * H).fill(0), Above: Array(W * H).fill(0) };
const terrain = Array(W * H).fill("grass");
const at = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const regionAt = (x, y) => Object.entries(regions).find(([, { at: [ax, ay] }]) => x >= ax && x < ax + AW && y >= ay && y < ay + AH)?.[0];
const inArea = (x, y) => !!regionAt(x, y);
const nearArea = (x, y, d) => { for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (inArea(x + dx, y + dy)) return true; return false; };
const one = (layer, x, y, gid) => { if (inside(x, y)) layers[layer][at(x, y)] = gid; };
const stamp = (layer, x, y, [col, row], w, h, base = 1) => { for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) one(layer, x + dx, y + dy, base + (row + dy) * 16 + col + dx); };
const reserved = new Uint8Array(W * H);
const reserve = (x, y, w, h) => { for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (inside(x + dx, y + dy)) reserved[at(x + dx, y + dy)] = 1; };

// Copy each area into place.
const objects = [];
let nextId = 1;
for (const [id, region] of Object.entries(regions)) {
  const map = read(region.map ?? `public/village/cities/${id}.tmj`);
  const [ox, oy] = region.at;
  for (const layer of map.layers) {
    if (layer.data) layer.data.forEach((gid, i) => { layers[layer.name][at(ox + (i % AW), oy + Math.floor(i / AW))] = gid; });
    for (const object of layer.objects ?? []) {
      const copy = { ...object, id: nextId++, x: object.x + ox * 16, y: object.y + oy * 16 };
      if (object.name === "spawn" && id !== "cotswolds") { copy.name = "Arrival"; copy.properties = [prop("arrival", id)]; }
      objects.push(copy);
    }
  }
  const place = places.find(p => p.id === id);
  objects.push({ id: nextId++, name: place.city, x: ox * 16, y: oy * 16, width: AW * 16, height: AH * 16, rotation: 0, visible: true, properties: [prop("region", id)] });
  if (id === "cotswolds") objects.push({ id: nextId++, name: "Arrival", point: true, x: ox * 16 + 296, y: oy * 16 + 232, width: 0, height: 0, rotation: 0, visible: true, properties: [prop("arrival", id)] });
  place.area = id;
  place.map = [+(((ox + AW / 2) / W) * 100).toFixed(1), +(((oy + 1) / H) * 100).toFixed(1)];
}
const template = read("public/village/cities/derby.tmj");
const probeWorld = () => readVillage({ ...template, width: W, height: H, layers: [
  ...Object.entries(layers).map(([name, data]) => ({ name, type: "tilelayer", data })), { name: "Objects", type: "objectgroup", objects }] });
const probe = probeWorld();
for (const [id, { at: [ax, ay] }] of Object.entries(regions)) for (let y = ay; y < ay + AH; y++) for (let x = ax; x < ax + AW; x++) {
  const gid = layers.Ground[at(x, y)];
  if (gid >= V.water && gid < V.water + 47) terrain[at(x, y)] = "water";
}

// Country character from real coordinates.
const forests = country.forests.map(f => ({ ...f, c: P(f.at) }));
const biome = (x, y) => {
  if (forests.some(f => ((x - f.c[0]) / f.r[0]) ** 2 + ((y - f.c[1]) / f.r[1]) ** 2 <= 1)) return "forest";
  const [lon, lat] = R([x, y]);
  if (lat > 53.15 && lon < -1.6 || lat > 52.85 && lon < -1.85 && lon > -2.3) return "moor";
  if (lon < -2.95 && lat > 51.55) return "hills";
  if (lon > -2.3 && lon < -1.55 && lat > 51.55 && lat < 52.15) return "wolds";
  return "vale";
};
const lerp = (a, b, t) => a + (b - a) * t;
const patch = (x, y, size = 7) => {
  const gx = Math.floor(x / size), gy = Math.floor(y / size), tx = x / size - gx, ty = y / size - gy;
  const v = (i, j) => (hash(gx + i, gy + j, 21) % 1000) / 1000;
  return lerp(lerp(v(0, 0), v(1, 0), tx), lerp(v(0, 1), v(1, 1), tx), ty);
};
const project = line => line.map(P);
const length = line => line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
// Sample a projected line every quarter tile.
const dense = line => {
  const out = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = [line[i], line[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  if (line.length) out.push(line.at(-1));
  return out;
};
const brush = (line, width, paint) => {
  const pts = dense(line);
  pts.forEach(([cx, cy], i) => {
    const w = Array.isArray(width) ? width[0] + ((width[1] - width[0]) * i) / Math.max(1, pts.length - 1) : width, r = w / 2;
    const alongX = Math.abs((pts[Math.min(i + 1, pts.length - 1)][0] - pts[Math.max(0, i - 1)][0])) >= Math.abs(pts[Math.min(i + 1, pts.length - 1)][1] - pts[Math.max(0, i - 1)][1]);
    for (let y = Math.floor(cy - r) - 1; y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r) - 1; x <= Math.ceil(cx + r); x++)
      if (inside(x, y) && !inArea(x, y) && (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= Math.max(r * r, 0.3)) paint(x, y, alongX);
  });
};
/** Pieces of a projected line that lie outside the districts and the map edge. */
const outside = line => {
  const pieces = []; let piece = [];
  for (const p of dense(line)) {
    const ok = p[0] > 0.5 && p[1] > 0.5 && p[0] < W - 0.5 && p[1] < H - 0.5 && !nearArea(Math.floor(p[0]), Math.floor(p[1]), 1);
    if (ok) piece.push(p); else if (piece.length) { pieces.push(piece); piece = []; }
  }
  if (piece.length) pieces.push(piece);
  return pieces.filter(p => length(p) > 2);
};

// The sea: the Bristol Channel and Severn estuary, the Humber and the mouth of the Thames.
// Cardiff sits on the Bristol Channel; the map has no room south of it, so the estuary is drawn in
// world space, rising past Cardiff's east side to the Severn crossing and on up to Gloucester.
const seas = [
  { world: [[80, 203], [78, 190], [76, 176], [73, 165], [66, 159], [52, 158], [36, 157.5], [27, 152], [24, 143]], width: [12, 3] },
  { route: [[-0.75, 53.70], [-0.45, 53.71], [-0.2, 53.68], [0.15, 53.62], [0.7, 53.58]], width: [3, 9] },
  { route: [[0.2, 51.47], [0.45, 51.48], [0.8, 51.49]], width: [4, 9] },
];
for (const sea of seas) brush(sea.world ?? project(sea.route), sea.width, (x, y) => { terrain[at(x, y)] = "water"; });

// Rivers.
const riverWidth = { "River Severn": 3.2, "River Thames": 2.6, "River Trent": 2.6, "River Wye": 2, "River Aire": 2, "River Ouse": 2.6, "River Don": 1.8, "River Avon": 1.8 };
const riverPieces = [];
// Douglas–Peucker: rivers keep their bends but lose the jitter that reads as a staircase.
const simplify = (pts, eps) => {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  let worst = 0, k = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / len;
    if (d > worst) { worst = d; k = i; }
  }
  return worst <= eps ? [a, b] : [...simplify(pts.slice(0, k + 1), eps).slice(0, -1), ...simplify(pts.slice(k), eps)];
};
for (const river of osm.rivers) {
  const line = project(river.l);
  if (length(line) < 3) continue;
  for (const piece of outside(line)) {
    brush(simplify(piece, 0.6), Math.max(2.2, riverWidth[river.n] ?? 2.2), (x, y) => { terrain[at(x, y)] = "water"; });
    riverPieces.push({ name: river.n, line: piece });
  }
}
// Round off river banks: fill notches, drop single-tile spurs.
for (let pass = 0; pass < 2; pass++) {
  const next = terrain.slice();
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (inArea(x, y)) continue;
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && terrain[at(x + dx, y + dy)] === "water") n++;
    if (terrain[at(x, y)] === "grass" && n >= 6) next[at(x, y)] = "water";
    else if (terrain[at(x, y)] === "water" && n <= 1) next[at(x, y)] = "grass";
  }
  terrain.splice(0, terrain.length, ...next);
}
// Where a district's own river reaches its edge, carry it out to the nearest country water.
const nearestTerrain = ([x0, y0], kinds, within, test = () => true) => {
  let best = null;
  for (let y = Math.max(0, Math.floor(y0 - within)); y < Math.min(H, y0 + within); y++)
    for (let x = Math.max(0, Math.floor(x0 - within)); x < Math.min(W, x0 + within); x++) {
      if (!kinds.includes(terrain[at(x, y)]) || inArea(x, y) || !test(x, y)) continue;
      const d = Math.hypot(x - x0, y - y0);
      if (!best || d < best[0]) best = [d, x, y];
    }
  return best && [best[1], best[2]];
};
const edgeRuns = (id, test) => {
  const [ax, ay] = regions[id].at, runs = [];
  const sides = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
  for (const [side, [dx, dy]] of Object.entries(sides)) {
    const tiles = side === "n" || side === "s" ? Array.from({ length: AW }, (_, i) => [ax + i, side === "n" ? ay : ay + AH - 1]) : Array.from({ length: AH }, (_, i) => [side === "w" ? ax : ax + AW - 1, ay + i]);
    let run = [];
    for (const t of [...tiles, null]) {
      if (t && test(t)) run.push(t);
      else if (run.length) { const m = run[Math.floor(run.length / 2)]; runs.push({ side, dx, dy, mid: [m[0] + 0.5 + dx, m[1] + 0.5 + dy], size: run.length }); run = []; }
    }
  }
  return runs;
};
for (const id of Object.keys(regions)) for (const run of edgeRuns(id, ([x, y]) => terrain[at(x, y)] === "water")) {
  const lead = [run.mid[0] + run.dx * 3, run.mid[1] + run.dy * 3];
  const target = nearestTerrain(lead, ["water"], 18);
  const route = target ? [run.mid, lead, [target[0] + 0.5, target[1] + 0.5]] : [run.mid, lead, [lead[0] + run.dx * 2, lead[1] + run.dy * 2]];
  brush(route, target ? Math.min(3, Math.max(1.4, run.size * 0.6)) : [Math.min(3, run.size * 0.6), 0.6], (x, y) => { terrain[at(x, y)] = "water"; });
}

// Roads: every motorway and the trunk roads that join these places, squared to the grid as two-lane
// roads with straight runs and square dog-legs (a tile-by-tile diagonal reads as a zigzag). OSM maps a
// motorway as two carriageways; the second, running alongside the first, is left out.
const trunks = new Set(["A38", "A52", "A40", "A34", "A6", "A470", "A48", "A61", "A64", "A46", "A43", "A419"]);
const roadPieces = [];
const paintRoad = (x, y) => {
  const here = terrain[at(x, y)];
  terrain[at(x, y)] = here === "water" || here === "bridge" ? "bridge" : here === "rail" ? "crossing" : "road";
};
/** A two-tile lane from one tile to another with a single dog-leg; returns its corners (tile units, lane centre). */
const link = (from, to) => {
  let [x, y] = from.map(Math.floor);
  const [tx, ty] = to.map(Math.floor);
  const corners = [[x + 1, y + 1]];
  const paint = () => { for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (inside(x + dx, y + dy) && !inArea(x + dx, y + dy)) paintRoad(x + dx, y + dy); };
  const alongX = Math.abs(tx - x) >= Math.abs(ty - y);
  const bend = alongX ? Math.round((x + tx) / 2) : Math.round((y + ty) / 2);
  if (alongX) corners.push([bend + 1, y + 1], [bend + 1, ty + 1]); else corners.push([x + 1, bend + 1], [tx + 1, bend + 1]);
  corners.push([tx + 1, ty + 1]);
  for (let guard = 0; guard < 600 && (x !== tx || y !== ty); guard++) {
    paint();
    if (alongX) { if (x !== bend && x !== tx) x += Math.sign(tx - x); else if (y !== ty) y += Math.sign(ty - y); else x += Math.sign(tx - x); }
    else { if (y !== bend && y !== ty) y += Math.sign(ty - y); else if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y); }
  }
  paint();
  return corners.filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
};
const roadNear = (x, y, r) => {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (inside(x + dx, y + dy) && ["road", "bridge", "crossing"].includes(terrain[at(x + dx, y + dy)])) return true;
  return false;
};
const isMotorway = road => road.h === "motorway" && /^M\d/.test(road.ref ?? "") || road.ref === "A1(M)";
const mainRoads = osm.roads.filter(road => isMotorway(road) || (road.h === "trunk" && trunks.has(road.ref)))
  .map(road => ({ road, line: project(road.l) }))
  .sort((a, b) => isMotorway(b.road) - isMotorway(a.road));
// Every way is traced across a grid of five-tile cells; each step from one cell to the next becomes a
// straight run of road between the cells' centres. Both carriageways of a motorway fall in the same
// cells, so they become one road, and the network is joined up wherever the real one is.
const CELL = 10;
const cellsOf = (line, offset = 0) => {
  const cells = [];
  for (const [x, y] of dense(line)) {
    const c = [Math.floor((x - offset) / CELL), Math.floor((y - offset) / CELL)];
    const last = cells.at(-1);
    if (last && last[0] === c[0] && last[1] === c[1]) continue;
    // A diagonal step turns a corner through whichever neighbour the line came closer to.
    if (last && last[0] !== c[0] && last[1] !== c[1]) cells.push(Math.abs(x - offset - (c[0] + 0.5) * CELL) > Math.abs(y - offset - (c[1] + 0.5) * CELL) ? [last[0], c[1]] : [c[0], last[1]]);
    cells.push(c);
  }
  return cells;
};
const centre = ([gx, gy], offset = 0) => [gx * CELL + 4 + offset, gy * CELL + 4 + offset];
/** Cell-to-cell steps of every line, pruned to the network worth drawing: pieces of at least `min`
 * steps, without dead-end spurs shorter than `spur` steps (slip roads, sidings, junction stubs). */
/** How much real line (in quarter tiles) runs through each cell. */
const weigh = (pieces, offset) => {
  const w = new Map();
  for (const piece of pieces) for (const [x, y] of dense(piece)) {
    const k = `${Math.floor((x - offset) / CELL)},${Math.floor((y - offset) / CELL)}`;
    w.set(k, (w.get(k) ?? 0) + 1);
  }
  return w;
};
const network = (lines, offset, min, spur, weight, least) => {
  const edges = new Map(); // "a|b" → [a, b]
  const heavy = c => (weight.get(c.join(",")) ?? 0) >= least || nearArea(...centre(c, offset), CELL / 2);
  for (const cells of lines) for (let i = 0; i < cells.length - 1; i++) {
    if (!heavy(cells[i]) || !heavy(cells[i + 1])) continue;
    const key = [cells[i], cells[i + 1]].map(c => c.join(",")).sort().join("|");
    edges.set(key, [cells[i], cells[i + 1]]);
  }
  const degree = () => { const d = new Map(); for (const [a, b] of edges.values()) for (const c of [a, b]) d.set(c.join(","), (d.get(c.join(",")) ?? 0) + 1); return d; };
  for (let pass = 0; pass < spur; pass++) {
    const d = degree();
    for (const [key, [a, b]] of edges) if (d.get(a.join(",")) === 1 || d.get(b.join(",")) === 1) {
      // Keep a dead end that runs into a district: that is where its streets join.
      const near = [a, b].some(c => nearArea(...centre(c, offset), CELL));
      if (!near) edges.delete(key);
    }
  }
  // Drop small islands.
  const adj = new Map();
  for (const [key, [a, b]] of edges) for (const [p, q] of [[a, b], [b, a]]) (adj.get(p.join(",")) ?? adj.set(p.join(","), []).get(p.join(","))).push([q.join(","), key]);
  const seen = new Set();
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const nodes = [start], keys = new Set(); seen.add(start);
    for (let q = 0; q < nodes.length; q++) for (const [n, key] of adj.get(nodes[q])) { keys.add(key); if (!seen.has(n)) { seen.add(n); nodes.push(n); } }
    if (keys.size < min) for (const key of keys) edges.delete(key);
  }
  return edges;
};
const roadLines = [], roadWeight = weigh(mainRoads.flatMap(r => outside(r.line)), 0);
for (const { road, line } of mainRoads) for (const piece of outside(line)) {
  const cells = cellsOf(piece);
  if (cells.length < 2) continue;
  roadLines.push(cells);
  // Traffic follows the cell centres, on the lane centre of the two-tile road.
  if (cells.length >= 3) roadPieces.push({ ref: road.ref, motorway: isMotorway(road), line: cells.map(c => centre(c).map(v => v + 1)), cells });
}
const roads = network(roadLines, 0, 3, 3, roadWeight, 44);
for (const [a, b] of roads.values()) link(centre(a), centre(b));
// Traffic only on routes that are drawn the whole way.
for (let i = roadPieces.length - 1; i >= 0; i--) {
  const { cells } = roadPieces[i];
  const drawn = cells.slice(1).every((c, k) => roads.has([cells[k], c].map(v => v.join(",")).sort().join("|")));
  if (!drawn) roadPieces.splice(i, 1);
}
// Main railway lines on the same grid, offset by half a cell so they run beside the roads, one track wide.
const railPieces = [];
const mainLines = osm.rail.map(rail => project(rail.l)).filter(line => length(line) > 1);
const layRail = ([ax, ay], [bx, by]) => {
  const alongX = ay === by, n = Math.abs(bx - ax) + Math.abs(by - ay);
  for (let k = 0; k <= n; k++) {
    const x = ax + Math.sign(bx - ax) * (alongX ? k : 0), y = ay + Math.sign(by - ay) * (alongX ? 0 : k);
    if (!inside(x, y) || inArea(x, y)) continue;
    const here = terrain[at(x, y)];
    if (here === "road" || here === "bridge" || here === "crossing") continue;
    terrain[at(x, y)] = here === "water" || here === "railbridge" ? "railbridge" : "rail";
    if (!((k === 0 || k === n) && here === "rail")) layers.Ground[at(x, y)] = C + (alongX ? K.railX : K.railY);
  }
};
const railLines = mainLines.map(line => outside(line).map(piece => cellsOf(piece, 3))).flat().filter(c => c.length >= 2);
const rails = network(railLines, 3, 6, 2, weigh(mainLines.flatMap(outside), 3), 90);
for (const [a, b] of rails.values()) layRail(centre(a, 3), centre(b, 3));
// Trains run the longest stretches of track that are drawn the whole way.
const railRuns = railLines.filter(cells => cells.length >= 4 && cells.slice(1).every((c, k) => rails.has([cells[k], c].map(v => v.join(",")).sort().join("|"))));
for (const cells of railRuns.sort((a, b) => b.length - a.length).slice(0, 7)) railPieces.push({ line: cells.map(c => centre(c, 3).map(v => v + 0.5)) });
// Every district joins the road network where its own streets reach the edge.
const streetEdge = id => edgeRuns(id, ([x, y]) => {
  const gid = layers.Ground[at(x, y)] - C;
  return gid === K.tarmac || gid === K.laneS || gid === K.laneN || gid === K.laneE || gid === K.laneW || gid === K.dashX || gid === K.dashY || gid === K.zebraAcrossX || gid === K.zebraAcrossY || (gid >= 17 - C && gid < 64 - C) || gid === 737 - C || gid === 738 - C || gid === K.road;
});
for (const id of Object.keys(regions)) {
  const runs = streetEdge(id).filter(r => r.size >= 1).sort((a, b) => b.size - a.size);
  const sides = new Set();
  for (const run of runs) {
    if (sides.has(run.side) || sides.size >= 3) continue;
    const lead = [run.mid[0] + run.dx * 2, run.mid[1] + run.dy * 2];
    const target = nearestTerrain(lead, ["road", "bridge"], 40, (x, y) => !nearArea(x, y, 1));
    if (!target) continue;
    link([run.mid[0] - run.dx * 0.5, run.mid[1] - run.dy * 0.5], target);
    sides.add(run.side);
  }
}

// Airports, power stations and the like, on their real spots.
const fits = (x, y, w, h, gap = 1) => {
  for (let dy = -gap; dy < h + gap; dy++) for (let dx = -gap; dx < w + gap; dx++) {
    const xx = x + dx, yy = y + dy;
    if (!inside(xx, yy) || inArea(xx, yy) || reserved[at(xx, yy)] || terrain[at(xx, yy)] !== "grass") return false;
  }
  return !nearArea(x, y, 2) && !nearArea(x + w, y + h, 2);
};
const findSpot = ([cx, cy], w, h, gap = 1, within = 40) => {
  for (let r = 0; r < within; r++) for (let a = 0; a < Math.max(8, r * 6); a++) {
    const x = Math.round(cx - w / 2 + Math.cos((a / Math.max(8, r * 6)) * Math.PI * 2) * r), y = Math.round(cy - h / 2 + Math.sin((a / Math.max(8, r * 6)) * Math.PI * 2) * r);
    if (fits(x, y, w, h, gap)) return [x, y];
  }
  return null;
};
const airports = [];
for (const airport of country.airports) {
  let [cx, cy] = P(airport.at).map(Math.round);
  const alongX = airport.heading === 0;
  const [rw, rh] = alongX ? [16, 2] : [2, 16];
  const box = alongX ? [rw + 6, rh + 10] : [rw + 10, rh + 6];
  const found = findSpot([cx, cy], box[0], box[1], 0, 90);
  const spot = found && [found[0] + 3, found[1] + 4];
  if (!spot) { console.warn(`no room for ${airport.name}`); continue; }
  const [x, y] = spot;
  for (let dy = 0; dy < rh; dy++) for (let dx = 0; dx < rw; dx++) {
    const end = alongX ? dx === 0 || dx === rw - 1 : dy === 0 || dy === rh - 1;
    const part = end ? 3 : alongX ? (dy === 0 ? 0 : 2) : (dx === 0 ? 0 : 2);
    layers.Ground[at(x + dx, y + dy)] = C + K.runway(alongX, part);
    terrain[at(x + dx, y + dy)] = "airport";
  }
  // Apron and terminal alongside.
  const [tx, ty] = alongX ? [x + 4, y + rh + 1] : [x + rw + 1, y + 4];
  for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < (alongX ? 8 : 6); dx++) { layers.Ground[at(tx + dx, ty + dy)] = C + K.tarmac; terrain[at(tx + dx, ty + dy)] = "airport"; }
  const [bx, by] = alongX ? [tx + 1, ty + 1] : [tx + 1, ty + 1];
  for (let dx = 0; dx < 6; dx++) for (let dy = 0; dy < 2; dy++) {
    const front = dy === 1;
    one("Detail", bx + dx, by + dy, C + (front ? K.wall(WALL.glass, dx === 0 ? 1 : dx === 5 ? 6 : dx === 3 ? 4 : 2) : K.roof(ROOF.flat, blobIndex((ddx, ddy) => ddy === 0 && dx + ddx >= 0 && dx + ddx < 6 && dy + ddy === 0))));
    terrain[at(bx + dx, by + dy)] = "built";
  }
  reserve(x - 3, y - 4, rw + 6, rh + 10);
  airports.push({ ...airport, runway: alongX ? [[x, y + 1], [x + rw, y + 1]] : [[x + 1, y], [x + 1, y + rh]], apron: [tx + 3, ty + 3] });
}
const sights = [];
for (const sight of country.sights.filter(s => s.kind === "towers")) {
  const [cx, cy] = P(sight.at).map(Math.round);
  let spot = null;
  for (let r = 0; r < 12 && !spot; r++) for (let a = 0; a < 12 && !spot; a++) {
    const x = Math.round(cx - 3 + Math.cos(a / 2) * r), y = Math.round(cy - 2 + Math.sin(a / 2) * r);
    let ok = true;
    for (let dy = -1; dy < 5 && ok; dy++) for (let dx = -1; dx < 9 && ok; dx++) if (!inside(x + dx, y + dy) || inArea(x + dx, y + dy) || terrain[at(x + dx, y + dy)] !== "grass" || reserved[at(x + dx, y + dy)]) ok = false;
    if (ok) spot = [x, y];
  }
  if (!spot) continue;
  const [x, y] = spot;
  for (const dx of [0, 3, 6]) {
    stamp("Above", x + dx, y, K.coolingTower, 2, 2, C); stamp("Detail", x + dx, y + 2, [0, 101], 2, 1, C);
    objects.push({ id: nextId++, name: "Cooling tower", point: true, x: (x + dx + 1) * 16, y: y * 16 + 4, width: 0, height: 0, rotation: 0, visible: true, properties: [prop("smoke", true)] });
  }
  for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 8; dx++) terrain[at(x + dx, y + dy)] = "built";
  reserve(x - 1, y - 1, 10, 6);
  sights.push({ name: sight.name, at: [x + 4, y + 3] });
}

// Country stops: little places to pause between cities, each on its real patch of country.
const stops = [
  { real: [-1.95, 53.58], name: "Moorland bothy", kind: "camp" },
  { real: [-2.2, 52.2], name: "Orchard hamlet", kind: "hamlet" },
  { real: [-2.45, 51.95], name: "Riverside farm", kind: "farm" },
  { real: [-1.05, 52.3], name: "Harvest yard", kind: "farm" },
  { real: [-1.6, 51.58], name: "Lane-end cottages", kind: "hamlet" },
  { real: [-1.07, 53.22], name: "Woodland picnic", kind: "camp" },
  { real: [-0.55, 52.62], name: "Orchard farm", kind: "farm" },
  { real: [-0.75, 51.72], name: "Wayfarer campsite", kind: "camp" },
  { real: [-0.35, 52.05], name: "Market hamlet", kind: "hamlet" },
];
for (const stop of stops) {
  stop.at = findSpot(P(stop.real), 18, 12, 0, 140);
  if (!stop.at) { console.warn(`no room for ${stop.name}`); continue; }
  reserve(stop.at[0] - 1, stop.at[1] - 1, 20, 14);
}

// Towns and cities between the districts: a main street with a back street behind it, joined at
// both ends, each lined on its north side with front-facing houses in the local building stone, and
// shops and a pub in the middle of the main street. Houses are the stamps the city districts use.
const skip = /^(Derby|Nottingham|Leeds|Cardiff|Reading|London|City of London|City of Westminster|Oxford)$/;
const regionStyle = (lon, lat) => lon < -2.6 ? ["cream", "pink", "blue", "stone"]
  : lat > 53.2 ? ["darkstone", "redbrick", "darkstone"]
  : lon > -2.3 && lon < -1.55 && lat < 52.15 && lat > 51.55 ? ["stone"]
  : lat > 52.3 ? ["redbrick", "bluebrick", "redbrick-clay"] : ["redbrick-clay", "yellowbrick", "cream"];
const stampsOf = (kind, style) => houses.filter(h => h.kind === kind && (!style || h.style === style));
let lit = 0, smoking = 0;
const putBuilding = (s, x, y) => {
  for (let dy = 0; dy < s.h; dy++) for (let dx = 0; dx < s.w; dx++) terrain[at(x + dx, y + dy)] = "built";
  stamp("Above", x, y, [s.col, s.row], s.w, 1, C); stamp("Detail", x, y + 1, [s.col, s.row + 1], s.w, s.h - 1, C);
  if (lit < 160 && hash(x, y, 21) % 3 === 0) {
    const [px, py] = s.lights[0];
    objects.push({ id: nextId++, name: "Window", point: true, x: x * 16 + px, y: y * 16 + py, width: 0, height: 0, rotation: 0, visible: true, properties: [prop("light", 12), prop("color", "#ffb86c")] });
    lit++;
  }
  if (smoking < 30 && s.smoke.length && hash(x, y, 22) % 7 === 0) {
    const [px, py] = s.smoke[0];
    objects.push({ id: nextId++, name: "Chimney", point: true, x: x * 16 + px + 1, y: y * 16 + py + 2, width: 0, height: 0, rotation: 0, visible: true, properties: [prop("smoke", true)] });
    smoking++;
  }
};
/** A row of buildings whose fronts stand on row `front`, from x0 to x1 inclusive. */
const terraceRow = (x0, x1, front, styles, seed, high = false) => {
  const style = styles[seed % styles.length];
  const pool = stampsOf("house", style), narrow = stampsOf("narrow", style);
  const can = (x, w, h) => { for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) { const xx = x + dx, yy = front - h + 1 + dy; if (!inside(xx, yy) || inArea(xx, yy) || terrain[at(xx, yy)] !== "grass") return false; } return true; };
  let n = 0;
  for (let x = x0; x <= x1;) {
    const rest = x1 - x + 1;
    const options = [];
    if (high && Math.abs(x - (x0 + x1) / 2) < 6) options.push(n % 3 === 1 ? stampsOf("pub")[seed % 2] : stampsOf("shop")[(seed + n) % stampsOf("shop").length]);
    options.push(pool[n % pool.length], ...narrow);
    const s = options.find(o => o && o.w <= rest && (rest - o.w === 0 || rest - o.w >= 2) && can(x, o.w, o.h)) ?? options.find(o => o && o.w <= rest && can(x, o.w, o.h));
    if (s) { putBuilding(s, x, front - s.h + 1); x += s.w; n++; } else x++;
  }
};
const towns = [];
const candidates = osm.places.filter(p => !skip.test(p.n)).map(p => ({ ...p, size: p.k === "city" || p.pop > 180000 ? 4 : p.pop > 60000 ? 3 : 2 }))
  .sort((a, b) => b.size - a.size || b.pop - a.pop);
for (const town of candidates) {
  if (towns.length >= 40) break;
  let [cx, cy] = P(town.p);
  cx = Math.floor(cx); cy = Math.floor(cy);
  const rx = town.size * 3 + 2, top = cy - 5, bottom = cy + 7;
  if (cx - rx < 3 || top < 3 || cx + rx > W - 4 || bottom > H - 4) continue;
  if (towns.some(t => Math.abs(t.c[0] - cx) < t.rx + rx + 4 && Math.abs(t.c[1] - cy) < 16)) continue;
  let blocked = 0;
  for (let y = top - 1; y <= bottom + 1; y++) for (let x = cx - rx - 1; x <= cx + rx + 1; x++)
    if (!inside(x, y) || inArea(x, y) || reserved[at(x, y)] || nearArea(x, y, 2) || terrain[at(x, y)] !== "grass") blocked++;
  if (blocked) continue;
  const styles = regionStyle(...town.p);
  const streets = [];
  // Main street (two tiles) and back street (one), joined by lanes at either end.
  for (let x = cx - rx; x <= cx + rx; x++) {
    for (const y of [cy, cy + 1, cy + 6]) { terrain[at(x, y)] = "road"; streets.push([x, y]); }
  }
  for (const x of [cx - rx, cx + rx]) for (let y = cy + 2; y < cy + 6; y++) terrain[at(x, y)] = "road";
  terraceRow(cx - rx + 1, cx + rx - 1, cy - 1, styles, towns.length, town.size >= 3);
  terraceRow(cx - rx + 1, cx + rx - 1, cy + 5, styles, towns.length + 1);
  towns.push({ name: town.n, c: [cx, cy], rx, ry: 7, size: town.size, streets });
  reserve(cx - rx - 1, top - 1, rx * 2 + 3, bottom - top + 3);
}
// Suburbs: around each city district, streets of semi-detached houses with front gardens thin out into
// the fields. Streets every six rows and every twelve columns, counted from the district so they meet
// its edge; a pair of houses and a single one stand in each block, facing the street to the south.
for (const id of ["derby", "nottingham", "leeds", "cardiff", "reading", "london", "oxford"]) {
  const [ox, oy] = regions[id].at, [lon, lat] = centres[id];
  const styles = regionStyle(lon, lat);
  const band = 9;
  const dist = (x, y) => Math.max(ox - x, x - (ox + AW - 1), oy - y, y - (oy + AH - 1));
  const free = (x, y) => inside(x, y) && !inArea(x, y) && !reserved[at(x, y)] && terrain[at(x, y)] === "grass";
  for (let y = oy - band; y < oy + AH + band; y++) for (let x = ox - band; x < ox + AW + band; x++) {
    const d = dist(x, y);
    if (d < 1 || d > band || !free(x, y)) continue;
    const row = (((y - oy) % 6) + 6) % 6, col = (((x - ox) % 12) + 12) % 12;
    if ((row === 0 || col === 0) && d <= band - 2) terrain[at(x, y)] = "road";
  }
  for (let y = oy - band; y < oy + AH + band; y++) for (let x = ox - band; x < ox + AW + band; x++) {
    const row = (((y - oy) % 6) + 6) % 6, col = (((x - ox) % 12) + 12) % 12;
    if (row !== 1 || ![1, 4, 8].includes(col)) continue; // top-left of each house plot
    const d = Math.max(dist(x, y), dist(x + 2, y + 4));
    if (d < 2 || d > band - 1 || hash(x, y, 77) % 100 > 100 - d * 9) continue;
    // The house on rows 1–4 (its front on row 4), a front garden on row 5, the street on the next row 0.
    if (!inside(x + 1, y + 5) || terrain[at(x + 1, y + 5)] !== "road") continue;
    const style = styles[hash(Math.floor((x - ox) / 12), Math.floor((y - oy) / 6), 3) % styles.length];
    const s = stampsOf("house", style)[col === 4 ? 1 : 0];
    if (![0, 1, 2, 3].every(dy => [0, 1, 2].every(dx => free(x + dx, y + dy)))) continue;
    putBuilding(s, x, y);
    for (let dx = 0; dx < 3; dx++) if (free(x + dx, y + 4)) terrain[at(x + dx, y + 4)] = "garden";
  }
}
// Join each town's main street to the nearest road.
for (const town of towns.filter(t => !t.suburb)) {
  const [cx, cy] = town.c.map(Math.floor);
  // From the end of the main street nearer the road network.
  const target = nearestTerrain([cx, cy], ["road", "bridge"], 70, (x, y) => !(Math.abs(x - cx) <= town.rx + 1 && y >= cy - 6 && y <= cy + 8) && !nearArea(x, y, 1));
  if (target) link([target[0] < cx ? cx - town.rx - 1 : cx + town.rx + 1, cy], target);
}
// And each country stop to the nearest road.
for (const stop of stops.filter(s => s.at)) {
  const [sx, sy] = stop.at;
  const target = nearestTerrain([sx + 8, sy + 12], ["road", "bridge"], 60, (x, y) => !(x >= sx && x < sx + 18 && y >= sy && y < sy + 12) && !nearArea(x, y, 1));
  if (target) link([sx + 8, sy + 11], target);
}

// Every road joins up: a stretch of road cut off from the rest (by an estuary, or by pruning) is linked to
// the nearest road of the main network, with a bridge where it crosses water.
{
  const roadish = i => ["road", "bridge", "crossing"].includes(terrain[i]) || inArea(i % W, Math.floor(i / W));
  const label = () => {
    const comp = new Int32Array(W * H).fill(-1), sizes = [];
    for (let i = 0; i < W * H; i++) {
      if (comp[i] >= 0 || !roadish(i)) continue;
      const id = sizes.length, stack = [i]; comp[i] = id; let n = 0;
      while (stack.length) {
        const j = stack.pop(), x = j % W, y = Math.floor(j / W); n++;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = (y + dy) * W + x + dx;
          if (inside(x + dx, y + dy) && comp[k] < 0 && roadish(k)) { comp[k] = id; stack.push(k); }
        }
      }
      sizes.push(n);
    }
    return { comp, sizes };
  };
  for (let round = 0; round < 40; round++) {
    const { comp, sizes } = label();
    const main = sizes.indexOf(Math.max(...sizes));
    const lone = sizes.findIndex((n, id) => id !== main && n >= 4);
    if (lone < 0) break;
    const mine = [], theirs = [];
    for (let i = 0; i < W * H; i++) if (!inArea(i % W, Math.floor(i / W))) { if (comp[i] === lone) mine.push(i); else if (comp[i] === main) theirs.push(i); }
    let best = null, d = Infinity;
    for (let a = 0; a < mine.length; a += 2) for (let b = 0; b < theirs.length; b += 2) {
      const dd = Math.abs(mine[a] % W - theirs[b] % W) + Math.abs(Math.floor(mine[a] / W) - Math.floor(theirs[b] / W));
      if (dd < d) { d = dd; best = [mine[a], theirs[b]]; }
    }
    if (!best) break;
    link([best[0] % W, Math.floor(best[0] / W)], [best[1] % W, Math.floor(best[1] / W)]);
  }
}

// Ground: grass and moorland, water as blob tiles, lanes over the grass.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (inArea(x, y)) continue;
  const i = at(x, y), kind = terrain[i], n = hash(x, y, 1) % 100;
  if (kind === "water") layers.Ground[i] = V.water + blobIndex((dx, dy) => !inside(x + dx, y + dy) || ["water", "bridge", "railbridge"].includes(terrain[at(x + dx, y + dy)]) || inArea(x + dx, y + dy) && terrain[at(x + dx, y + dy)] === "water");
  else if (kind === "rail" || kind === "railbridge" || kind === "airport") { /* painted already */ }
  else if (kind === "bridge") { layers.Ground[i] = C + K.pave; one("Detail", x, y, C + K.deck); }
  else if (kind === "garden") layers.Ground[i] = n < 14 ? V.flowers(n) : V.grass(n);
  else {
    const moor = biome(x, y) === "moor" || biome(x, y) === "hills";
    layers.Ground[i] = moor && patch(x, y) > 0.58 ? C + K.heather + ((x * 7 + y * 3) % 2) : n < 6 ? V.flowers(n) : V.grass(n);
  }
  if (kind === "road" || kind === "crossing") {
    const roadish = (dx, dy) => !inside(x + dx, y + dy) || ["road", "bridge", "crossing"].includes(terrain[at(x + dx, y + dy)]) || inArea(x + dx, y + dy) && !layers.Detail[at(x + dx, y + dy)];
    one("Detail", x, y, C + K.lane(blobIndex(roadish)));
  }
}
// Fields, hedgerows, woods and orchards in the open country.
const open = (x, y) => inside(x, y) && !inArea(x, y) && !reserved[at(x, y)] && terrain[at(x, y)] === "grass" && !layers.Detail[at(x, y)] && !layers.Above[at(x, y)];
const nearLane = (x, y, d) => { for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
  const xx = x + dx, yy = y + dy; if (inside(xx, yy) && ["road", "bridge", "water", "rail", "crossing", "built", "airport"].includes(terrain[at(xx, yy)])) return true; } return false; };
const tree = (x, y, kind = 0) => {
  if (![0, 1, 2].every(d => open(x, y + d) && open(x + 1, y + d))) return false;
  stamp("Above", x, y, [kind, 8], 2, 2); stamp("Detail", x, y + 2, [kind, 10], 2, 1);
  return true;
};
const sheep = [];
const fence = new Map(); // tile → "hedge" | "wall"
for (let fy = 0, FH; fy < H; fy += FH) { FH = 7 + (hash(fy, 0, 8) % 5);
  for (let fx = -(hash(fy, 1, 9) % 6), FW; fx < W; fx += FW) { FW = 9 + (hash(fx, fy, 10) % 8);
    const land = biome(fx + FW / 2, fy + FH / 2);
    const roll = hash(fx, fy, 3) % 8;
    const kind = land === "forest" ? "wood"
      : land === "moor" ? (roll < 5 ? "open" : "pasture")
      : land === "hills" ? (roll < 3 ? "wood" : roll < 6 ? "pasture" : "open")
      : land === "wolds" ? (roll === 0 ? "wood" : roll < 4 ? "crop" : roll < 7 ? "pasture" : "open")
      : roll < 2 ? "wood" : roll === 2 ? "orchard" : roll < 6 ? "crop" : roll === 6 ? "pasture" : "open";
    if (kind === "wood") {
      const dense = land === "forest";
      for (let y = fy; y < fy + FH - 2; y += 2) for (let x = fx; x < fx + FW - 1; x += 2) {
        const jx = x + (hash(x, y, 4) % 2), jy = y + (hash(x, y, 5) % 2);
        if (hash(x, y, 6) % (dense ? 4 : 2) === 0 && !nearLane(jx, jy, 1) && !nearArea(jx, jy, 1)) tree(jx, jy, hash(x, y, 7) % 9 === 0 ? 2 : 0);
      }
      continue;
    }
    if (kind === "orchard") {
      for (let y = fy + 1; y < fy + FH - 2; y += 3) for (let x = fx + 1 + ((y - fy) % 2) * 2; x < fx + FW - 1; x += 4)
        if (!nearLane(x, y, 1) && !nearArea(x, y, 1)) tree(x, y, 2);
      continue;
    }
    if (kind === "crop") {
      const crop = land === "wolds" ? [0, 2, 1][roll % 3] : [0, 1, 2, 3, 4, 0][hash(fx, fy, 12) % 6];
      for (let y = fy + 1; y < fy + FH - 1; y++) for (let x = fx + 1; x < fx + FW - 1; x++)
        if (open(x, y) && !nearLane(x, y, 0)) layers.Ground[at(x, y)] = C + K.crops(crop);
    }
    if (kind === "open") continue;
    const boundary = land === "moor" || land === "wolds" || land === "hills" ? "wall" : "hedge";
    for (let x = fx; x < fx + FW; x++) if (Math.abs(x - (fx + FW / 2)) >= 2 && open(x, fy) && !nearLane(x, fy, 0) && !nearArea(x, fy, 1)) fence.set(at(x, fy), boundary);
    for (let y = fy + 1; y < fy + FH; y++) if (Math.abs(y - (fy + FH / 2)) >= 2 && open(fx, y) && !nearLane(fx, y, 0) && !nearArea(fx, y, 1)) fence.set(at(fx, y), boundary);
    if (kind === "pasture" && sheep.length < 30 && hash(fx, fy, 11) % 3) {
      const [x, y] = [fx + 3, fy + 3];
      if ([0, 1, 2, 3].every(d => open(x + d, y)) && !nearArea(x, y, 2)) sheep.push([x, y]);
    }
  }
}
// Hedgerow oaks: every so often a mature tree stands in the hedge line.
for (const [i, boundary] of [...fence]) {
  if (boundary !== "hedge" || hash(i, 3, 41) % 11) continue;
  const x = i % W, y = Math.floor(i / W);
  if (!fence.has(at(x + 1, y)) || !open(x, y - 2) || !open(x + 1, y - 2) || !open(x, y - 1) || !open(x + 1, y - 1)) continue;
  fence.delete(i); fence.delete(at(x + 1, y));
  if (!tree(x, y - 2, 0)) { fence.set(i, boundary); fence.set(at(x + 1, y), boundary); }
}
// Hedges and walls join up with their neighbours.
// Drop hedge and wall stubs: a boundary shorter than four tiles reads as a stray bush.
for (const start of [...fence.keys()]) {
  if (!fence.has(start)) continue;
  const kind = fence.get(start), seen = [start], queue = [start];
  const mark = new Set(queue);
  while (queue.length) {
    const i = queue.pop(), x = i % W, y = Math.floor(i / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = at(x + dx, y + dy);
      if (inside(x + dx, y + dy) && !mark.has(j) && fence.get(j) === kind) { mark.add(j); queue.push(j); seen.push(j); }
    }
  }
  if (seen.length < 4) for (const i of seen) fence.delete(i);
}
for (const [i, boundary] of fence) {
  const x = i % W, y = Math.floor(i / W);
  const m = mask4((dx, dy) => fence.get(at(x + dx, y + dy)) === boundary);
  one("Detail", x, y, C + (boundary === "hedge" ? K.hedge(m) : K.stoneWall(m)));
}
// Pylons march from the power stations; wind turbines stand on the high moors.
for (const sight of sights) {
  const target = Object.values(regions).map(({ at: [x, y] }) => [x + AW / 2, y + AH / 2]).sort((a, b) => Math.hypot(a[0] - sight.at[0], a[1] - sight.at[1]) - Math.hypot(b[0] - sight.at[0], b[1] - sight.at[1]))[0];
  const steps = Math.floor(Math.hypot(target[0] - sight.at[0], target[1] - sight.at[1]) / 6);
  for (let s = 1; s < steps; s++) {
    const x = Math.round(lerp(sight.at[0], target[0], s / steps)), y = Math.round(lerp(sight.at[1], target[1], s / steps));
    if ([0, 1, 2].every(d => open(x, y + d)) && !nearArea(x, y, 2)) { stamp("Above", x, y, K.pylon, 1, 2, C); stamp("Detail", x, y + 2, [2, 101], 1, 1, C); }
  }
}
let turbines = 0;
for (let y = 4; y < H - 4 && turbines < 14; y += 7) for (let x = 4; x < W - 4 && turbines < 14; x += 9)
  if (biome(x, y) === "moor" && hash(x, y, 33) % 3 === 0 && [0, 1, 2].every(d => open(x, y + d)) && !nearArea(x, y, 3)) {
    stamp("Above", x, y, K.turbine, 1, 2, C); stamp("Detail", x, y + 2, [3, 101], 1, 1, C); turbines++;
  }

// Country stops: a yard, a cottage or tents, and residents.
const point = (name, x, y, properties) => objects.push({ id: nextId++, name, point: true, x: x * 16 + 8, y: y * 16 + 8, width: 0, height: 0, rotation: 0, visible: true, properties });
for (const stop of stops.filter(s => s.at)) {
  const [x, y] = stop.at;
  for (let yy = 0; yy < 10; yy++) for (let xx = 0; xx < 18; xx++) {
    layers.Ground[at(x + xx, y + yy)] = yy >= 8 ? C + K.cobble : V.grass(xx + yy);
    layers.Detail[at(x + xx, y + yy)] = 0; layers.Above[at(x + xx, y + yy)] = 0;
    terrain[at(x + xx, y + yy)] = yy >= 8 ? "path" : "grass";
  }
  if (stop.kind === "camp") {
    for (const dx of [2, 7, 13]) stamp("Detail", x + dx, y + 4, K.tent, 2, 2, C);
    stamp("Detail", x + 7, y + 7, K.picnic, 2, 1, C);
  } else {
    for (const dx of stop.kind === "hamlet" ? [1, 10] : [1]) {
      stamp("Detail", x + dx, y + 2, [8, 62], 4, 6, C);
      point("Warm cottage window", x + dx + 1, y + 6, [prop("light", 22), prop("color", "#ffbf79")]);
      // The chimney stack on these cottages stands at the right of the roof.
      objects.push({ id: nextId++, name: "Chimney", point: true, x: (x + dx) * 16 + 47, y: (y + 2) * 16 + 2, width: 0, height: 0, rotation: 0, visible: true, properties: [prop("smoke", true)] });
    }
    if (stop.kind === "farm") {
      stamp("Detail", x + 12, y + 5, K.hay, 2, 2, C);
      for (let xx = 10; xx < 16; xx++) for (let yy = 1; yy < 4; yy++) one("Detail", x + xx, y + yy, C + K.veg);
      stamp("Above", x + 7, y + 1, [0, 71], 2, 1, C); stamp("Detail", x + 7, y + 2, [0, 72], 2, 1, C);
    } else {
      // A market stall on the yard, in front of the cottages rather than floating behind them.
      stamp("Detail", x + 6, y + 6, V.stall, 3, 2);
    }
  }
  one("Detail", x + 1, y + 9, C + 1234);
  one("Detail", x + 16, y + 8, C + K.cycles);
  point(stop.name, x + 8, y + 11, [prop("label", true), prop("country-stop", stop.kind)]);
  for (const [j, dx] of [4, 12].entries()) {
    const kind = stop.kind === "farm" ? "gardener" : stop.kind === "camp" ? "architect" : j ? "kid" : "vendor";
    point(stop.kind === "farm" ? "Farmer" : stop.kind === "camp" ? "Trail walker" : "Neighbour", x + dx, y + 10, [prop("npc", kind), prop("speed", 8 + j * 3),
      prop("lines", stop.kind === "farm" ? "There is always something growing in the kitchen garden." : stop.kind === "camp" ? "A good place for a picnic before the next stretch of path." : "The little lanes are worth exploring too.")]);
    delete objects.at(-1).point; objects.at(-1).polyline = [{ x: 0, y: 0 }, { x: 32, y: 0 }];
  }
}
// Roadside benches and fingerposts.
let waysides = 0;
for (let y = 5; y < H - 5; y += 5) for (let x = 5; x < W - 5; x += 7) {
  if (waysides >= 70 || !open(x, y) || !open(x + 1, y) || !nearLane(x, y, 1) || nearArea(x, y, 2)) continue;
  if (terrain[at(x, y + 1)] !== "road") continue;
  if (waysides % 3 === 0) one("Detail", x, y, C + 1234); else stamp("Detail", x, y, V.bench, 2, 1);
  waysides++;
}
// Field trees: the odd lone oak or small copse on grass nothing else has claimed, including the margins
// around airports and stops, well clear of anything built, paved or walked.
{
  // Open country for three tiles round (no roads, buildings, water or stops), and nothing drawn right beside it.
  const clearOf = (x, y, d) => { for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
    const xx = x + dx, yy = y + dy, near = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
    if (!inside(xx, yy) || inArea(xx, yy) || terrain[at(xx, yy)] !== "grass") return false;
    if (near && (layers.Detail[at(xx, yy)] || layers.Above[at(xx, yy)] || fence.has(at(xx, yy)) || layers.Ground[at(xx, yy)] > 16)) return false; // not in a crop field
    if (sheep.some(([sx, sy]) => Math.abs(yy - sy) <= 1 && xx >= sx - 1 && xx <= sx + 4)) return false;
  } return true; };
  // Stamped directly: tree() keeps out of reserved margins, which are exactly the bare meadows to fill.
  const scatter = (x, y) => {
    if (!clearOf(x, y, 3) || !clearOf(x + 1, y + 2, 3)) return false;
    const kind = hash(x, y, 52) % 7 === 0 ? 2 : 0;
    stamp("Above", x, y, [kind, 8], 2, 2); stamp("Detail", x, y + 2, [kind, 10], 2, 1);
    return true;
  };
  for (let y = 3; y < H - 5; y += 3) for (let x = 3; x < W - 4; x += 3) {
    const roll = hash(x, y, 51) % 100;
    if (roll < 24 && scatter(x + (roll % 2), y)) {
      // Sometimes a copse: a couple more trees close by.
      if (roll < 5) { scatter(x + 3, y + 1); scatter(x + 1, y + 3); }
    }
  }
}
// A tree line round the edge of the world.
for (let x = 0; x < W - 1; x += 3) { tree(x, 0); tree(x, H - 3); }
for (let y = 3; y < H - 3; y += 4) { tree(0, y); tree(W - 2, y); }
sheep.forEach(([x, y], i) => objects.push({ id: nextId++, name: i % 3 ? "Sheep" : "Lamb", x: x * 16 + 8, y: y * 16 + 12, width: 0, height: 0, rotation: 0, visible: true,
  polyline: [{ x: 0, y: 0 }, { x: 32, y: 0 }], properties: [prop("npc", "sheep"), prop("speed", 4 + (i % 3)), prop("lines", i % 3 ? "Baa." : "Baa!")] }));

// Names on the land, each where you can stand beside it.
const named = [];
const label = (name, target, kinds = ["road", "bridge"], within = 24) => {
  const spot = nearestTerrain(target, kinds, within, (x, y) => !layers.Detail[at(x, y)] || layers.Detail[at(x, y)] === C + K.deck || layers.Detail[at(x, y)] >= C + K.lane(0));
  if (!spot || named.some(([x, y]) => Math.hypot(x - spot[0], y - spot[1]) < 7)) return false;
  named.push(spot);
  objects.push({ id: nextId++, name, point: true, x: spot[0] * 16 + 8, y: spot[1] * 16 + 8, width: 0, height: 0, rotation: 0, visible: true, properties: [prop("label", true)] });
  return true;
};
const bridge = nearestTerrain(P([-2.70, 51.575]), ["bridge"], 20);
if (bridge) label("Severn crossing", bridge, ["bridge"], 2);
for (const town of towns.filter(t => !t.suburb).sort((a, b) => b.size - a.size)) label(town.name, town.c, ["road"], town.rx + 1);
for (const airport of airports) label(airport.name, airport.apron, ["airport"], 4);
for (const sight of sights) label(sight.name, sight.at, ["grass"], 4);
const byName = new Map();
for (const r of riverPieces) if (r.name && (!byName.has(r.name) || length(r.line) > length(byName.get(r.name)))) byName.set(r.name, r.line);
for (const [name, line] of byName) { const mid = line[Math.floor(line.length / 2)]; label(name, mid, ["bridge"], 14) || label(name, mid, ["grass"], 3); }
for (const forest of forests) label(forest.name, forest.c, ["road", "grass"], 10);
const roadNames = new Map();
for (const r of roadPieces.filter(r => r.motorway)) if (!roadNames.has(r.ref) || length(r.line) > length(roadNames.get(r.ref))) roadNames.set(r.ref, r.line);
for (const [ref, line] of roadNames) if (length(line) > 12) label(ref, line[Math.floor(line.length / 2)], ["road"], 3);
label("The Pennines", P([-2.0, 53.62]), ["road", "grass"], 10);
label("Cotswold Hills", P([-2.05, 51.78]), ["road", "grass"], 10);

// Traffic on the motorways and main lines, and aircraft between the airports.
const vehicle = (name, line, properties) => {
  const pts = line.map(([x, y]) => [Math.round(x * 160) / 10, Math.round(y * 160) / 10]);
  objects.push({ id: nextId++, name, x: pts[0][0], y: pts[0][1], width: 0, height: 0, rotation: 0, visible: true, properties,
    polyline: pts.map(([x, y]) => ({ x: Math.round((x - pts[0][0]) * 10) / 10, y: Math.round((y - pts[0][1]) * 10) / 10 })) });
};
const thin = line => line.filter((_, i) => i % 4 === 0 || i === line.length - 1);
let traffic = 0;
for (const r of [...roadPieces].sort((a, b) => b.motorway - a.motorway || length(b.line) - length(a.line))) {
  if (traffic >= 26 || length(r.line) < 10) continue;
  const models = ["car", "van", "lorry", "car", "coach"];
  for (const side of [1, -1]) {
    vehicle(`${r.ref} traffic`, r.line, [prop("lane", 8), prop("vehicle", models[(traffic + (side > 0 ? 0 : 2)) % models.length]), prop("speed", r.motorway ? 52 : 40),
      prop("start", ((hash(traffic, 3, 4) % 50) / 100 + (side < 0 ? 0.5 : 0)) % 1)]);
    traffic++;
  }
}
for (const r of [...railPieces].sort((a, b) => length(b.line) - length(a.line)).slice(0, 7))
  vehicle("Train", r.line, [prop("vehicle", "train"), prop("speed", 60), prop("start", (hash(r.line.length, 1, 1) % 100) / 100)]);
const flights = [["Heathrow", "Leeds Bradford Airport"], ["East Midlands Airport", "Cardiff Airport"], ["Birmingham Airport", "Heathrow"], ["Leeds Bradford Airport", "Cardiff Airport"]];
for (const [a, b] of flights) {
  const from = airports.find(x => x.name === a), to = airports.find(x => x.name === b);
  if (!from || !to) continue;
  const [fa, fb] = from.runway, [ta, tb] = to.runway;
  vehicle("Aeroplane", [fa, fb, [lerp(fb[0], ta[0], 0.5), lerp(fb[1], ta[1], 0.5) - 6], ta, tb], [prop("vehicle", "plane"), prop("speed", 90), prop("start", (hash(fa[0], fa[1], 2) % 100) / 100)]);
}

// Souvenirs: one per place, on the nearest ground you can walk to from the Cotswolds.
const world0 = probeWorld();
const spawn = world0.spawn.map(v => Math.floor(v / 16));
const seen = new Uint8Array(W * H);
{
  const standTile = (x, y) => canStand(world0, x * 16 + 8, y * 16 + 10);
  const queue = [at(...spawn)]; seen[queue[0]] = 1;
  while (queue.length) {
    const i = queue.pop(), x = i % W, y = Math.floor(i / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = at(x + dx, y + dy);
      if (inside(x + dx, y + dy) && !seen[n] && standTile(x + dx, y + dy)) { seen[n] = 1; queue.push(n); }
    }
  }
}
for (const souvenir of souvenirs) {
  const [ox, oy] = regions[souvenir.id].at, [tx, ty] = souvenir.at;
  const candidates = [];
  for (let y = oy; y < oy + AH; y++) for (let x = ox; x < ox + AW; x++) {
    if (!seen[at(x, y)] || !canStand(world0, x * 16 + 2, y * 16 + 10) || !canStand(world0, x * 16 + 14, y * 16 + 10)) continue;
    candidates.push([Math.hypot(x - ox - tx, y - oy - ty), x, y]);
  }
  candidates.sort((a, b) => a[0] - b[0]);
  // The game walks on a finer grid than tiles: keep the first spot its own route-finder ends on.
  const best = candidates.find(([, x, y]) => {
    const route = findPath(world0, world0.spawn, [x * 16 + 8, y * 16 + 10]);
    return route && Math.hypot(route.at(-1)[0] - (x * 16 + 8), route.at(-1)[1] - (y * 16 + 10)) < 6;
  });
  if (!best) throw Error(`no open ground for the ${souvenir.name}`);
  objects.push({ id: nextId++, name: souvenir.name, point: true, x: best[1] * 16 + 8, y: best[2] * 16 + 10, width: 0, height: 0, rotation: 0, visible: true, properties: [prop("souvenir", souvenir.id)] });
}
const world = { ...template, width: W, height: H, nextobjectid: nextId, properties: [prop("city", "Britain")],
  layers: [...Object.entries(layers).map(([name, data], i) => ({ id: i + 1, name, type: "tilelayer", x: 0, y: 0, width: W, height: H, opacity: 1, visible: true, data })),
    { id: 4, name: "Objects", type: "objectgroup", draworder: "topdown", x: 0, y: 0, opacity: 1, visible: true, objects }] };
writeFileSync("public/village/world.tmj", JSON.stringify(world) + "\n");
writeFileSync("src/village/landmarks.json", JSON.stringify(places, null, 1) + "\n");
console.log(`world: ${W}×${H} tiles, ${objects.length} objects, ${towns.length} towns, ${airports.length} airports, ${sheep.length} flocks, ${traffic} road vehicles`);
