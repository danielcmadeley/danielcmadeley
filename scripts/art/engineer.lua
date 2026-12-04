-- Generates art/engineer.aseprite: the 16×24 player sprite with walk cycles.
-- Run via `npm run art:draw`. This creates the first draft only; once the
-- .aseprite file exists it is the source of truth and is edited in LibreSprite.
-- Frames: 1-4 down, 5-8 up, 9-12 side (facing right; the game flips it for left).
-- Each cycle is stand, left step, stand, right step. Feet sit on the bottom row.
-- The look follows the painted engineer on the Field Book pages: dark curls, a pencil behind the
-- ear, a lilac boiler suit over a white tee, cream trainers and orange socks.
local dir = debug.getinfo(1, "S").source:match("^@(.*/)") or "./"
local P = dofile(dir .. "palette.lua")
local D = dofile(dir .. "draw.lua")
local out = app.params.out or "art/engineer.aseprite"
if app.fs.isFile(out) and app.params.force ~= "1" then
  error(out .. " already exists; pass force=1 to overwrite hand edits")
end

local W, H = 16, 24
local person = dofile(dir .. "person.lua")(P)

-- Curls: a fuller crown than the villagers' flat hair, with a few lit loops and a pencil.
local function curls(c, view)
  local hair, lit = P.curls, P.curlsLight
  if view == "side" then
    c.rect(5, 2, 6, 1, hair); c.rect(4, 3, 8, 3, hair); c.rect(3, 4, 2, 5, hair)
    c.px(11, 4, hair); c.px(12, 5, hair); c.px(6, 1, hair); c.px(9, 1, hair)
    c.px(6, 3, lit); c.px(9, 2, lit); c.px(4, 5, lit); c.px(11, 3, lit)
    c.px(7, 6, P.pencil); c.px(8, 5, P.pencil); c.px(9, 4, P.ink) -- pencil tucked behind the ear
    return
  end
  c.rect(5, 2, 6, 1, hair); c.rect(4, 3, 8, 3, hair)
  c.rect(3, 4, 1, 4, hair); c.rect(12, 4, 1, 4, hair)
  c.px(4, 2, hair); c.px(11, 2, hair); c.px(6, 1, hair); c.px(9, 1, hair)
  c.px(6, 3, lit); c.px(9, 2, lit); c.px(4, 4, lit); c.px(11, 4, lit); c.px(7, 1, lit)
  if view == "front" then
    c.px(5, 6, hair); c.px(10, 6, hair) -- fringe curls over the brow
    c.px(12, 3, P.pencil); c.px(13, 2, P.ink)
  else
    c.rect(4, 6, 8, 2, hair); c.px(6, 7, lit); c.px(9, 8, lit)
    c.px(3, 3, P.pencil); c.px(2, 2, P.ink)
  end
end

local engineer = {
  skin = P.skin, skinShade = P.skinShade, hair = P.curls,
  shirt = P.suit, shirtDark = P.suitDark, shirtLight = P.suitLight,
  trousers = P.suit, trousersDark = P.suitDark, shoe = P.trainer, sole = P.trainerSole, sock = P.sock,
  hat = curls,
  -- White tee at the open collar, and the suit's zip.
  front = function(c) c.rect(6, 12, 4, 1, P.tee); c.rect(7, 13, 2, 1, P.tee); c.rect(8, 14, 1, 3, P.suitDark); c.px(5, 14, P.suitLight) end,
  back = function(c) c.rect(5, 12, 6, 1, P.suitDark); c.rect(7, 12, 2, 1, P.tee) end,
  sideDetail = function(c) c.px(10, 12, P.tee); c.rect(9, 14, 1, 2, P.suitLight) end,
}

local spr = Sprite(W, H, ColorMode.RGB)
spr.layers[1].name = "Engineer"
for _ = 2, 12 do spr:newEmptyFrame() end
local poses = { "down", "up", "side" }
for f = 1, 12 do
  local image = Image(W, H, ColorMode.RGB)
  person(D.canvas(image, 0, 0), poses[(f - 1) // 4 + 1], (f - 1) % 4, engineer)
  D.outline(image, P.ink)
  spr:newCel(spr.layers[1], spr.frames[f], image, Point(0, 0))
  spr.frames[f].duration = 0.12
end
for i, name in ipairs({ "down", "up", "side" }) do
  local tag = spr:newTag(i * 4 - 3, i * 4)
  tag.name = name
end
spr:saveAs(out)
print("Wrote " .. out)
