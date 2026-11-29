// Composes public/village/world.tmj: the Cotswolds village and the seven city districts
// placed roughly where they sit on a map of Britain, joined by open countryside.
// Run after add-life-places.mjs (see `npm run art:cities`). The source maps stay the
// editable truth; this file is generated.
import { readFileSync, writeFileSync } from 'node:fs';
import { canStand, readVillage } from '../../src/village/tiled.ts';
import { souvenirs } from '../../src/village/souvenirs.ts';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const places = read('src/village/landmarks.json');
const prop = (name, value) => ({ name, type: typeof value === 'number' ? 'float' : typeof value === 'boolean' ? 'bool' : 'string', value });
const hash = (x, y, seed = 0) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653)) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return (n ^ (n >>> 16)) >>> 0;
};
const canonical = m => {
  if (!(m & 1 && m & 4)) m &= ~2;
  if (!(m & 4 && m & 16)) m &= ~8;
  if (!(m & 16 && m & 64)) m &= ~32;
  if (!(m & 64 && m & 1)) m &= ~128;
  return m;
};
const blob = [...new Set(Array.from({ length: 256 }, (_, m) => canonical(m)))];
const neighbours = [[0,-1,1],[1,-1,2],[1,0,4],[1,1,8],[0,1,16],[-1,1,32],[-1,0,64],[-1,-1,128]];

// Top-left tile of each 64×36 area. The order follows each place's real latitude and
// longitude, nudged apart so the districts fit: Leeds with the Peak District to its south-west,
// Derby and Nottingham in the East Midlands, the Cotswolds and Oxford, then Cardiff across the
// Severn estuary, Reading and London.
const regions = {
  leeds:      { at: [124, 2] },
  'peak-district': { at: [52, 12] },
  derby:      { at: [64, 60] },
  nottingham: { at: [146, 64] },
  cotswolds:  { at: [78, 112], map: 'public/village/village.tmj' },
  oxford:     { at: [158, 110] },
  cardiff:    { at: [2, 150] },
  reading:    { at: [164, 152] },
  london:     { at: [234, 146] },
};
const AW = 64, AH = 36, W = 300, H = 192, C = 1489;
const WATER = 65, PATH = 17, isWater = gid => gid >= WATER && gid < WATER + blob.length;
// Small invented country stops give the open world places to pause between cities.
const stops = [
  { at: [62, 0], name: 'Moorland bothy', kind: 'camp' },
  { at: [18, 70], name: 'Orchard hamlet', kind: 'hamlet' },
  { at: [21, 106], name: 'Riverside farm', kind: 'farm' },
  { at: [26, 130], name: 'Harvest yard', kind: 'farm' },
  { at: [84, 174], name: 'Lane-end cottages', kind: 'hamlet' },
  { at: [190, 42], name: 'Woodland picnic', kind: 'camp' },
  { at: [216, 46], name: 'Orchard farm', kind: 'farm' },
  { at: [246, 100], name: 'Wayfarer campsite', kind: 'camp' },
  { at: [262, 120], name: 'Market hamlet', kind: 'hamlet' },
];
const inStop = (x,y) => stops.some(({at:[sx,sy]})=>x>=sx&&x<sx+18&&y>=sy&&y<sy+12);

// Country character, from the hills and forests that actually lie between these places.
const ellipse = (x, y, [cx, cy], [rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const forests = [
  { name: 'Sherwood Forest', c: [178, 50], r: [16, 9] },
  { name: 'Forest of Dean', c: [44, 120], r: [8, 12] },
  { name: 'Chiltern Hills', c: [252, 126], r: [20, 11] },
];
const biome = (x, y) => forests.some(f => ellipse(x, y, f.c, f.r)) ? 'forest'
  : y < 58 && x < 124 ? 'moor' // the Pennines and the Dark Peak
  : ellipse(x, y, [110, 130], [44, 26]) ? 'wolds' // the Cotswold hills
  : x < 50 ? 'wales' : 'vale';
// Low-frequency value noise, for moorland heather that comes in patches rather than speckles.
const lerp = (a, b, t) => a + (b - a) * t;
const patch = (x, y, size = 7) => {
  const gx = Math.floor(x / size), gy = Math.floor(y / size), tx = x / size - gx, ty = y / size - gy;
  const v = (i, j) => hash(gx + i, gy + j, 21) % 1000 / 1000;
  return lerp(lerp(v(0, 0), v(1, 0), tx), lerp(v(0, 1), v(1, 1), tx), ty);
};
// Catmull–Rom through the control points, sampled every quarter tile.
const smooth = points => {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 4));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(points.at(-1));
  return out;
};

