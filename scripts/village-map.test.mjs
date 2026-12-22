import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { alongRoute, canStand, clearLine, doorAt, exitAt, findPath, placeAt, readVillage } from "../src/village/tiled.ts";

const load = (path) => JSON.parse(readFileSync(path, "utf8"));
const map = load("public/village/village.tmj");
const village = readVillage(map);
const interiorNames = ["workshop", "library", "post-office"];
const interiors = Object.fromEntries(
  interiorNames.map((name) => [name, readVillage(load(`public/village/interiors/${name}.tmj`))]),
);

/** Flood-fill walkable feet positions on a 2px grid from the spawn point. */
function reachable(area = village) {
  const key = ([x, y]) => `${x},${y}`;
  const start = area.spawn.map(Math.round);
  const seen = new Set([key(start)]);
  const queue = [start];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const next of [[x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2]]) {
      if (seen.has(key(next)) || !canStand(area, ...next)) continue;
      seen.add(key(next));
      queue.push(next);
    }
  }
  return [...seen].map((s) => s.split(",").map(Number));
}

test("the Tiled maps have the expected layers and an embedded tileset", () => {
  for (const path of ["public/village/village.tmj", ...interiorNames.map((n) => `public/village/interiors/${n}.tmj`)]) {
    const data = load(path);
    assert.deepEqual(data.layers.map((l) => l.name), ["Ground", "Detail", "Above", "Objects"], path);
    assert.equal(data.tilesets.length, 1, "Phaser needs the tileset embedded in the map");
    assert.equal(data.tilesets[0].name, "village");
  }
});

test("map dimensions, painted tiles and scenery atlas agree", () => {
  for (const path of ["public/village/village.tmj", ...interiorNames.map(n => `public/village/interiors/${n}.tmj`)]) {
    const data=load(path), tileset=data.tilesets[0];
    const atlas=readFileSync("public/village/tiles.png");
    assert.equal(tileset.imagewidth,atlas.readUInt32BE(16));
    assert.equal(tileset.imageheight,atlas.readUInt32BE(20));
    assert.equal(tileset.tilecount, tileset.imagewidth / data.tilewidth * tileset.imageheight / data.tileheight);
    for (const layer of data.layers.filter(l => l.type === "tilelayer")) {
      assert.equal(layer.data.length,data.width*data.height, `${path}: ${layer.name} bounds`);
      for (const gid of layer.data) assert.ok(Number.isInteger(gid) && gid>=0 && gid<=tileset.tilecount, `${path}: invalid tile ${gid}`);
    }
  }
});

test("work, writing and contact each have a building with an interior", () => {
  const buildings = village.places.filter((p) => p.interior);
  assert.deepEqual(buildings.map((b) => b.interior).sort(), [...interiorNames].sort());
  assert.ok(!village.indoor);
  for (const name of interiorNames) assert.ok(interiors[name].indoor, name);
  assert.equal(
    village.places.some((p) => p.interior === "studio" || p.link === "/about/"),
    false,
    "the studio cottage remains scenery and has no About doorway",
  );
});

test("the engineer spawns on open ground away from any door", () => {
  assert.ok(canStand(village, ...village.spawn));
  assert.equal(doorAt(village, ...village.spawn), undefined);
});

test("every building door can be reached by walking from spawn", () => {
  const positions = reachable();
  for (const building of village.places.filter((p) => p.interior)) {
    assert.ok(
      positions.some(([x, y]) => doorAt(village, x, y)?.interior === building.interior),
      `${building.name} door is unreachable`,
    );
  }
});

test("inside every building: objects are reachable, link to real pages, and the door mat leads out", () => {
  for (const [name, room] of Object.entries(interiors)) {
    assert.ok(canStand(room, ...room.spawn), `${name} spawn`);
    const positions = reachable(room);
    const links = room.places.filter((p) => p.link);
    assert.ok(links.length >= 1, `${name} has something to open`);
    for (const place of links) {
      assert.ok(positions.some(([x, y]) => doorAt(room, x, y) === place), `${name}: ${place.name} unreachable`);
      const page = `dist${place.link}index.html`;
      assert.ok(existsSync(page), `${name}: ${place.link} is not a built page`);
    }
    assert.ok(positions.some(([x, y]) => exitAt(room, x, y)), `${name}: can't reach the door mat`);
    assert.equal(exitAt(room, ...room.spawn), undefined, `${name}: spawning on the mat would bounce you out`);
  }
});

