-- Generates art/villagers.aseprite: 16×24 villagers, a cat and a duck.
-- Run via `npm run art:generate`. This creates the first draft only; once the
-- .aseprite file exists it is the source of truth and is edited in Aseprite.
-- Each villager tag has 12 frames like the engineer: 1-4 down, 5-8 up, 9-12 side
-- (facing right). Then "cat" (2 walk, 2 sit) and "duck" (2 swim) frames.
local dir = debug.getinfo(1, "S").source:match("^@(.*/)") or "./"
local P = dofile(dir .. "palette.lua")
local D = dofile(dir .. "draw.lua")
local person = dofile(dir .. "person.lua")(P)
local out = app.params.out or "art/villagers.aseprite"
if app.fs.isFile(out) and app.params.force ~= "1" then
  error(out .. " already exists; pass --script-param force=1 to overwrite hand edits")
end

local W, H = 16, 24
local function brimmed(colour, dark, light)
  return function(c, view)
    c.rect(5, 2, 6, 3, colour); c.rect(6, 1, 4, 1, colour); c.rect(6, 2, 3, 1, light)
    c.rect(2, 5, 12, 1, dark); c.rect(5, 4, 6, 1, dark)
  end
end
local function cap(colour, dark)
  return function(c, view)
    c.rect(5, 2, 6, 1, colour); c.rect(4, 3, 8, 2, colour); c.rect(6, 2, 2, 1, P.picket, 80)
    if view == "side" then c.rect(9, 5, 5, 1, dark) elseif view == "front" then c.rect(4, 5, 8, 1, dark) end
  end
end
local function bandana(c, view)
  c.rect(5, 3, 6, 1, P.bandana); c.rect(4, 4, 8, 2, P.bandana); c.px(6, 4, P.picket); c.px(9, 5, P.picket)
  if view ~= "front" then c.rect(3, 6, 2, 2, P.bandana) end
end
local function bun(c, view)
  c.rect(5, 3, 6, 1, P.grey); c.rect(4, 4, 8, 2, P.grey); c.rect(7, 1, 3, 2, P.greyDark)
end

local villagers = {
  { name = "gardener", look = {
    skin = P.skin, skinShade = P.skinShade, hair = P.hairAuburn,
    shirt = P.paperWall, shirtDark = P.picketShade, shirtLight = P.picket,
    trousers = P.woodMid, trousersDark = P.woodDark, shoe = P.shoe,
    hat = brimmed(P.straw, P.strawDark, P.knob),
    front = function(c) c.rect(5, 13, 6, 5, P.apron); c.rect(5, 13, 6, 1, P.hedgeLight) end,
    back = function(c) c.rect(7, 12, 2, 5, P.apron) end,
    sideDetail = function(c) c.rect(9, 13, 2, 5, P.apron) end,
  } },
  { name = "librarian", look = {
    skin = P.skinLight, skinShade = P.skinLightShade, hair = P.grey,
    shirt = P.plum, shirtDark = P.plumDark, shirtLight = P.plum,
    trousers = P.slate, trousersDark = P.wallTop, shoe = P.shoe, skirt = true, glasses = true,
    hat = bun,
    front = function(c) c.rect(7, 12, 2, 5, P.paper); c.px(8, 14, P.plumDark) end,
  } },
  { name = "postie", look = {
    skin = P.skinDeep, skinShade = P.skinDeepShade, hair = P.hairBlack,
    shirt = P.royal, shirtDark = P.royalDark, shirtLight = P.royalLight,
    trousers = P.royalDark, trousersDark = P.slate, shoe = P.shoe,
    hat = cap(P.royal, P.royalDark),
    front = function(c) for i = 0, 5 do c.px(5 + i, 12 + i, P.postRedDark) end; c.rect(9, 15, 3, 3, P.postRed) end,
    back = function(c) for i = 0, 5 do c.px(10 - i, 12 + i, P.postRedDark) end end,
    sideDetail = function(c) c.rect(4, 14, 3, 4, P.postRed); c.rect(4, 14, 3, 1, P.postRedDark) end,
  } },
  { name = "kid", look = {
    skin = P.skinLight, skinShade = P.skinLightShade, hair = P.hairAuburn,
    shirt = P.hoodie, shirtDark = P.hoodieDark, shirtLight = P.fireLight,
    trousers = P.bookBlue, trousersDark = P.royalDark, shoe = P.picketShade,
    front = function(c) c.rect(6, 15, 4, 2, P.hoodieDark); c.px(6, 12, P.picket); c.px(9, 12, P.picket) end,
    back = function(c) c.rect(5, 12, 6, 5, P.leafMid); c.rect(5, 12, 6, 1, P.leafLight); c.rect(6, 14, 4, 1, P.leaf) end,
    sideDetail = function(c) c.rect(3, 12, 3, 5, P.leafMid) end,
  } },
  { name = "architect", look = {
    skin = P.skin, skinShade = P.skinShade, hair = P.hairBlack,
    shirt = P.turtleneck, shirtDark = P.ink, shirtLight = P.slateMid,
    trousers = P.grey, trousersDark = P.greyDark, shoe = P.ink, glasses = true,
    front = function(c) c.rect(6, 12, 4, 1, P.slateMid) end,
    sideDetail = function(c) c.rect(10, 13, 3, 4, P.skyWindow); c.rect(10, 13, 3, 1, P.royal) end, -- drawings under the arm
  } },
  { name = "mechanic", look = {
    skin = P.skinDeep, skinShade = P.skinDeepShade, hair = P.hairBlack,
    shirt = P.overalls, shirtDark = P.overallsDark, shirtLight = P.royalLight,
    trousers = P.overalls, trousersDark = P.overallsDark, shoe = P.shoe,
    hat = cap(P.postRed, P.postRedDark),
    front = function(c) c.rect(5, 12, 1, 3, P.hazard); c.rect(10, 12, 1, 3, P.hazard); c.rect(6, 14, 4, 2, P.overallsDark) end,
    sideDetail = function(c) c.rect(9, 15, 2, 3, P.steelBlue) end, -- spanner in the pocket
  } },
  { name = "vendor", look = {
    skin = P.skinLight, skinShade = P.skinLightShade, hair = P.hairBlond,
    shirt = P.leafMid, shirtDark = P.leaf, shirtLight = P.leafLight,
    trousers = P.woodDark, trousersDark = P.woodDeep, shoe = P.shoe,
    hat = bandana,
    front = function(c) c.rect(5, 13, 6, 5, P.picket); c.rect(5, 13, 6, 1, P.picketShade) end,
    sideDetail = function(c) c.rect(9, 13, 2, 5, P.picket) end,
  } },
}

