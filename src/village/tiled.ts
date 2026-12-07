/**
 * Reads the Tiled maps in public/village/ (the village and building interiors).
 * Kept free of Phaser so Node tests can load it directly.
 */
export type Rect = [x: number, y: number, w: number, h: number];
type Property = { name: string; value: unknown };
export interface TiledMap {
  width: number;
  height: number;
  tilewidth: number;
  layers: {
    name: string;
    type: string;
    data?: number[];
    objects?: {
      name: string;
      x: number;
      y: number;
      width: number;
      height: number;
      polyline?: { x: number; y: number }[];
      properties?: Property[];
    }[];
  }[];
  tilesets: { firstgid: number; tiles?: { id: number; properties?: Property[] }[] }[];
  properties?: Property[];
}
/**
 * Something the engineer can use: a building to go into (`interior`), a page of
 * the site to open (`link`), or the door mat that leads back outside (`exit`).
 */
export interface Place {
  name: string;
  rect: Rect;
  interior?: string;
  link?: string;
  exit?: boolean;
  landmark?: string;
  city?: string;
  story?: string;
}
export interface Villager {
  /** Sprite in villagers.png, or "sheep" frames in the scenery atlas. */
  kind: string;
  name: string;
  points: [number, number][];
  speed: number;
  lines: string[];
}
export interface Village {
  width: number;
  height: number;
  tile: number;
  /** One byte per tile: 1 where the engineer's feet cannot go. */
  blocked: Uint8Array;
  spawn: [number, number];
  places: Place[];
  labels: { name: string; x: number; y: number }[];
  villagers: Villager[];
  /** Chimneys that puff smoke. */
  smoke: [number, number][];
  /** Interiors are lit indoors and have no day/night colour grade. */
  indoor: boolean;
  actors: Actor[];
  /** Glowing light sources (lamps, floodlights, lit windows) that switch on at dusk. */
  lights: Light[];
  /** Named parts of the world map (each city), in pixels. */
  regions: { id: string; name: string; rect: Rect }[];
  /** Where travelling to a region puts the engineer. */
  arrivals: Record<string, [number, number]>;
  /** Keepsakes lying on the ground, by souvenir id. */
  souvenirs: { id: string; x: number; y: number }[];
  /** Cars, trains, boats and aircraft. */
  vehicles: Vehicle[];
}
export const vehicleKinds = ["car", "taxi", "van", "bus", "lorry", "coach", "train", "tram", "boat", "punt", "plane", "helicopter"] as const;
/** Traffic: something that drives, sails or flies along a polyline drawn in Tiled. */
export interface Vehicle {
  kind: (typeof vehicleKinds)[number];
  name: string;
  points: [number, number][];
  /** Pixels per second along the route. */
  speed: number;
  /** Circle the route instead of going there and back. */
  loop: boolean;
  /** How far along the route it starts, 0–1. */
  start: number;
  /** Pixels left of the route's centre line it keeps to; two-lane town roads set 8. */
  lane?: number;
}
export interface Light {
  x: number;
  y: number;
  radius: number;
  /** 0xRRGGBB */
  color: number;
}
export const actorKinds = ["rover", "welder", "drone", "cargo", "crane"] as const;
/** An animated site worker following a route drawn as a polyline in Tiled. */
export interface Actor {
  kind: (typeof actorKinds)[number];
  name: string;
  points: [number, number][];
  /** Pixels per second along the route. */
  speed: number;
  /** Circle the route instead of going back and forth. */
  loop: boolean;
  /** Crane only: how far the hook lowers below the jib. */
  drop: number;
}

/** Layers whose tiles can block movement; "Above" is drawn over the player and never blocks. */
const solidLayers = ["Ground", "Detail"];

