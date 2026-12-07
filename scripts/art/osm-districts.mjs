// Builds the seven city districts (public/village/cities/*.tmj) from real OpenStreetMap data saved by
// scripts/art/osm/fetch.mjs, laid out the way a town reads in a pixel game. The real streets are the
// skeleton: each one is simplified and squared onto the tile grid as a two-lane road with a pavement on
// both sides, so every street is continuous and every junction is a clean crossroads or tee. The river,
// parks and squares sit where they really are. The blocks between the streets are then built up as
// plots: terraces of front-facing houses along each street, shops on the main roads, mills, offices and
// civic halls where OSM has big or public buildings, back gardens behind, and back lanes through the
// deepest blocks. The painted landmark stands on its real spot. Run with `npm run art:cities`.
// Map data © OpenStreetMap contributors (ODbL).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { districts, toTile, W, H } from "./osm/places.mjs";
import { C, blobIndex, mask4, village as V, city as K, houses, prop, cityTileset, hash } from "./osm/tiles.mjs";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const places = read("src/village/landmarks.json");
const villageMap = read("public/village/village.tmj");

// What each city is built of: the house styles of its terraces (by weight), and its shops, big
// buildings and public buildings. Styles name stamps in scripts/art/osm/houses.json.
const character = {
  derby: { house: { redbrick: 5, "redbrick-clay": 2, bluebrick: 2, cream: 1 }, town: ["townhouse-redbrick"], big: ["mill-redbrick", "office-glass"], civic: ["civic-stone"] },
  nottingham: { house: { redbrick: 5, bluebrick: 3, "redbrick-clay": 1, cream: 1 }, town: ["townhouse-redbrick"], big: ["mill-redbrick", "office-glass"], civic: ["civic-stone"] },
  leeds: { house: { redbrick: 4, darkstone: 3, bluebrick: 1 }, town: ["townhouse-redbrick"], big: ["mill-darkstone", "mill-redbrick", "office-glass"], civic: ["civic-darkstone"] },
  cardiff: { house: { pink: 2, blue: 2, mint: 2, lemon: 2, cream: 2, stone: 1 }, town: ["townhouse-stucco"], big: ["office-glass", "office-stone"], civic: ["civic-stone"] },
  reading: { house: { redbrick: 4, bluebrick: 3, "redbrick-clay": 2, cream: 1 }, town: ["townhouse-redbrick"], big: ["office-glass", "mill-redbrick"], civic: ["civic-stone"] },
  london: { house: { yellowbrick: 4, stucco: 3, redbrick: 1 }, town: ["townhouse-stucco", "townhouse-yellowbrick"], big: ["office-glass", "office-stone"], civic: ["civic-stone"] },
  oxford: { house: { stone: 5, yellowbrick: 1, redbrick: 1 }, town: ["townhouse-stone"], big: ["office-stone"], civic: ["college-stone", "civic-stone"] },
};
const locals = {
  derby: ["The market streets lead down to the river.", "The cathedral rises above the brick rooftops.", "The old silk mills still line the Derwent."],
  nottingham: ["The square is a good place to pause between the little lanes.", "Look for the tall windows in the lace warehouses.", "The trams run right through the middle of town."],
  leeds: ["There is always another book to read in the university quarter.", "The old red-brick warehouses line the canal.", "Narrowboats tie up all along the wharf."],
  cardiff: ["Bute Park runs right along the river from the castle.", "The castle, the city and a quiet patch of green.", "Every terrace in Pontcanna is painted a different colour."],
  reading: ["The abbey ruins sit right beside the Kennet.", "Home in Reading, work in London: two parts of the same chapter.", "The trains to London leave from just up the road."],
  london: ["The Thames opens up the view between the city blocks.", "A busy working chapter, with Reading waiting at the other end of the journey.", "Mind the gap — the Tube is just around the corner."],
  oxford: ["There are quiet college lanes just beyond the square.", "Oxford for work, the Cotswolds for home.", "Everyone cycles here — mind the bikes."],
};
const cityCars = { london: ["cab", "cab", "red", "bus"], oxford: ["blue", "bus", "red"], default: ["red", "blue", "cab", "bus"] };
const stampById = new Map(houses.map(h => [h.id, h]));
const stampsOf = (kind, style) => houses.filter(h => h.kind === kind && (!style || h.style === style));

// ---------------------------------------------------------------- geometry
function inside(rings, x, y) {
  let c = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
/** Tiles whose 3×3 sub-samples are at least `cover` inside the polygon. */
function fillTiles(rings, cover = 0.45) {
  const xs = rings.flat().map(p => p[0]), ys = rings.flat().map(p => p[1]);
  const out = [];
  for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.floor(Math.max(...ys))); y++)
    for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(W - 1, Math.floor(Math.max(...xs))); x++) {
      let n = 0;
      for (const sy of [0.2, 0.5, 0.8]) for (const sx of [0.2, 0.5, 0.8]) if (inside(rings, x + sx, y + sy)) n++;
      if (n / 9 >= cover) out.push([x, y]);
    }
  return out;
}
/** Tiles within `width/2` of a polyline. */
function strokeTiles(line, width) {
  const out = new Set();
  const r = width / 2;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 4));
    for (let k = 0; k <= steps; k++) {
      const cx = ax + ((bx - ax) * k) / steps, cy = ay + ((by - ay) * k) / steps;
      for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r); x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) out.add(y * W + x);
      }
    }
  }
  return out;
}
const lineLength = line => line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
/** Douglas–Peucker. */
function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  let worst = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / len;
    if (d > worst) { worst = d; at = i; }
  }
  if (worst <= eps) return [a, b];
  return [...simplify(pts.slice(0, at + 1), eps).slice(0, -1), ...simplify(pts.slice(at), eps)];
}
/** Snap values on one axis into clusters `tol` apart, so nearly-aligned streets line up exactly. */
function clusterAxis(values, tol) {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  const map = new Map();
  let group = [];
  const flush = () => {
    if (!group.length) return;
    const m = Math.round(group.reduce((s, v) => s + v, 0) / group.length);
    for (const v of group) map.set(v, m);
    group = [];
  };
  for (const v of sorted) {
    if (group.length && (v - group.at(-1) > tol || v - group[0] > tol * 1.6)) flush();
    group.push(v);
  }
  flush();
  return map;
}
/** Points of an axis-aligned polyline every half tile, clipped to the longest stretch inside the map. */
function clipOrtho(line, margin = 1) {
  const pts = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) * 2));
    for (let k = 0; k < n; k++) pts.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  if (line.length) pts.push(line.at(-1));
  const pieces = []; let piece = [];
  for (const p of pts) {
    if (p[0] >= -margin && p[1] >= -margin && p[0] <= W + margin && p[1] <= H + margin) piece.push(p);
    else if (piece.length) { pieces.push(piece); piece = []; }
  }
  if (piece.length) pieces.push(piece);
  const best = pieces.sort((a, b) => lineLength(b) - lineLength(a))[0] ?? [];
  // Keep only the corners.
  return best.filter((p, i) => i === 0 || i === best.length - 1 ||
    (best[i - 1][0] - p[0]) * (best[i + 1][1] - p[1]) !== (best[i - 1][1] - p[1]) * (best[i + 1][0] - p[0]));
}

