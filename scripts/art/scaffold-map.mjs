// Writes the first drafts of the Tiled maps: public/village/village.tmj and the
// building interiors in public/village/interiors/. Run via `npm run art:generate`.
// Once a map exists it is the source of truth and is edited in Tiled; this
// refuses to overwrite existing maps without --force.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const force = process.argv.includes("--force");
const T = 16, COLS = 16, ROWS = 93;
const PATH = 16, WATER = 64; // First blob tile ids, see scripts/art/village-tiles.lua.
let objectId = 1;
const prop = (name, type, value) => ({ name, type, value });
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const block = (col, row, w, h) => range(0, w * h - 1).map((i) => (row + Math.floor(i / w)) * COLS + col + (i % w));

// Same blob ordering as village-tiles.lua: N=1 NE=2 E=4 SE=8 S=16 SW=32 W=64 NW=128.
const canonical = (m) => {
  const n = m & 1, e = m & 4, s = m & 16, w = m & 64;
  if (!(n && e)) m &= ~2;
  if (!(s && e)) m &= ~8;
  if (!(s && w)) m &= ~32;
  if (!(n && w)) m &= ~128;
  return m;
};
const blobOrder = [...new Set(Array.from({ length: 256 }, (_, m) => canonical(m)))];
const neighbours = [[0, -1, 1], [1, -1, 2], [1, 0, 4], [1, 1, 8], [0, 1, 16], [-1, 1, 32], [-1, 0, 64], [-1, -1, 128]];

/** A blank map with Ground/Detail/Above tile layers and helpers to place tiles and objects. */
function createMap(W, H) {
  const layers = { ground: Array(W * H).fill(0), detail: Array(W * H).fill(0), above: Array(W * H).fill(0) };
  const objects = [];
  return {
    W, H, layers, objects,
    one: (layer, x, y, id) => (layers[layer][y * W + x] = 1 + id),
    // Copy a block of tiles from the tileset (col, row, w, h) to the map at (x, y).
    stamp: (layer, x, y, col, row, w, h) => {
      for (let dy = 0; dy < h; dy++)
        for (let dx = 0; dx < w; dx++) layers[layer][(y + dy) * W + x + dx] = 1 + (row + dy) * COLS + col + dx;
    },
    point: (name, x, y, properties = []) =>
      objects.push({ id: objectId++, name, point: true, x, y, width: 0, height: 0, rotation: 0, visible: true, properties }),
    rect: (name, x, y, width, height, properties) =>
      objects.push({ id: objectId++, name, x, y, width, height, rotation: 0, visible: true, properties }),
    route: (name, points, properties) => {
      const [[x0, y0]] = points;
      objects.push({
        id: objectId++, name, x: x0, y: y0, width: 0, height: 0, rotation: 0, visible: true,
        polyline: points.map(([x, y]) => ({ x: x - x0, y: y - y0 })), properties,
      });
    },
  };
}
const glow = (map, name, x, y, radius, color) => map.point(name, x, y, [prop("light", "float", radius), prop("color", "color", color)]);
/** Villagers and animals: `npc` picks the sprite, `lines` are what they say (separated by |). */
const npc = (map, name, kind, points, speed, lines) =>
  map.route(name, points, [prop("npc", "string", kind), prop("speed", "float", speed), prop("lines", "string", lines.join("|"))]);

