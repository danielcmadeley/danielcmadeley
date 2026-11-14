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

// Top-left tile of each 64×36 area. North is up: Leeds, then the East Midlands, the
// Cotswolds and Oxford, then Cardiff across the Severn, Reading and London.
const regions = {
  leeds:      { at: [112, 4] },
  'peak-district': { at: [6, 38] },
  derby:      { at: [76, 50] },
  nottingham: { at: [150, 54] },
  cotswolds:  { at: [70, 98], map: 'public/village/village.tmj' },
  oxford:     { at: [146, 104] },
  cardiff:    { at: [2, 148] },
  reading:    { at: [156, 150] },
  london:     { at: [232, 144] },
};
const AW = 64, AH = 36, W = 300, H = 192, C = 1489;
const WATER = 65, PATH = 17, isWater = gid => gid >= WATER && gid < WATER + blob.length;
// Country lanes between neighbours: [from, to].
const lanes = [['peak-district','derby'],['peak-district','leeds'],['leeds','derby'],['leeds','nottingham'],['derby','nottingham'],['derby','cotswolds'],
  ['nottingham','oxford'],['cotswolds','oxford'],['cotswolds','cardiff'],['oxford','reading'],['reading','london']];
// Small invented country stops give the open world places to pause between cities.
const stops = [
  { at: [80, 12], name: 'Moorland bothy', kind: 'camp' },
  { at: [18, 84], name: 'Orchard hamlet', kind: 'hamlet' },
  { at: [25, 122], name: 'Riverside farm', kind: 'farm' },
  { at: [111, 148], name: 'Harvest yard', kind: 'farm' },
  { at: [91, 174], name: 'Lane-end cottages', kind: 'hamlet' },
  { at: [182, 12], name: 'Woodland picnic', kind: 'camp' },
  { at: [237, 27], name: 'Orchard farm', kind: 'farm' },
  { at: [240, 77], name: 'Wayfarer campsite', kind: 'camp' },
  { at: [243, 116], name: 'Market hamlet', kind: 'hamlet' },
];
const inStop = (x,y) => stops.some(({at:[sx,sy]})=>x>=sx&&x<sx+18&&y>=sy&&y<sy+12);
// The Severn estuary separates Cardiff from England; one bridge crosses it.
const severn = y => Math.round(y < 96 ? 61 - (96 - y) * 0.55 : 61 + (y - 96) * 0.12 + Math.sin(y / 9));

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
// Rivers leaving a city carry on into the country and end in a mere.
for (const { at: [ax, ay] } of Object.values(regions)) {
  const edges = [];
  for (let x = ax; x < ax + AW; x++) edges.push([x, ay, 0, -1], [x, ay + AH - 1, 0, 1]);
  for (let y = ay; y < ay + AH; y++) edges.push([ax, y, -1, 0], [ax + AW - 1, y, 1, 0]);
  for (const [x, y, dx, dy] of edges) {
    if (!isWater(layers.Ground[at(x, y)])) continue;
    let xx = x + dx, yy = y + dy, n = 0;
    for (; n < 9 && inside(xx, yy) && !inArea(xx, yy); n++, xx += dx, yy += dy) terrain[at(xx, yy)] = 'water';
    for (let ry = -3; ry <= 3; ry++) for (let rx = -4; rx <= 4; rx++) {
      const px = xx + rx, py = yy + ry;
      if ((rx / 4.5) ** 2 + (ry / 3.5) ** 2 <= 1 && inside(px, py) && !nearArea(px, py, 1)) terrain[at(px, py)] = 'water';
    }
  }
}
// Severn estuary, widening towards the sea.
for (let y = 0; y < H; y++) {
  const x0 = severn(y), width = 4 + Math.max(0, Math.floor((y - 150) / 10));
  for (let x = x0; x < x0 + width; x++) if (inside(x, y) && !inArea(x, y)) terrain[at(x, y)] = 'water';
}
// Lanes run between facing edges of neighbouring areas, as an L with a soft dog-leg.
const paint = (x, y) => { for (const [dx, dy] of [[0,0],[1,0],[0,1],[1,1]]) {
  const xx = x + dx, yy = y + dy;
  if (inside(xx, yy) && !inArea(xx, yy)) terrain[at(xx, yy)] = terrain[at(xx, yy)] === 'water' ? 'bridge' : 'path';
} };
for (const [a, b] of lanes) {
  let [x, y] = centre(a).map(Math.round); const [tx, ty] = centre(b).map(Math.round);
  // Walk horizontally to the midpoint, vertically, then horizontally again.
  const mid = Math.round((x + tx) / 2);
  while (x !== mid) { paint(x, y); x += Math.sign(mid - x); }
  while (y !== ty) { paint(x, y); y += Math.sign(ty - y); }
  while (x !== tx) { paint(x, y); x += Math.sign(tx - x); }
}