export function readVillage(map: TiledMap): Village {
  const flags = new Map<number, Set<string>>();
  const tileLights = new Map<number, { radius: number; color: unknown }>();
  for (const tileset of map.tilesets)
    for (const tile of tileset.tiles ?? []) {
      const radius = tile.properties?.find((p) => p.name === "light")?.value;
      if (typeof radius === "number")
        tileLights.set(tileset.firstgid + tile.id, {
          radius,
          color: tile.properties?.find((p) => p.name === "color")?.value,
        });
      const set = new Set(
        (tile.properties ?? []).filter((p) => p.value === true).map((p) => p.name),
      );
      flags.set(tileset.firstgid + tile.id, set);
    }
  const blocked = new Uint8Array(map.width * map.height);
  const walkable = new Uint8Array(map.width * map.height);
  for (const layer of map.layers) {
    if (!solidLayers.includes(layer.name) || !layer.data) continue;
    layer.data.forEach((gid, i) => {
      const tile = flags.get(gid & 0x1fffffff);
      if (tile?.has("collides")) blocked[i] = 1;
      if (tile?.has("walkable")) walkable[i] = 1;
    });
  }
  walkable.forEach((walk, i) => walk && (blocked[i] = 0));

  // Tile lights glow from near the top of their tile, where lanterns are drawn.
  const t = map.tilewidth;
  const lights: Light[] = [];
  for (const layer of map.layers)
    layer.data?.forEach((gid, i) => {
      const light = tileLights.get(gid & 0x1fffffff);
      if (light)
        lights.push({
          x: (i % map.width) * t + t / 2,
          y: Math.floor(i / map.width) * t + 6,
          radius: light.radius,
          color: parseColor(light.color),
        });
    });

  const objects = map.layers.flatMap((layer) => layer.objects ?? []);
  const property = (object: (typeof objects)[number], name: string) =>
    object.properties?.find((p) => p.name === name)?.value;
  const spawn = objects.find((object) => object.name === "spawn");
  // Landmark facades are solid; the twelve-pixel interaction apron stays open.
  for (const object of objects.filter(o => typeof property(o, "landmark") === "string")) {
    for (let y = Math.floor(object.y / t); y < Math.ceil((object.y + object.height - 28) / t); y++)
      for (let x = Math.floor(object.x / t); x < Math.ceil((object.x + object.width) / t); x++)
        blocked[y * map.width + x] = 1;
  }
  if (!spawn) throw new Error("Village map has no spawn point");
  return {
    width: map.width,
    height: map.height,
    tile: map.tilewidth,
    blocked,
    spawn: [spawn.x, spawn.y],
    regions: objects.filter(o => typeof property(o, "region") === "string")
      .map(o => ({ id: String(property(o, "region")), name: o.name, rect: [o.x, o.y, o.width, o.height] as Rect })),
    arrivals: Object.fromEntries(objects.filter(o => typeof property(o, "arrival") === "string")
      .map(o => [String(property(o, "arrival")), [o.x, o.y] as [number, number]])),
    souvenirs: objects.filter(o => typeof property(o, "souvenir") === "string")
      .map(o => ({ id: String(property(o, "souvenir")), x: o.x, y: o.y })),
    labels: objects.filter(o => property(o, "label") === true).map(o => ({ name: o.name, x: o.x, y: o.y })),
    places: objects.flatMap((object): Place[] => {
      const interior = property(object, "interior"), link = property(object, "link"), exit = property(object, "exit");
      const landmark = property(object, "landmark");
      if (typeof landmark !== "string" && typeof interior !== "string" && typeof link !== "string" && exit !== true) return [];
      return [{
        name: object.name,
        rect: [object.x, object.y, object.width, object.height],
        ...(typeof interior === "string" && { interior }),
        ...(typeof link === "string" && { link }),
        ...(exit === true && { exit }),
        ...(typeof landmark === "string" && { landmark, city: String(property(object, "city")), story: String(property(object, "story")) }),
      }];
    }),
    villagers: objects.flatMap((object): Villager[] => {
      const kind = property(object, "npc");
      if (typeof kind !== "string") return [];
      return [{
        kind,
        name: object.name,
        points: (object.polyline ?? [{ x: 0, y: 0 }]).map(({ x, y }): [number, number] => [object.x + x, object.y + y]),
        speed: Number(property(object, "speed") ?? 0),
        lines: String(property(object, "lines") ?? "").split("|").filter(Boolean),
      }];
    }),
    smoke: objects.filter((object) => property(object, "smoke") === true).map((o): [number, number] => [o.x, o.y]),
    indoor: map.properties?.find((p) => p.name === "indoor")?.value === true,
    lights: [
      ...lights,
      ...objects.flatMap((object): Light[] => {
        const radius = property(object, "light");
        return typeof radius === "number"
          ? [{ x: object.x, y: object.y, radius, color: parseColor(property(object, "color")) }]
          : [];
      }),
    ],
    vehicles: objects.flatMap((object): Vehicle[] => {
      const kind = property(object, "vehicle");
      if (!vehicleKinds.includes(kind as Vehicle["kind"]) || !object.polyline || object.polyline.length < 2) return [];
      return [{
        kind: kind as Vehicle["kind"],
        name: object.name,
        points: object.polyline.map(({ x, y }): [number, number] => [object.x + x, object.y + y]),
        speed: Number(property(object, "speed") ?? 30),
        loop: property(object, "loop") === true,
        start: Number(property(object, "start") ?? 0),
        ...(typeof property(object, "lane") === "number" && { lane: Number(property(object, "lane")) }),
      }];
    }),
    actors: objects.flatMap((object): Actor[] => {
      const kind = property(object, "actor");
      if (!actorKinds.includes(kind as Actor["kind"])) return [];
      const points = (object.polyline ?? [{ x: 0, y: 0 }]).map(
        ({ x, y }): [number, number] => [object.x + x, object.y + y],
      );
      return [{
        kind: kind as Actor["kind"],
        name: object.name,
        points,
        speed: Number(property(object, "speed") ?? 0),
        loop: property(object, "loop") === true,
        drop: Number(property(object, "drop") ?? 100),
      }];
    }),
  };
}

