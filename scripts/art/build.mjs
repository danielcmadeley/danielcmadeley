// Builds the village art with LibreSprite and Lua 5.4. No Aseprite needed.
//
//   npm run art:draw     regenerate every art/*.aseprite source from the Lua scripts (overwrites hand edits)
//   npm run art:export   export the sources with LibreSprite, render the poster, grade onto the Field Book palette
//
// The Lua generators (scripts/art/*.lua) were written against Aseprite's scripting API; they run here
// under plain `lua5.4` through scripts/art/aseprite-api.lua. LibreSprite opens and edits the
// .aseprite sources they write, and its command line exports the sheets the game loads. After a
// hand edit in LibreSprite, run `npm run art:export` only.
import { execFileSync } from "node:child_process";

const lua = (script, ...params) =>
  execFileSync("lua5.4", ["scripts/art/aseprite-api.lua", `scripts/art/${script}.lua`, ...params], { stdio: ["ignore", "inherit", "inherit"] });
const libresprite = (...args) => execFileSync("libresprite", ["-b", ...args], { stdio: "ignore" });

const step = process.argv[2] ?? "export";
if (step !== "draw" && step !== "export") throw new Error("usage: node scripts/art/build.mjs draw|export");

if (step === "draw") {
  for (const script of ["village-tiles", "engineer", "robots", "villagers", "vehicles"]) lua(script, "force=1");
  for (const script of ["city-tiles", "peak-district", "souvenirs"]) lua(script);
}

// Single-image sources save straight to PNG; animated ones export as horizontal sheets.
const sheets = [["village-tiles", "tiles"], ["city-tiles", "city-tiles"], ["peak-district", "landmarks/peak-district"], ["souvenirs", "souvenirs"]];
for (const [source, out] of sheets) libresprite(`art/${source}.aseprite`, "--save-as", `public/village/${out}.png`);
for (const name of ["engineer", "robots", "villagers", "vehicles"]) {
  libresprite(`art/${name}.aseprite`, "--sheet", `public/village/${name}.png`, "--sheet-type", "horizontal");
}
lua("landmarks");
lua("render-poster");
console.log("Exported with LibreSprite.");
execFileSync("node", ["scripts/art/field-book-grade.mjs"], { stdio: "inherit" });