const layers = { Ground: Array(W * H).fill(0), Detail: Array(W * H).fill(0), Above: Array(W * H).fill(0) };
const terrain = Array(W * H).fill('grass');
const at = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const inArea = (x, y) => Object.values(regions).some(({ at: [ax, ay] }) => x >= ax && x < ax + AW && y >= ay && y < ay + AH);
const nearArea = (x, y, d) => { for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (inArea(x + dx, y + dy)) return true; return false; };
const one = (layer, x, y, gid) => { if (inside(x, y)) layers[layer][at(x, y)] = gid; };
const centre = id => [regions[id].at[0] + AW / 2, regions[id].at[1] + AH / 2];

// Copy each area into place.
const objects = [];
let nextId = 1;
for (const [id, region] of Object.entries(regions)) {
  const map = read(region.map ?? `public/village/cities/${id}.tmj`);
  const [ox, oy] = region.at;
  for (const layer of map.layers) {
    if (layer.data) layer.data.forEach((gid, i) => {
      layers[layer.name][at(ox + i % AW, oy + Math.floor(i / AW))] = gid;
    });
    for (const object of layer.objects ?? []) {
      const copy = { ...object, id: nextId++, x: object.x + ox * 16, y: object.y + oy * 16 };
      // The Cotswolds stays home; each city keeps its arrival point for travel.
      if (object.name === 'spawn' && id !== 'cotswolds') {
        copy.name = 'Arrival';
        copy.properties = [prop('arrival', id)];
      }
      objects.push(copy);
    }
  }
  const place = places.find(p => p.id === id);
  objects.push({ id: nextId++, name: place.city, x: ox * 16, y: oy * 16, width: AW * 16, height: AH * 16, rotation: 0, visible: true,
    properties: [prop('region', id)] });
  if (id === 'cotswolds') objects.push({ id: nextId++, name: 'Arrival', point: true, x: ox * 16 + 296, y: oy * 16 + 232, width: 0, height: 0, rotation: 0, visible: true,
    properties: [prop('arrival', id)] });
  place.area = id;
  // Where the place sits on the minimap, as percentages of the world.
  place.map = [+((ox + AW / 2) / W * 100).toFixed(1), +((oy + 1) / H * 100).toFixed(1)];
}
// Where rivers and streets meet each district's edge, read from the districts themselves.
const probe = readVillage({ ...read('public/village/cities/derby.tmj'), width: W, height: H, layers: [
  ...Object.entries(layers).map(([name, data]) => ({ name, type: 'tilelayer', data })),
  { name: 'Objects', type: 'objectgroup', objects }] });
