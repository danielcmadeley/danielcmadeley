-- Generates art/engineer.aseprite: the 16×24 player sprite with walk cycles.
-- Run via `npm run art:generate`. This creates the first draft only; once the
-- .aseprite file exists it is the source of truth and is edited in Aseprite.
-- Frames: 1-4 down, 5-8 up, 9-12 side (facing right; the game flips it for left).
-- Each cycle is stand, left step, stand, right step. Feet sit on the bottom row.
local dir = debug.getinfo(1, "S").source:match("^@(.*/)") or "./"
local P = dofile(dir .. "palette.lua")
local D = dofile(dir .. "draw.lua")
local out = app.params.out or "art/engineer.aseprite"
if app.fs.isFile(out) and app.params.force ~= "1" then
  error(out .. " already exists; pass --script-param force=1 to overwrite hand edits")
end

local W, H = 16, 24
local person = dofile(dir .. "person.lua")(P)

local function helmet(c, view)
  c.rect(6, 1, 4, 1, P.helmet); c.rect(5, 2, 6, 1, P.helmet); c.rect(4, 3, 8, 2, P.helmet)
  c.rect(6, 2, 2, 1, P.helmetLight); c.px(5, 3, P.helmetLight)
  if view == "side" then c.rect(4, 5, 10, 1, P.helmetDark) else c.rect(3, 5, 10, 1, P.helmetDark) end
  c.rect(7, 1, 2, 4, P.helmetDark, 90) -- ridge
end

local engineer = {
  skin = P.skin, skinShade = P.skinShade, hair = P.hair,
  shirt = P.shirt, shirtDark = P.shirtDark, shirtLight = P.shirtLight,
  trousers = P.trousers, trousersDark = P.trousersDark, shoe = P.shoe,
  hat = helmet,
  front = function(c) c.rect(6, 12, 4, 1, P.shirtLight); c.px(7, 13, P.shirtLight); c.px(9, 14, P.window) end, -- collar, pen
  back = function(c) c.rect(5, 13, 6, 3, P.shirtDark); c.rect(5, 13, 1, 3, P.wood) end, -- drawing tube strap
  sideDetail = function(c) c.rect(4, 13, 1, 3, P.wood) end, -- drawing tube
}

local spr = Sprite(W, H, ColorMode.RGB)
spr.layers[1].name = "Engineer"
for _ = 2, 12 do spr:newEmptyFrame() end
local poses = { "down", "up", "side" }
for f = 1, 12 do
  local image = Image(W, H, ColorMode.RGB)
  person(D.canvas(image, 0, 0), poses[(f - 1) // 4 + 1], (f - 1) % 4, engineer)
  spr:newCel(spr.layers[1], spr.frames[f], image, Point(0, 0))
  spr.frames[f].duration = 0.12
end
for i, name in ipairs({ "down", "up", "side" }) do
  local tag = spr:newTag(i * 4 - 3, i * 4)
  tag.name = name
end
spr:saveAs(out)
print("Wrote " .. out)