test("the workshop has a bench for each case study", () => {
  const links = interiors.workshop.places.map((p) => p.link).filter(Boolean).sort();
  assert.deepEqual(links, ["/work/", "/work/ai-structures/", "/work/heathrow-surveying-app/", "/work/stage-2-carbon-tool/"]);
});

test("villagers have routes on walkable ground and something to say", () => {
  const people = [village, ...Object.values(interiors)].flatMap((area) =>
    area.villagers.map((v) => ({ area, v })));
  assert.ok(people.length >= 10, `${people.length} villagers`);
  for (const { area, v } of people) {
    assert.ok(v.lines.length > 0, `${v.name} has lines`);
    if (v.kind === "duck") continue; // ducks swim on the stream
    for (const [i, [x,y]] of v.points.entries()) {
      assert.ok(canStand(area,x,y), `${v.name} stands on open ground at ${x},${y}`);
      if (!i) continue;
      const [px,py]=v.points[i-1], steps=Math.ceil(Math.hypot(x-px,y-py)/2);
      for (let k=1;k<steps;k++) assert.ok(canStand(area,px+(x-px)*k/steps,py+(y-py)*k/steps),
        `${v.name} route crosses an obstacle between ${px},${py} and ${x},${y}`);
    }
  }
});

test("the cottage lane, church porch and sheep pasture are reachable across the bridge", () => {
  const positions = reachable();
  const near = (px, py) => positions.some(([x, y]) => Math.abs(x - px) <= 2 && Math.abs(y - py) <= 2);
  for (const [x, y] of [[41, 11], [50, 11], [55, 13], [54, 21], [48, 23], [45, 31], [54, 30], [6, 32], [27, 30]])
    assert.ok(near(x * 16 + 8, y * 16 + 8), `destination at ${x},${y}`);
  for (const [x, y] of [[39, 7], [47, 7], [55, 8], [55, 18]])
    assert.equal(canStand(village, x * 16 + 8, y * 16 + 8), false, `stone buildings/walls at ${x},${y}`);

});

test("construction robots stay on clear ground and survey drones stay within the map", () => {
  assert.equal(village.actors.filter(a => a.kind === "rover").length,2);
  assert.equal(village.actors.filter(a => a.kind === "drone").length,2);
  for (const actor of village.actors) {
    const route=actor.loop ? [...actor.points, actor.points[0]] : actor.points;
    for (const [i,[x,y]] of route.entries()) {
      assert.ok(x>=16 && y>=16 && x<village.width*village.tile-16 && y<village.height*village.tile-16, `${actor.name}: bounds`);
      if (actor.kind !== "rover") continue;
      assert.ok(canStand(village,x,y),`${actor.name}: endpoint at ${x},${y}`);
      if (!i) continue;
      const [px,py]=route[i-1], steps=Math.ceil(Math.hypot(x-px,y-py)/2);
      for (let k=1;k<steps;k++) assert.ok(canStand(village,px+(x-px)*k/steps,py+(y-py)*k/steps), `${actor.name}: obstructed route`);
    }
  }
});

test("character routes ping-pong or loop", () => {
  const line = [[0, 0], [10, 0]];
  assert.deepEqual(alongRoute(line, 4, false), { x: 4, y: 0, dx: 1, dy: 0 });
  assert.deepEqual(alongRoute(line, 14, false), { x: 6, y: 0, dx: -1, dy: -0 });
  const square = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.equal(alongRoute(square, 35, true).x, 0);
  assert.equal(alongRoute(square, 35, true).y, 5);
});

test("street lamps, cottage windows and chimneys light and animate the village", () => {
  assert.ok(village.lights.length >= 30, `${village.lights.length} lights`);
  for (const light of village.lights) assert.ok(light.radius > 0 && light.color > 0);
  assert.equal(village.smoke.length, 9);
  for (const name of interiorNames) assert.ok(interiors[name].lights.length > 0, `${name} is lit`);
});

