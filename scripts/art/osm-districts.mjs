// Builds the seven city districts (public/village/cities/*.tmj) from real OpenStreetMap data saved by
// scripts/art/osm/fetch.mjs. Every street, building, river, park and square is where it really is, at
// 20–24 metres a tile; the painted landmark stands on its real spot. Run with `npm run art:cities`.
// Map data © OpenStreetMap contributors (ODbL).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { districts, toTile, W, H } from "./osm/places.mjs";
import { C, blobIndex, mask4, village as V, city as K, ROOF, WALL, prop, cityTileset, hash } from "./osm/tiles.mjs";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const places = read("src/village/landmarks.json");
const villageMap = read("public/village/village.tmj");

// What each city is built of: [wall, roof] for ordinary buildings, by weight.
const character = {
  derby: { houses: [[WALL.brick, ROOF.slate, 5], [WALL.brick, ROOF.clay, 2], [WALL.render, ROOF.slate, 1]], civic: WALL.stone },
  nottingham: { houses: [[WALL.brick, ROOF.slate, 5], [WALL.brick, ROOF.clay, 2], [WALL.stone, ROOF.slate, 1]], civic: WALL.stone },
  leeds: { houses: [[WALL.brick, ROOF.slate, 4], [WALL.stone, ROOF.slate, 2], [WALL.render, ROOF.flat, 1]], civic: WALL.stone },
  cardiff: { houses: [[WALL.render, ROOF.slate, 3], [WALL.stone, ROOF.slate, 2], [WALL.brick, ROOF.slate, 2]], civic: WALL.stone },
  reading: { houses: [[WALL.brick, ROOF.clay, 4], [WALL.brick, ROOF.slate, 3], [WALL.render, ROOF.slate, 1]], civic: WALL.stone },
  london: { houses: [[WALL.stone, ROOF.slate, 4], [WALL.render, ROOF.slate, 3], [WALL.brick, ROOF.slate, 2]], civic: WALL.stone },
  oxford: { houses: [[WALL.stone, ROOF.slate, 5], [WALL.stone, ROOF.clay, 2], [WALL.render, ROOF.slate, 1]], civic: WALL.stone },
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
const cityCars = { london: ["cab", "cab", "red", "bus"], oxford: ["blue", "bus"], default: ["red", "blue", "cab", "bus"] };

// Point in polygon (even-odd over every ring), in tile space.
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
/** Tiles within `width/2` of a polyline, with the line's local direction. */
function strokeTiles(line, width) {
  const out = new Map();
  const r = width / 2;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const len = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(len * 4));
    const alongX = Math.abs(bx - ax) >= Math.abs(by - ay);
    for (let k = 0; k <= steps; k++) {
      const cx = ax + ((bx - ax) * k) / steps, cy = ay + ((by - ay) * k) / steps;
      for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r); x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) out.set(y * W + x, alongX);
      }
    }
  }
  return out;
}
const lineLength = line => line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
/** Clip a polyline to the map, keeping the longest piece inside. */
function clipLine(line, margin = 0) {
  const pieces = []; let piece = [];
  const ok = ([x, y]) => x >= -margin && y >= -margin && x <= W + margin && y <= H + margin;
  for (const p of line) { if (ok(p)) piece.push(p); else if (piece.length) { pieces.push(piece); piece = []; } }
  if (piece.length) pieces.push(piece);
  return pieces.sort((a, b) => lineLength(b) - lineLength(a))[0] ?? [];
}