// ================================================================ Village
// One building for each part of the site; pressing Enter at a door goes inside.
// Enterable buildings open content pages. The design studio cottage is scenery only.
const buildings = [
  { interior: "workshop", name: "Workshop", at: [5, 4], src: [0, 11, 8, 7] },
  { interior: "library", name: "Library", at: [22, 3], src: [8, 11, 6, 6] },
  { interior: "post-office", name: "Post office", at: [22, 17], src: [0, 49, 6, 5] },
];
const sceneryBuildings = [
  { name: "Design studio", at: [8, 17], src: [0, 18, 6, 5] },
];
const village = createMap(64, 36);
{
  const { W, H, one, stamp } = village;
  const terrain = Array.from({ length: H }, () => Array(W).fill("grass"));
  const fill = (x0, y0, x1, y1, kind) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) terrain[y][x] = kind;
  };
  // Stream: inclusive column ranges per band of rows.
  for (const [r0, r1, c0, c1] of [[0, 4, 30, 33], [5, 9, 29, 32], [10, 16, 30, 33], [17, 20, 31, 34], [21, 25, 32, 35], [26, 30, 33, 36], [31, 35, 34, 37]])
    fill(c0, r0, c1, r1, "water");
  fill(5, 14, 29, 15, "path"); // main road to the bridge
  fill(34, 14, 45, 15, "path"); // lane bends gently between garden walls
  fill(45, 14, 47, 16, "path");
  fill(48, 15, 52, 16, "path");
  fill(52, 14, 54, 16, "path");
  fill(54, 14, 63, 15, "path");
  fill(41, 10, 42, 14, "path"); // cottage lane
  fill(49, 10, 50, 15, "path");
  fill(55, 12, 56, 14, "path"); // church porch
  fill(42, 16, 43, 24, "path"); // lane to the inn
  fill(43, 24, 44, 25, "path");
  fill(40, 31, 53, 32, "path"); // inn forecourt and beer garden
  fill(43, 33, 44, 35, "path");
  fill(18, 24, 19, 27, "path");
  fill(19, 27, 21, 29, "path");
  fill(20, 29, 21, 35, "path");
  fill(4, 32, 19, 33, "path"); // weavers' lane
  fill(21, 29, 28, 30, "path"); // orchard footpath
  fill(18, 16, 19, 24, "path"); // village entrance from the south
  fill(8, 11, 9, 13, "path"); // workshop
  fill(24, 9, 25, 13, "path"); // library
  fill(10, 22, 17, 23, "path"); // design studio
  fill(20, 22, 25, 23, "path"); // post office
  fill(16, 11, 21, 17, "plaza");
  fill(15, 12, 22, 16, "plaza"); // cobbled village square

  const same = (a, b) => a === b || (a === "plaza" && b === "path") || (a === "path" && b === "plaza");
  const blobTile = (x, y, kind, base) => {
    let mask = 0;
    for (const [dx, dy, bit] of neighbours) {
      const nx = x + dx, ny = y + dy;
      // Off-map counts as the same terrain so paths and the stream run off the edge.
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || same(terrain[ny][nx], kind)) mask |= bit;
    }
    return base + blobOrder.indexOf(canonical(mask));
  };
  const noise = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 100;
  const siteNoise = (x, y) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) % 100;
  };
  const flowerPatches = new Set(["14,4", "15,4", "18,5", "19,5", "20,6", "4,19", "5,19", "6,20", "4,21"]);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const kind = terrain[y][x];
      const n = noise(x, y);
      village.layers.ground[y * W + x] = 1 + (
        kind === "water" ? blobTile(x, y, kind, WATER)
        : kind === "path" ? blobTile(x, y, kind, PATH)
        : kind === "plaza" ? 736 + (siteNoise(x, y) % 2)
        : flowerPatches.has(`${x},${y}`) ? 749
        : n < 1 ? 4 + (n % 2) : n < 3 ? 6 : n % 4);
    }

  // Small protected material laydown area beside the church porch.
  for (let y=12;y<=13;y++) for (let x=58;x<=62;x++) one("ground",x,y,736+(x+y)%2);

  // Enterable buildings plus scenery cottages (no interior).
  for (const b of [...buildings, ...sceneryBuildings]) stamp("detail", ...b.at, ...b.src);
  // Kitchen garden at the western edge.
  for (let x = 1; x <= 3; x++) one("detail", x, 17, 119);
  stamp("detail", 20, 9, 8, 8, 3, 3); // noticeboard on the square
  stamp("detail", 18, 12, 0, 47, 2, 2); // fountain
  stamp("detail", 15, 11, 2, 47, 3, 2); // market stall
  stamp("detail", 22, 34, 5, 47, 2, 1); // welcome sign at the entrance
  for (let x = 29; x <= 34; x++) {
    stamp("detail", x, 13, 0, 7, 1, 1); // rail
    stamp("detail", x, 14, 1, 7, 1, 1); // deck
    stamp("detail", x, 15, 1, 7, 1, 1);
    stamp("detail", x, 16, 2, 7, 1, 1); // rail
  }
  stamp("detail", 29, 16, 9, 68, 6, 2); // continuous arch below the stone bridge
  // Trees: canopy rows above the player, trunk row in the detail layer.
  const trees = [[1, 1], [2, 6], [1, 10], [13, 0], [16, 1], [20, 0], [27, 0], [28, 10], [0, 19], [1, 22], [6, 22],
    [14, 18], [28, 17], [26, 22], [35, 1], [35, 10], [39, 21]];
  trees.forEach(([x, y], i) => {
    const col = i % 3 === 2 ? 2 : 0;
    stamp("above", x, y, col, 8, 2, 2);
    stamp("detail", x, y + 2, col, 10, 2, 1);
  });
  // Hedges flank the workshop path; a picket fence edges the studio garden.
  for (const x0 of [5, 10]) { one("detail", x0, 12, 740); one("detail", x0 + 1, 12, 738); one("detail", x0 + 2, 12, 741); }
  for (let x = 3; x <= 7; x++) one("detail", x, 17, x === 3 || x === 7 ? 745 : 743);
  for (const [x, y] of [[5, 18], [7, 20]]) one("detail", x, y, 750); // sunflowers
  for (const [x, y] of [[14, 10], [13, 3], [19, 3], [17, 8], [21, 6]]) one("detail", x, y, 742); // bushes
  for (const [x, y] of [[17, 9], [36, 16], [15, 17]]) stamp("detail", x, y, 5, 7, 2, 1); // benches
  for (const [x, y] of [[6, 11], [11, 11]]) one("detail", x, y, 119); // flower beds by the workshop
  for (const [x, y] of [[23, 9], [26, 9]]) one("detail", x, y, 751); // topiary by the library
  one("detail", 13, 9, 747); one("detail", 13, 10, 748); // barrel and crate by the workshop
  one("detail", 21, 21, 746); // postbox
  for (const [x, y] of [[12, 24], [28, 13], [5, 2], [38, 13]]) one("detail", x, y, 120); // stones
  one("detail", 23, 16, 121); // signpost
  // Street lamps: lantern above the player, post in the detail layer.
  for (const [x, y] of [[14, 11], [23, 12], [17, 19], [20, 19], [4, 12], [26, 12], [9, 23], [37, 12], [35, 16]]) {
    stamp("above", x, y, 14, 11, 1, 1);
    stamp("detail", x, y + 1, 14, 12, 1, 1);
  }

  // Cottages, parish church and sheep pasture beyond the stream.
  stamp("detail", 38, 5, 0, 63, 6, 5);
  stamp("detail", 46, 5, 6, 63, 6, 5);
  stamp("detail", 54, 4, 0, 68, 9, 8);
  stamp("detail", 45, 18, 0, 63, 6, 5);
  for (let x = 39; x <= 62; x++) {
    if (x !== 41 && x !== 42 && x !== 49 && x !== 50 && x !== 55 && x !== 56)
      one("detail", x, 12, 1216);
  }
  for (let x = 53; x <= 62; x++) { one("detail", x, 18, 1216); one("detail", x, 23, 1216); }
  for (let y = 19; y < 23; y++) { if (y !== 20 && y !== 21) one("detail", 53, y, 1216); one("detail", 62, y, 1216); }

  for (const [x,y] of [[39,11],[43,11],[47,11],[51,11],[45,23],[49,23]]) one("detail",x,y,119);
  for (const [x,y] of [[39,2],[45,1],[51,1],[40,19],[35,20]]) {
    stamp("above",x,y,0,8,2,2); stamp("detail",x,y+2,0,10,2,1);
  }

  stamp("above",15,3,8,77,4,4); stamp("detail",15,7,8,81,4,1); // village green oak
  stamp("above",35,17,12,77,4,4); stamp("detail",35,21,12,81,4,1); // riverside willow
  for (const [x,y] of [[4,0],[8,0],[23,0],[58,0],[62,0],[0,25],[62,25]]) {
    stamp("above",x,y,0,8,2,2); stamp("detail",x,y+2,0,10,2,1);
  }
  for (let x=2;x<=12;x++) if (x!==7) one("detail",x,0,738);
  for (const [x,y] of [[14,5],[19,6],[14,8],[20,7]]) one("detail",x,y,1231);
  // Enclosed cottage gardens: walls, lavender borders, and open front gates.
  for (const x of [38,44,45,52]) for (let y=10;y<=12;y++) one("detail",x,y,1219);
  for (const [x,y] of [[39,10],[40,10],[43,10],[46,10],[47,10],[51,10],[23,10],[26,10]]) one("detail",x,y,1222);
  for (const [x,y] of [[39,11],[43,11],[46,11],[51,11],[13,11],[27,10]]) one("detail",x,y,1225);
  for (const [x,y] of [[60,2],[62,2],[53,5]]) one("detail",x,y,1226);
  stamp("detail",46,12,3,90,2,1); // bicycle beside the cottage wall
  for (const x of [1,2,3]) for (const y of [19,21]) one("detail",x,y,1224);

  // Riverbank planting stays on dry land, leaving the ducks' channel clear.
  for (const [x,y] of [[29,2],[28,6],[33,7],[29,11],[34,10],[30,19],[35,21],[31,24],
    [32,27],[37,28],[33,32],[38,34]]) one("detail",x,y,1223);

  // Southern village: attached weavers' cottages, the Woolpack and its garden.
  stamp("detail",3,26,0,84,10,6);
  stamp("detail",41,24,0,77,8,7);
  for (let x=2;x<=14;x++) if (![5,6,10,11].includes(x)) one("detail",x,34,1216);
  for (let y=27;y<=33;y++) { one("detail",1,y,1219); one("detail",15,y,1219); }
  for (const [x,y] of [[3,32],[8,32],[12,32],[40,30],[49,30]]) one("detail",x,y,1228);
  for (const x of [3,4,8,9,12,13]) one("detail",x,33,1222);
  for (let x=51;x<=60;x++) { one("detail",x,26,738); one("detail",x,34,738); }
  for (let y=27;y<=33;y++) one("detail",61,y,739);
  stamp("detail",52,28,0,90,3,1); stamp("detail",56,31,0,90,3,1);
  stamp("detail",52,33,3,90,2,1);
  for (const [x,y] of [[51,27],[59,27],[59,33]]) one("detail",x,y,1225);

  // Orchard and village green. Irregular groups create spaces to walk between.
  const southernTrees=[[2,23],[5,23],[9,23],[12,24],[0,32],[16,29],[16,33],
    [23,25],[27,25],[25,31],[29,32],[31,29],[39,25],[39,32],[48,33],[57,24],[62,29],[62,33]];
  southernTrees.forEach(([x,y],i)=>{
    const col=i>6 && i<12 ? 2 : 0;
    stamp("above",x,y,col,8,2,2); stamp("detail",x,y+2,col,10,2,1);
  });
  for (let x=23;x<=30;x++) if (x!==27 && x!==28) one("detail",x,34,1216);
  stamp("detail",24,28,5,7,2,1); // orchard bench
  for (const [x,y] of [[23,31],[28,28],[30,33],[14,26],[17,25],[39,29],[50,24],[60,17]]) {
    one("detail",x,y,1231); one("detail",x+1,y,1231);
  }
  // Warm lanterns at the inn and the southern lane.
  for (const [x,y] of [[19,30],[40,31],[50,31],[14,32]]) {
    stamp("above",x,y,14,11,1,1); stamp("detail",x,y+1,14,12,1,1);
  }

  // Construction technology is part of village life, concentrated at the workshop
  // and church conservation site. The church porch and main lane remain open.
  for (let x=58;x<=62;x++) one("detail",x,12,-1); // temporary opening in the churchyard boundary
  stamp("detail",1,12,12,91,3,2); // maintenance bench and laptop
  stamp("detail",1,14,10,91,2,2); // small robot charging station
  stamp("detail",52,11,0,91,2,2); // digital survey / site information board
  stamp("detail",60,12,2,91,2,1); // reclaimed roof slates
  stamp("detail",61,13,4,91,2,1); // matching stone blocks
  stamp("detail",58,16,6,91,1,2); // survey instrument in the work area
  stamp("detail",58,13,8,91,2,1); // barrier at the front of the work zone
  one("detail",57,13,91*COLS+7); one("detail",63,13,91*COLS+7);

}
{
  const v = village;
  v.point("spawn", 304, 248);
  // Entering a building: the rectangle covers it plus a strip in front of the door.
  for (const b of buildings) {
    const [, , w, h] = b.src;
    v.rect(b.name, b.at[0] * T, b.at[1] * T, w * T, h * T + 12, [prop("interior", "string", b.interior)]);
  }
  for (const [x, y] of [[186, 66], [426, 50], [426, 274]]) v.point("Chimney", x, y, [prop("smoke", "bool", true)]);

  // Villagers and animals walk these routes (back and forth, pausing at each end).
  npc(v, "Vendor", "vendor", [[264, 222]], 0,
    ["Fresh fruit! Well, pixel fruit.", "The workshop's where Daniel keeps his projects."]);
  npc(v, "Gardener", "gardener", [[72, 296], [112, 296], [112, 340], [72, 340]], 14,
    ["The cottage gardens love the afternoon sun.", "The workshop across the square is where Daniel keeps his projects."]);
  npc(v, "Kid", "kid", [[250, 270], [350, 270]], 30,
    ["There are robots fixing the church over the bridge!", "Race you to the fountain!"]);
  npc(v, "Architect", "architect", [[200, 376], [280, 376], [304, 376], [304, 240], [440, 240]], 22,
    ["Good design is invisible — like good structure.", "Every building here leads somewhere on Daniel's site."]);
  npc(v, "Cat", "cat", [[230, 60], [230, 90], [290, 90]], 10, ["Mrrp."]);
  npc(v,"Sheep","sheep",[[888,328],[920,328]],5,["Baa."]);
  npc(v,"Sheep","sheep",[[960,344],[940,352]],4,["The sheep pauses its grazing. Baa."]);
  npc(v,"Lamb","sheep",[[900,356],[924,356]],6,["Baa!"]);
  npc(v, "Duck", "duck", [[31 * T, 2 * T + 8], [31 * T + 4, 9 * T]], 8, ["Quack."]);
  npc(v, "Duck", "duck", [[33 * T + 8, 18 * T], [34 * T, 23 * T]], 7, ["Quack quack."]);

  // Lit windows at night: point objects with a `light` radius and `color`.
  for (const b of [...buildings, ...sceneryBuildings]) {
    const [, , w, h] = b.src;
    const eave = Math.floor(h * T * .43);
    const wy = b.at[1] * T + eave + 12 + Math.floor((h * T - eave) * .33) / 2;
    for (const wx of [19, w * T - 20]) glow(v, `${b.name} window`, b.at[0]*T+wx, wy, 22, "#ffb054");
    glow(v, `${b.name} door`, (b.at[0]+w/2)*T, (b.at[1]+h)*T-21, 18, "#ffa94d");
  }
  glow(v, "Market stall", 264, 196, 26, "#ffa94d");
  for (const [x, y] of [[38,5],[46,5],[45,18]]) {
    for (const wx of [20,76]) glow(v, "Cottage window", x*T+wx, y*T+49, 20, "#ffb054");
    v.point("Cottage chimney", x*T+74, y*T+2, [prop("smoke", "bool", true)]);
  }
  for (const [x,y] of [[41,24],[3,26],[8,26]]) {
    const w=x===41 ? 128 : 80;
    for (const wx of [20,w-20]) glow(v,"Southern window",x*T+wx,y*T+70,22,"#ffb054");
    v.point("Southern chimney",x*T+w-22,y*T+2,[prop("smoke","bool",true)]);
  }
  npc(v,"Innkeeper","vendor",[[800,512],[848,512]],12,
    ["Welcome to the Woolpack. A fine afternoon for the garden.","Follow the brook north for the church, or cross the bridge to the square."]);
  npc(v,"Orchard gardener","gardener",[[360,480],[456,480]],10,
    ["These old apple trees have been here longer than any of us.","There's a quiet bench just along the orchard path."]);
  for (const x of [931, 960, 988]) glow(v, "Church window", x, 164, 18, "#ffbe6b");
  npc(v, "Village walker", "architect", [[620,240],[712,240],[760,256],[824,256],[872,240],[980,240]], 16,
    ["Honey-coloured stone, little lanes, and time to wander.", "The survey team is looking after the old church. Even the robots mind the gardens."]);

  // Ground robots use clear routes. Drones survey above the church and bridge.
  const worker=(name,kind,points,speed,loop=false)=>v.route(name,points,[
    prop("actor","string",kind), prop("speed","float",speed), prop("loop","bool",loop),
  ]);
  worker("Workshop delivery robot","rover",[[88,242],[192,242]],15);
  worker("Church materials robot","rover",[[936,201],[952,201]],8);
  worker("Church survey drone","drone",[[868,66],[976,58],[993,118],[915,130]],14,true);
  worker("Bridge inspection drone","drone",[[487,174],[535,191],[535,253],[489,237]],12,true);
  npc(v,"Site engineer","mechanic",[[918,232]],0,
    ["We're repairing the church roof and stonework. The drone records the survey.",
     "The digital model helps us plan repairs; the robots bring materials to the scaffold."]);
  npc(v,"Robotics engineer","mechanic",[[88,218]],0,
    ["We maintain the site robots at this bench. The charging station runs beside it.",
     "Cross the bridge to see the church restoration and the survey drone at work."]);
  glow(v,"Workshop laptop",52,207,14,"#80c9b7");
  glow(v,"Robot charging station",32,252,16,"#80c9b7");
  glow(v,"Digital survey board",848,188,18,"#80c9b7");

}

