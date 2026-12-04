// Prints "<width> <height>" then the raw RGBA bytes of a PNG, for scripts/art/aseprite-api.lua.
import sharp from "sharp";

const { data, info } = await sharp(process.argv[2]).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
process.stdout.write(`${info.width} ${info.height}\n`);
process.stdout.write(data);