test("buildings and water block movement; the bridge does not", () => {
  for (const { name, rect: [x, y, w] } of village.places) {
    assert.equal(canStand(village, x + w / 2, y + 24), false, name);
    assert.equal(placeAt(village, x + w / 2, y + 24)?.name, name);
  }
  const t = village.tile;
  assert.equal(canStand(village, 31 * t + 8, 6 * t + 8), false, "stream");
  assert.ok(canStand(village, 31 * t + 8, 15 * t), "bridge deck");
  assert.ok(canStand(village, 36 * t, 15 * t), "far bank via bridge");
});


const districts = ["derby", "nottingham", "leeds", "cardiff", "reading", "london", "oxford"];
for (const id of districts) test(`${id} is a complete village-sized district with reachable neighbourhoods`, () => {
  const map = load(`public/village/cities/${id}.tmj`);
  const area = readVillage(map);
  assert.equal(map.width, 64);
  assert.equal(map.height, 36);
  assert.ok(canStand(area, ...area.spawn), "arrival is open ground");
  for (const layer of map.layers.filter(l => l.data)) {
    assert.equal(layer.data.length, map.width * map.height);
    for (const gid of layer.data) assert.ok(gid === 0 || map.tilesets.some(t => gid >= t.firstgid && gid < t.firstgid + t.tilecount), `valid tile ${gid}`);
  }
  const objects = map.layers.flatMap(l => l.objects ?? []);
  const buildings = objects.filter(o => o.properties?.some(p => p.name === "scenery"));
  assert.ok(buildings.length >= 10, "a full neighbourhood, not a single landmark");
  assert.ok(area.villagers.length >= 8, "residents inhabit the district");
  assert.ok(area.labels.length >= 3, "distinct neighbourhoods to discover");
  const positions = reachable(area);
  assert.ok(positions.length > 35000, "substantial explorable ground");
  for (const label of area.labels) assert.ok(positions.some(([x,y]) => Math.hypot(x-label.x,y-label.y)<32), `${label.name} reachable`);
  for (const place of area.places) {
    assert.ok(existsSync(`public/village/landmarks/${place.landmark}.png`));
    assert.ok(positions.some(([x,y]) => doorAt(area,x,y) === place), `${place.name} reading spot reachable`);
  }
  for (const npc of area.villagers) {
    for (let i=0;i<npc.points.length;i++) {
      const a=npc.points[Math.max(0,i-1)], b=npc.points[i];
      const steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));
      for(let k=0;k<=steps;k++) assert.ok(canStand(area,a[0]+(b[0]-a[0])*k/steps,a[1]+(b[1]-a[1])*k/steps), `${npc.name} has a clear route`);
    }
  }
  const quadrants = new Set(positions.map(([x,y]) => `${Math.floor(x/512)},${Math.floor((y-1)/288)}`));
  assert.equal(quadrants.size,4,"all four parts of the district can be explored");
});
test("Cotswolds retains its original full area without landmark plots", () => {
  assert.equal(village.width,64);
  assert.equal(village.height,36);
  assert.equal(village.places.filter(p=>p.landmark).length,0);
});