// ================================================================ Interiors
// Every room is 20×12 tiles: a two-tile back wall, side walls, and a door mat
// in the bottom wall that leads back outside.
function room({ floor, upper, lower }) {
  const map = createMap(20, 12);
  const { one } = map;
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 20; x++) {
      const id = x === 0 ? 872 : x === 19 ? 873 : y === 0 ? 868 : y === 1 ? upper : y === 2 ? lower
        : y === 11 ? (x === 9 || x === 10 ? 875 : x === 8 ? 876 : x === 11 ? 877 : 874)
        : Array.isArray(floor) ? floor[(x * 7 + y * 3) % floor.length] : floor;
      one("ground", x, y, id);
    }
  map.point("spawn", 160, 172);
  map.rect("Door", 9 * T, 11 * T, 2 * T, T, [prop("exit", "bool", true)]);
  return map;
}
/** Something to walk up to and press Enter on: opens a page of the site. */
const artifact = (map, name, x, y, w, h, link) =>
  map.rect(name, x * T, y * T, w * T, h * T + 12, [prop("link", "string", link)]);

const interiors = {};
{
  const m = (interiors.workshop = room({ floor: [864, 865], upper: 869, lower: 870 }));
  m.stamp("detail", 2, 1, 0, 61, 3, 2); // tool pegboard
  m.stamp("detail", 8, 1, 13, 55, 3, 2); // project board
  m.stamp("detail", 12, 1, 6, 61, 2, 2); m.stamp("detail", 16, 1, 6, 61, 2, 2); // windows
  m.stamp("detail", 3, 5, 4, 55, 3, 2); m.stamp("detail", 8, 5, 7, 55, 3, 2); m.stamp("detail", 14, 5, 10, 55, 3, 2);
  m.stamp("ground", 8, 8, 0, 55, 4, 2); // rug
  m.stamp("detail", 1, 3, 9, 57, 1, 2); m.stamp("detail", 18, 3, 10, 57, 1, 2); // plant, lamp
  for (const [x, y, id] of [[17, 9, 747], [18, 9, 748], [1, 9, 748]]) m.one("detail", x, y, id);
  artifact(m, "All projects", 8, 1, 3, 2, "/work/");
  artifact(m, "AI Structures", 3, 5, 3, 2, "/work/ai-structures/");
  artifact(m, "Stage 2 Carbon Tool", 8, 5, 3, 2, "/work/stage-2-carbon-tool/");
  artifact(m, "Heathrow Surveying App", 14, 5, 3, 2, "/work/heathrow-surveying-app/");
  npc(m, "Mechanic", "mechanic", [[96, 150], [120, 150]], 8,
    ["Each bench holds one of Daniel's projects.", "Walk up to a bench and press Enter to read the case study."]);
  glow(m, "Ceiling light", 96, 96, 70, "#ffb054"); glow(m, "Ceiling light", 224, 96, 70, "#ffb054");
}
{
  const m = (interiors.library = room({ floor: 867, upper: 869, lower: 870 }));
  for (const [x, i] of [[1, 0], [3, 1], [5, 0], [13, 1], [15, 0], [17, 1]]) m.stamp("detail", x, 1, i * 2, 57, 2, 2); // shelves
  m.stamp("detail", 8, 1, 3, 61, 3, 2); // fireplace
  m.stamp("detail", 8, 6, 4, 57, 3, 2); // reading desk
  m.stamp("detail", 3, 5, 7, 57, 2, 2); m.stamp("detail", 14, 5, 7, 57, 2, 2); // armchairs
  m.stamp("ground", 7, 8, 0, 55, 4, 2); // rug
  m.stamp("detail", 17, 7, 10, 61, 1, 2); m.stamp("detail", 1, 8, 9, 57, 1, 2); m.stamp("detail", 12, 5, 10, 57, 1, 2);
  artifact(m, "Building this Cotswolds portfolio", 8, 6, 3, 2, "/writing/building-this-site/");
  artifact(m, "All writing", 3, 5, 2, 2, "/writing/");
  npc(m, "Librarian", "librarian", [[72, 136], [72, 156]], 6,
    ["There's a new piece on the desk — how this village was built.", "The shelves hold the rest of the notebook. Press Enter to read."]);
  glow(m, "Fireplace", 152, 44, 60, "#ff9a3d"); glow(m, "Reading lamp", 136, 100, 40, "#ffb054");
}
{
  const m = (interiors["post-office"] = room({ floor: 866, upper: 869, lower: 870 }));
  m.stamp("detail", 2, 1, 6, 61, 2, 2); // window
  m.stamp("detail", 4, 1, 13, 59, 2, 1); m.one("detail", 10, 1, 879); // picture, clock
  m.stamp("detail", 13, 1, 4, 59, 3, 2); // sorting shelves
  m.stamp("detail", 8, 4, 0, 59, 4, 2); // counter
  m.stamp("detail", 3, 7, 10, 59, 2, 2); // letter desk
  m.stamp("detail", 15, 7, 7, 59, 2, 1); // parcels
  m.one("detail", 17, 7, 59 * COLS + 9); m.one("detail", 1, 3, 59 * COLS + 15); // mail sack, cactus
  m.stamp("ground", 8, 8, 0, 55, 4, 2); // rug
  artifact(m, "Send a message", 8, 4, 4, 2, "/contact/");
  artifact(m, "Write a letter", 3, 7, 2, 2, "/contact/");
  npc(m, "Postie", "postie", [[160, 58]], 0,
    ["Letters for Daniel go right here.", "Press Enter at the counter to get in touch."]);
  glow(m, "Ceiling light", 160, 90, 80, "#ffb054");
}