const sides = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
const edge = (id, side) => {
  const [ax, ay] = regions[id].at, list = [];
  if (side === 'n' || side === 's') for (let x = ax; x < ax + AW; x++) list.push([x, side === 'n' ? ay : ay + AH - 1]);
  else for (let y = ay; y < ay + AH; y++) list.push([side === 'w' ? ax : ax + AW - 1, y]);
  return list;
};
// Resolve ['district', side, along] to the crossing point on that edge plus a lead-out point
// four tiles beyond it, so the route leaves the district square-on before it curves away.
const gate = ([id, side, along = 0.5], ok) => {
  const tiles = edge(id, side), [dx, dy] = sides[side];
  const runs = []; let run = [];
  for (const t of tiles) { if (ok(t, dx, dy)) run.push(t); else if (run.length) { runs.push(run); run = []; } }
  if (run.length) runs.push(run);
  if (!runs.length) throw Error(`nothing crosses the ${side} edge of ${id}`);
  const target = tiles[Math.round(along * (tiles.length - 1))];
  const mid = r => [r.reduce((s, t) => s + t[0], 0) / r.length, r.reduce((s, t) => s + t[1], 0) / r.length];
  const [mx, my] = mid(runs.sort((a, b) => Math.hypot(...mid(a).map((v, i) => v - target[i])) - Math.hypot(...mid(b).map((v, i) => v - target[i])))[0]);
  return [[mx + 0.5 + dx * 0.5, my + 0.5 + dy * 0.5], [mx + 0.5 + dx * 4, my + 0.5 + dy * 4]];
};
const wet = ([x, y]) => isWater(layers.Ground[at(x, y)]);
const passable = ([x, y], dx, dy) => [0, 1, 2].every(k => canStand(probe, (x - dx * k + 0.5) * 16, (y - dy * k + 0.5) * 16));
const route = (points, ok) => {
  const out = [];
  points.forEach((p, i) => {
    if (typeof p[0] !== 'string') return out.push(p);
    const [crossing, lead] = gate(p, ok);
    out.push(...(i === 0 ? [crossing, lead] : [lead, crossing]));
  });
  return smooth(out);
};
// Paint a disc along a centreline, outside the districts. Width can taper: [start, end].
const brush = (line, width, paint) => line.forEach(([cx, cy], i) => {
  const w = Array.isArray(width) ? width[0] + (width[1] - width[0]) * i / (line.length - 1) : width, r = w / 2;
  for (let y = Math.floor(cy - r) - 1; y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r) - 1; x <= Math.ceil(cx + r); x++)
    if (inside(x, y) && !inArea(x, y) && (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) paint(x, y);
});

// Rivers, each joined to the water where it leaves one district and enters the next.
const rivers = [
  // The Severn comes down the Welsh border and opens into its estuary east of Cardiff.
  { name: 'River Severn', width: 4, at: [44, 86], route: [[30,-3],[33,28],[40,58],[45,88],[53,114],[64,134],[70,148]] },
  { name: 'Severn estuary', width: [5, 12], route: [[70,148],[73,162],[74,176],[74,196]] },
  { name: 'Bristol Channel', width: 4, route: [[-3,190],[30,190],[60,189.5],[76,190]] },
  { name: 'River Taff', width: [1, 3], at: [15, 128], route: [[9,104],[12,116],[17,130],['cardiff','n',0.2]] },
  { width: 3, route: [['cardiff','s',0.28],[21,190]] },
  { width: 3, route: [['cardiff','s',0.8],[56,190]] },
  { width: 3, route: [['cardiff','e',0.95],[72,184.5]] },
  // The Dove leaves the Peak to join the Trent west of Derby; the Derwent runs down through Derby.
  { name: 'River Dove', width: 3, at: [58, 76], route: [['peak-district','s'],[78,53],[66,55],[59,63],[57,80],[58,96],[62,101]] },
  { name: 'River Derwent', width: [2, 3], at: [118, 50], route: [[121,41],[118,50],['derby','n']] },
  { width: 3, route: [['derby','s'],[111,101]] },
  // The Trent swings past Derby and the south of Nottingham, then north to the Humber.
  { name: 'River Trent', width: 4, at: [176, 104], route: [[44,56],[48,72],[52,90],[60,101],[80,102],[100,101.5],[120,102],[140,103.5],[160,104],[185,104.5],[212,103],[226,94],[242,72],[262,48],[282,26],[303,14]] },
  // The Aire comes off the Pennines into Leeds and on east to the Ouse and the Humber.
  { name: 'River Aire', width: 3, at: [214, 33], route: [[104,-3],[110,5],[118,14],[121,24],['leeds','w']] },
  { width: 3, route: [['leeds','e'],[200,32],[230,34],[260,30],[284,24]] },
  // The Thames rises below the Cotswolds and runs through Oxford, Reading and London.
  { name: 'River Thames', width: [2, 4], at: [124, 151], route: [[83,154],[100,152.5],[118,151.5],[136,150],[148,146.5],['oxford','w']] },
  { width: 3, route: [['oxford','s',0.9],[214,149],[195,149.5],[178,149],['reading','n',0.1]] },
  { width: 4, route: [['reading','e',0.1],[231,160],['london','w']] },
  { width: 5, route: [['london','e'],[303,173]] },
  { name: 'River Kennet', width: [3, 2], at: [140, 177], route: [['reading','w',0.7],[150,178],[132,177],[116,176.5]] },
  { width: [3, 1], route: [['oxford','n',0.85],[211.5,107.5]] },
  { width: 2, route: [['cotswolds','s'],[112,152]] },
  { width: [2, 1], route: [['cotswolds','n'],[110,107]] },
];
for (const river of rivers) brush(route(river.route, wet), river.width, (x, y) => { terrain[at(x, y)] = 'water'; });