test("one world map holds every place, all reachable on foot from the Cotswolds", () => {
  const map = load("public/village/world.tmj");
  const world = readVillage(map);
  assert.deepEqual(world.regions.map(r => r.id).sort(), ["cardiff","cotswolds","derby","leeds","london","nottingham","oxford","peak-district","reading"]);
  for (const layer of map.layers.filter(l => l.data)) assert.equal(layer.data.length, map.width * map.height);
  // No two places overlap.
  for (const [i, a] of world.regions.entries()) for (const b of world.regions.slice(i + 1)) {
    const [ax, ay, aw, ah] = a.rect, [bx, by, bw, bh] = b.rect;
    assert.ok(ax + aw <= bx || bx + bw <= ax || ay + ah <= by || by + bh <= ay, `${a.id} overlaps ${b.id}`);
  }
  // Coarse flood fill (4px grid) across the whole world.
  const step = 4, gw = Math.floor(map.width * 16 / step), gh = Math.floor(map.height * 16 / step);
  const seen = new Uint8Array(gw * gh);
  const start = world.spawn.map(v => Math.round(v / step));
  const queue = [start]; seen[start[1] * gw + start[0]] = 1;
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [nx, ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) {
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh || seen[ny * gw + nx] || !canStand(world, nx * step, ny * step)) continue;
      seen[ny * gw + nx] = 1; queue.push([nx, ny]);
    }
  }
  const reached = (px, py, r = 12) => {
    for (let y = Math.floor((py - r) / step); y <= Math.ceil((py + r) / step); y++)
      for (let x = Math.floor((px - r) / step); x <= Math.ceil((px + r) / step); x++)
        if (x >= 0 && y >= 0 && x < gw && y < gh && seen[y * gw + x]) return true;
    return false;
  };
  for (const region of world.regions) {
    const arrival = world.arrivals[region.id];
    assert.ok(arrival && canStand(world, ...arrival), `${region.id} has a clear arrival point`);
    assert.ok(reached(...arrival), `${region.id} can be walked to from the Cotswolds`);
  }
  for (const label of world.labels) assert.ok(reached(label.x,label.y,24), `${label.name} can be walked to`);
  for (const place of world.places) {
    const [x, y, w, h] = place.rect;
    assert.ok(reached(x + w / 2, y + h + 1, 16), `${place.name} can be reached`);
  }
  for (const npc of world.villagers.filter(v => v.kind !== "duck")) for (const [x, y] of npc.points)
    assert.ok(canStand(world, x, y), `${npc.name} stands on open ground at ${x},${y}`);
});

test("tap-to-walk finds a walkable route, snapping taps on water or walls to the nearest open ground", () => {
  const world = readVillage(load("public/village/world.tmj"));
  const walkable = (from, route, area = world) => {
    let at = from;
    for (const leg of route) { assert.ok(clearLine(area, at, leg), `blocked leg ${at} → ${leg}`); at = leg; }
  };
  // Right across the country, from the Cotswolds square to Westminster.
  const london = findPath(world, world.spawn, world.arrivals.london);
  assert.ok(london && london.length > 1, "a route to London");
  walkable(world.spawn, london);
  assert.ok(Math.hypot(london.at(-1)[0] - world.arrivals.london[0], london.at(-1)[1] - world.arrivals.london[1]) < 8);
  // Across the Severn, which can only be crossed by the bridge.
  const cardiff = findPath(world, world.spawn, world.arrivals.cardiff);
  assert.ok(cardiff); walkable(world.spawn, cardiff);
  // A tap in the middle of a river or on a building lands on open ground nearby.
  const village = world.regions.find(r => r.id === "cotswolds").rect;
  for (const tap of [[village[0] + 31 * 16 + 8, village[1] + 6 * 16 + 8], [village[0] + 39 * 16 + 8, village[1] + 7 * 16 + 8]]) {
    assert.equal(canStand(world, ...tap), false);
    const route = findPath(world, world.spawn, tap);
    assert.ok(route, `route towards ${tap}`);
    walkable(world.spawn, route);
    assert.ok(canStand(world, ...route.at(-1)));
    assert.ok(Math.hypot(route.at(-1)[0] - tap[0], route.at(-1)[1] - tap[1]) < 6 * 8 * 1.5, "ends close to the tap");
  }
  // Inside a room, too.
  const room = interiors.workshop;
  const inside = findPath(room, room.spawn, [room.spawn[0] + 40, room.spawn[1] - 30]);
  assert.ok(inside); walkable(room.spawn, inside, room);
});