// ================================================================ Tileset metadata
const collides = new Set([
  ...range(WATER, WATER + 46), 112, 114, 117, 118, 121, 206,
  ...block(0, 10, 4, 1), ...block(4, 8, 4, 3), ...block(8, 8, 3, 3),
  ...[...buildings, ...sceneryBuildings].flatMap((b) => block(...b.src)),
  374, 375, 376, 377, 378, 379, 380, 381, 382,
  ...block(0, 24, 2, 1), ...block(2, 24, 2, 2), ...block(4, 24, 2, 2), ...block(6, 24, 2, 2), ...block(8, 26, 1, 1),
  ...block(9, 24, 4, 3), ...block(0, 38, 8, 3), ...block(8, 41, 2, 2),
  // Village detail pass.
  738, 739, 740, 741, 742, 743, 744, 745, 746, 747, 748, 751, ...block(0, 47, 2, 2), ...block(2, 47, 3, 2), ...block(5, 47, 2, 1),
  ...block(0, 63, 12, 5), ...block(0, 68, 9, 8), ...block(9,68,6,1),
  ...block(0,77,8,7), ...block(8,81,8,1), ...block(0,84,10,6), ...block(0,90,5,1),
  1216, 1217, 1218, 1219, 1220, 1221, 1225, 1226, 1228,
  ...block(0,91,6,1), ...block(0,92,2,1), ...block(6,92,1,1),
  91*COLS+7, ...block(8,91,2,1), ...block(10,92,5,1),
  // Interior walls and furniture (rug and door mat stay walkable).
  868, 869, 870, 871, 872, 873, 874, 876, 877, 878, 879,
  ...block(4, 55, 12, 2), ...block(0, 57, 16, 2), ...block(0, 59, 16, 2), ...block(0, 61, 12, 2),
]);
const tiles = [
  ...[...collides].sort((a, b) => a - b).map((id) => ({ id, properties: [prop("collides", "bool", true)] })),
  { id: 113, properties: [prop("walkable", "bool", true)] },
  // Light sources switch on at dusk: radius in pixels and a colour.
  { id: 190, properties: [prop("light", "float", 52), prop("color", "color", "#ffa94d")] },
  { id: 392, properties: [prop("light", "float", 72), prop("color", "color", "#8fe3f5")] },
  { id: 57 * COLS + 10, properties: [prop("light", "float", 40), prop("color", "color", "#ffb054")] },
  // Isolated blob tiles look like plain grass to the terrain brush; never pick them.
  { id: PATH, probability: 0 },
  { id: WATER, probability: 0 },
].sort((a, b) => a.id - b.id);
const merged = [];
for (const t of tiles) {
  const prev = merged.at(-1);
  if (prev?.id === t.id) Object.assign(prev, { ...t, properties: [...(prev.properties ?? []), ...(t.properties ?? [])] });
  else merged.push(t);
}
// Terrain brushes so Tiled can autotile paths and water ("mixed" Wang sets).
const wangset = (name, color, first) => ({
  name, type: "mixed", tile: first + blobOrder.indexOf(255),
  colors: [
    { name: "Grass", color: "#b4c797", tile: 0, probability: 1 },
    { name, color, tile: first + blobOrder.indexOf(255), probability: 1 },
  ],
  wangtiles: [
    ...[0, 1, 2, 3].map((tileid) => ({ tileid, wangid: [1, 1, 1, 1, 1, 1, 1, 1] })),
    ...blobOrder.map((mask, i) => ({
      tileid: first + i,
      // Tiled order: top, top-right, right, bottom-right, bottom, bottom-left, left, top-left.
      wangid: [1, 2, 4, 8, 16, 32, 64, 128].map((bit) => (mask & bit ? 2 : 1)),
    })),
  ],
});
const tileset = (image) => ({
  firstgid: 1, name: "village", image, imagewidth: COLS * T, imageheight: ROWS * T,
  tilewidth: T, tileheight: T, tilecount: COLS * ROWS, columns: COLS, margin: 0, spacing: 0,
  tiles: merged,
  wangsets: [wangset("Path", "#d1c6ac", PATH), wangset("Water", "#7ea99f", WATER)],
});