// Roads follow the real corridors, entering each district where its own streets reach the edge.
const roads = [
  { name: 'M1', at: [137, 46], route: [['leeds','s',0.6],[166,48],[205,60],[224,78],[228,100],[229,125],[236,141],['london','n',0.35]] },
  { name: 'A52', route: [['derby','e',0.5],['nottingham','w',0.5]] },
  { route: [['nottingham','e',0.4],[222,80]] },
  { name: 'A6', route: [['peak-district','s',0.7],[100,54],['derby','n',0.3]] },
  { route: [['peak-district','e',0.3],['leeds','w',0.4]] },
  { name: 'A38', route: [['derby','s',0.3],[86,104],[96,110],['cotswolds','n',0.4]] },
  { name: 'A40', route: [['cotswolds','e',0.5],['oxford','w',0.4]] },
  { name: 'M40', route: [['oxford','e',0.4],[228,118],[229,125]] },
  { route: [['oxford','s',0.3],[180,148],['reading','n',0.28]] },
  { route: [['reading','e',0.75],['london','w',0.45]] },
  { name: 'M4', at: [130, 167], route: [['reading','w',0.45],[150,167],[120,166.5],[95,166],[78,166],['cardiff','e',0.55]] },
  { route: [['cotswolds','s',0.32],[90,158],[92,166]] },
];
const road = (x, y) => { terrain[at(x, y)] = terrain[at(x, y)] === 'water' || terrain[at(x, y)] === 'bridge' ? 'bridge' : 'path'; };
for (const r of roads) brush(route(r.route, passable), 2, road);
// A 2×2 stroke for the little lanes to the country stops.
const paint = (x, y) => { for (const [dx, dy] of [[0,0],[1,0],[0,1],[1,1]]) if (inside(x + dx, y + dy) && !inArea(x + dx, y + dy)) road(x + dx, y + dy); };

// Each stop has a little approach lane to the nearest road; reserve its yard before planting the fields.
for (const stop of stops) {
  const [sx,sy]=stop.at;
  for(let y=sy;y<sy+12;y++)for(let x=sx;x<sx+18;x++) {
    if(inArea(x,y))throw Error(`${stop.name} overlaps a district`);
    if(terrain[at(x,y)]==='water')throw Error(`${stop.name} is in a river`);
  }
  let x=sx+8,y=sy+10, best=[Infinity];
  for(let yy=0;yy<H;yy++)for(let xx=0;xx<W;xx++)if(terrain[at(xx,yy)]==='path'&&!inStop(xx,yy)){
    const d=Math.hypot(xx-x,yy-y); if(d<best[0])best=[d,xx,yy];
  }
  const [,tx,ty]=best;
  while(x!==tx){paint(x,y);x+=Math.sign(tx-x);}
  while(y!==ty){paint(x,y);y+=Math.sign(ty-y);}
  for(let xx=sx;xx<sx+18;xx++)paint(xx,sy+10);
}

// Ground: grass with wildflowers, lanes and water as blob tiles.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (inArea(x, y)) continue;
  const kind = terrain[at(x, y)], n = hash(x, y, 1) % 100;
  const mask = base => {
    let m = 0;
    for (const [dx, dy, bit] of neighbours) {
      const xx = x + dx, yy = y + dy;
      const other = !inside(xx, yy) ? kind : inArea(xx, yy) ? (base === PATH ? 'path' : isWater(layers.Ground[at(xx, yy)]) ? 'water' : 'grass') : terrain[at(xx, yy)];
      if (other === kind || (kind === 'path' && other === 'bridge')) m |= bit;
    }
    return base + blob.indexOf(canonical(m));
  };
  layers.Ground[at(x, y)] = kind === 'water' ? mask(WATER) : kind === 'path' ? mask(PATH)
    : kind === 'bridge' ? C + 770 : n < 8 ? 5 + n % 3 : 1 + n % 4;
  if (kind === 'bridge') one('Detail', x, y, C + 803);
}

