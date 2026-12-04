// Fetches the real geography the village is drawn from, out of OpenStreetMap via the Overpass API,
// and saves a compact copy beside this script so the maps rebuild offline and reproducibly.
//
//   node scripts/art/osm/fetch.mjs            every city district and the country between them
//   node scripts/art/osm/fetch.mjs london     one district
//   node scripts/art/osm/fetch.mjs britain    the country layer only
//
// Map data © OpenStreetMap contributors, available under the Open Database Licence (ODbL).
// The village credits it wherever the map is shown.
import { writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { districts, country } from "./places.mjs";

const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const AGENT = "field-book-village-map-builder/1.0";
const out = new URL("./data/", import.meta.url);
mkdirSync(out, { recursive: true });

async function overpass(query) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const url = ENDPOINTS[attempt % ENDPOINTS.length];
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "User-Agent": AGENT, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }),
      });
      if (response.ok) return (await response.json()).elements;
      console.warn(`${url}: ${response.status}, retrying`);
    } catch (error) {
      console.warn(`${url}: ${error.message}, retrying`);
    }
    await new Promise(r => setTimeout(r, 4000 * (attempt + 1)));
  }
  throw new Error("Overpass did not answer");
}

const round = v => Math.round(v * 1e5) / 1e5;
const pts = geometry => geometry.filter(Boolean).map(p => [round(p.lon), round(p.lat)]);

// Douglas–Peucker in degrees, scaled for latitude.
function simplify(line, tolerance) {
  if (line.length < 3) return line;
  const k = Math.cos((line[0][1] * Math.PI) / 180);
  const dist = (p, a, b) => {
    const [px, py, ax, ay, bx, by] = [p[0] * k, p[1], a[0] * k, a[1], b[0] * k, b[1]];
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len)) : 0;
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  };
  const keep = new Uint8Array(line.length); keep[0] = keep[line.length - 1] = 1;
  const stack = [[0, line.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let best = -1, index = -1;
    for (let i = a + 1; i < b; i++) { const d = dist(line[i], line[a], line[b]); if (d > best) [best, index] = [d, i]; }
    if (best > tolerance) { keep[index] = 1; stack.push([a, index], [index, b]); }
  }
  return line.filter((_, i) => keep[i]);
}

// Join a multipolygon's member ways end to end into closed rings.
function rings(members) {
  const open = members.filter(m => m.type === "way" && m.geometry?.length).map(m => pts(m.geometry));
  const done = [];
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  while (open.length) {
    let ring = open.shift();
    let grew = true;
    while (!same(ring[0], ring.at(-1)) && grew) {
      grew = false;
      for (let i = 0; i < open.length; i++) {
        const w = open[i];
        if (same(ring.at(-1), w[0])) ring = ring.concat(w.slice(1));
        else if (same(ring.at(-1), w.at(-1))) ring = ring.concat(w.slice(0, -1).reverse());
        else if (same(ring[0], w.at(-1))) ring = w.concat(ring.slice(1));
        else if (same(ring[0], w[0])) ring = w.slice(1).reverse().concat(ring);
        else continue;
        open.splice(i, 1); grew = true; break;
      }
    }
    done.push(ring);
  }
  return done;
}

// Sutherland–Hodgman against an axis-aligned box. Even-odd filling stays correct for concave rings.
function clip(ring, [w, s, e, n]) {
  const edges = [
    [p => p[0] >= w, (a, b) => [w, a[1] + (b[1] - a[1]) * (w - a[0]) / (b[0] - a[0])]],
    [p => p[0] <= e, (a, b) => [e, a[1] + (b[1] - a[1]) * (e - a[0]) / (b[0] - a[0])]],
    [p => p[1] >= s, (a, b) => [a[0] + (b[0] - a[0]) * (s - a[1]) / (b[1] - a[1]), s]],
    [p => p[1] <= n, (a, b) => [a[0] + (b[0] - a[0]) * (n - a[1]) / (b[1] - a[1]), n]],
  ];
  let list = ring;
  for (const [inside, cut] of edges) {
    const input = list; list = [];
    for (let i = 0; i < input.length; i++) {
      const a = input[i], b = input[(i + 1) % input.length];
      if (inside(b)) { if (!inside(a)) list.push(cut(a, b)); list.push(b); }
      else if (inside(a)) list.push(cut(a, b));
    }
    if (!list.length) break;
  }
  return list.map(([x, y]) => [round(x), round(y)]);
}