mkdirSync("public/village/cities", { recursive: true });
for (const d of districts) {
  const data = read(`scripts/art/osm/data/${d.id}.json`);
  const T = p => toTile(d, p);
  const at = (x, y) => y * W + x;
  const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  // Land use first, then what stands on it.
  const kind = Array(W * H).fill("yard");
  const material = new Int16Array(W * H).fill(-1); // index into the building materials list
  const owner = new Int32Array(W * H).fill(-1); // which building a tile belongs to
  const roadClass = Array(W * H).fill(null);
  const railDir = new Map();
  const lanes = [];
  const named = [];
  const streets = new Map();
  const set = (tiles, k) => { for (const [x, y] of tiles) kind[at(x, y)] = k; };
  const features = data.features.map(f => ({ ...f, rings: f.r?.map(r => r.map(T)), line: f.l?.map(T) }));
  const area = f => f.rings ? f.rings.reduce((s, r) => s + Math.abs(r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0)) / 2, 0) : 0;

  for (const f of features.filter(f => f.k === "green" && f.rings)) {
    const tiles = fillTiles(f.rings); set(tiles, f.s === "allotments" ? "allot" : "green");
    if (f.n && tiles.length > 12) named.push({ name: f.n, kind: "park", tiles, weight: tiles.length });
  }
  for (const f of features.filter(f => f.k === "wood" && f.rings)) set(fillTiles(f.rings), "wood");
  for (const f of features.filter(f => f.k === "parking" && f.rings)) set(fillTiles(f.rings, 0.6), "parking");
  for (const f of features.filter(f => f.k === "plaza" && f.rings)) {
    const tiles = fillTiles(f.rings, 0.4); set(tiles, "plaza");
    if (f.n && tiles.length > 6) named.push({ name: f.n, kind: "square", tiles, weight: tiles.length + 30 });
  }
  for (const f of features.filter(f => f.k === "water" && f.rings)) {
    const tiles = fillTiles(f.rings, 0.5); set(tiles, "water");
    if (f.n && tiles.length > 8) named.push({ name: f.n, kind: "water", tiles, weight: tiles.length + 60 });
  }
  for (const f of features.filter(f => f.k === "stream" && f.line)) {
    const width = f.s === "canal" ? 1.6 : 2.6;
    const tiles = [...strokeTiles(f.line, width).keys()];
    // Only paint a river line where the river has no mapped water area of its own.
    const wet = tiles.filter(i => kind[i] === "water").length;
    if (wet < tiles.length * 0.4) for (const i of tiles) kind[i] = "water";
    if (f.n) named.push({ name: f.n, kind: "water", tiles: tiles.map(i => [i % W, Math.floor(i / W)]), weight: tiles.length + 60 });
    const line = clipLine(f.line, 2);
    if (lineLength(line) > 20) lanes.push({ kind: "boat", line, speed: f.s === "canal" ? 6 : 9 });
  }
  // Scraps of water (a culverted stream surfacing for a tile or two, a tiny pond) read as puddles: drop
  // any patch under six tiles back to the land around it.
  {
    const seen = new Uint8Array(W * H);
    for (let s0 = 0; s0 < W * H; s0++) {
      if (seen[s0] || kind[s0] !== "water") continue;
      const group = [s0]; seen[s0] = 1;
      for (let g = 0; g < group.length; g++) {
        const i = group[g], x = i % W;
        for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (n >= 0 && n < W * H && !seen[n] && kind[n] === "water") { seen[n] = 1; group.push(n); }
      }
      if (group.length >= 6) continue;
      for (const i of group) {
        const x = i % W, y = Math.floor(i / W);
        const around = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ok(x + dx, y + dy) ? kind[at(x + dx, y + dy)] : null);
        kind[i] = around.includes("green") ? "green" : around.includes("wood") ? "wood" : "yard";
      }
    }
  }
  // Buildings, by what they are.
  const materials = [];
  const ch = character[d.id];
  const buildings = features.filter(f => f.k === "building" && f.rings);
  buildings.forEach((f, i) => {
    const tiles = fillTiles(f.rings, 0.34);
    if (!tiles.length) return;
    let wall, roof;
    if (f.s === "civic") [wall, roof] = [ch.civic, hash(i, 1, 3) % 3 ? ROOF.slate : ROOF.copper];
    else if (f.s === "big" && tiles.length > 10) [wall, roof] = [hash(i, 2, 3) % 2 ? WALL.glass : WALL.render, ROOF.flat];
    else {
      const total = ch.houses.reduce((s, h) => s + h[2], 0);
      let pick = hash(i, 3, 7) % total;
      const h = ch.houses.find(([, , w]) => (pick -= w) < 0);
      [wall, roof] = h;
    }
    materials.push({ wall, roof, civic: f.s === "civic", name: f.n });
    for (const [x, y] of tiles) if (kind[at(x, y)] !== "water") { kind[at(x, y)] = "building"; material[at(x, y)] = materials.length - 1; owner[at(x, y)] = i; }
  });
  // Close one-tile gaps between neighbouring buildings so terraces read as continuous blocks.
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = at(x, y);
    if (kind[i] !== "yard") continue;
    const pairs = [[i - 1, i + 1], [i - W, i + W]].filter(([a, b]) => kind[a] === "building" && kind[b] === "building");
    if (!pairs.length) continue;
    const [a] = pairs[0];
    kind[i] = "building"; material[i] = material[a]; owner[i] = owner[a];
  }
  // Rail, then roads and paths on top: streets must stay continuous.
  for (const f of features.filter(f => f.k === "rail" && f.line)) {
    for (const [i, alongX] of strokeTiles(f.line, 1.2)) {
      kind[i] = kind[i] === "water" || f.b ? "bridge-rail" : "rail"; railDir.set(i, alongX);
    }
    const line = clipLine(f.line, 2);
    if (f.s !== "tram" && lineLength(line) > 16) lanes.push({ kind: "train", line, speed: 34 });
    if (f.s === "tram" && lineLength(line) > 16) lanes.push({ kind: "tram", line, speed: 18 });
  }
  const roadWidth = { major: 1.3, minor: 1.0, service: 1.0 };
  for (const cls of ["service", "minor", "major"]) for (const f of features.filter(f => f.k === "road" && f.s === cls && f.line)) {
    // Most service ways are car-park aisles and yards behind shops; only long ones read as lanes at this scale.
    if (cls === "service" && lineLength(f.line) < 7) continue;
    for (const [i] of strokeTiles(f.line, roadWidth[cls])) {
      // Service roads and yards run under arches and into courtyards: buildings win there.
      if (cls === "service" && kind[i] === "building") continue;
      if (kind[i] === "water" || kind[i] === "bridge" || f.b) kind[i] = kind[i] === "water" || kind[i] === "bridge" ? "bridge" : "road";
      else kind[i] = "road";
      if (kind[i] === "road") roadClass[i] = cls;
      material[i] = -1;
    }
    const line = clipLine(f.line, 1);
    if (cls !== "service" && lineLength(line) > (cls === "major" ? 14 : 24)) {
      lanes.push({ kind: "car", line, major: cls === "major", speed: cls === "major" ? 34 : 24 });
    }
    // OSM splits a street into many short ways; gather them by name so the street is labelled as a whole.
    if (f.n && cls !== "service" && line.length > 1) {
      const street = streets.get(f.n) ?? streets.set(f.n, { name: f.n, kind: "street", tiles: [], weight: 0 }).get(f.n);
      street.tiles.push(...line.map(([x, y]) => [Math.floor(x), Math.floor(y)]));
      street.weight += lineLength(line) * (cls === "major" ? 2 : 1);
    }
  }
  // Footways: pedestrian streets everywhere, but ordinary footpaths only through parks and over water;
  // in town they are mostly the pavements beside roads, which the kerbs already draw.
  for (const f of features.filter(f => f.k === "foot" && f.line)) for (const [i] of strokeTiles(f.line, f.s === "wide" ? 1.2 : 0.7)) {
    if (f.s !== "wide" && !["water", "green", "wood"].includes(kind[i])) continue;
    if (kind[i] === "water") kind[i] = "bridge";
    else if (["yard", "green", "wood", "parking", "allot", "building"].includes(kind[i]) && !(kind[i] === "building" && f.s !== "wide"))
      kind[i] = kind[i] === "green" || kind[i] === "wood" ? "path" : "plaza";
    if (kind[i] !== "building") material[i] = material[i] >= 0 && kind[i] === "building" ? material[i] : -1;
  }
  for (let i = 0; i < W * H; i++) if (kind[i] !== "building") { material[i] = -1; owner[i] = -1; }
  // Scraps of building left between streets read as noise: anything under three tiles goes.
  {
    const seen = new Uint8Array(W * H);
    for (let s = 0; s < W * H; s++) {
      if (seen[s] || kind[s] !== "building") continue;
      const group = [s]; seen[s] = 1;
      for (let g = 0; g < group.length; g++) {
        const i = group[g], x = i % W;
        for (const n of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (n >= 0 && n < W * H && !seen[n] && kind[n] === "building") { seen[n] = 1; group.push(n); }
      }
      if (group.length < 3) for (const i of group) { kind[i] = "yard"; material[i] = -1; owner[i] = -1; }
    }
  }

  // City blocks are built up to the pavement. Land OSM leaves unmapped (yards, gaps between footprints)
  // becomes more of the neighbouring buildings unless it borders a street, square, park or river, so
  // streets get continuous frontages rather than scattered fragments.
  {
    const open = i => ["road", "parking", "plaza", "path", "rail", "bridge", "bridge-rail"].includes(kind[i]);
    const nb4 = i => { const x = i % W, y = Math.floor(i / W); return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => ok(x + dx, y + dy)).map(([dx, dy]) => at(x + dx, y + dy)); };
    const nb8 = i => { const x = i % W, y = Math.floor(i / W); const out = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && ok(x + dx, y + dy)) out.push(at(x + dx, y + dy)); return out; };
    // A pavement on both sides of every street: building tiles touching a road step back.
    for (let i = 0; i < W * H; i++) if (kind[i] === "building" && nb4(i).some(n => kind[n] === "road" && roadClass[n] !== "service")) { kind[i] = "yard"; material[i] = -1; owner[i] = -1; }
    // Yard beside a park is part of the park; beside the river it stays an open bank.
    for (let i = 0; i < W * H; i++) if (kind[i] === "yard" && !nb8(i).some(open) && nb4(i).some(n => kind[n] === "green")) kind[i] = "green";
    // Everything else that is not on a street edge fills in from the nearest building.
    const fill = [];
    for (let i = 0; i < W * H; i++) if (kind[i] === "yard" && !nb8(i).some(n => open(n) || kind[n] === "water" || kind[n] === "green")) fill.push(i);
    const want = new Set(fill);
    const queue = [];
    for (let i = 0; i < W * H; i++) if (kind[i] === "building") queue.push(i);
    for (let q = 0; q < queue.length; q++) for (const n of nb4(queue[q])) if (want.has(n)) {
      want.delete(n); kind[n] = "building"; material[n] = material[queue[q]]; owner[n] = owner[queue[q]]; queue.push(n);
    }
  }

  // Clear the landmark's plot and an apron in front, open onto the nearest street.
  const [bx, by] = T(d.landmark);
  const lx = Math.max(1, Math.min(W - 11, Math.round(bx - 5))), ly = Math.max(0, Math.min(H - 13, Math.round(by - 9.75)));
  for (let y = ly - 1; y <= ly + 11; y++) for (let x = lx - 1; x <= lx + 10; x++) if (ok(x, y)) {
    if (kind[at(x, y)] === "water" && y >= ly + 9) continue;
    kind[at(x, y)] = y >= ly + 9 || x < lx || x > lx + 9 || y < ly ? "plaza" : "plot"; material[at(x, y)] = -1;
  }
  const passable = i => !["building", "water", "plot"].includes(kind[i]);
  const flood = start => {
    const seen = new Uint8Array(W * H); const queue = [start]; seen[start] = 1;
    while (queue.length) {
      const i = queue.pop(), x = i % W, y = Math.floor(i / W);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = at(x + dx, y + dy);
        if (ok(x + dx, y + dy) && !seen[n] && passable(n)) { seen[n] = 1; queue.push(n); }
      }
    }
    return seen;
  };
  const spawn = [lx + 5, Math.min(H - 2, ly + 11)];
  if (!passable(at(...spawn))) kind[at(...spawn)] = "plaza";
  // Carve a lane from the apron to the street if the plot is closed in.
  {
    let seen = flood(at(...spawn));
    const roads = [...Array(W * H).keys()].filter(i => kind[i] === "road");
    if (!roads.some(i => seen[i])) {
      const [tx, ty] = roads.map(i => [i % W, Math.floor(i / W)]).sort((a, b) => Math.hypot(a[0] - spawn[0], a[1] - spawn[1]) - Math.hypot(b[0] - spawn[0], b[1] - spawn[1]))[0];
      let [x, y] = spawn;
      while (x !== tx || y !== ty) {
        if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y);
        if (!passable(at(x, y))) { kind[at(x, y)] = kind[at(x, y)] === "water" ? "bridge" : "plaza"; material[at(x, y)] = -1; }
      }
    }
  }
  // Pockets you could never walk into become courtyards of the surrounding block.
  {
    const seen = flood(at(...spawn));
    for (let i = 0; i < W * H; i++) if (!seen[i] && passable(i) && kind[i] !== "road" && kind[i] !== "rail") {
      const x = i % W, y = Math.floor(i / W);
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ok(x + dx, y + dy) ? at(x + dx, y + dy) : -1).find(n => n >= 0 && kind[n] === "building");
      if (nb !== undefined) { kind[i] = "court"; }
    }
  }

  // Paint.
  const layers = { Ground: Array(W * H).fill(0), Detail: Array(W * H).fill(0), Above: Array(W * H).fill(0) };
  const k = (x, y) => (ok(x, y) ? kind[at(x, y)] : null);
  const cityTile = (layer, x, y, id) => { if (ok(x, y)) layers[layer][at(x, y)] = C + id; };
  const stamp = (layer, x, y, [col, row], w, h, base = 1) => {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (ok(x + dx, y + dy)) layers[layer][at(x + dx, y + dy)] = base + (row + dy) * 16 + col + dx;
  };
  const isFront = i => kind[i] === "building" && (Math.floor(i / W) === H - 1 || kind[i + W] !== "building");
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = at(x, y), here = kind[i], n = hash(x, y, 5);
    const roadSide = mask4((dx, dy) => ["road", "parking"].includes(k(x + dx, y + dy)));
    if (here === "water") layers.Ground[i] = V.water + blobIndex((dx, dy) => !ok(x + dx, y + dy) || ["water", "bridge", "bridge-rail"].includes(k(x + dx, y + dy)));
    else if (here === "road") layers.Ground[i] = C + K.tarmac;
    else if (here === "parking") layers.Ground[i] = C + (n % 5 ? K.parking : K.tarmac);
    else if (here === "rail") layers.Ground[i] = C + (railDir.get(i) ? K.railX : K.railY);
    else if (here === "bridge" || here === "bridge-rail") { layers.Ground[i] = C + K.pave; cityTile("Detail", x, y, K.deck); }
    else if (here === "green" || here === "wood") layers.Ground[i] = n % 13 === 0 ? V.flowers(n) : V.grass(n);
    else if (here === "path") layers.Ground[i] = V.path + blobIndex((dx, dy) => !ok(x + dx, y + dy) || k(x + dx, y + dy) !== "green" && k(x + dx, y + dy) !== "wood");
    else if (here === "plaza" || here === "plot") layers.Ground[i] = V.plaza(x + y);
    else if (here === "allot") { layers.Ground[i] = C + (y % 3 ? K.lawn : K.flags); if (y % 3 && x % 5) cityTile("Detail", x, y, K.veg); }
    else if (here === "court") layers.Ground[i] = C + K.flags;
    else layers.Ground[i] = C + K.kerb(roadSide);
    if (here === "building") {
      const m = materials[material[i]];
      if (isFront(i)) {
        const sameFront = (dx) => ok(x + dx, y) && isFront(at(x + dx, y)) && material[at(x + dx, y)] === material[i];
        const left = !sameFront(-1), right = !sameFront(1);
        const facingMajor = roadClass[i + W * 2] === "major" || roadClass[i + W] === "major";
        const variant = left && right ? 0 : left ? 1 : right ? 6
          : m.civic ? 7 : hash(x, y, 9) % 5 === 0 ? 4 : facingMajor && hash(x, y, 4) % 3 === 0 ? 5 : 2 + (x % 2);
        cityTile("Detail", x, y, K.wall(m.wall, variant));
      } else {
        const same = (dx, dy) => {
          const j = at(x + dx, y + dy);
          // Each building has its own roof, so a terrace reads as a row of houses rather than one slab.
          return ok(x + dx, y + dy) && kind[j] === "building" && !isFront(j) && owner[j] === owner[i];
        };
        cityTile("Detail", x, y, K.roof(m.roof, blobIndex(same)));
      }
    }
  }
  // Centre lines on the main roads, and zebra crossings where they are mapped.
  for (const lane of lanes.filter(l => l.kind === "car" && l.major)) {
    const dash = strokeTiles(lane.line, 0.3);
    for (const [i, alongX] of dash) {
      const x = i % W, y = Math.floor(i / W);
      const across = alongX ? [k(x, y - 1), k(x, y + 1)] : [k(x - 1, y), k(x + 1, y)];
      if (kind[i] === "road" && across.every(a => a === "road")) layers.Ground[i] = C + (alongX ? K.dashX : K.dashY);
    }
  }
  const crossings = [];
  for (const p of data.points.filter(p => p.k === "crossing")) {
    const [x, y] = T(p.p).map(Math.floor);
    if (k(x, y) !== "road" || roadClass[at(x, y)] !== "major" || crossings.some(([cx, cy]) => Math.hypot(cx - x, cy - y) < 7)) continue;
    crossings.push([x, y]);
    const alongX = k(x - 1, y) === "road" && k(x + 1, y) === "road";
    for (const [dx, dy] of alongX ? [[0, -1], [0, 0], [0, 1]] : [[-1, 0], [0, 0], [1, 0]])
      if (k(x + dx, y + dy) === "road") layers.Ground[at(x + dx, y + dy)] = C + (alongX ? K.zebraAcrossX : K.zebraAcrossY);
  }

  // Objects.
  const objects = []; let next = 1;
  const object = (name, x, y, w, h, properties = []) => { objects.push({ id: next++, name, x, y, width: w, height: h, rotation: 0, visible: true, properties }); return objects.at(-1); };
  const point = (name, x, y, properties = []) => { const o = object(name, x, y, 0, 0, properties); o.point = true; return o; };
  const free = (x, y, kinds) => ok(x, y) && kinds.includes(kind[at(x, y)]) && !layers.Detail[at(x, y)] && !layers.Above[at(x, y)];
  const busy = new Uint8Array(W * H);
  const claim = (x, y, w, h) => { for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (ok(x + dx, y + dy)) busy[at(x + dx, y + dy)] = 1; };
  const clear = (x, y, w, h, kinds) => { for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (!free(x + dx, y + dy, kinds) || busy[at(x + dx, y + dy)]) return false; return true; };
  claim(lx - 1, ly - 1, 12, 13);
  claim(spawn[0] - 1, spawn[1] - 1, 3, 3);

  const place = places.find(p => p.id === d.id);
  place.x = lx * 16; place.y = ly * 16; place.area = d.id;
  object(place.name, place.x, place.y, 160, 156, [prop("landmark", d.id), prop("city", place.city), prop("story", place.story)]);
  point("Landmark floodlights", place.x + 80, place.y + 100, [prop("light", 105), prop("color", "#ffce89")]);
  point("spawn", spawn[0] * 16 + 8, spawn[1] * 16 + 8);

  // Each building's front is a scenery object; a share of the windows light up after dark.
  const fronts = new Map();
  for (let i = 0; i < W * H; i++) if (isFront(i)) {
    const o = owner[i]; const f = fronts.get(o) ?? { x0: W, x1: 0, y: 0 }; fronts.set(o, { x0: Math.min(f.x0, i % W), x1: Math.max(f.x1, i % W), y: Math.floor(i / W) });
  }
  let windows = 0, chimneys = 0;
  for (const [o, f] of fronts) {
    object("Street building", f.x0 * 16, f.y * 16 - 16, (f.x1 - f.x0 + 1) * 16, 32, [prop("scenery", true)]);
    if (windows < 46 && hash(o, 1, 2) % 3 === 0) for (let x = f.x0; x <= f.x1 && windows < 46; x += 3) {
      point("Window", x * 16 + 5, f.y * 16 + 8, [prop("light", 12), prop("color", "#ffb86c")]); windows++;
    }
  }
  for (let i = 0; i < W * H && chimneys < 10; i++) {
    const x = i % W, y = Math.floor(i / W);
    if (kind[i] !== "building" || isFront(i) || hash(x, y, 31) % 40) continue;
    const m = materials[material[i]];
    if (m.roof === ROOF.slate || m.roof === ROOF.clay) { point("Chimney", x * 16 + 8, y * 16 + 4, [prop("smoke", true)]); chimneys++; }
  }

  // Trees where they are mapped, then woods and park planting.
  const tree = (x, y, fruit = false) => {
    if (!clear(x, y, 2, 3, ["green", "wood", "yard", "plaza", "path"]) || ![0, 1].every(dx => ["green", "wood", "yard"].includes(k(x + dx, y + 2)))) return false;
    stamp("Above", x, y, fruit ? V.fruitTree : V.tree, 2, 2); stamp("Detail", x, y + 2, [V.tree[0] + (fruit ? 2 : 0), 10], 2, 1);
    claim(x, y, 2, 3); return true;
  };
  for (const p of data.points.filter(p => p.k === "tree")) { const [x, y] = T(p.p).map(v => Math.round(v - 1)); tree(x, y - 2); }
  for (let y = 0; y < H - 2; y++) for (let x = 0; x < W - 1; x++) {
    const here = kind[at(x, y)];
    if (here === "wood" && hash(x, y, 2) % 3 === 0) tree(x, y);
    else if (here === "green" && hash(x, y, 3) % 9 === 0) tree(x, y, hash(x, y, 8) % 7 === 0);
  }
  // Benches, flowerbeds and fountains in the squares and parks.
  for (const p of data.points.filter(p => p.k === "bench" || p.k === "fountain")) {
    const [x, y] = T(p.p).map(Math.floor);
    if (p.k === "fountain" && clear(x, y, 2, 2, ["plaza", "green"])) { stamp("Detail", x, y, V.fountain, 2, 2); claim(x, y, 2, 2); }
    else if (clear(x, y, 2, 1, ["plaza", "green", "path", "yard"])) { stamp("Detail", x, y, V.bench, 2, 1); claim(x, y, 2, 1); }
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (kind[at(x, y)] === "green" && hash(x, y, 12) % 31 === 0 && clear(x, y, 1, 1, ["green"])) {
    cityTile("Detail", x, y, hash(x, y, 1) % 2 ? K.bed : K.planter); claim(x, y, 1, 1);
  }
  // Street lamps along the pavements, bus stops and post boxes where they really are.
  // Lamps stand at least four tiles apart: OSM maps every column, which at this scale is a picket fence.
  const lampsAt = [];
  const lamp = (x, y) => {
    if (!clear(x, y, 1, 1, ["yard", "plaza"]) || !ok(x, y - 1) || layers.Above[at(x, y - 1)]) return false;
    if (lampsAt.some(([lx2, ly2]) => Math.abs(lx2 - x) + Math.abs(ly2 - y) < 4)) return false;
    lampsAt.push([x, y]);
    stamp("Above", x, y - 1, V.lampTop, 1, 1); stamp("Detail", x, y, V.lampPost, 1, 1); claim(x, y, 1, 1); return true;
  };
  let lamps = 0;
  for (const p of data.points.filter(p => p.k === "street_lamp")) { const [x, y] = T(p.p).map(Math.floor); if (lamps < 40 && lamp(x, y)) lamps++; }
  for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 1) {
    if (lamps >= 40) break;
    const i = at(x, y);
    if (kind[i] === "yard" && layers.Ground[i] !== C + K.kerb(0) && hash(x, y, 17) % 9 === 0 && lamp(x, y)) lamps++;
  }
  for (const p of data.points.filter(p => p.k === "bus_stop" || p.k === "telephone")) {
    const [x, y] = T(p.p).map(Math.floor);
    const [col, row] = p.k === "bus_stop" ? K.stop : d.id === "london" ? K.tube : K.phone;
    if (clear(x, y, 1, 1, ["yard", "plaza"]) && ok(x, y - 1) && !layers.Above[at(x, y - 1)]) { stamp("Above", x, y - 1, [col, row], 1, 1, C); stamp("Detail", x, y, [col, row + 1], 1, 1, C); claim(x, y, 1, 1); }
  }
  for (const p of data.points.filter(p => p.k === "bicycle_parking")) {
    const [x, y] = T(p.p).map(Math.floor);
    if (clear(x, y, 1, 1, ["yard", "plaza"])) { cityTile("Detail", x, y, d.id === "oxford" ? K.cycles : K.bikes); claim(x, y, 1, 1); }
  }
  // Parked cars in the car parks; boats and punts on the water.
  const carKinds = cityCars[d.id] ?? cityCars.default;
  let parked = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W - 1; x++) {
    if (parked > 14 || kind[at(x, y)] !== "parking" || kind[at(x + 1, y)] !== "parking" || hash(x, y, 6) % 3) continue;
    if (!clear(x, y, 2, 1, ["parking"])) continue;
    const car = K.cars[["red", "blue", "cab"][hash(x, y, 2) % 3]]; cityTile("Detail", x, y, car); cityTile("Detail", x + 1, y, car + 1); claim(x, y, 2, 1); parked++;
  }

  for (const street of streets.values()) if (street.weight > 20) named.push(street);
  // Names: the river, the biggest park, the main square and the longest named streets.
  const reach = flood(at(...spawn));
  const nearestOpen = (tiles, reach2 = 6) => {
    // Anchor on a real tile of the feature near its middle (a curved canal's centroid can lie far off it),
    // then take the nearest open, reachable tile beside it, away from the map edge.
    const inner = tiles.filter(([x, y]) => x >= 3 && y >= 3 && x < W - 3 && y < H - 3);
    if (!inner.length) return null;
    const [mx, my] = inner.reduce((s, [x, y]) => [s[0] + x / inner.length, s[1] + y / inner.length], [0, 0]);
    const [cx, cy] = inner.reduce((b, t) => Math.hypot(t[0] - mx, t[1] - my) < Math.hypot(b[0] - mx, b[1] - my) ? t : b);
    let best = null;
    for (let i = 0; i < W * H; i++) {
      if (!reach[i] || busy[i] || layers.Detail[i] && layers.Detail[i] !== C + K.deck) continue;
      const x = i % W, y = Math.floor(i / W), dist = Math.hypot(x - cx, y - cy);
      if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) continue;
      if (!best || dist < best[0]) best = [dist, x, y];
    }
    return best && best[0] < reach2 ? [best[1], best[2]] : null;
  };
  const labels = [];
  const seenNames = new Set();
  const rank = { water: 0, square: 1, park: 2, street: 3 };
  const queue = [...named].sort((a, b) => rank[a.kind] - rank[b.kind] || b.weight - a.weight);
  // One of each kind first, then the rest by weight.
  const firsts = Object.keys(rank).map(r => queue.find(n => n.kind === r)).filter(Boolean);
  for (const pick of [...firsts, ...queue.filter(n => !firsts.includes(n)).sort((a, b) => b.weight - a.weight)]) {
    // "Gardens" or "Car Park" on its own names nothing: OSM uses them for unnamed college gardens and yards.
    if (seenNames.has(pick.name) || /^(the )?(gardens?|park|green|square|lawn|quad|car park|garden centre)$/i.test(pick.name.trim())) continue;
    seenNames.add(pick.name);
    // A canal between buildings may only be reachable from a towpath a little way off.
    const spot = nearestOpen(pick.tiles) ?? (pick.kind === "water" ? nearestOpen(pick.tiles, 10) : null);
    if (!spot || labels.some(l => Math.hypot(l[0] - spot[0], l[1] - spot[1]) < 8)) continue;
    labels.push([...spot, pick.name]);
    if (labels.length >= 5) break;
  }
  for (const [x, y, name] of labels) point(name, x * 16 + 8, y * 16 + 8, [prop("label", true)]);

  // Residents on the pavements and squares, a few walking short beats.
  const people = [];
  for (let y = 2; y < H - 1; y += 2) for (let x = 2; x < W - 3; x += 3) {
    const i = at(x, y);
    if (!reach[i] || busy[i] || layers.Detail[i] || !["yard", "plaza", "green", "path"].includes(kind[i])) continue;
    people.push([x, y]);
  }
  const count = Math.min(14, people.length);
  for (let n = 0; n < count; n++) {
    const [x, y] = people[Math.floor((n * people.length) / count + (hash(n, 3, 1) % Math.max(1, Math.floor(people.length / count))))] ?? people[n];
    const npc = ["architect", "vendor", "kid", "librarian", "gardener", "mechanic", "postie", "cat"][n % 8];
    const name = npc === "cat" ? "Neighbourhood cat" : ["Local walker", "Market trader", "Student", "Reader", "Gardener", "Commuter", "Postie"][n % 7];
    const o = point(name, x * 16 + 8, y * 16 + 10, [prop("npc", npc), prop("speed", 0), prop("lines", npc === "cat" ? "Mrrp." : locals[d.id][n % 3])]);
    const walk = [1, 2, 3].every(dx => ok(x + dx, y) && reach[at(x + dx, y)] && !layers.Detail[at(x + dx, y)] && !busy[at(x + dx, y)]);
    if (walk) { delete o.point; o.polyline = [{ x: 0, y: 0 }, { x: 40, y: 0 }]; o.properties.find(p => p.name === "speed").value = 9 + (n % 5); }
    claim(x, y, 1, 1);
  }

  // Traffic: cars and buses along the real streets, trains and trams on the lines, boats on the river.
  const pixel = line => line.map(([x, y]) => [Math.round(x * 16 * 10) / 10, Math.round(y * 16 * 10) / 10]);
  const vehicle = (name, line, properties) => {
    const pts = pixel(line);
    const o = object(name, pts[0][0], pts[0][1], 0, 0, properties);
    o.polyline = pts.map(([x, y]) => ({ x: Math.round((x - pts[0][0]) * 10) / 10, y: Math.round((y - pts[0][1]) * 10) / 10 }));
  };
  let cars = 0;
  for (const lane of lanes.filter(l => l.kind === "car").sort((a, b) => b.major - a.major || lineLength(b.line) - lineLength(a.line))) {
    if (cars >= 9) break;
    for (const side of lane.major ? [1, -1] : [1]) {
      const model = carKinds[(cars + hash(cars, 1, 1)) % carKinds.length];
      // Two on a main road, half a lap apart, so one is always coming each way.
      vehicle(model === "bus" ? "Bus" : model === "cab" ? "Taxi" : "Car", lane.line, [
        prop("vehicle", model === "bus" ? "bus" : model === "cab" ? "taxi" : "car"), prop("speed", lane.speed * (model === "bus" ? 0.8 : 1)),
        prop("start", ((hash(cars, 2, 2) % 50) / 100 + (side < 0 ? 0.5 : 0)) % 1)]);
      cars++;
    }
  }
  for (const lane of lanes.filter(l => l.kind === "train" || l.kind === "tram").sort((a, b) => lineLength(b.line) - lineLength(a.line)).slice(0, 2))
    vehicle(lane.kind === "tram" ? "Tram" : "Train", lane.line, [prop("vehicle", lane.kind), prop("speed", lane.speed), prop("start", 0.3)]);
  for (const lane of lanes.filter(l => l.kind === "boat").sort((a, b) => lineLength(b.line) - lineLength(a.line)).slice(0, 2))
    vehicle(d.id === "oxford" ? "Punt" : "Boat", lane.line, [prop("vehicle", d.id === "oxford" ? "punt" : "boat"), prop("speed", lane.speed), prop("start", 0.5)]);
  if (d.id === "london" || d.id === "cardiff") {
    // A helicopter circling high over the river.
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
  console.log(`${d.id}: ${buildings.length} buildings, ${fronts.size} frontages, ${labels.map(l => l[2]).join(" · ")}`);
}
writeFileSync("src/village/landmarks.json", JSON.stringify(places, null, 1) + "\n");