const NOTE = "Ground and Detail tiles with collides=true block movement; walkable=true overrides. Above draws over the player. "
  + "Objects: spawn point; rectangles with interior (village buildings), link (pages inside) or exit (door mat); "
  + "routes with npc or actor; points with light/color or smoke.";
function write(path, map, image, extra = []) {
  if (existsSync(path) && !force) {
    console.error(`${path} already exists; pass --force to overwrite Tiled edits.`);
    return;
  }
  const layer = (id, name, data) => ({ id, name, type: "tilelayer", x: 0, y: 0, width: map.W, height: map.H, opacity: 1, visible: true, data });
  writeFileSync(path, JSON.stringify({
    type: "map", version: "1.10", tiledversion: "1.11.2", orientation: "orthogonal", renderorder: "right-down",
    width: map.W, height: map.H, tilewidth: T, tileheight: T, infinite: false, compressionlevel: -1,
    nextlayerid: 5, nextobjectid: objectId,
    properties: [prop("note", "string", NOTE), ...extra],
    layers: [
      layer(1, "Ground", map.layers.ground),
      layer(2, "Detail", map.layers.detail),
      layer(3, "Above", map.layers.above),
      { id: 4, name: "Objects", type: "objectgroup", draworder: "topdown", x: 0, y: 0, opacity: 1, visible: true, objects: map.objects },
    ],
    tilesets: [tileset(image)],
  }, null, 1) + "\n");
  console.log(`Wrote ${path}`);
}
write("public/village/village.tmj", village, "tiles.png");
mkdirSync("public/village/interiors", { recursive: true });
for (const [name, map] of Object.entries(interiors))
  write(`public/village/interiors/${name}.tmj`, map, "../tiles.png", [prop("indoor", "bool", true)]);