// What each OSM element becomes in the village.
function classify(t) {
  if (t.building && t.building !== "no") {
    const civic = /cathedral|church|chapel|civic|public|government|university|college|museum|castle|train_station|palace/.test(t.building)
      || /place_of_worship|townhall|university|college|library|courthouse/.test(t.amenity ?? "") || t.historic;
    const big = /commercial|office|retail|hotel|apartments|industrial|warehouse|hospital/.test(t.building);
    return { k: "building", s: civic ? "civic" : big ? "big" : "house" };
  }
  if (t.highway) {
    if (t.area === "yes" || t["area:highway"]) return { k: "plaza" };
    const h = t.highway;
    if (/^(motorway|trunk|primary|secondary)(_link)?$/.test(h)) return { k: "road", s: "major" };
    if (/^(tertiary|tertiary_link|residential|unclassified|living_street)$/.test(h)) return { k: "road", s: "minor" };
    if (h === "service") return { k: "road", s: "service" };
    if (/^(pedestrian)$/.test(h)) return { k: "foot", s: "wide" };
    if (/^(footway|path|cycleway|steps|bridleway|track)$/.test(h)) return { k: "foot" };
    return null;
  }
  if (t["area:highway"]) return { k: "plaza" };
  if (t.railway) return /^(rail|light_rail|tram|narrow_gauge)$/.test(t.railway) ? { k: "rail", s: t.railway } : t.railway === "platform" ? { k: "plaza" } : null;
  if (t.public_transport === "platform") return { k: "plaza" };
  if (t.waterway === "riverbank" || t.natural === "water" || t.landuse === "basin" || t.landuse === "reservoir" || t.water) return { k: "water" };
  if (/^(river|canal)$/.test(t.waterway ?? "")) return { k: "stream", s: t.waterway };
  if (t.place === "square") return { k: "plaza" };
  if (/^(park|garden|common|recreation_ground|playground|nature_reserve|dog_park)$/.test(t.leisure ?? "")
    || /^(grass|recreation_ground|village_green|meadow|cemetery|allotments|flowerbed)$/.test(t.landuse ?? "")
    || /^(grassland|heath)$/.test(t.natural ?? "") || t.amenity === "grave_yard") return { k: "green", s: t.landuse === "allotments" ? "allotments" : t.leisure ?? t.landuse };
  if (/^(pitch|sports_centre|stadium|track)$/.test(t.leisure ?? "")) return { k: "green", s: "pitch" };
  if (/^(wood|scrub)$/.test(t.natural ?? "") || t.landuse === "forest") return { k: "wood" };
  if (t.amenity === "parking") return { k: "parking" };
  return null;
}

async function district(place) {
  const [w, s, e, n] = place.bbox;
  const pad = 0.25; // keep a margin so polygons that cross the edge still clip cleanly
  const box = [w - (e - w) * pad, s - (n - s) * pad, e + (e - w) * pad, n + (n - s) * pad];
  const b = `(${box[1]},${box[0]},${box[3]},${box[2]})`;
  const query = `[out:json][timeout:180];(
    way["building"]${b}; relation["building"]${b};
    way["highway"]${b};
    way["railway"~"^(rail|light_rail|tram|platform)$"]${b};
    way["public_transport"="platform"]${b};
    way["waterway"~"^(river|canal|riverbank)$"]${b};
    way["natural"~"^(water|wood|scrub|grassland|heath|tree_row)$"]${b}; relation["natural"="water"]${b};
    way["water"]${b};
    way["leisure"]${b}; relation["leisure"~"^(park|garden|common)$"]${b};
    way["landuse"]${b}; relation["landuse"~"^(grass|recreation_ground|forest|cemetery)$"]${b};
    way["amenity"~"^(parking|grave_yard)$"]${b};
    way["place"="square"]${b}; way["area:highway"]${b};
    node["natural"="tree"]${b};
    node["highway"~"^(street_lamp|crossing|bus_stop|traffic_signals)$"]${b};
    node["amenity"~"^(bench|telephone|post_box|bicycle_parking|fountain|drinking_water)$"]${b};
  );out geom;`;
  const elements = await overpass(query);
  const features = [];
  const points = [];
  for (const el of elements) {
    const t = el.tags ?? {};
    if (el.type === "node") {
      const kind = t.natural === "tree" ? "tree" : t.highway ?? t.amenity;
      points.push({ k: kind, p: [round(el.lon), round(el.lat)], ...(t.name && { n: t.name }) });
      continue;
    }
    const c = classify(t);
    if (!c) continue;
    if (t.tunnel && t.tunnel !== "no" || t.layer && +t.layer < 0 && c.k !== "water") continue;
    if (t.location === "underground") continue;
    const meta = { ...c, ...(t.name && { n: t.name }), ...((t.bridge && t.bridge !== "no") && { b: 1 }) };
    if (el.type === "relation") {
      const parts = rings(el.members ?? []).map(r => clip(simplify(r, 0.000015), box)).filter(r => r.length > 2);
      if (parts.length) features.push({ ...meta, r: parts });
      continue;
    }
    const line = pts(el.geometry ?? []);
    if (line.length < 2) continue;
    const closed = line.length > 3 && line[0][0] === line.at(-1)[0] && line[0][1] === line.at(-1)[1];
    const area = closed && (c.k !== "road" && c.k !== "foot" && c.k !== "rail" && c.k !== "stream" || t.area === "yes");
    if (area) {
      const ring = clip(simplify(line, 0.000015), box);
      if (ring.length > 2) features.push({ ...meta, r: [ring] });
    } else features.push({ ...meta, l: simplify(line, 0.00001) });
  }
  const data = { id: place.id, bbox: place.bbox, centre: place.centre, mpt: place.mpt, features, points };
  writeFileSync(new URL(`${place.id}.json`, out), JSON.stringify(data) + "\n");
  console.log(`${place.id}: ${features.length} features, ${points.length} points`);
}