/** Tiled colours are "#rrggbb" or "#aarrggbb"; default to warm lamplight. */
function parseColor(value: unknown) {
  const hex = typeof value === "string" ? value.replace("#", "") : "";
  return hex.length >= 6 ? parseInt(hex.slice(-6), 16) : 0xffa94d;
}

/** Position along a route after travelling `distance`, ping-ponging or looping. */
export function alongRoute(points: [number, number][], distance: number, loop: boolean) {
  if (points.length < 2) return { x: points[0][0], y: points[0][1], dx: 0, dy: 0 };
  const route = loop ? [...points, points[0]] : points;
  const lengths = route.slice(1).map(([x, y], i) => Math.hypot(x - route[i][0], y - route[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  let d = distance % (loop ? total : total * 2);
  let direction = 1;
  if (!loop && d > total) {
    d = total * 2 - d;
    direction = -1;
  }
  for (let i = 0; i < lengths.length; i++) {
    if (d <= lengths[i] || i === lengths.length - 1) {
      const t = lengths[i] ? Math.min(1, d / lengths[i]) : 0;
      const [ax, ay] = route[i], [bx, by] = route[i + 1];
      return {
        x: ax + (bx - ax) * t,
        y: ay + (by - ay) * t,
        dx: ((bx - ax) / (lengths[i] || 1)) * direction,
        dy: ((by - ay) / (lengths[i] || 1)) * direction,
      };
    }
    d -= lengths[i];
  }
  return { x: route[0][0], y: route[0][1], dx: 0, dy: 0 };
}

/** Whether the engineer can stand with their feet at (x, y): a small box, as in classic top-down games. */
export function canStand(village: Village, x: number, y: number) {
  const { tile, width, height, blocked } = village;
  const left = Math.floor((x - 5) / tile), right = Math.floor((x + 4.99) / tile);
  const top = Math.floor((y - 3) / tile), bottom = Math.floor((y - 0.01) / tile);
  if (left < 0 || top < 0 || right >= width || bottom >= height) return false;
  for (let ty = top; ty <= bottom; ty++)
    for (let tx = left; tx <= right; tx++) if (blocked[ty * width + tx]) return false;
  return true;
}

/**
 * The building door or object the engineer is standing in front of: just below its
 * bottom-centre. Door mats (exits) are stepped on instead; see exitAt.
 */
export function doorAt(village: Village, x: number, y: number) {
  return village.places.find(({ rect: [rx, ry, rw, rh], exit }) => {
    const bottom = ry + rh;
    return !exit && Math.abs(x - (rx + rw / 2)) <= 20 && y >= bottom - 14 && y <= bottom + 2;
  });
}

/** The place drawn at a map position, for tapping a building or object. */
export function placeAt(village: Village, x: number, y: number) {
  return village.places.find(
    ({ rect: [rx, ry, rw, rh] }) => x >= rx && x < rx + rw && y >= ry && y < ry + rh,
  );
}

/** The door mat under the engineer's feet, if any. */
export function exitAt(village: Village, x: number, y: number) {
  return village.places.find(
    ({ rect: [rx, ry, rw, rh], exit }) => exit && x >= rx && x < rx + rw && y >= ry + 4 && y < ry + rh + 8,
  );
}

/** Pathfinding runs on a half-tile grid: fine enough for one-tile ginnels and bridges. */
const CELL = 8;
const walkGrids = new WeakMap<Village, { grid: Uint8Array; zone: Int32Array }>();
/** Open cells, and which connected patch of ground each belongs to (0 = blocked). */
function walkGrid(village: Village) {
  const cached = walkGrids.get(village);
  if (cached) return cached;
  const gw = (village.width * village.tile) / CELL, gh = (village.height * village.tile) / CELL;
  const grid = new Uint8Array(gw * gh);
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) grid[y * gw + x] = canStand(village, x * CELL + CELL / 2, y * CELL + CELL - 1) ? 1 : 0;
  const zone = new Int32Array(gw * gh);
  const stack: number[] = [];
  for (let i = 0, next = 1; i < grid.length; i++) {
    if (!grid[i] || zone[i]) continue;
    zone[i] = next; stack.push(i);
    while (stack.length) {
      const c = stack.pop()!, x = c % gw;
      for (const n of [x > 0 ? c - 1 : -1, x < gw - 1 ? c + 1 : -1, c - gw, c + gw])
        if (n >= 0 && n < grid.length && grid[n] && !zone[n]) { zone[n] = next; stack.push(n); }
    }
    next++;
  }
  const result = { grid, zone };
  walkGrids.set(village, result);
  return result;
}
const cellPoint = (i: number, gw: number): [number, number] => [(i % gw) * CELL + CELL / 2, Math.floor(i / gw) * CELL + CELL - 1];

/** Whether the engineer can walk in a straight line between two points. */
export function clearLine(village: Village, [ax, ay]: [number, number], [bx, by]: [number, number]) {
  const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 2);
  for (let k = 1; k <= steps; k++)
    if (!canStand(village, ax + ((bx - ax) * k) / steps, ay + ((by - ay) * k) / steps)) return false;
  return true;
}

/**
 * A walking route from `from` to the nearest reachable spot to `to`, as a few straight
 * legs (the start point is not included). Undefined when there is no way there.
 */
export function findPath(village: Village, from: [number, number], to: [number, number]): [number, number][] | undefined {
  const { grid, zone } = walkGrid(village);
  const gw = (village.width * village.tile) / CELL, gh = (village.height * village.tile) / CELL;
  const cellOf = ([x, y]: [number, number]) => {
    const cx = Math.max(0, Math.min(gw - 1, Math.floor(x / CELL))), cy = Math.max(0, Math.min(gh - 1, Math.floor((y - 1) / CELL)));
    return cy * gw + cx;
  };
  // The nearest open cell, spiralling out from a point.
  const nearestOpen = (i: number, radius: number, within = 0) => {
    const cx = i % gw, cy = Math.floor(i / gw);
    for (let r = 0; r <= radius; r++) {
      let best = -1, bestD = Infinity;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= gw || y >= gh || !grid[y * gw + x] || (within && zone[y * gw + x] !== within)) continue;
        const d = dx * dx + dy * dy;
        if (d < bestD) { bestD = d; best = y * gw + x; }
      }
      if (best >= 0) return best;
    }
    return -1;
  };
  const start = nearestOpen(cellOf(from), 2);
  if (start < 0) return undefined;
  // Only aim for ground that joins up with where the engineer stands: a tap inside a
  // walled garden walks to the nearest point outside it.
  const goal = nearestOpen(cellOf(to), 16, zone[start]);
  if (goal < 0) return undefined;
  const end: [number, number] = canStand(village, ...to) && cellOf(to) === goal ? to : cellPoint(goal, gw);
  if (start === goal) return [end];

  // A* with diagonal moves that never cut a blocked corner.
  const cost = new Float32Array(gw * gh).fill(Infinity);
  const came = new Int32Array(gw * gh).fill(-1);
  const closed = new Uint8Array(gw * gh);
  const gx = goal % gw, gy = Math.floor(goal / gw);
  const heuristic = (i: number) => {
    const dx = Math.abs((i % gw) - gx), dy = Math.abs(Math.floor(i / gw) - gy);
    return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
  };
  const heap: [number, number][] = [];
  const push = (item: [number, number]) => {
    heap.push(item);
    for (let i = heap.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]]; i = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
      }
    }
    return top;
  };
  cost[start] = 0;
  push([heuristic(start), start]);
  let expanded = 0;
  while (heap.length && expanded < 120000) {
    const [, i] = pop();
    if (closed[i]) continue;
    if (i === goal) break;
    closed[i] = 1; expanded++;
    const x = i % gw, y = Math.floor(i / gw);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
      const n = ny * gw + nx;
      if (!grid[n] || closed[n]) continue;
      if (dx && dy && (!grid[y * gw + nx] || !grid[ny * gw + x])) continue;
      const next = cost[i] + (dx && dy ? 1.414 : 1);
      if (next < cost[n]) { cost[n] = next; came[n] = i; push([next + heuristic(n), n]); }
    }
  }
  if (came[goal] < 0) return undefined;
  const cells: [number, number][] = [];
  for (let i = goal; i !== start; i = came[i]) cells.push(cellPoint(i, gw));
  cells.reverse();
  cells[cells.length - 1] = end;

  // Pull the route taut: keep only the corners a straight walk can't skip.
  const route: [number, number][] = [];
  let anchor = from;
  for (let i = 0; i < cells.length;) {
    let j = i;
    while (j + 1 < cells.length && clearLine(village, anchor, cells[j + 1])) j++;
    route.push(cells[j]);
    anchor = cells[j];
    i = j + 1;
  }
  return route;
}
