// Draws the seamless plaster texture laid over the history's painted walls.
// Usage: node scripts/art/plaster.mjs
import sharp from 'sharp';
const size = 640;
let seed = 1866;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** Tiling value noise. Unequal cell counts stretch it into brush strokes. */
function layer(columns, rows) {
  const grid = Array.from({ length: columns * rows }, random);
  const ease = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const u = x / size * columns, v = y / size * rows;
    const i = Math.floor(u), j = Math.floor(v), s = ease(u - i), t = ease(v - j);
    const at = (a, b) => grid[(b % rows) * columns + (a % columns)];
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t - .5;
  };
}
const layers = [[3, 4, .4], [9, 24, .36], [30, 12, .4], [70, 160, .2], [210, 210, .16]].map(([c, r, weight]) => [layer(c, r), weight]);
const pixels = Buffer.alloc(size * size);
for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
  pixels[y * size + x] = Math.max(0, Math.min(255, 128 + 62 * layers.reduce((sum, [noise, weight]) => sum + noise(x, y) * weight, 0)));
}
await sharp(pixels, { raw: { width: size, height: size, channels: 1 } }).webp({ quality: 55 }).toFile('public/field-book/history/plaster.webp');