// Heather comes in patches across the Pennines and the Dark Peak.
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
  if (!inArea(x, y) && !inStop(x, y) && terrain[at(x, y)] === 'grass' && biome(x, y) === 'moor' && patch(x, y) > 0.6)
    layers.Ground[at(x, y)] = C + 1184 + (x * 7 + y * 3) % 2;

// Fields, hedgerows, woods and orchards in the open country.
const open = (x, y) => inside(x, y) && !inArea(x, y) && !inStop(x,y) && terrain[at(x, y)] === 'grass' && !layers.Detail[at(x, y)] && !layers.Above[at(x, y)];
const nearLane = (x, y, d) => { for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
  const xx = x + dx, yy = y + dy; if (inside(xx, yy) && ['path','bridge','water'].includes(terrain[at(xx, yy)])) return true; } return false; };
const tree = (x, y, kind = 0) => {
  if (![0,1,2].every(d => open(x, y + d) && open(x + 1, y + d))) return false;
  for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) one('Above', x + dx, y + dy, 1 + (8 + dy) * 16 + kind + dx);
  for (let dx = 0; dx < 2; dx++) one('Detail', x + dx, y + 2, 1 + 10 * 16 + kind + dx);
  return true;
};
const sheep = [];
const HEDGE = C + 1123, STONE_WALL = C + 1187;
// Irregular fields: rows of varying height, each split into varying widths. What a field
// becomes depends on the country it is in.
for (let fy = 0, FH; fy < H; fy += FH) { FH = 7 + hash(fy, 0, 8) % 5;
 for (let fx = -(hash(fy, 1, 9) % 6), FW; fx < W; fx += FW) { FW = 9 + hash(fx, fy, 10) % 8;
  const land = biome(fx + FW / 2, fy + FH / 2);
  const roll = hash(fx, fy, 3) % 8;
  // forest: woodland. moor: open heather or walled sheep pasture. wolds: walled sheep pasture
  // and some arable. vale and wales: hedged fields, woods and orchards.
  const kind = land === 'forest' ? 'wood'
    : land === 'moor' ? (roll < 4 ? 'open' : 'pasture')
    : land === 'wolds' ? (roll === 0 ? 'wood' : roll < 3 ? 'crop' : roll < 7 ? 'pasture' : 'open')
    : land === 'wales' ? (roll < 3 ? 'wood' : roll < 6 ? 'pasture' : 'open')
    : (roll < 2 ? 'wood' : roll === 2 ? 'orchard' : roll < 5 ? 'crop' : roll === 5 ? 'pasture' : 'open');
  if (kind === 'wood') {
    const dense = land === 'forest';
    for (let y = fy; y < fy + FH - 2; y += dense ? 2 : 3) for (let x = fx + (Math.floor(y / 3) % 2) * 2; x < fx + FW - 1; x += dense ? 2 : 3)
      if (hash(x, y, 4) % (dense ? 5 : 3) && !nearLane(x, y, 1) && !nearArea(x, y, 1)) tree(x, y, 0);
    continue;
  }
  if (kind === 'orchard') {
    for (let y = fy + 1; y < fy + FH - 2; y += 4) for (let x = fx + 1; x < fx + FW - 1; x += 4)
      if (!nearLane(x, y, 1) && !nearArea(x, y, 1)) tree(x, y, 2);
    continue;
  }
  if (kind === 'crop') for (let y = fy + 1; y < fy + FH - 1; y++) for (let x = fx + 1; x < fx + FW - 1; x++)
    if (open(x, y) && !nearLane(x, y, 0)) layers.Ground[at(x, y)] = C + 1131;
  if (kind === 'open') continue;
  // Hedges in the lowlands, dry stone walls in the hills; a gateway in each side.
  const boundary = land === 'moor' || land === 'wolds' ? STONE_WALL : HEDGE;
  for (let x = fx; x < fx + FW; x++) {
    const gateway = Math.abs(x - (fx + FW / 2)) < 2;
    if (!gateway && open(x, fy) && !nearLane(x, fy, 0) && !nearArea(x, fy, 1)) one('Detail', x, fy, boundary);
  }
  for (let y = fy + 1; y < fy + FH; y++) {
    const gateway = Math.abs(y - (fy + FH / 2)) < 2;
    if (!gateway && open(fx, y) && !nearLane(fx, y, 0) && !nearArea(fx, y, 1)) one('Detail', fx, y, boundary);
  }
  if (kind === 'pasture' && sheep.length < 26 && hash(fx, fy, 11) % 3) {
    const [x, y] = [fx + 3, fy + 3];
    if ([0,1,2,3].every(d => open(x + d, y)) && !nearArea(x, y, 2)) sheep.push([x, y]);
  }
 }
}