local function cat(c, frame)
  local walking = frame < 2
  c.ellipse(8, 22.5, 5, 1.2, P.ink, 45)
  if walking then
    local lift = frame == 1 and 1 or 0
    c.rect(4, 20 - lift, 1, 2 + lift, P.catOrangeDark); c.rect(10, 20, 1, 2, P.catOrangeDark)
    c.rect(6, 20, 1, 2, P.catOrange); c.rect(12, 20 - lift, 1, 2 + lift, P.catOrange)
    c.ellipse(8, 18, 5, 2.6, P.catOrange); c.rect(5, 16, 6, 1, P.catOrangeDark)
    c.rect(11, 13, 4, 4, P.catOrange); c.px(11, 12, P.catOrange); c.px(14, 12, P.catOrange)
    c.px(13, 14, P.eye); c.px(15, 15, P.flowerTerracotta)
    c.rect(2, 13 + lift, 1, 4, P.catOrange); c.px(3, 17, P.catOrange); c.px(2, 12 + lift, P.catOrangeDark)
  else
    c.ellipse(8, 18.5, 4, 3.5, P.catOrange); c.rect(6, 20, 1, 2, P.picket); c.rect(9, 20, 1, 2, P.picket)
    c.rect(6, 12, 5, 5, P.catOrange); c.px(6, 11, P.catOrange); c.px(10, 11, P.catOrange)
    c.px(7, 14, P.eye); c.px(9, 14, P.eye); c.px(8, 15, P.flowerTerracotta)
    c.rect(7, 16, 3, 1, P.picket)
    local tip = frame == 3 and 1 or 0
    c.rect(12, 18 - tip, 1, 4, P.catOrange); c.px(13, 17 - tip * 2, P.catOrangeDark)
  end
end

local function duck(c, frame)
  local bob = frame
  c.rect(2, 22, 13, 1, P.waterLight, 160)
  c.ellipse(8, 19 + bob, 5.5, 2.6, P.duck); c.rect(4, 18 + bob, 6, 1, P.picketShade)
  c.rect(2, 17 + bob, 2, 2, P.duck)
  c.rect(10, 13 + bob, 4, 4, P.duckGreen); c.px(12, 14 + bob, P.ink); c.rect(14, 15 + bob, 2, 1, P.beak)
  c.rect(10, 17 + bob, 3, 1, P.picket)
end

local spr = Sprite(W, H, ColorMode.RGB)
spr.layers[1].name = "Villagers"
local total = #villagers * 12 + 4 + 2
for _ = 2, total do spr:newEmptyFrame() end
local f = 1
local function frame(draw)
  local image = Image(W, H, ColorMode.RGB)
  draw(D.canvas(image, 0, 0))
  D.outline(image, P.ink)
  spr:newCel(spr.layers[1], spr.frames[f], image, Point(0, 0))
  spr.frames[f].duration = 0.14
  f = f + 1
end
for _, v in ipairs(villagers) do
  local first = f
  for _, pose in ipairs({ "down", "up", "side" }) do
    for step = 0, 3 do frame(function(c) person(c, pose, step, v.look) end) end
  end
  spr:newTag(first, f - 1).name = v.name
end
local first = f
for k = 0, 3 do frame(function(c) cat(c, k) end) end
spr:newTag(first, f - 1).name = "cat"
first = f
for k = 0, 1 do frame(function(c) duck(c, k) end) end
spr:newTag(first, f - 1).name = "duck"
spr:saveAs(out)
print("Wrote " .. out)
