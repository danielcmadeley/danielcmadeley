// Renders a Tiled map from public/village to a PNG, for reviewing generated maps without the game.
//   node scripts/art/render-map.mjs <map.tmj> <out.png> [x0 y0 w h scale]
// Draws the Ground, Detail and Above layers and tile objects; landmark images are drawn too.
import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import sharp from "sharp";

const [mapPath, out, ...rest] = process.argv.slice(2);
if (!mapPath || !out) throw Error("usage: render-map.mjs <map.tmj> <out.png> [x0 y0 w h scale]");
const map = JSON.parse(readFileSync(mapPath, "utf8"));
const T = map.tilewidth;
const [x0 = 0, y0 = 0, w = map.width, h = map.height, scale = 1] = rest.map(Number);
const W = w * T, H = h * T;
const canvas = new Uint8ClampedArray(W * H * 4);

const sets = await Promise.all(map.tilesets.map(async (set) => {
  // Maps name their atlas relative to different folders; every atlas lives in public/village.
  const file = resolve("public/village", basename(set.image));
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { ...set, data, width: info.width, columns: set.columns || Math.floor(info.width / T) };
}));
const setFor = (gid) => sets.filter((s) => s.firstgid <= gid).at(-1);

function blit(src, sw, sx, sy, cw, ch, dx, dy, flipX = false) {
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const tx = dx + x, ty = dy + y;
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
    const si = ((sy + y) * sw + sx + (flipX ? cw - 1 - x : x)) * 4, di = (ty * W + tx) * 4;
    const a = src[si + 3] / 255;
    if (!a) continue;
    for (let k = 0; k < 3; k++) canvas[di + k] = src[si + k] * a + canvas[di + k] * (1 - a);
    canvas[di + 3] = Math.max(canvas[di + 3], src[si + 3]);
  }
}
function tile(raw, dx, dy) {
  const gid = raw & 0x1fffffff;
  if (!gid) return;
  const set = setFor(gid), id = gid - set.firstgid;
  blit(set.data, set.width, (id % set.columns) * T, Math.floor(id / set.columns) * T, T, T, dx, dy, (raw & 0x80000000) !== 0);
}

for (const name of ["Ground", "Detail", "Above"]) {
  const layer = map.layers.find((l) => l.name === name);
  if (!layer?.data) continue;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) tile(layer.data[(y + y0) * map.width + x + x0], x * T, y * T);
}
// Tile objects (props, cars) and landmark images, sorted by their feet so nearer ones overlap.
const objects = map.layers.filter((l) => l.objects).flatMap((l) => l.objects).filter((o) => o.gid).sort((a, b) => a.y - b.y);
for (const o of objects) {
  const gid = o.gid & 0x1fffffff, set = setFor(gid), id = gid - set.firstgid;
  if (set.image && !set.tiles?.some((t) => t.image)) {
    const tw = o.width || T, th = o.height || T;
    for (let dy = 0; dy < th; dy += T) for (let dx = 0; dx < tw; dx += T) {
      const sub = id + (dy / T) * set.columns + dx / T;
      blit(set.data, set.width, (sub % set.columns) * T, Math.floor(sub / set.columns) * T, T, T, o.x - x0 * T + dx, o.y - th - y0 * T + dy);
    }
  }
}
const landmarks = JSON.parse(readFileSync("src/village/landmarks.json", "utf8"));
for (const o of map.layers.filter((l) => l.objects).flatMap((l) => l.objects)) {
  const id = o.properties?.find((p) => p.name === "landmark")?.value;
  if (!id || !landmarks.some((p) => p.id === id)) continue;
  try {
    const { data, info } = await sharp(`public/village/landmarks/${id}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    blit(data, info.width, 0, 0, info.width, info.height, o.x - x0 * T, o.y - y0 * T);
  } catch {}
}
await sharp(Buffer.from(canvas.buffer), { raw: { width: W, height: H, channels: 4 } })
  .resize(Math.round(W * scale), Math.round(H * scale), { kernel: scale >= 1 ? "nearest" : "lanczos3" })
  .png().toFile(out);
console.log(`rendered ${out}`);