// Farmyards, little cottage clusters and camping clearings bring the lanes to life.
const stamp=(layer,x,y,col,row,w,h,base=1)=>{for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)one(layer,x+dx,y+dy,base+(row+dy)*16+col+dx);};
const point=(name,x,y,properties)=>objects.push({id:nextId++,name,point:true,x:x*16+8,y:y*16+8,width:0,height:0,rotation:0,visible:true,properties});
for(const stop of stops){
  const [x,y]=stop.at;
  // A clear courtyard in front of the cottage or tents.
  for(let yy=0;yy<10;yy++)for(let xx=0;xx<18;xx++) {
    layers.Ground[at(x+xx,y+yy)]=yy>=8?C+1120:1+(xx+yy)%4;
    terrain[at(x+xx,y+yy)]=yy>=8?'path':'grass';
  }
  if(stop.kind==='camp'){
    for(const dx of [2,7,13])stamp('Detail',x+dx,y+4,0,75,2,2,C);
    stamp('Detail',x+7,y+8,0,77,2,1,C);
  }else{
    for(const dx of stop.kind==='hamlet'?[1,10]:[1]){
      stamp('Detail',x+dx,y+2,8,62,4,6,C);
      point('Warm cottage window',x+dx+1,y+6,[prop('light',22),prop('color','#ffbf79')]);
      point('Chimney',x+dx+1,y+2,[prop('smoke',true)]);
    }
    if(stop.kind==='farm'){
      stamp('Detail',x+12,y+5,2,75,2,2,C);
      for(let xx=10;xx<16;xx++)for(let yy=1;yy<4;yy++)one('Detail',x+xx,y+yy,C+1122);
      stamp('Above',x+8,y+1,0,71,2,1,C);stamp('Detail',x+8,y+2,0,72,2,1,C);
    }else{
      stamp('Detail',x+8,y+2,2,47,3,2);
      one('Detail',x+8,y+6,C+1128);
    }
  }
  one('Detail',x+1,y+9,C+1234);
  one('Detail',x+16,y+8,C+1134);
  point(stop.name,x+8,y+11,[prop('label',true),prop('country-stop',stop.kind)]);
  for(const [j,dx]of [4,12].entries()){
    const kind=stop.kind==='farm'?'gardener':stop.kind==='camp'?'architect':j?'kid':'vendor';
    point(stop.kind==='farm'?'Farmer':stop.kind==='camp'?'Trail walker':'Neighbour',x+dx,y+10,[prop('npc',kind),prop('speed',8+j*3),prop('lines',stop.kind==='farm'?'There is always something growing in the kitchen garden.':stop.kind==='camp'?'A good place for a picnic before the next stretch of path.':'The little lanes are worth exploring too.')]);
    delete objects.at(-1).point;objects.at(-1).polyline=[{x:0,y:0},{x:32,y:0}];
  }
}
// Roadside benches and fingerposts reward the shorter journeys too.
let waysides=0;
for(let y=5;y<H-5;y+=5)for(let x=5;x<W-5;x+=7){
  if(waysides>=60||!open(x,y)||!open(x+1,y)||!nearLane(x,y,2)||nearArea(x,y,2))continue;
  if(terrain[at(x,y+1)]!=='path'&&terrain[at(x,y+2)]!=='path')continue;
  if(waysides%3===0)one('Detail',x,y,C+1234);
  else stamp('Detail',x,y,5,7,2,1);
  waysides++;
}