mkdirSync("public/village/cities", { recursive: true });
for (const d of districts) {
  const data = read(`scripts/art/osm/data/${d.id}.json`);
  const T = p => toTile(d, p);
  const at = (x, y) => y * W + x;
  const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const features = data.features.map(f => ({ ...f, rings: f.r?.map(r => r.map(T)), line: f.l?.map(T) }));
  const ch = character[d.id];

  // ---------------------------------------------------------------- land use
  // kind: land (to be built on), water, green, wood, parking, plaza, plot (the landmark), road, pave,
  // bridge, rail, lane (cobbled back lane), path (park path), garden, building.
  const kind = Array(W * H).fill("land");
  const named = [];
  const set = (tiles, k) => { for (const [x, y] of tiles) kind[at(x, y)] = k; };
  const nb4 = i => { const x = i % W, y = Math.floor(i / W); return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => ok(x + dx, y + dy)).map(([dx, dy]) => at(x + dx, y + dy)); };
  const nb8 = i => { const x = i % W, y = Math.floor(i / W); const out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && ok(x + dx, y + dy)) out.push(at(x + dx, y + dy)); return out; };
  const groups = test => {
    const seen = new Uint8Array(W * H), out = [];
    for (let s = 0; s < W * H; s++) {
      if (seen[s] || !test(s)) continue;
      const g = [s]; seen[s] = 1;
      for (let q = 0; q < g.length; q++) for (const n of nb4(g[q])) if (!seen[n] && test(n)) { seen[n] = 1; g.push(n); }
      out.push(g);
    }
    return out;
  };
  /** Majority filter: round off ragged edges of an area so it reads as one shape. */
  const smooth = (k, passes = 2, from = ["land"]) => {
    for (let p = 0; p < passes; p++) {
      const next = kind.slice();
      for (let i = 0; i < W * H; i++) {
        const n = nb8(i).filter(j => kind[j] === k).length;
        if (kind[i] === k && n <= 2) next[i] = "land";
        else if (from.includes(kind[i]) && n >= 6) next[i] = k;
      }
      kind.splice(0, kind.length, ...next);
    }
  };

  // ---------------------------------------------------------------- what OSM says stands where
  const osmBuilt = new Uint8Array(W * H); // 1 house, 2 big, 3 civic
  for (const f of features.filter(f => f.k === "building" && f.rings)) {
    const v = f.s === "civic" ? 3 : f.s === "big" ? 2 : 1;
    for (const [x, y] of fillTiles(f.rings, 0.34)) osmBuilt[at(x, y)] = Math.max(osmBuilt[at(x, y)], v);
  }

  for (const f of features.filter(f => (f.k === "green" || f.k === "wood") && f.rings)) {
    // Real parks, playing fields and churchyards stay open; little lawns, quads and verges are built
    // over (at this scale they would leave the centre full of holes).
    const park = f.k === "wood" || ["park", "recreation_ground", "cemetery", "pitch", "playground", "village_green", "nature_reserve"].includes(f.s);
    // Buildings standing in the grounds (a castle's lodges, a civic centre's halls) stay buildings.
    const tiles = fillTiles(f.rings, 0.5).filter(([x, y]) => !osmBuilt[at(x, y)]);
    if (tiles.length < (park ? 10 : 40)) continue;
    set(tiles, f.k === "wood" ? "wood" : "green");
    if (f.n && tiles.length > 12) named.push({ name: f.n, kind: "park", tiles, weight: tiles.length });
  }
  for (const f of features.filter(f => f.k === "parking" && f.rings)) {
    const tiles = fillTiles(f.rings, 0.6);
    if (tiles.length >= 8) set(tiles, "parking");
  }
  for (const f of features.filter(f => f.k === "plaza" && f.rings)) {
    const tiles = fillTiles(f.rings, 0.45);
    if (tiles.length < 6) continue;
    set(tiles, "plaza");
    if (f.n && tiles.length > 6) named.push({ name: f.n, kind: "square", tiles, weight: tiles.length + 30 });
  }
  smooth("green"); smooth("wood"); smooth("parking"); smooth("plaza");
  for (const f of features.filter(f => f.k === "water" && f.rings)) {
    const tiles = fillTiles(f.rings, 0.5); set(tiles, "water");
    if (f.n && tiles.length > 8) named.push({ name: f.n, kind: "water", tiles, weight: tiles.length + 60 });
  }
  const boatLanes = [];
  for (const f of features.filter(f => f.k === "stream" && f.line)) {
    const width = f.s === "canal" ? 2.2 : 3.2;
    const line = simplify(f.line, 0.6);
    const tiles = [...strokeTiles(line, width)];
    const wet = tiles.filter(i => kind[i] === "water").length;
    if (wet < tiles.length * 0.4) for (const i of tiles) kind[i] = "water";
    if (f.n) named.push({ name: f.n, kind: "water", tiles: tiles.map(i => [i % W, Math.floor(i / W)]), weight: tiles.length + 60 });
    if (lineLength(line) > 20) boatLanes.push({ line, speed: f.s === "canal" ? 6 : 9 });
  }
  smooth("water", 2, ["land", "green", "wood"]);
  // Scraps of water read as puddles: anything under eight tiles goes back to the land round it.
  for (const g of groups(i => kind[i] === "water")) if (g.length < 8) for (const i of g) kind[i] = nb4(i).some(n => kind[n] === "green") ? "green" : "land";

  // ---------------------------------------------------------------- the landmark's square
  const [bx, by] = T(d.landmark);
  const lx = Math.max(1, Math.min(W - 11, Math.round(bx - 5))), ly = Math.max(0, Math.min(H - 13, Math.round(by - 9.75)));
  for (let y = ly - 1; y <= ly + 11; y++) for (let x = lx - 1; x <= lx + 10; x++) if (ok(x, y)) {
    if (kind[at(x, y)] === "water" && y >= ly + 9) continue;
    kind[at(x, y)] = y >= ly + 9 || x < lx || x > lx + 9 || y < ly ? "plaza" : "plot";
  }

  // ---------------------------------------------------------------- streets
  // Main roads and the longer side streets, simplified, then squared to the grid. A vertex at (x, y)
  // is the crossing of two tile edges: the road's two lanes are the tiles either side of it.
  const keep = f => f.k === "road" && f.line && (f.s === "major" || (f.s === "minor" && lineLength(f.line) >= 2));
  // OSM splits a street into many short ways: join pieces of the same street end to end first.
  const chains = [];
  for (const f of features.filter(keep)) chains.push({ name: f.n, major: f.s === "major", line: f.line.slice() });
  for (const f of features.filter(f => f.k === "foot" && f.s === "wide" && f.line)) chains.push({ name: f.n, ped: true, line: f.line.slice() });
  for (let merged = true; merged;) {
    merged = false;
    for (let a = 0; a < chains.length && !merged; a++) for (let b = 0; b < chains.length && !merged; b++) {
      const A = chains[a], B = chains[b];
      if (a === b || !A.name || A.name !== B.name || !!A.ped !== !!B.ped) continue;
      const same = (p, q) => p[0] === q[0] && p[1] === q[1];
      let line = null;
      if (same(A.line.at(-1), B.line[0])) line = [...A.line, ...B.line.slice(1)];
      else if (same(A.line.at(-1), B.line.at(-1))) line = [...A.line, ...B.line.slice(0, -1).reverse()];
      else if (same(A.line[0], B.line.at(-1))) line = [...B.line, ...A.line.slice(1)];
      else if (same(A.line[0], B.line[0])) line = [...B.line.slice().reverse(), ...A.line.slice(1)];
      if (!line) continue;
      chains[a] = { ...A, major: A.major || B.major, line }; chains.splice(b, 1); merged = true;
    }
  }
  // Most important first: main roads, then pedestrian streets, then side streets by length.
  const ways = chains.map(w => ({ ...w, line: simplify(w.line, 0.9), length: lineLength(w.line) }))
    .filter(w => w.length >= (w.major ? 3 : w.ped ? 4 : w.name ? 5 : 9))
    .sort((a, b) => (b.major - a.major) || (!!b.ped - !!a.ped) || (!!b.name - !!a.name) || b.length - a.length);
  const xs = clusterAxis(ways.flatMap(w => w.line.map(p => p[0])), 2.6);
  const ys = clusterAxis(ways.flatMap(w => w.line.map(p => p[1])), 2.6);
  const gridXs = [...new Set(xs.values())], gridYs = [...new Set(ys.values())];
  const nearest = (list, v, tol) => { let best = v; for (const g of list) if (Math.abs(g - v) <= tol && Math.abs(g - v) < Math.abs(best - v) + (best === v ? tol + 1 : 0)) best = g; return best; };
  const road = new Uint8Array(W * H); // 1 minor, 2 major, 3 pedestrian
  const roadAxis = new Int8Array(W * H); // +1 runs along x, -1 along y, 2 junction
  const onPlot = (x, y) => ok(x, y) && kind[at(x, y)] === "plot";
  const cellTiles = ([ax, ay], [bx2, by2]) => {
    const out = [];
    for (let y = Math.min(ay, by2) - 1; y <= Math.max(ay, by2); y++) for (let x = Math.min(ax, bx2) - 1; x <= Math.max(ax, bx2); x++) if (ok(x, y)) out.push([x, y]);
    return out;
  };
  const squared = [];
  for (const w of ways) {
    const pts = w.line.map(([x, y]) => [xs.get(x), ys.get(y)]).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
    if (pts.length < 2) continue;
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = out.at(-1), [px, py] = pts[i];
      if (ax !== px && ay !== py) {
        const dx = Math.abs(px - ax), dy = Math.abs(py - ay);
        if (dx >= 6 && dy >= 6) {
          // A long diagonal steps across in the middle (a dog-leg), keeping close to the real line.
          if (dx >= dy) { const mx = nearest(gridXs, Math.round((ax + px) / 2), 3); out.push([mx, ay], [mx, py]); }
          else { const my = nearest(gridYs, Math.round((ay + py) / 2), 3); out.push([ax, my], [px, my]); }
        } else {
          // A short one turns a single corner: whichever avoids the river and the landmark.
          const score = c => [...cellTiles([ax, ay], c), ...cellTiles(c, [px, py])].reduce((s, [x, y]) =>
            s + (onPlot(x, y) ? 100 : 0) + (kind[at(x, y)] === "water" ? 4 : 0) - (road[at(x, y)] ? 1 : 0), 0);
          const c1 = [px, ay], c2 = [ax, py];
          const s1 = score(c1), s2 = score(c2);
          out.push(s1 < s2 || (s1 === s2 && dx >= dy) ? c1 : c2);
        }
      }
      out.push([px, py]);
    }
    const line = out.filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
    if (lineLength(line) < 2) continue;
    const cls = w.ped ? 3 : w.major ? 2 : 1;
    // Streets need room between them for a row of houses and their gardens: a side street that would
    // run alongside one already laid, closer than eight tiles, is left out (it is usually a service
    // lane or the other half of a dual carriageway at this scale).
    let cells = 0, crowded = 0;
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, ay] = line[i], [px, py] = line[i + 1], alongX = ay === py;
      const n = Math.max(Math.abs(px - ax), Math.abs(py - ay));
      for (let s2 = 0; s2 <= n; s2++) {
        const cx = ax + Math.sign(px - ax) * s2, cy = ay + Math.sign(py - ay) * s2;
        if (!ok(cx, cy)) continue;
        cells++;
        for (let g = 3; g <= 7; g++) {
          const near = alongX ? [[cx, cy - 1 - g], [cx, cy + g]] : [[cx - 1 - g, cy], [cx + g, cy]];
          if (near.some(([x, y]) => ok(x, y) && road[at(x, y)] && road[at(x, y)] !== 3 && roadAxis[at(x, y)] === (alongX ? 1 : -1))) { crowded++; break; }
        }
      }
    }
    if (cls !== 2 && cells && crowded / cells > 0.35) continue;
    if (cls === 2 && cells && crowded / cells > 0.5) continue;
    for (let i = 0; i < line.length - 1; i++) for (const [x, y] of cellTiles(line[i], line[i + 1])) {
      const j = at(x, y);
      if (kind[j] === "plot") continue;
      const along = line[i][1] === line[i + 1][1] ? 1 : -1;
      roadAxis[j] = road[j] && roadAxis[j] !== along ? 2 : along;
      road[j] = Math.max(road[j] === 3 ? 0 : road[j], cls === 3 && road[j] ? road[j] : cls);
    }
    squared.push({ ...w, line, cls });
  }
  for (let i = 0; i < W * H; i++) if (road[i]) {
    if (road[i] === 3) { kind[i] = kind[i] === "water" ? "bridge" : "plaza"; continue; }
    kind[i] = kind[i] === "water" ? "roadbridge" : "road";
  }
  // Railways, squared the same way, one track wide; roads cross them on the level.
  const railLanes = [];
  const railDir = new Map();
  for (const f of features.filter(f => f.k === "rail" && f.line && lineLength(f.line) > 10)) {
    const line = simplify(f.line, 1.2).map(([x, y]) => [Math.round(x), Math.round(y)]);
    const out = [line[0]];
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = out.at(-1), [px, py] = line[i];
      if (ax !== px && ay !== py) out.push(Math.abs(px - ax) >= Math.abs(py - ay) ? [px, ay] : [ax, py]);
      out.push([px, py]);
    }
    for (let i = 0; i < out.length - 1; i++) {
      const [ax, ay] = out[i], [px, py] = out[i + 1];
      for (let y = Math.min(ay, py); y <= Math.max(ay, py); y++) for (let x = Math.min(ax, px); x <= Math.max(ax, px); x++) {
        if (!ok(x, y)) continue;
        const j = at(x, y);
        if (["road", "roadbridge", "plot", "plaza", "bridge"].includes(kind[j])) continue;
        kind[j] = kind[j] === "water" ? "railbridge" : "rail"; railDir.set(j, ay === py);
      }
    }
    const clipped = clipOrtho(out.map(([x, y]) => [x + 0.5, y + 0.5]), 2);
    if (lineLength(clipped) > 16) railLanes.push({ kind: f.s === "tram" ? "tram" : "train", line: clipped });
  }
  // A pavement along both sides of every road; over water it is the bridge's footway.
  for (let i = 0; i < W * H; i++) if (kind[i] === "road" || kind[i] === "roadbridge") for (const n of nb8(i)) {
    if (["land", "green", "wood", "parking"].includes(kind[n])) kind[n] = "pave";
    else if (kind[n] === "water") kind[n] = "bridge";
  }
  // Carve a lane from the landmark's apron to the street if the square is closed in.
  const spawn = [lx + 5, Math.min(H - 2, ly + 11)];
  const passable = i => !["building", "water", "plot", "rail"].includes(kind[i]);
  const flood = (start, can = passable) => {
    const seen = new Uint8Array(W * H); const queue = [start]; seen[start] = 1;
    while (queue.length) { const i = queue.pop(); for (const n of nb4(i)) if (!seen[n] && can(n)) { seen[n] = 1; queue.push(n); } }
    return seen;
  };
  const isStreet = i => ["road", "pave", "roadbridge"].includes(kind[i]);
  {
    const open = i => ["plaza", "pave", "road", "roadbridge", "bridge", "path"].includes(kind[i]);
    const seen = flood(at(...spawn), open);
    if (![...Array(W * H).keys()].some(i => seen[i] && isStreet(i))) {
      const target = [...Array(W * H).keys()].filter(isStreet).map(i => [i % W, Math.floor(i / W)])
        .sort((a, b) => Math.hypot(a[0] - spawn[0], a[1] - spawn[1]) - Math.hypot(b[0] - spawn[0], b[1] - spawn[1]))[0];
      if (target) {
        let [x, y] = spawn;
        while (x !== target[0] || y !== target[1]) {
          if (y !== target[1]) y += Math.sign(target[1] - y); else x += Math.sign(target[0] - x);
          for (const dx of [0, 1]) if (ok(x + dx, y) && !open(at(x + dx, y)) && kind[at(x + dx, y)] !== "plot") kind[at(x + dx, y)] = kind[at(x + dx, y)] === "water" ? "bridge" : "plaza";
        }
      }
    }
  }

  // ---------------------------------------------------------------- plots
  const buildings = []; // { stamp, x, y } with (x, y) the top-left tile
  const owner = new Int32Array(W * H).fill(-1);
  const open = i => ["pave", "plaza", "road", "roadbridge", "bridge", "lane", "path", "green", "parking"].includes(kind[i]);
  const pickWeighted = (weights, seed) => {
    const entries = Object.entries(weights), total = entries.reduce((s, [, w]) => s + w, 0);
    let roll = seed % total;
    return entries.find(([, w]) => (roll -= w) < 0)[0];
  };
  const blocks = groups(i => kind[i] === "land");
  blocks.forEach((block, b) => {
    const inBlock = new Set(block);
    const free = i => inBlock.has(i) && kind[i] === "land";
    const counts = [0, 0, 0, 0];
    for (const i of block) counts[osmBuilt[i]]++;
    const coverage = 1 - counts[0] / block.length;
    // Little leftovers and unbuilt ground become lawns and pocket parks.
    if (block.length < 8 || (coverage < 0.1 && block.length > 24)) {
      for (const i of block) kind[i] = block.length < 8 ? "plaza" : "green";
      return;
    }
    const civicShare = counts[3] / Math.max(1, block.length - counts[0]);
    const bigShare = counts[2] / Math.max(1, block.length - counts[0]);
    const houseStyle = pickWeighted(ch.house, hash(b, 7, 3));
    const build = (s, x, top) => {
      for (let dy = 0; dy < s.h; dy++) for (let dx = 0; dx < s.w; dx++) { kind[at(x + dx, top + dy)] = "building"; owner[at(x + dx, top + dy)] = buildings.length; }
      buildings.push({ stamp: s, x, y: top });
    };
    // One row of buildings standing on row `base`, from x0 to x1, each as tall as it likes up to
    // `room` rows. Widths are chosen so no one- or two-tile scraps are left between them.
    const row = (x0, x1, base, room, frontsMain) => {
      const terrace = stampsOf("house", houseStyle);
      let n = 0;
      for (let x = x0; x <= x1;) {
        const rest = x1 - x + 1, roll = hash(x, base, 13 + b) % 100;
        const options = [];
        if (civicShare > 0.4 && n % 3 === 0) options.push(...ch.civic.map(id => stampById.get(id)));
        if (bigShare > 0.3 && n % 2 === 0) options.push(...ch.big.map(id => stampById.get(id)));
        if (frontsMain) {
          if (roll < 14) options.push(...stampsOf("pub"));
          options.push(stampsOf("shop")[(hash(x0, base, b) + n) % stampsOf("shop").length]);
        }
        if (civicShare > 0.4 || (d.id === "london" && roll < 50) || (d.id === "oxford" && roll < 40)) options.push(...ch.town.map(id => stampById.get(id)));
        if (roll < 8 && !frontsMain) options.push(...stampsOf("villa"));
        options.push(terrace[n % terrace.length], ...stampsOf("narrow", houseStyle));
        const fit = o => o && o.h <= room && o.w <= rest && [...Array(o.h).keys()].every(dy => [...Array(o.w).keys()].every(dx => free(at(x + dx, base - o.h + 1 + dy))));
        const fitting = options.filter(fit);
        const s = fitting.find(o => rest - o.w === 0 || rest - o.w >= 3) ?? fitting.sort((p, q) => q.w - p.w)[0];
        if (s) { build(s, x, base - s.h + 1); x += s.w; n++; tallest = Math.max(tallest, s.h); }
        else x++;
      }
      return n;
    };
    let tallest = 0;
    // Split the block into vertical slabs of columns that share the same top and bottom, then stack
    // each slab from the street up: houses facing the street, their back gardens, a back lane, the
    // next row of houses facing the lane, and so on, with the last row's gardens reaching the top.
    const extent = new Map();
    for (const i of block) {
      const x = i % W, y = Math.floor(i / W);
      if (free(at(x, y)) && (!ok(x, y + 1) || !inBlock.has(at(x, y + 1)))) {
        let top = y; while (ok(x, top - 1) && inBlock.has(at(x, top - 1))) top--;
        extent.set(x * 1000 + y, { x, top, bottom: y });
      }
    }
    const columns = [...extent.values()].sort((p, q) => p.bottom - q.bottom || p.x - q.x);
    const slabs = [];
    // Columns on the same street edge form one slab; its usable top is the lowest of their tops, unless
    // that would cost more than three rows, in which case the slab is split there.
    for (const c of columns) {
      const last = slabs.at(-1);
      if (last && last.bottom === c.bottom && last.x1 === c.x - 1 && Math.abs(last.top - c.top) <= 3) { last.x1 = c.x; last.top = Math.max(last.top, c.top); }
      else slabs.push({ x0: c.x, x1: c.x, top: c.top, bottom: c.bottom });
    }
    for (const slab of slabs) {
      const { x0, x1, top } = slab;
      let base = slab.bottom;
      const height = base - top + 1;
      if (x1 - x0 + 1 < 3 || height < 4) continue;
      const frontsMain = [...Array(x1 - x0 + 1).keys()].some(k => [1, 2, 3].some(dy => ok(x0 + k, base + dy) && road[at(x0 + k, base + dy)] === 2)) ||
        [...Array(x1 - x0 + 1).keys()].some(k => ok(x0 + k, base + 1) && kind[at(x0 + k, base + 1)] === "plaza");
      // The first row faces the street; how tall it may be leaves at least a row of garden behind.
      let room = Math.min(5, height - (height >= 6 ? 1 : 0));
      tallest = 0;
      if (!row(x0, x1, base, room, frontsMain)) continue;
      base -= tallest;
      // Then garden, lane, houses, while there is room for all three.
      while (base - top >= 10 - 4) {
        const garden = Math.min(2, Math.max(1, base - top - 9));
        const lane = base - garden;
        const laneOk = [lane].every(y => [...Array(x1 - x0 + 1).keys()].every(k => free(at(x0 + k, y))));
        if (!laneOk) break;
        for (let k = x0; k <= x1; k++) kind[at(k, lane)] = "lane";
        room = Math.min(5, lane - top - (lane - top >= 6 ? 1 : 0));
        tallest = 0;
        if (room < 4 || !row(x0, x1, lane - 1, room, false)) break;
        base = lane - 1 - tallest;
      }
    }
    // What is left: back gardens behind the houses; anything else is a small green, or paving if tiny.
    const behind = i => { for (let y = Math.floor(i / W) + 1; y < H && inBlock.has(at(i % W, y)); y++) if (kind[at(i % W, y)] === "building") return true; return false; };
    for (const i of block) if (free(i) && behind(i)) kind[i] = "garden";
    for (const g of groups(i => inBlock.has(i) && kind[i] === "land")) for (const i of g) kind[i] = g.length <= 4 ? "plaza" : "green";
  });
  // Gardens no house can be reached from become yards of the block (still lawn; just not a dead end).
  const reach = flood(at(...spawn), i => !["building", "water", "plot"].includes(kind[i]));

  // ---------------------------------------------------------------- paint
  const layers = { Ground: Array(W * H).fill(0), Detail: Array(W * H).fill(0), Above: Array(W * H).fill(0) };
  const k = (x, y) => (ok(x, y) ? kind[at(x, y)] : null);
  const cityTile = (layer, x, y, id) => { if (ok(x, y)) layers[layer][at(x, y)] = C + id; };
  const stamp = (layer, x, y, [col, row], w, h, base = 1) => {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (ok(x + dx, y + dy)) layers[layer][at(x + dx, y + dy)] = base + (row + dy) * 16 + col + dx;
  };
  const isRoad = (x, y) => ["road", "roadbridge"].includes(k(x, y));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y), here = kind[i], n = hash(x, y, 5);
    if (here === "water") layers.Ground[i] = V.water + blobIndex((dx, dy) => !ok(x + dx, y + dy) || ["water", "bridge", "roadbridge", "railbridge"].includes(k(x + dx, y + dy)));
    else if (here === "road" || here === "roadbridge") {
      // Two lanes with a dashed centre line between them on the main roads; plain tarmac at junctions.
      let id = K.tarmac;
      if (road[i] === 2 && roadAxis[i] === 1) id = isRoad(x, y + 1) && !isRoad(x, y - 1) ? K.laneS : isRoad(x, y - 1) && !isRoad(x, y + 1) ? K.laneN : K.tarmac;
      if (road[i] === 2 && roadAxis[i] === -1) id = isRoad(x + 1, y) && !isRoad(x - 1, y) ? K.laneE : isRoad(x - 1, y) && !isRoad(x + 1, y) ? K.laneW : K.tarmac;
      layers.Ground[i] = C + id;
      if (here === "roadbridge") layers.Ground[i] = C + id;
    }
    else if (here === "parking") layers.Ground[i] = C + (n % 5 ? K.parking : K.tarmac);
    else if (here === "rail") layers.Ground[i] = C + (railDir.get(i) ? K.railX : K.railY);
    else if (here === "railbridge") { layers.Ground[i] = C + (railDir.get(i) ? K.railX : K.railY); }
    else if (here === "bridge") { layers.Ground[i] = C + K.pave; cityTile("Detail", x, y, K.deck); }
    else if (here === "green" || here === "wood") layers.Ground[i] = n % 13 === 0 ? V.flowers(n) : V.grass(n);
    else if (here === "garden") layers.Ground[i] = n % 7 === 0 ? V.flowers(n) : V.grass(n);
    else if (here === "path") layers.Ground[i] = V.path + blobIndex((dx, dy) => !ok(x + dx, y + dy) || k(x + dx, y + dy) !== "green" && k(x + dx, y + dy) !== "wood");
    else if (here === "plaza" || here === "plot") layers.Ground[i] = V.plaza(x + y);
    else if (here === "lane") layers.Ground[i] = C + K.cobble;
    else if (here === "building") layers.Ground[i] = C + K.flags;
    else layers.Ground[i] = C + K.kerb(mask4((dx, dy) => isRoad(x + dx, y + dy))); // pavement
  }
  // Buildings: the top row of each (ridge and chimneys) is drawn over the player, the rest is solid.
  for (const { stamp: s, x, y } of buildings) {
    stamp("Above", x, y, [s.col, s.row], s.w, 1, C);
    stamp("Detail", x, y + 1, [s.col, s.row + 1], s.w, s.h - 1, C);
  }
  // Garden hedges where a back garden meets a street or a lane, so the plots read as fenced.
  const hedge = new Set();
  for (let i = 0; i < W * H; i++) if (kind[i] === "garden" && nb4(i).some(n => ["pave", "lane", "plaza", "road"].includes(kind[n])) && !nb4(i).some(n => kind[n] === "building" && n === i + W)) hedge.add(i);
  for (const i of hedge) {
    const x = i % W, y = Math.floor(i / W);
    cityTile("Detail", x, y, K.hedge(mask4((dx, dy) => ok(x + dx, y + dy) && hedge.has(at(x + dx, y + dy)))));
  }
  // Zebra crossings on the main roads near the landmark, where people actually cross.
  const crossings = [];
  for (const p of data.points.filter(p => p.k === "crossing")) {
    const [x, y] = T(p.p).map(Math.floor);
    if (!ok(x, y) || road[at(x, y)] !== 2 || crossings.some(([cx, cy]) => Math.hypot(cx - x, cy - y) < 8)) continue;
    const alongX = roadAxis[at(x, y)] === 1, across = alongX ? [[0, -1], [0, 0], [0, 1]] : [[-1, 0], [0, 0], [1, 0]];
    if (roadAxis[at(x, y)] === 2) continue;
    const tiles = across.map(([dx, dy]) => [x + dx, y + dy]).filter(([xx, yy]) => isRoad(xx, yy));
    if (tiles.length !== 2) continue;
    crossings.push([x, y]);
    for (const [xx, yy] of tiles) layers.Ground[at(xx, yy)] = C + (alongX ? K.zebraAcrossX : K.zebraAcrossY);
  }

  // ---------------------------------------------------------------- objects
  const objects = []; let next = 1;
  const object = (name, x, y, w, h, properties = []) => { objects.push({ id: next++, name, x, y, width: w, height: h, rotation: 0, visible: true, properties }); return objects.at(-1); };
  const point = (name, x, y, properties = []) => { const o = object(name, x, y, 0, 0, properties); o.point = true; return o; };
  const busy = new Uint8Array(W * H);
  const claim = (x, y, w, h) => { for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (ok(x + dx, y + dy)) busy[at(x + dx, y + dy)] = 1; };
  const free = (x, y, kinds) => ok(x, y) && kinds.includes(kind[at(x, y)]) && !layers.Detail[at(x, y)] && !layers.Above[at(x, y)] && !busy[at(x, y)];
  const clear = (x, y, w, h, kinds) => { for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (!free(x + dx, y + dy, kinds)) return false; return true; };
  claim(lx - 1, ly - 1, 12, 13);
  claim(spawn[0] - 1, spawn[1] - 1, 3, 3);

  const place = places.find(p => p.id === d.id);
  place.x = lx * 16; place.y = ly * 16; place.area = d.id;
  object(place.name, place.x, place.y, 160, 156, [prop("landmark", d.id), prop("city", place.city), prop("story", place.story)]);
  point("Landmark floodlights", place.x + 80, place.y + 100, [prop("light", 105), prop("color", "#ffce89")]);
  point("spawn", spawn[0] * 16 + 8, spawn[1] * 16 + 8);

  // Every building is scenery; a share of its windows light up after dark and a few chimneys smoke.
  let windows = 0, chimneys = 0;
  buildings.forEach(({ stamp: s, x, y }, n) => {
    object("Street building", x * 16, y * 16, s.w * 16, s.h * 16, [prop("scenery", true), prop("building", s.kind)]);
    if (windows < 70 && hash(n, 1, 2) % 3 === 0) for (const [px, py] of s.lights.slice(0, 2)) {
      point("Window", x * 16 + px, y * 16 + py, [prop("light", 12), prop("color", "#ffb86c")]); windows++;
    }
    if (chimneys < 12 && s.smoke.length && hash(n, 4, 9) % 6 === 0) {
      const [px, py] = s.smoke[0]; point("Chimney", x * 16 + px + 1, y * 16 + py + 2, [prop("smoke", true)]); chimneys++;
    }
  });

  // Park paths: a cross of paths through each park, from the pavements at its edges.
  for (const g of groups(i => kind[i] === "green")) {
    if (g.length < 30) continue;
    const gx = g.map(i => i % W), gy = g.map(i => Math.floor(i / W));
    const cx = Math.round(gx.reduce((s, v) => s + v, 0) / g.length), cy = Math.round(gy.reduce((s, v) => s + v, 0) / g.length);
    const inG = new Set(g);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let x = cx, y = cy;
      const run = [];
      while (ok(x, y) && inG.has(at(x, y))) { run.push(at(x, y)); x += dx; y += dy; }
      if (ok(x, y) && open(at(x, y)) && kind[at(x, y)] !== "green") for (const i of run) kind[i] = "path";
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (kind[at(x, y)] === "path")
    layers.Ground[at(x, y)] = V.path + blobIndex((dx, dy) => !ok(x + dx, y + dy) || !["green", "wood", "garden"].includes(k(x + dx, y + dy)));
  // Trees where they are mapped, then woods, parks and the odd one in a big back garden.
  const tree = (x, y, fruit = false) => {
    if (!clear(x, y, 2, 3, ["green", "wood", "garden", "pave", "plaza"]) || ![0, 1].every(dx => ["green", "wood", "garden"].includes(k(x + dx, y + 2)))) return false;
    stamp("Above", x, y, fruit ? V.fruitTree : V.tree, 2, 2); stamp("Detail", x, y + 2, [V.tree[0] + (fruit ? 2 : 0), 10], 2, 1);
    claim(x, y, 2, 3); return true;
  };
  for (const p of data.points.filter(p => p.k === "tree")) { const [x, y] = T(p.p).map(v => Math.round(v - 1)); tree(x, y - 2); }
  for (let y = 0; y < H - 2; y++) for (let x = 0; x < W - 1; x++) {
    const here = kind[at(x, y)];
    if (here === "wood" && hash(x, y, 2) % 3 === 0) tree(x, y);
    else if (here === "green" && hash(x, y, 3) % 7 === 0) tree(x, y, hash(x, y, 8) % 7 === 0);
    else if (here === "garden" && hash(x, y, 4) % 23 === 0) tree(x, y, hash(x, y, 9) % 2 === 0);
  }
  // Benches and fountains in the squares and parks, sheds and washing lines in the gardens.
  for (const p of data.points.filter(p => p.k === "bench" || p.k === "fountain")) {
    const [x, y] = T(p.p).map(Math.floor);
    if (p.k === "fountain" && clear(x, y, 2, 2, ["plaza", "green"])) { stamp("Detail", x, y, V.fountain, 2, 2); claim(x, y, 2, 2); }
    else if (clear(x, y, 2, 1, ["plaza", "green"])) { stamp("Detail", x, y, V.bench, 2, 1); claim(x, y, 2, 1); }
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = at(x, y);
    if (kind[i] === "path" && hash(x, y, 14) % 9 === 0 && clear(x, y - 1, 2, 1, ["green"])) { stamp("Detail", x, y - 1, V.bench, 2, 1); claim(x, y - 1, 2, 1); }
    else if (kind[i] === "green" && hash(x, y, 12) % 31 === 0 && clear(x, y, 1, 1, ["green"])) { cityTile("Detail", x, y, hash(x, y, 1) % 2 ? K.bed : K.planter); claim(x, y, 1, 1); }
    else if (kind[i] === "garden" && hash(x, y, 15) % 17 === 0 && clear(x, y, 2, 2, ["garden"])) {
      const shed = stampsOf("shed")[hash(x, y, 2) % 2]; stamp("Detail", x, y, [shed.col, shed.row], 2, 2, C); claim(x, y, 2, 2);
    } else if (kind[i] === "garden" && hash(x, y, 16) % 19 === 0 && clear(x, y, 1, 1, ["garden"])) { cityTile("Detail", x, y, K.washing); claim(x, y, 1, 1); }
  }
  // Street lamps along the kerbs, every few tiles, and the bus stops, phone boxes and cycle racks
  // where they really are (on the pavement beside them).
  const lampsAt = [];
  const lamp = (x, y) => {
    if (!clear(x, y, 1, 1, ["pave", "plaza"]) || !ok(x, y - 1) || layers.Above[at(x, y - 1)]) return false;
    if (lampsAt.some(([lx2, ly2]) => Math.abs(lx2 - x) + Math.abs(ly2 - y) < 6)) return false;
    lampsAt.push([x, y]);
    stamp("Above", x, y - 1, V.lampTop, 1, 1); stamp("Detail", x, y, V.lampPost, 1, 1); claim(x, y, 1, 1); return true;
  };
  // Lamps stand on the kerb side of the pavement, never on a corner, so the footway stays clear.
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) {
    if (lampsAt.length >= 44) break;
    const i = at(x, y);
    if (kind[i] !== "pave" || (x + y * 3) % 5) continue;
    const m = mask4((dx, dy) => isRoad(x + dx, y + dy));
    if ([1, 2, 4, 8].includes(m)) lamp(x, y);
  }
  const nearestPave = ([fx, fy], kinds = ["pave", "plaza"]) => {
    let best = null;
    for (let y = Math.max(0, Math.floor(fy) - 3); y <= Math.min(H - 1, Math.floor(fy) + 3); y++) for (let x = Math.max(0, Math.floor(fx) - 3); x <= Math.min(W - 1, Math.floor(fx) + 3); x++)
      if (free(x, y, kinds) && ok(x, y - 1) && !layers.Above[at(x, y - 1)] && (!best || Math.hypot(x - fx, y - fy) < best[0])) best = [Math.hypot(x - fx, y - fy), x, y];
    return best && [best[1], best[2]];
  };
  let furniture = 0;
  const furnitureAt = [];
  for (const p of data.points.filter(p => p.k === "bus_stop" || p.k === "telephone")) {
    if (furniture >= 8) break;
    const spot = nearestPave(T(p.p));
    if (!spot || lampsAt.some(([x2, y2]) => Math.abs(x2 - spot[0]) + Math.abs(y2 - spot[1]) < 2)) continue;
    if (furnitureAt.some(([x2, y2]) => Math.abs(x2 - spot[0]) + Math.abs(y2 - spot[1]) < 7)) continue;
    furnitureAt.push(spot);
    const [x, y] = spot;
    const [col, row] = p.k === "bus_stop" ? K.stop : d.id === "london" ? K.tube : K.phone;
    stamp("Above", x, y - 1, [col, row], 1, 1, C); stamp("Detail", x, y, [col, row + 1], 1, 1, C); claim(x, y, 1, 1); furniture++;
  }
  let racks = 0;
  for (const p of data.points.filter(p => p.k === "bicycle_parking")) {
    if (racks >= 8) break;
    const spot = nearestPave(T(p.p), ["pave", "plaza"]);
    if (spot) { cityTile("Detail", ...spot, d.id === "oxford" ? K.cycles : K.bikes); claim(...spot, 1, 1); racks++; }
  }
  // Parked cars in the car parks.
  const carKinds = cityCars[d.id] ?? cityCars.default;
  let parked = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W - 1; x++) {
    if (parked > 14 || kind[at(x, y)] !== "parking" || kind[at(x + 1, y)] !== "parking" || hash(x, y, 6) % 3) continue;
    if (!clear(x, y, 2, 1, ["parking"])) continue;
    const car = K.cars[["red", "blue", "cab"][hash(x, y, 2) % 3]]; cityTile("Detail", x, y, car); cityTile("Detail", x + 1, y, car + 1); claim(x, y, 2, 1); parked++;
  }

  // ---------------------------------------------------------------- names
  const streets = new Map();
  for (const w of squared) if (w.name && w.cls !== 3 || w.name && w.cls === 3) {
    const tiles = [];
    for (let i = 0; i < w.line.length - 1; i++) for (const [x, y] of cellTiles(w.line[i], w.line[i + 1])) tiles.push([x, y]);
    const s = streets.get(w.name) ?? streets.set(w.name, { name: w.name, kind: "street", tiles: [], weight: 0 }).get(w.name);
    s.tiles.push(...tiles); s.weight += lineLength(w.line) * (w.cls === 2 ? 2 : 1);
  }
  for (const s of streets.values()) if (s.weight > 16) named.push(s);
  const walk = flood(at(...spawn), i => !["building", "water", "plot", "rail"].includes(kind[i]) && !layers.Detail[i] || layers.Detail[i] === C + K.deck);
  const nearestOpen = (tiles, within = 6) => {
    const inner = tiles.filter(([x, y]) => x >= 3 && y >= 3 && x < W - 3 && y < H - 3);
    if (!inner.length) return null;
    const [mx, my] = inner.reduce((s, [x, y]) => [s[0] + x / inner.length, s[1] + y / inner.length], [0, 0]);
    const [cx, cy] = inner.reduce((b, t) => Math.hypot(t[0] - mx, t[1] - my) < Math.hypot(b[0] - mx, b[1] - my) ? t : b);
    let best = null;
    for (let i = 0; i < W * H; i++) {
      if (!walk[i] || busy[i] || layers.Detail[i] && layers.Detail[i] !== C + K.deck) continue;
      const x = i % W, y = Math.floor(i / W), dist = Math.hypot(x - cx, y - cy);
      if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2 || kind[i] === "road") continue;
      if (!best || dist < best[0]) best = [dist, x, y];
    }
    return best && best[0] < within ? [best[1], best[2]] : null;
  };
  const labels = [];
  const seenNames = new Set();
  const rank = { water: 0, square: 1, park: 2, street: 3 };
  const queue = [...named].sort((a, b) => rank[a.kind] - rank[b.kind] || b.weight - a.weight);
  const firsts = Object.keys(rank).map(r => queue.find(n => n.kind === r)).filter(Boolean);
  for (const pick of [...firsts, ...queue.filter(n => !firsts.includes(n)).sort((a, b) => b.weight - a.weight)]) {
    if (seenNames.has(pick.name) || /^(the )?(gardens?|park|green|square|lawn|quad|car park|garden centre)$/i.test(pick.name.trim())) continue;
    seenNames.add(pick.name);
    const spot = nearestOpen(pick.tiles) ?? (pick.kind === "water" ? nearestOpen(pick.tiles, 10) : null);
    if (!spot || labels.some(l => Math.hypot(l[0] - spot[0], l[1] - spot[1]) < 8)) continue;
    labels.push([...spot, pick.name]);
    if (labels.length >= 6) break;
  }
  for (const [x, y, name] of labels) { point(name, x * 16 + 8, y * 16 + 8, [prop("label", true)]); claim(x, y, 1, 1); }

  // ---------------------------------------------------------------- residents
  // On the pavements and in the parks and squares, a few walking up and down a stretch of footway.
  const people = [];
  const walkable = (x, y) => ok(x, y) && walk[at(x, y)] && !busy[at(x, y)] && !layers.Detail[at(x, y)] && ["pave", "plaza", "green", "path", "lane"].includes(kind[at(x, y)]);
  for (let y = 2; y < H - 1; y += 2) for (let x = 2; x < W - 3; x += 3) if (walkable(x, y)) people.push([x, y]);
  const count = Math.min(16, people.length);
  for (let n = 0; n < count; n++) {
    const [x, y] = people[Math.floor((n * people.length) / count + (hash(n, 3, 1) % Math.max(1, Math.floor(people.length / count))))] ?? people[n];
    if (busy[at(x, y)]) continue;
    const npc = ["architect", "vendor", "kid", "librarian", "gardener", "mechanic", "postie", "cat"][n % 8];
    const name = npc === "cat" ? "Neighbourhood cat" : ["Local walker", "Market trader", "Student", "Reader", "Gardener", "Commuter", "Postie"][n % 7];
    const o = point(name, x * 16 + 8, y * 16 + 10, [prop("npc", npc), prop("speed", 0), prop("lines", npc === "cat" ? "Mrrp." : locals[d.id][n % 3])]);
    const along = [1, 2, 3].every(dx => walkable(x + dx, y)) ? [40, 0] : [1, 2, 3].every(dy => walkable(x, y + dy)) ? [0, 40] : null;
    if (along) { delete o.point; o.polyline = [{ x: 0, y: 0 }, { x: along[0], y: along[1] }]; o.properties.find(p => p.name === "speed").value = 9 + (n % 5); }
    claim(x, y, 1, 1);
  }

  // ---------------------------------------------------------------- traffic
  // Cars and buses drive the squared streets on the left; trains, trams and boats on their lines.
  const pixel = line => line.map(([x, y]) => [Math.round(x * 160) / 10, Math.round(y * 160) / 10]);
  const vehicle = (name, line, properties) => {
    const pts = pixel(line);
    const o = object(name, pts[0][0], pts[0][1], 0, 0, properties);
    o.polyline = pts.map(([x, y]) => ({ x: Math.round((x - pts[0][0]) * 10) / 10, y: Math.round((y - pts[0][1]) * 10) / 10 }));
  };
  let cars = 0;
  const drivable = squared.filter(w => w.cls !== 3).map(w => ({ ...w, line: clipOrtho(w.line, 1) })).filter(w => lineLength(w.line) > (w.cls === 2 ? 12 : 20));
  for (const lane of drivable.sort((a, b) => b.cls - a.cls || lineLength(b.line) - lineLength(a.line))) {
    if (cars >= 10) break;
    for (const side of lane.cls === 2 ? [1, -1] : [1]) {
      const model = carKinds[(cars + hash(cars, 1, 1)) % carKinds.length];
      vehicle(model === "bus" ? "Bus" : model === "cab" ? "Taxi" : "Car", lane.line, [
        prop("vehicle", model === "bus" ? "bus" : model === "cab" ? "taxi" : "car"), prop("speed", (lane.cls === 2 ? 34 : 24) * (model === "bus" ? 0.8 : 1)),
        prop("lane", 8), prop("start", ((hash(cars, 2, 2) % 50) / 100 + (side < 0 ? 0.5 : 0)) % 1)]);
      cars++;
    }
  }
  for (const lane of railLanes.sort((a, b) => lineLength(b.line) - lineLength(a.line)).slice(0, 2))
    vehicle(lane.kind === "tram" ? "Tram" : "Train", lane.line, [prop("vehicle", lane.kind), prop("speed", lane.kind === "tram" ? 18 : 34), prop("start", 0.3)]);
  for (const lane of boatLanes.sort((a, b) => lineLength(b.line) - lineLength(a.line)).slice(0, 2)) {
    const line = lane.line.filter(([x, y]) => x > -2 && y > -2 && x < W + 2 && y < H + 2);
    if (line.length > 1) vehicle(d.id === "oxford" ? "Punt" : "Boat", line, [prop("vehicle", d.id === "oxford" ? "punt" : "boat"), prop("speed", lane.speed), prop("start", 0.5)]);
  }
  if (d.id === "london" || d.id === "cardiff") {
    const [cx, cy] = [W / 2, H / 2];
    const ring = Array.from({ length: 17 }, (_, n) => [cx + Math.cos((n / 16) * Math.PI * 2) * 18, cy + Math.sin((n / 16) * Math.PI * 2) * 10]);
    vehicle("Helicopter", ring, [prop("vehicle", "helicopter"), prop("speed", 30), prop("loop", true)]);
  }

  const map = {
    ...villageMap, width: W, height: H, nextobjectid: next, properties: [prop("city", place.city)],
    layers: [...Object.entries(layers).map(([name, data], i) => ({ id: i + 1, name, type: "tilelayer", x: 0, y: 0, width: W, height: H, opacity: 1, visible: true, data })),
      { id: 4, name: "Objects", type: "objectgroup", draworder: "topdown", x: 0, y: 0, opacity: 1, visible: true, objects }],
    tilesets: [{ ...villageMap.tilesets[0], image: "../tiles.png" }, cityTileset()],
  };
  writeFileSync(`public/village/cities/${d.id}.tmj`, JSON.stringify(map) + "\n");
  const tally = buildings.reduce((t, b) => ({ ...t, [b.stamp.kind]: (t[b.stamp.kind] ?? 0) + 1 }), {});
  console.log(`${d.id}: ${squared.length} streets, ${blocks.length} blocks, ${JSON.stringify(tally)}, ${labels.map(l => l[2]).join(" · ")}`);
  void reach;
}
writeFileSync("src/village/landmarks.json", JSON.stringify(places, null, 1) + "\n");