async function britain() {
  const [w, s, e, n] = country.bbox;
  const b = `(${s},${w},${n},${e})`;
  const rivers = country.rivers.join("|");
  const sets = {
    roads: `way["highway"~"^(motorway|trunk)$"]${b};`,
    rail: `way["railway"="rail"]["usage"="main"]${b};`,
    rivers: `way["waterway"="river"]["name"~"^River (${rivers})$"]${b};`,
    coast: country.coasts.map(([cw, cs, ce, cn]) => `way["natural"="coastline"](${cs},${cw},${cn},${ce});`).join(""),
    places: `node["place"~"^(city|town)$"]${b};`,
  };
  const data = { bbox: country.bbox };
  for (const [key, body] of Object.entries(sets)) {
    const elements = await overpass(`[out:json][timeout:300];(${body});out geom;`);
    if (key === "places") {
      data.places = elements.filter(el => el.tags?.name).map(el => ({
        n: el.tags.name, k: el.tags.place, pop: +(el.tags.population ?? 0) || 0, p: [round(el.lon), round(el.lat)] }));
    } else {
      // About 150 m tolerance: one tile of country is roughly a kilometre.
      data[key] = elements.map(el => ({
        ...(el.tags?.ref && { ref: el.tags.ref.split(";")[0] }),
        ...(el.tags?.name && { n: el.tags.name }),
        ...(el.tags?.highway && { h: el.tags.highway }),
        l: simplify(pts(el.geometry ?? []), 0.0015),
      })).filter(f => f.l.length > 1);
    }
    console.log(`britain ${key}: ${data[key].length}`);
  }
  writeFileSync(new URL("britain.json", out), JSON.stringify(compact(data)) + "\n");
}

// Join ways that meet end to end into long chains, then simplify again at country scale (~250 m).
export function compact(data) {
  const chain = list => {
    const key = p => `${p[0].toFixed(3)},${p[1].toFixed(3)}`;
    const groups = new Map();
    for (const f of list) { const g = `${f.ref ?? ""}|${f.n ?? ""}|${f.h ?? ""}`; groups.set(g, [...(groups.get(g) ?? []), f]); }
    const out = [];
    for (const members of groups.values()) {
      const open = members.map(f => ({ ...f, l: [...f.l] }));
      while (open.length) {
        const f = open.shift();
        for (let grew = true; grew;) {
          grew = false;
          for (let i = 0; i < open.length; i++) {
            const g = open[i].l;
            if (key(f.l.at(-1)) === key(g[0])) f.l.push(...g.slice(1));
            else if (key(f.l.at(-1)) === key(g.at(-1))) f.l.push(...g.slice(0, -1).reverse());
            else if (key(f.l[0]) === key(g.at(-1))) f.l.unshift(...g.slice(0, -1));
            else if (key(f.l[0]) === key(g[0])) f.l.unshift(...g.slice(1).reverse());
            else continue;
            open.splice(i, 1); grew = true; break;
          }
        }
        const l = simplify(f.l, 0.0025).map(([x, y]) => [Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4]);
        if (l.length > 1) out.push({ ...f, l });
      }
    }
    return out;
  };
  return { ...data, roads: chain(data.roads), rail: chain(data.rail), rivers: chain(data.rivers), coast: chain(data.coast),
    places: data.places.filter(p => p.k === "city" || p.pop >= 15000 || !p.pop) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const only = process.argv[2];
  for (const place of districts) if (!only || only === place.id) await district(place);
  if (!only || only === "britain") await britain();
}
