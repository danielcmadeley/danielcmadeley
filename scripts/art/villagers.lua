-- Generates art/villagers.aseprite: 16×24 villagers, a cat and a duck.
-- Run via `npm run art:generate`. This creates the first draft only; once the
-- .aseprite file exists it is the source of truth and is edited in Aseprite.
-- Each villager tag has 12 frames like the engineer: 1-4 down, 5-8 up, 9-12 side
-- (facing right). Then "cat" (2 walk, 2 sit) and "duck" (2 swim) frames.
local dir = debug.getinfo(1, "S").source:match("^@(.*/)") or "./"
local P = dofile(dir .. "palette.lua")
local D = dofile(dir .. "draw.lua")
local out = app.params.out or "art/villagers.aseprite"
if app.fs.isFile(out) and app.params.force ~= "1" then
  error(out .. " already exists; pass --script-param force=1 to overwrite hand edits")
end

local W, H = 16, 24

-- A villager's body: a head about a quarter of their height, a neck, sloping shoulders, arms with
-- hands, and legs about as long as the body. pose is "down", "up" or "side" (facing right); step is
-- 0–3 (stand, left foot forward, stand, right foot forward). Children stand `o` pixels shorter.
local function person(c, pose, step, look)
  local o = look.child and 2 or 0
  c.ellipse(8, 22.5, 4.5, 1.4, P.ink, 45)
  local b = c.at(0, o) -- the upper body, lowered for a child
  local skin, shade, hair = look.skin, look.skinShade, look.hair
  if pose == "side" then
    -- Legs: a stride, the far leg darker.
    local near, far = look.trousers, look.trousersDark
    if step == 3 then near, far = far, near end
    local legTop = 16 + o
    if step == 0 or step == 2 then
      c.rect(7, legTop, 2, 20 - legTop, far); c.rect(8, legTop, 2, 20 - legTop, near)
      c.rect(7, 20, 4, 1, look.shoe); c.rect(7, 21, 4, 1, look.sole or P.ink)
    else
      for i = 0, 20 - legTop - 1 do c.px(6 - (i * 2) // (20 - legTop), legTop + i, far); c.px(7 - (i * 2) // (20 - legTop), legTop + i, far) end
      c.rect(4, 20, 3, 2, look.shoe)
      for i = 0, 20 - legTop - 1 do c.px(9 + (i * 2) // (20 - legTop), legTop + i, near); c.px(10 + (i * 2) // (20 - legTop), legTop + i, near) end
      c.rect(11, 20, 3, 2, look.shoe)
      c.rect(7, legTop, 3, 1, look.trousers)
    end
    if look.skirt then b.rect(6, 14, 5, 3, look.trousers); b.rect(5, 16, 7, 1, look.trousersDark) end
    -- Torso, seen side on: narrower than from the front.
    b.rect(6, 10, 5, 5, look.shirt); b.rect(7, 9, 3, 1, look.shirt)
    b.rect(6, 10, 1, 5, look.shirtDark)
    b.rect(6, 15, 5, 1, look.trousersDark)
    if look.sideDetail then look.sideDetail(b) end
    -- The near arm swings against the near leg.
    local hx = step == 1 and 5 or step == 3 and 10 or 8
    local hy = step == 0 or step == 2 and 15 or 14
    for i = 0, 3 do b.px(8 + ((hx - 8) * i) // 4, 10 + i, look.shirtDark) end
    b.px(hx, 15, skin)
    -- Head: profile with a nose, an ear and hair at the back.
    b.rect(6, 3, 5, 6, skin); b.px(11, 5, skin); b.px(11, 6, shade)
    b.rect(7, 8, 3, 1, shade); b.rect(8, 9, 1, 1, shade)
    b.px(9, 5, P.eye); b.px(10, 7, shade)
    if look.glasses then b.rect(8, 5, 3, 1, P.ink, 150) end
    if not look.hat then
      b.rect(6, 2, 5, 1, hair); b.rect(5, 3, 6, 1, hair); b.rect(5, 4, 2, 3, hair); b.px(10, 3, hair)
      if look.long then b.rect(5, 4, 2, 6, hair) end
    else b.rect(5, 4, 2, 3, hair) end
    b.px(7, 6, shade) -- ear
    if look.hat then look.hat(b, "side") end
    return
  end
  local back = pose == "up"
  -- Legs: the stepping leg lifts a pixel.
  local legTop = 16 + o
  local function leg(x, lifted)
    local foot = lifted and 19 or 20
    c.rect(x, legTop, 2, foot - legTop, look.trousers)
    c.rect(x, foot, 2, 1, look.shoe); c.rect(x, foot + 1, 2, 1, lifted and P.ink or look.sole or P.ink)
    if lifted then c.px(x, foot + 1, look.shoe) end
  end
  leg(5, step == 1); leg(9, step == 3)
  c.rect(7, legTop, 2, 1, look.trousersDark)
  if look.skirt then b.rect(5, 14, 6, 2, look.trousers); b.rect(4, 16, 8, 1, look.trousers); b.rect(4, 17, 8, 1, look.trousersDark) end
  -- Arms, swinging against the legs, with a hand at the end of each.
  local lh = 14 + (step == 3 and 1 or step == 1 and -1 or 0)
  local rh = 14 + (step == 1 and 1 or step == 3 and -1 or 0)
  b.rect(3, 10, 1, lh - 10, look.shirtDark); b.px(3, lh, skin)
  b.rect(12, 10, 1, rh - 10, look.shirtDark); b.px(12, rh, skin)
  -- Torso with sloping shoulders, then the belt.
  b.rect(5, 9, 6, 1, look.shirt); b.rect(4, 10, 8, 5, look.shirt)
  b.rect(4, 10, 1, 5, look.shirtDark); b.rect(11, 10, 1, 5, look.shirtDark)
  b.rect(4, 15, 8, 1, look.trousersDark)
  if back then if look.back then look.back(b) end elseif look.front then look.front(b) end
  -- Neck and head.
  b.rect(7, 8, 2, 1, shade)
  b.rect(5, 3, 6, 5, skin); b.rect(6, 8, 4, 1, skin)
  if back then
    b.rect(5, 2, 6, 6, hair); b.rect(6, 1, 4, 1, hair); b.rect(6, 8, 4, 1, look.long and hair or shade)
    if look.long then b.rect(5, 8, 6, 2, hair) end
  else
    b.px(6, 5, P.eye); b.px(9, 5, P.eye)
    b.px(7, 7, shade); b.px(8, 7, shade)   -- mouth
    b.px(5, 6, P.flowerTerracotta, 90); b.px(10, 6, P.flowerTerracotta, 90)
    if look.glasses then b.rect(5, 5, 2, 1, P.ink, 150); b.rect(9, 5, 2, 1, P.ink, 150); b.rect(7, 5, 2, 1, P.ink, 90) end
    if not look.hat then
      b.rect(6, 1, 4, 1, hair); b.rect(5, 2, 6, 2, hair); b.px(5, 4, hair); b.px(10, 4, hair)
      if look.long then b.rect(4, 3, 1, 6, hair); b.rect(11, 3, 1, 6, hair) end
    else b.px(5, 4, hair); b.px(10, 4, hair) end
    if look.beard then b.rect(5, 6, 6, 2, look.beard); b.rect(6, 8, 4, 1, look.beard); b.rect(7, 7, 2, 1, shade) end
  end
  if look.hat then look.hat(b, back and "back" or "front") end
end

local function brimmed(colour, dark, light)
  return function(c, view)
    c.rect(5, 0, 6, 3, colour); c.rect(6, 0, 3, 1, light)
    if view == "side" then c.rect(3, 3, 10, 1, dark) else c.rect(3, 3, 10, 1, dark) end
    c.rect(5, 2, 6, 1, dark, 140) -- hat band
  end
end
local function cap(colour, dark)
  return function(c, view)
    c.rect(5, 1, 6, 1, colour); c.rect(5, 2, 6, 2, colour); c.px(6, 1, P.picket, 80)
    if view == "side" then c.rect(10, 3, 3, 1, dark) elseif view == "front" then c.rect(5, 4, 6, 1, dark) end
  end
end
local function bandana(c, view)
  c.rect(5, 1, 6, 1, P.bandana); c.rect(5, 2, 6, 2, P.bandana); c.px(7, 2, P.picket); c.px(9, 3, P.picket)
  if view ~= "front" then c.rect(4, 4, 2, 2, P.bandana) end
end
local function bun(c, view)
  c.rect(6, 1, 4, 1, P.grey); c.rect(5, 2, 6, 2, P.grey); c.px(5, 4, P.grey); c.px(10, 4, P.grey)
  if view == "side" then c.rect(4, 2, 2, 2, P.greyDark) elseif view == "back" then c.rect(5, 2, 6, 5, P.grey); c.rect(7, 3, 2, 2, P.greyDark)
  else c.rect(7, 0, 2, 1, P.greyDark) end
end

local villagers = {
  { name = "gardener", look = {
    skin = P.skin, skinShade = P.skinShade, hair = P.hairAuburn, beard = P.hairAuburn,
    shirt = P.paperWall, shirtDark = P.picketShade, shirtLight = P.picket,
    trousers = P.woodMid, trousersDark = P.woodDark, shoe = P.woodDeep, sole = P.ink,
    hat = brimmed(P.straw, P.strawDark, P.knob),
    front = function(c) c.rect(5, 10, 6, 6, P.apron); c.rect(6, 9, 1, 1, P.apron); c.rect(9, 9, 1, 1, P.apron); c.rect(6, 12, 4, 1, P.hedgeLight) end,
    back = function(c) c.rect(7, 10, 2, 5, P.apron); c.rect(6, 15, 4, 1, P.apron) end,
    sideDetail = function(c) c.rect(9, 10, 2, 6, P.apron) end,
  } },
  { name = "librarian", look = {
    skin = P.skinLight, skinShade = P.skinLightShade, hair = P.grey,
    shirt = P.plum, shirtDark = P.plumDark, shirtLight = P.plum,
    trousers = P.slate, trousersDark = P.wallTop, shoe = P.shoe, skirt = true, glasses = true,
    hat = bun,
    front = function(c) c.rect(6, 11, 3, 4, P.bookRed); c.rect(6, 11, 3, 1, P.paper); c.px(5, 10, P.plumDark); c.px(10, 10, P.plumDark) end,
    sideDetail = function(c) c.rect(9, 11, 2, 4, P.bookRed) end,
  } },
  { name = "postie", look = {
    skin = P.skinDeep, skinShade = P.skinDeepShade, hair = P.hairBlack,
    shirt = P.royal, shirtDark = P.royalDark, shirtLight = P.royalLight,
    trousers = P.royalDark, trousersDark = P.slate, shoe = P.shoe,
    hat = cap(P.royal, P.royalDark),
    front = function(c) for i = 0, 5 do c.px(5 + i, 9 + i, P.postRedDark) end; c.rect(9, 13, 3, 3, P.postRed); c.rect(9, 13, 3, 1, P.postRedDark) end,
    back = function(c) for i = 0, 5 do c.px(10 - i, 9 + i, P.postRedDark) end end,
    sideDetail = function(c) c.rect(4, 12, 3, 4, P.postRed); c.rect(4, 12, 3, 1, P.postRedDark) end,
  } },
  { name = "kid", look = {
    child = true, skin = P.skinLight, skinShade = P.skinLightShade, hair = P.hairAuburn,
    shirt = P.hoodie, shirtDark = P.hoodieDark, shirtLight = P.fireLight,
    trousers = P.bookBlue, trousersDark = P.royalDark, shoe = P.picket, sole = P.picketShade,
    front = function(c) c.rect(6, 13, 4, 2, P.hoodieDark); c.px(6, 9, P.picket); c.px(9, 9, P.picket) end,
    back = function(c) c.rect(5, 10, 6, 5, P.leafMid); c.rect(5, 10, 6, 1, P.leafLight); c.rect(6, 12, 4, 1, P.leaf) end,
    sideDetail = function(c) c.rect(4, 10, 2, 5, P.leafMid) end,
  } },
  { name = "architect", look = {
    skin = P.skin, skinShade = P.skinShade, hair = P.hairBlack, long = true,
    shirt = P.turtleneck, shirtDark = P.ink, shirtLight = P.slateMid,
    trousers = P.grey, trousersDark = P.greyDark, shoe = P.ink, glasses = true,
    front = function(c) c.rect(6, 9, 4, 1, P.slateMid) end,
    sideDetail = function(c) c.rect(9, 11, 3, 4, P.skyWindow); c.rect(9, 11, 3, 1, P.royal) end, -- drawings under the arm
  } },
  { name = "mechanic", look = {
    skin = P.skinDeep, skinShade = P.skinDeepShade, hair = P.hairBlack,
    shirt = P.overalls, shirtDark = P.overallsDark, shirtLight = P.royalLight,
    trousers = P.overalls, trousersDark = P.overallsDark, shoe = P.shoe,
    hat = cap(P.postRed, P.postRedDark),
    front = function(c) c.rect(5, 9, 1, 3, P.hazard); c.rect(10, 9, 1, 3, P.hazard); c.rect(6, 12, 4, 2, P.overallsDark); c.px(4, 14, P.ink, 90) end,
    sideDetail = function(c) c.rect(9, 12, 2, 3, P.steelBlue) end, -- spanner in the pocket
  } },
  { name = "vendor", look = {
    skin = P.skinLight, skinShade = P.skinLightShade, hair = P.hairBlond, long = true,
    shirt = P.leafMid, shirtDark = P.leaf, shirtLight = P.leafLight,
    trousers = P.woodDark, trousersDark = P.woodDeep, shoe = P.shoe,
    hat = bandana,
    front = function(c) c.rect(5, 11, 6, 5, P.picket); c.rect(5, 11, 6, 1, P.picketShade); c.px(7, 13, P.picketShade) end,
    sideDetail = function(c) c.rect(9, 11, 2, 5, P.picket) end,
  } },
}

-- A tabby cat: two walking frames from the side, then two sitting, tail flicking.
local function cat(c, frame)
  local fur, dark, light = P.catOrange, P.catOrangeDark, P.flowerCream
  c.ellipse(8, 22.5, 5, 1.2, P.ink, 45)
  if frame < 2 then
    local lift = frame == 1 and 1 or 0
    -- Legs in diagonal pairs.
    c.rect(4, 19, 1, 3 - lift, dark); c.rect(10, 19, 1, 3, dark)
    c.rect(5, 19, 1, 3, fur); c.rect(11, 19, 1, 3 - lift, fur)
    c.px(5, 21, light); c.px(11, 21 - lift, light)
    -- Long low body, stripes along the back.
    c.rect(4, 16, 8, 3, fur); c.rect(5, 15, 6, 1, fur); c.rect(5, 18, 6, 1, light)
    for x = 5, 10, 2 do c.px(x, 15, dark); c.px(x, 16, dark) end
    -- Head with pointed ears, a muzzle and an eye.
    c.rect(11, 12, 4, 4, fur); c.px(11, 11, fur); c.px(14, 11, fur); c.px(12, 11, dark)
    c.rect(14, 14, 1, 2, light); c.px(13, 13, P.eye); c.px(15, 14, P.flowerTerracotta)
    -- Tail held up in a curve.
    c.rect(3, 13 + lift, 1, 3, fur); c.px(2, 12 + lift, fur); c.px(2, 11 + lift, dark); c.px(3, 16, fur)
  else
    -- Sitting, facing you: haunches, a cream bib, the tail curled round the paws.
    c.ellipse(8, 18.5, 4, 3.5, fur)
    c.rect(7, 16, 3, 4, light)
    c.rect(6, 21, 1, 1, light); c.rect(9, 21, 1, 1, light)
    c.rect(5, 11, 6, 5, fur); c.px(5, 10, fur); c.px(10, 10, fur); c.px(6, 10, dark); c.px(9, 10, dark)
    c.px(7, 11, dark); c.px(8, 11, dark)
    c.px(6, 13, P.eye); c.px(9, 13, P.eye); c.rect(7, 14, 2, 1, light); c.px(7, 14, P.flowerTerracotta)
    local tip = frame == 3 and 1 or 0
    c.rect(4, 21, 7, 1, fur); c.px(11, 20 - tip, fur); c.px(12, 19 - tip, dark)
  end
end

-- A mallard drake: grey body, brown breast, white collar, green head, curled tail.
local function duck(c, frame)
  local bob = frame
  c.rect(2, 22, 13, 1, P.waterLight, 160)
  c.ellipse(8, 19 + bob, 5.5, 2.6, P.grey); c.rect(4, 18 + bob, 6, 1, P.picket)
  c.rect(4, 19 + bob, 5, 1, P.greyDark)                                     -- wing line
  c.rect(10, 17 + bob, 3, 3, P.woodDark)                                    -- breast
  c.rect(2, 17 + bob, 2, 2, P.ink); c.px(2, 16 + bob, P.ink)                -- tail curl
  c.rect(10, 13 + bob, 4, 4, P.duckGreen); c.px(12, 14 + bob, P.ink); c.px(11, 13 + bob, P.leafMid)
  c.rect(10, 17 + bob, 3, 1, P.picket)                                      -- collar
  c.rect(14, 15 + bob, 2, 1, P.beak)
  c.rect(5, 18 + bob, 2, 1, P.royalLight)                                   -- speculum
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