test("one souvenir lies in each place, on open ground you can walk to", async () => {
  const { souvenirs } = await import("../src/village/souvenirs.ts");
  const world = readVillage(load("public/village/world.tmj"));
  assert.deepEqual(world.souvenirs.map(s => s.id).sort(), souvenirs.map(s => s.id).sort());
  for (const item of world.souvenirs) {
    const region = world.regions.find(r => r.id === item.id);
    const [rx, ry, rw, rh] = region.rect;
    assert.ok(item.x >= rx && item.x < rx + rw && item.y >= ry && item.y < ry + rh, `${item.id} souvenir is in ${region.name}`);
    assert.ok(canStand(world, item.x, item.y), `${item.id} souvenir is on open ground`);
    const route = findPath(world, world.spawn, [item.x, item.y]);
    assert.ok(route, `${item.id} souvenir is reachable`);
    assert.ok(Math.hypot(route.at(-1)[0] - item.x, route.at(-1)[1] - item.y) < 8, `${item.id}: the route ends on the souvenir`);
  }
  const sheet = readFileSync("public/village/souvenirs.png");
  assert.equal(sheet.readUInt32BE(16), souvenirs.length * 16, "an icon per souvenir");
});


test("Peak District has a full walking landscape, reachable sights and clear resident routes", () => {
  const map = load("public/village/cities/peak-district.tmj");
  const area = readVillage(map);
  assert.equal(area.width,64); assert.equal(area.height,36);
  assert.ok(canStand(area,...area.spawn));
  assert.equal(area.labels.length,5);
  const positions = reachable(area);
  for (const label of area.labels) assert.ok(positions.some(([x,y])=>Math.hypot(x-label.x,y-label.y)<24), `${label.name} reachable`);
  for (const place of area.places) assert.ok(positions.some(([x,y])=>doorAt(area,x,y)===place), `${place.name} story reachable`);
  for (const npc of area.villagers) {
    assert.ok(npc.lines.length);
    for (const [i,p] of npc.points.entries()) assert.ok(canStand(area,...p) && clearLine(area,npc.points[Math.max(0,i-1)],p), `${npc.name} route clear`);
  }
  assert.ok(canStand(area,33*16+8,20*16+8), "stepping stones cross the river");
  assert.equal(canStand(area,33*16+8,24*16+8),false,"river outside crossing stays solid");
  for (const layer of map.layers.filter(l=>l.data)) for(const gid of layer.data) assert.ok(gid===0||map.tilesets.some(t=>gid>=t.firstgid&&gid<t.firstgid+t.tilecount),`valid tile ${gid}`);
});

test("country stops have residents, clear routes and working atlas dimensions", () => {
  const map=load("public/village/world.tmj"),world=readVillage(map);
  const stops=map.layers.flatMap(l=>l.objects??[]).filter(o=>o.properties?.some(p=>p.name==='country-stop'));
  assert.equal(stops.length,9);
  for(const npc of world.villagers.filter(v=>['Farmer','Trail walker','Neighbour'].includes(v.name))) {
    for(const [i,p]of npc.points.entries()) assert.ok(clearLine(world,npc.points[Math.max(0,i-1)],p),`${npc.name} clear country route`);
  }
  const atlas=readFileSync('public/village/city-tiles.png');
  const tiles=map.tilesets.find(t=>t.name==='city');
  assert.equal(tiles.imagewidth,atlas.readUInt32BE(16));assert.equal(tiles.imageheight,atlas.readUInt32BE(20));
});

test("every exported sheet carries the Field Book colour grade", async () => {
  const { grade, sheets } = await import("./art/field-book-grade.mjs");
  const ledger = JSON.parse(readFileSync("scripts/art/field-book-grade.json", "utf8"));
  const { createHash } = await import("node:crypto");
  for (const sheet of sheets) {
    const hash = createHash("sha256").update(readFileSync(`public/village/${sheet}`)).digest("hex").slice(0, 16);
    assert.equal(ledger[sheet], hash, `${sheet} was exported without node scripts/art/field-book-grade.mjs`);
  }
  // The grade settles lights on paper and darks on ink, and warms brick toward the orange.
  const [r, g, b] = grade([0xc9, 0x87, 0x6a]);
  assert.ok(r > g && r - b > 0x60, "brick leans to the Field Book orange");
  assert.deepEqual(grade([0xff, 0xff, 0xff]).map(v => v > 0xe8), [true, true, true]);
});