// A tree line round the edge of the world.
for (let x = 0; x < W - 1; x += 3) { tree(x, 0); tree(x, H - 3); }
for (let y = 3; y < H - 3; y += 4) { tree(0, y); tree(W - 2, y); }

sheep.forEach(([x, y], i) => objects.push({ id: nextId++, name: i % 3 ? 'Sheep' : 'Lamb', x: x * 16 + 8, y: y * 16 + 12, width: 0, height: 0, rotation: 0, visible: true,
  polyline: [{ x: 0, y: 0 }, { x: 32, y: 0 }], properties: [prop('npc', 'sheep'), prop('speed', 4 + i % 3), prop('lines', i % 3 ? 'Baa.' : 'Baa!')] }));
// Names on the land: rivers, forests, hills and roads, each written on the nearest stretch of
// road so you can walk to it. Rivers prefer the bridge that crosses them.
const nearest = ([tx, ty], kinds, within = 30) => {
  let best = null;
  for (let y = Math.max(0, Math.floor(ty - within)); y < Math.min(H, ty + within); y++)
    for (let x = Math.max(0, Math.floor(tx - within)); x < Math.min(W, tx + within); x++) {
      if (!kinds.includes(terrain[at(x, y)]) || inArea(x, y) || inStop(x, y)) continue;
      const d = Math.hypot(x - tx, y - ty);
      if (!best || d < best[0]) best = [d, x, y];
    }
  return best && [best[1], best[2]];
};
const named = [];
const label = (name, target, kinds = ['path', 'bridge']) => {
  const spot = nearest(target, kinds);
  if (!spot) throw Error(`no road near ${name}`);
  if (named.some(([x, y]) => Math.hypot(x - spot[0], y - spot[1]) < 6)) return;
  named.push(spot);
  objects.push({ id: nextId++, name, point: true, x: spot[0] * 16 + 8, y: spot[1] * 16 + 8, width: 0, height: 0, rotation: 0, visible: true,
    properties: [prop('label', true)] });
};
// The M4's bridge over the estuary is the one way into Wales.
label('Severn crossing', [74, 166], ['bridge']);
for (const river of rivers.filter(r => r.at)) label(river.name, river.at, ['bridge', 'path']);
for (const forest of forests) label(forest.name, forest.c);
label('The Pennines', [100, 4]);
for (const r of roads.filter(r => r.at)) label(r.name, r.at, ['path']);

// Souvenirs: one per place, nudged onto the nearest open ground.
const city = read('public/village/cities/derby.tmj');
{
  const probe = readVillage({ ...city, width: W, height: H, layers: [
    ...Object.entries(layers).map(([name, data]) => ({ name, type: 'tilelayer', data })),
    { name: 'Objects', type: 'objectgroup', objects }] });
  for (const souvenir of souvenirs) {
    const [ox, oy] = regions[souvenir.id].at;
    const [tx, ty] = souvenir.at;
    let spot;
    for (let r = 0; r < 64 && !spot; r += 4) for (let a = 0; a < 16 && !spot; a++) {
      const x = (ox + tx) * 16 + 8 + Math.round(Math.cos(a / 16 * Math.PI * 2) * r);
      const y = (oy + ty) * 16 + 12 + Math.round(Math.sin(a / 16 * Math.PI * 2) * r);
      if (canStand(probe, x, y) && canStand(probe, x - 6, y) && canStand(probe, x + 6, y)) spot = [x, y];
    }
    if (!spot) throw Error(`no open ground for the ${souvenir.name}`);
    objects.push({ id: nextId++, name: souvenir.name, point: true, x: spot[0], y: spot[1], width: 0, height: 0, rotation: 0, visible: true,
      properties: [prop('souvenir', souvenir.id)] });
  }
}
const world = { ...city, width: W, height: H, nextobjectid: nextId, properties: [prop('city', 'Britain')],
  layers: [...Object.entries(layers).map(([name, data], i) => ({ id: i + 1, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible: true, data })),
    { id: 4, name: 'Objects', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true, objects }] };
writeFileSync('public/village/world.tmj', JSON.stringify(world) + '\n');
writeFileSync('src/village/landmarks.json', JSON.stringify(places, null, 1) + '\n');
console.log(`world: ${W}×${H} tiles, ${objects.length} objects, ${sheep.length} flocks`);