// Each stop has a little approach lane; reserve its yard before planting the fields.
for (const stop of stops) {
  const [sx,sy]=stop.at;
  for(let y=sy;y<sy+12;y++)for(let x=sx;x<sx+18;x++) {
    if(inArea(x,y))throw Error(`${stop.name} overlaps a district`);
    terrain[at(x,y)]='grass';
  }
  let x=sx+8,y=sy+10;
  const nearest=Object.keys(regions).sort((a,b)=>Math.hypot(...centre(a).map((n,i)=>n-[x,y][i]))-Math.hypot(...centre(b).map((n,i)=>n-[x,y][i])))[0];
  const [tx,ty]=centre(nearest);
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
// Irregular fields: rows of varying height, each split into varying widths.
for (let fy = 0, FH; fy < H; fy += FH) { FH = 7 + hash(fy, 0, 8) % 5;
 for (let fx = -(hash(fy, 1, 9) % 6), FW; fx < W; fx += FW) { FW = 9 + hash(fx, fy, 10) % 8;
  const kind = hash(fx, fy, 3) % 8;
  if (kind <= 1) {
    // Woodland: a loose cluster of trees.
    for (let y = fy; y < fy + FH - 2; y += 3) for (let x = fx + (Math.floor(y / 3) % 2) * 2; x < fx + FW - 1; x += 3)
      if (hash(x, y, 4) % 3 && !nearLane(x, y, 1) && !nearArea(x, y, 1)) tree(x, y, 0);
  } else if (kind === 2) {
    // Orchard rows.
    for (let y = fy + 1; y < fy + FH - 2; y += 4) for (let x = fx + 1; x < fx + FW - 1; x += 4)
      if (!nearLane(x, y, 1) && !nearArea(x, y, 1)) tree(x, y, 2);
  } else {
    // Hedged field with gateways; some crops, some pasture with sheep.
    const crop = kind === 3;
    for (let y = fy + 1; y < fy + FH - 1; y++) for (let x = fx + 1; x < fx + FW - 1; x++)
      if (crop && open(x, y) && !nearLane(x, y, 0)) layers.Ground[at(x, y)] = C + 1131;
    if (kind >= 6) continue; // open meadow
    for (let x = fx; x < fx + FW; x++) for (const y of [fy]) {
      const gate = Math.abs(x - (fx + FW / 2)) < 2;
      if (!gate && open(x, y) && !nearLane(x, y, 0) && !nearArea(x, y, 1)) one('Detail', x, y, C + 1123);
    }
    for (let y = fy + 1; y < fy + FH; y++) for (const x of [fx]) {
      const gate = Math.abs(y - (fy + FH / 2)) < 2;
      if (!gate && open(x, y) && !nearLane(x, y, 0) && !nearArea(x, y, 1)) one('Detail', x, y, C + 1123);
    }
    if (kind === 4 && hash(fx, fy, 11) % 2 && sheep.length < 18) {
      const [x, y] = [fx + 3, fy + 3];
      if ([0,1,2,3].every(d => open(x + d, y)) && !nearArea(x, y, 2)) sheep.push([x, y]);
    }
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
// The bridge over the Severn gets a name.
const bridge = terrain.findIndex(t => t === 'bridge');
if (bridge >= 0) objects.push({ id: nextId++, name: 'Severn crossing', point: true, x: (bridge % W) * 16 + 16, y: Math.floor(bridge / W) * 16 - 8,
  width: 0, height: 0, rotation: 0, visible: true, properties: [prop('label', true)] });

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
