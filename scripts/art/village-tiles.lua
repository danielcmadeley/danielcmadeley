-- Generates art/village-tiles.aseprite: the 16px village tileset.
-- Run via `npm run art:generate`. This creates the first draft only; once the
-- .aseprite file exists it is the source of truth and is edited in Aseprite.
-- Tile ids are referenced by scripts/art/scaffold-map.mjs; keep the layout stable.
local dir = debug.getinfo(1, "S").source:match("^@(.*/)") or "./"
local P = dofile(dir .. "palette.lua")
local D = dofile(dir .. "draw.lua")
local out = app.params.out or "art/village-tiles.aseprite"
if app.fs.isFile(out) and app.params.force ~= "1" then
  error(out .. " already exists; pass --script-param force=1 to overwrite hand edits")
end

local T, COLS, ROWS = 16, 16, 93
local image = Image(COLS * T, ROWS * T, ColorMode.RGB)
local function tile(id) return D.canvas(image, (id % COLS) * T, (id // COLS) * T) end
local function region(col, row) return D.canvas(image, col * T, row * T) end

---------------------------------------------------------------- Grass
local function grassPixel(c, x, y, seed)
  local h = D.hash(x, y, seed)
  local hex = P.grass
  if h < 0.006 then hex = P.grassDark
  elseif h < 0.016 then hex = P.grassMid
  elseif h < 0.026 then hex = P.grassLight end
  c.px(x, y, hex)
end
local function grass(c, seed)
  for y = 0, T - 1 do for x = 0, T - 1 do grassPixel(c, x, y, seed) end end
  -- Small tufts: a pair of blades with a light tip, placed away from the tile edges.
  for k = 1, seed % 2 do
    local x = 1 + math.floor(D.hash(k, seed, 3) * 12)
    local y = 3 + math.floor(D.hash(seed, k, 4) * 11)
    c.px(x, y, P.grassBlade); c.px(x + 1, y - 1, P.grassBlade); c.px(x + 2, y, P.grassBlade)
    c.px(x + 1, y - 2, P.grassLight); c.px(x + 1, y, P.grassDark)
  end
end
for v = 0, 3 do grass(tile(v), v) end
-- Flowers (4, 5) and a tuft of long grass (6).
for i, flowers in ipairs({
  { { 3, 4, P.flowerCream }, { 11, 9, P.flowerTerracotta }, { 6, 12, P.flowerCream } },
  { { 4, 10, P.flowerMustard }, { 12, 3, P.flowerCream }, { 9, 13, P.flowerTerracotta } },
}) do
  local c = tile(3 + i)
  grass(c, 10 + i)
  for _, f in ipairs(flowers) do
    local x, y, hex = f[1], f[2], f[3]
    c.px(x, y + 2, P.leafMid)
    c.px(x - 1, y, hex); c.px(x + 1, y, hex); c.px(x, y - 1, hex); c.px(x, y + 1, hex)
    c.px(x, y, P.flowerMustard)
  end
end
do
  local c = tile(6)
  grass(c, 16)
  for _, b in ipairs({ { 4, 11, 4 }, { 6, 12, 6 }, { 8, 11, 5 }, { 10, 12, 3 }, { 7, 13, 3 } }) do
    for k = 0, b[3] - 1 do c.px(b[1] + (k % 2 == 0 and 0 or (b[1] < 7 and -1 or 1)) * (k // 3), b[2] - k, k < 2 and P.leafMid or P.tuft) end
  end
end

---------------------------------------------------------------- Blob terrain (path 16+, water 64+)
-- 47-tile "blob" autotiles keyed by neighbours: N=1 NE=2 E=4 SE=8 S=16 SW=32 W=64 NW=128.
-- A diagonal only matters when both adjacent sides match. scaffold-map.mjs uses the same order.
local function canonical(m)
  local n, e, s, w = m & 1 ~= 0, m & 4 ~= 0, m & 16 ~= 0, m & 64 ~= 0
  if not (n and e) then m = m & ~2 end
  if not (s and e) then m = m & ~8 end
  if not (s and w) then m = m & ~32 end
  if not (n and w) then m = m & ~128 end
  return m
end
local blobOrder, seen = {}, {}
for m = 0, 255 do
  local cm = canonical(m)
  if not seen[cm] then seen[cm] = true; blobOrder[#blobOrder + 1] = cm end
end
assert(#blobOrder == 47, "expected 47 blob tiles")

local function blob(c, mask, margin, fill, edge, lip)
  local has = function(bit) return mask & bit ~= 0 end
  local function inside(x, y)
    local l, r, t, b = x < margin, x > T - 1 - margin, y < margin, y > T - 1 - margin
    if (l and not has(64)) or (r and not has(4)) or (t and not has(1)) or (b and not has(16)) then return false end
    if (l and t and not has(128)) or (r and t and not has(2)) or (l and b and not has(32)) or (r and b and not has(8)) then return false end
    -- Round outer corners by one pixel.
    if x == margin and y == margin and not has(1) and not has(64) then return false end
    if x == T - 1 - margin and y == margin and not has(1) and not has(4) then return false end
    if x == margin and y == T - 1 - margin and not has(16) and not has(64) then return false end
    if x == T - 1 - margin and y == T - 1 - margin and not has(16) and not has(4) then return false end
    return true
  end
  for y = 0, T - 1 do
    for x = 0, T - 1 do
      local edgy = not (inside(x - 1, y) and inside(x + 1, y) and inside(x, y - 1) and inside(x, y + 1))
      if inside(x, y) then
        if edgy then c.px(x, y, edge) else fill(c, x, y) end
      else
        c.copy(x, y, x, y) -- tile 0 sits at the image origin
        if lip and (inside(x - 1, y) or inside(x + 1, y) or inside(x, y - 1) or inside(x, y + 1)) then
          c.px(x, y, lip)
        end
      end
    end
  end
end

local function pathFill(c, x, y)
  local h = D.hash(x, y, 31)
  c.px(x, y, h < 0.015 and P.pathDark or h < 0.035 and P.pathLight or P.path)
end
local function waterFill(c, x, y)
  local ripple = (y % 6 == 2) and D.hash(x // 3, y, 7) < 0.35
  c.px(x, y, ripple and P.waterLight or (D.hash(x, y, 9) < 0.08 and P.waterDeep or P.water))
end
for i, mask in ipairs(blobOrder) do
  blob(tile(15 + i), mask, 3, pathFill, P.pathEdge)
  blob(tile(63 + i), mask, 2, waterFill, P.waterEdge, P.bankLip)
end

---------------------------------------------------------------- Bridge, props (row 7)
do -- 112 top rail, 113 deck, 114 bottom rail: transparent so they sit over water or bank.
  local top, deck, bottom = tile(112), tile(113), tile(114)
  local function planks(c, y0, y1)
    for x = 0, T - 1 do
      for y = y0, y1 do
        local seam = x % 4 == 3
        c.px(x, y, seam and P.woodDark or ((x // 4) % 2 == 0 and P.wood or P.woodMid))
      end
    end
  end
  planks(deck, 0, 15)
  deck.px(1, 3, P.woodDeep); deck.px(5, 12, P.woodDeep); deck.px(9, 3, P.woodDeep); deck.px(13, 12, P.woodDeep)
  planks(top, 12, 15)
  top.rect(0, 8, 16, 3, P.woodDark); top.rect(0, 8, 16, 1, P.woodMid)
  top.rect(2, 6, 3, 6, P.woodDeep); top.rect(10, 6, 3, 6, P.woodDeep)
  top.rect(0, 11, 16, 1, P.woodDeep)
  planks(bottom, 0, 3)
  bottom.rect(0, 4, 16, 3, P.woodDark); bottom.rect(0, 4, 16, 1, P.woodMid)
  bottom.rect(2, 4, 3, 7, P.woodDeep); bottom.rect(10, 4, 3, 7, P.woodDeep)
end
do -- 117-118 bench
  local c = D.canvas(image, (117 % COLS) * T, (117 // COLS) * T)
  c.ellipse(16, 13, 14, 2.5, P.shadow)
  c.rect(3, 4, 26, 3, P.wood); c.rect(3, 4, 26, 1, P.flowerMustard, 120)
  c.rect(3, 8, 26, 3, P.woodMid); c.rect(3, 11, 26, 1, P.woodDark)
  c.rect(5, 11, 2, 3, P.woodDeep); c.rect(25, 11, 2, 3, P.woodDeep)
end
do -- 119 flower bed
  local c = tile(119)
  c.rect(1, 6, 14, 9, P.woodDark); c.rect(2, 7, 12, 7, P.soil)
  for _, f in ipairs({ { 4, 6, P.flowerTerracotta }, { 8, 5, P.flowerCream }, { 12, 6, P.flowerMustard }, { 6, 9, P.flowerCream }, { 10, 9, P.flowerTerracotta } }) do
    c.rect(f[1] - 1, f[2] + 1, 3, 2, P.leafMid)
    c.px(f[1], f[2], f[3]); c.px(f[1] - 1, f[2] + 1, f[3]); c.px(f[1] + 1, f[2] + 1, f[3])
  end
end
do -- 120 stones
  local c = tile(120)
  c.ellipse(6, 11, 4, 2.5, P.shadow); c.ellipse(6, 9, 3.5, 3, P.steelBase); c.rect(4, 7, 3, 1, P.window)
  c.ellipse(12, 12, 2.5, 2, P.steel)
end
do -- 121 signpost
  local c = tile(121)
  c.ellipse(8, 14, 4, 1.5, P.shadow)
  c.rect(7, 4, 2, 11, P.woodDark)
  c.rect(1, 2, 14, 6, P.wood); c.rect(1, 7, 14, 1, P.woodDark); c.rect(1, 2, 14, 1, P.flowerMustard, 110)
  c.rect(3, 4, 6, 1, P.woodDeep); c.rect(10, 4, 3, 1, P.woodDeep); c.px(13, 3, P.woodDeep); c.px(13, 5, P.woodDeep)
end

---------------------------------------------------------------- Trees (rows 8-10, 2×3 tiles each)
local function tree(c, seed, leaf, mid, light, dark, fruit)
  c.ellipse(16, 44, 12, 3, P.shadow)
  c.rect(13, 32, 6, 12, P.trunk); c.rect(17, 32, 2, 12, P.trunkDark); c.rect(12, 42, 8, 2, P.trunkDark)
  for y = 2, 40 do
    for x = 1, 30 do
      local dx, dy = (x + 0.5 - 16) / 14.5, (y + 0.5 - 20) / 17
      local d = dx * dx + dy * dy
      local lumpy = d + math.sin(x * .55 + seed) * .10 + math.cos(y * .45 + seed) * .09
      if lumpy <= 1 then
        local lightness = -(dx + dy) * 0.6 + (D.hash(x // 3, y // 3, seed + 1) - 0.5) * 0.4
        local hex = leaf
        if lumpy > 0.82 and dy > 0.1 then hex = dark
        elseif lightness > 0.45 then hex = light
        elseif lightness > 0.05 then hex = mid
        elseif lightness < -0.55 then hex = dark end
        c.px(x, y, hex)
      end
    end
  end
  if fruit then
    for _, f in ipairs({ { 9, 14 }, { 20, 10 }, { 23, 22 }, { 12, 26 }, { 17, 19 } }) do
      c.px(f[1], f[2], fruit); c.px(f[1] + 1, f[2], fruit); c.px(f[1], f[2] + 1, P.roofBrownDark)
    end
  end
end
tree(region(0, 8), 41, P.leaf, P.leafMid, P.leafLight, P.leafDark)
tree(region(2, 8), 57, P.leafMid, P.leafLight, P.leafPale, P.leaf, P.flowerTerracotta)

---------------------------------------------------------------- Test frame (cols 4-7, rows 8-10)
do -- A small steel portal frame with a brace: the engineering motif of the village.
  local c = region(4, 8)
  c.ellipse(32, 44, 28, 3, P.shadow)
  c.rect(6, 41, 12, 4, P.steelBase); c.rect(46, 41, 12, 4, P.steelBase)
  c.rect(9, 10, 6, 32, P.steel); c.rect(49, 10, 6, 32, P.steel)
  c.rect(9, 10, 1, 32, P.steelLight); c.rect(49, 10, 1, 32, P.steelLight)
  c.rect(7, 6, 50, 6, P.steel); c.rect(7, 6, 50, 1, P.steelLight); c.rect(7, 11, 50, 1, P.roofSageDark)
  for i = 0, 33 do c.rect(15 + i, 12 + math.floor(i * 28 / 34), 2, 2, P.steelLight) end
  -- Load arrow and dimension tick: a graphic-statics nod.
  c.rect(31, 0, 2, 4, P.pin); c.px(30, 3, P.pin); c.px(33, 3, P.pin); c.rect(31, 4, 2, 1, P.pin)
end

---------------------------------------------------------------- Noticeboard (cols 8-10, rows 8-10)
do
  local c = region(8, 8)
  c.ellipse(24, 45, 20, 2.5, P.shadow)
  c.rect(6, 22, 4, 23, P.woodDark); c.rect(38, 22, 4, 23, P.woodDark)
  c.rect(2, 4, 44, 4, P.woodDeep); c.rect(4, 2, 40, 2, P.woodDark)
  c.rect(4, 8, 40, 26, P.woodDark); c.rect(6, 10, 36, 22, P.wood)
  c.rect(8, 12, 12, 9, P.paper); c.rect(9, 14, 8, 1, P.plinth); c.rect(9, 16, 9, 1, P.plinth); c.rect(9, 18, 6, 1, P.plinth)
  c.rect(23, 11, 9, 9, P.note); c.rect(24, 13, 6, 1, P.roofSageDark); c.rect(24, 15, 5, 1, P.roofSageDark)
  c.rect(34, 13, 6, 8, P.noteWarm); c.rect(35, 15, 3, 1, P.roofBrownDark)
  c.rect(12, 23, 14, 7, P.paper); c.rect(13, 25, 10, 1, P.plinth); c.rect(13, 27, 8, 1, P.plinth)
  c.rect(29, 23, 10, 7, P.window); c.ellipse(34, 26.5, 3, 2.5, P.glassLight)
  for _, pin in ipairs({ { 14, 12 }, { 27, 11 }, { 37, 13 }, { 18, 23 }, { 34, 23 } }) do c.px(pin[1], pin[2], P.pin) end
  c.rect(4, 34, 40, 2, P.woodDeep)
end

---------------------------------------------------------------- Buildings
local function windows(c, xs, y, w, h)
  for _, x in ipairs(xs) do
    c.rect(x - 1, y - 1, w + 2, h + 2, P.sill)
    c.rect(x, y, w, h, P.window)
    c.rect(x + 2, y + 2, w - 4, h - 4, P.glass)
    c.rect(x + 2, y + 2, w - 4, 2, P.glassLight)
    c.rect(x + w // 2 - 1, y + 2, 1, h - 4, P.window)
    c.rect(x + 2, y + h // 2, w - 4, 1, P.window)
    c.rect(x - 2, y + h + 1, w + 4, 2, P.sill)
  end
end
local function door(c, x, y, w, h, double)
  c.rect(x - 2, y - 2, w + 4, h + 2, P.doorDark)
  c.rect(x, y, w, h, P.door)
  if double then c.rect(x + w // 2, y, 1, h, P.doorDark) end
  for yy = y + 3, y + h - 3, 5 do c.rect(x + 2, yy, w - 4, 1, P.doorDark) end
  c.px(double and x + w // 2 - 2 or x + w - 4, y + h // 2 + 2, P.knob)
  if double then c.px(x + w // 2 + 2, y + h // 2 + 2, P.knob) end
end
local function walls(c, x, y, w, h, wall)
  c.rect(x, y, w, h, wall)
  c.rect(x, y, 2, h, P.wallShade); c.rect(x + w - 2, y, 2, h, P.wallShade)
  c.rect(x, y, 1, h, P.wallEdge); c.rect(x + w - 1, y, 1, h, P.wallEdge)
  -- Shadow under the eaves.
  c.rect(x, y, w, 3, P.wallShadow); c.rect(x, y, w, 1, P.wallEdge)
  -- Stone plinth with mortar joints.
  c.rect(x - 1, y + h - 6, w + 2, 6, P.plinth); c.rect(x - 1, y + h - 6, w + 2, 1, P.step)
  for xx = x - 1, x + w, 1 do
    if (xx + (y + h) // 3) % 7 == 0 then c.rect(xx, y + h - 5, 1, 2, P.wallEdge) end
    if (xx + 3) % 7 == 0 then c.rect(xx, y + h - 2, 1, 2, P.wallEdge) end
  end
  c.rect(x - 1, y + h - 3, w + 2, 1, P.wallEdge)
end
-- Window box with a row of flowers.
local function flowerBox(c, x, y, w)
  c.rect(x, y, w, 3, P.woodDark); c.rect(x, y, w, 1, P.wood)
  local colours = { P.flowerTerracotta, P.flowerCream, P.flowerMustard, P.leafLight }
  for i = 0, w - 1 do
    c.px(x + i, y - 1, i % 2 == 0 and P.leafMid or P.leaf)
    if i % 3 == 1 then c.px(x + i, y - 2, colours[(i // 3) % #colours + 1]) end
  end
end
local function shutters(c, x, y, w, h, hex, dark)
  for _, sx in ipairs({ x - 5, x + w + 2 }) do
    c.rect(sx, y - 1, 4, h + 2, hex)
    for yy = y + 1, y + h - 1, 3 do c.rect(sx, yy, 4, 1, dark) end
  end
end
local function wallLamp(c, x, y)
  c.rect(x, y + 4, 3, 1, P.slate); c.rect(x + 1, y, 3, 4, P.slate); c.rect(x + 2, y + 1, 1, 2, P.fireLight)
end
local function pot(c, x, y)
  c.rect(x, y + 6, 7, 5, P.flowerTerracotta); c.rect(x, y + 6, 7, 1, P.knob)
  c.ellipse(x + 3.5, y + 3, 4, 4, P.hedge); c.px(x + 2, y + 1, P.hedgeLight); c.px(x + 4, y + 2, P.hedgeLight)
end
local function roofRows(c, x, y, w, h, main, dark, light)
  c.rect(x, y, w, h, main)
  for yy = y + 3, y + h - 1, 4 do
    for xx = x, x + w - 1 do
      if (xx + (yy // 4) * 3) % 8 ~= 0 then c.px(xx, yy, dark) end
    end
  end
  c.rect(x, y, w, 1, light)
end

do -- Workshop: 8×7 tiles at cols 0-7, rows 11-17. Green roof with an exposed truss gable.
  local c = region(0, 11)
  roofRows(c, 2, 18, 124, 22, P.roofGreen, P.roofGreenDark, P.roofGreenLight)
  roofRows(c, 12, 8, 104, 12, P.roofGreen, P.roofGreenDark, P.roofGreenLight)
  roofRows(c, 24, 2, 80, 8, P.roofGreen, P.roofGreenDark, P.roofGreenLight)
  c.rect(0, 38, 128, 4, P.roofGreenDark)
  c.rect(96, 0, 10, 14, P.chimney); c.rect(95, 0, 12, 2, P.woodDeep)
  -- Truss gable: triangle with a Pratt web.
  for i = 0, 30 do
    local y = 38 - i * 24 // 30
    c.rect(34 + i, y, 1, 38 - y, P.truss); c.rect(94 - i, y, 1, 38 - y, P.truss)
    c.rect(34 + i, y, 1, 2, P.roofGreenDark); c.rect(94 - i, y, 1, 2, P.roofGreenDark)
  end
  c.rect(34, 36, 61, 2, P.roofGreenDark)
  for _, x in ipairs({ 49, 64, 79 }) do c.rect(x, 38 - (30 - math.abs(64 - x)) * 24 // 30, 1, (30 - math.abs(64 - x)) * 24 // 30, P.roofGreenDark) end
  for i = 0, 14 do c.px(49 + i, 26 - i * 12 // 15 + 10, P.roofGreenDark); c.px(79 - i, 26 - i * 12 // 15 + 10, P.roofGreenDark) end
  walls(c, 4, 42, 120, 66, P.wall)
  windows(c, { 14, 34, 82, 102 }, 56, 13, 18)
  for _, x in ipairs({ 14, 34, 82, 102 }) do flowerBox(c, x - 2, 79, 17) end
  shutters(c, 14, 56, 13, 18, P.roofGreen, P.roofGreenDark)
  shutters(c, 102, 56, 13, 18, P.roofGreen, P.roofGreenDark)
  door(c, 52, 76, 24, 32, true)
  c.rect(52, 78, 24, 6, P.glass); c.rect(52, 78, 24, 1, P.glassLight); c.rect(64, 78, 1, 6, P.doorDark)
  wallLamp(c, 44, 78); wallLamp(c, 81, 78)
  c.rect(48, 52, 32, 12, P.woodDark); c.rect(49, 53, 30, 10, P.wood)
  -- Wrench on the sign.
  c.rect(56, 57, 14, 2, P.woodDeep); c.rect(54, 55, 3, 6, P.woodDeep); c.px(55, 57, P.wood); c.px(55, 58, P.wood)
  c.rect(69, 56, 3, 4, P.woodDeep)
end

do -- Library: 6×6 tiles at cols 8-13, rows 11-16. Brown roof, columns and arched windows.
  local c = region(8, 11)
  roofRows(c, 0, 14, 96, 20, P.roofBrown, P.roofBrownDark, P.roofBrownLight)
  roofRows(c, 10, 4, 76, 10, P.roofBrown, P.roofBrownDark, P.roofBrownLight)
  c.rect(0, 32, 96, 4, P.roofBrownDark)
  c.rect(70, 0, 10, 12, P.chimney); c.rect(69, 0, 12, 2, P.woodDeep)
  -- Pediment with a round window.
  for i = 0, 20 do c.rect(28 + i, 34 - i // 2 - 10, 1, i // 2 + 10, P.wallWarm); c.rect(68 - i, 34 - i // 2 - 10, 1, i // 2 + 10, P.wallWarm) end
  c.rect(28, 24, 41, 1, P.roofBrownDark)
  c.ellipse(48.5, 26, 4, 4, P.window); c.ellipse(48.5, 26, 2.5, 2.5, P.glass)
  walls(c, 4, 36, 88, 56, P.wallWarm)
  for _, x in ipairs({ 10, 76 }) do
    c.rect(x - 1, 46, 12, 26, P.sill); c.rect(x, 50, 10, 21, P.glass); c.ellipse(x + 5, 50, 5, 4, P.glass)
    c.rect(x, 50, 10, 2, P.glassLight); c.rect(x + 4, 47, 1, 24, P.window); c.rect(x - 2, 72, 14, 2, P.sill)
  end
  for _, x in ipairs({ 28, 36, 58, 66 }) do c.rect(x, 40, 4, 46, P.window); c.rect(x + 3, 40, 1, 46, P.sill); c.rect(x - 1, 38, 6, 2, P.sill) end
  for _, x in ipairs({ 10, 76 }) do flowerBox(c, x - 2, 76, 14) end
  -- Ivy climbing the corners.
  for y = 38, 84 do
    for _, x0 in ipairs({ 4, 86 }) do
      for x = x0, x0 + 5 do
        local h = D.hash(x, y, 23)
        local reach = (84 - y) / 46
        if h < 0.45 * (1 - reach * 0.6) then c.px(x, y, h < 0.15 and P.hedgeLight or P.hedge) end
      end
    end
  end
  door(c, 41, 62, 14, 24, false)
  c.ellipse(48, 62, 7, 5, P.doorDark); c.ellipse(48, 62, 5, 4, P.door)
  pot(c, 30, 76); pot(c, 59, 76)
  -- Open book sign.
  c.rect(40, 44, 16, 10, P.woodDark); c.rect(42, 46, 6, 6, P.paper); c.rect(48, 46, 6, 6, P.paper); c.rect(47, 46, 2, 7, P.woodDeep)
  c.rect(0, 86, 96, 6, P.plinth); c.rect(30, 88, 36, 4, P.step); c.rect(34, 92, 28, 2, P.step)
end

do -- Design studio: 6×5 tiles at cols 0-5, rows 18-22. Sawtooth north-light roof.
  local c = region(0, 18)
  c.rect(2, 28, 92, 6, P.roofSageDark)
  for i = 0, 2 do
    local x = 2 + i * 31
    for j = 0, 23 do
      local h = 6 + j * 16 // 24
      c.rect(x + j, 28 - h, 1, h, P.roofSage)
      if j % 4 == 3 then c.rect(x + j, 28 - h + 2, 1, h - 2, P.roofSageDark) end
    end
    c.rect(x + 24, 6, 7, 22, P.skylight); c.rect(x + 25, 8, 2, 18, P.window)
    c.rect(x, 21, 24, 1, P.roofSageLight)
  end
  walls(c, 4, 32, 88, 44, P.wall)
  -- Wide studio window with a drafting triangle silhouette.
  c.rect(8, 40, 28, 22, P.sill); c.rect(10, 42, 24, 18, P.glass); c.rect(10, 42, 24, 3, P.glassLight)
  for x = 18, 26, 8 do c.rect(x, 42, 1, 18, P.window) end
  for i = 0, 7 do c.rect(12, 57 - i, i + 1, 1, P.window) end
  c.rect(7, 62, 30, 2, P.sill)
  windows(c, { 66, 80 }, 42, 10, 14)
  flowerBox(c, 63, 60, 30)
  door(c, 40, 50, 16, 26, false)
  c.rect(40, 50, 16, 5, P.glass); c.rect(40, 50, 16, 1, P.glassLight)
  wallLamp(c, 59, 52)
  pot(c, 29, 65); pot(c, 60, 65)
  -- Pencil sign.
  c.rect(38, 38, 20, 8, P.woodDark); c.rect(41, 41, 12, 2, P.flowerMustard); c.rect(53, 41, 2, 2, P.skinShade); c.px(55, 41, P.ink)
end

---------------------------------------------------------------- Street lamp (col 14, rows 11-12)
do -- Lantern in the top tile (drawn over the player), post and base in the bottom tile.
  local top, base = region(14, 11), region(14, 12)
  top.rect(5, 1, 6, 2, P.slate); top.rect(6, 0, 4, 1, P.slateMid); top.px(7, 0, P.slateLight)
  top.rect(5, 3, 1, 6, P.slate); top.rect(10, 3, 1, 6, P.slate)
  top.rect(6, 3, 4, 6, P.flowerCream); top.rect(6, 3, 4, 1, P.window); top.rect(7, 5, 2, 3, P.knob)
  top.rect(5, 9, 6, 1, P.slate); top.rect(7, 10, 2, 6, P.slate); top.px(7, 10, P.slateLight)
  base.ellipse(8, 14, 5, 1.6, P.ink, 60)
  base.rect(7, 0, 2, 12, P.slate); base.rect(7, 0, 1, 12, P.slateMid)
  base.rect(5, 11, 6, 3, P.slate); base.rect(5, 11, 6, 1, P.slateMid)
end

---------------------------------------------------------------- Construction site (rows 23-45)
local function concrete(c, seed, joints)
  for y = 0, T - 1 do
    for x = 0, T - 1 do
      local h = D.hash(x, y, seed)
      c.px(x, y, h < 0.06 and P.concreteDark or h < 0.11 and P.concreteLight or P.concrete)
    end
  end
  if joints then c.rect(0, 15, 16, 1, P.concreteDark); c.rect(15, 0, 1, 16, P.concreteDark) end
end
concrete(tile(368), 70, true)
concrete(tile(369), 71, false)
do local c = tile(370); concrete(c, 72, true); c.ellipse(7, 8, 5, 3, P.oil, 150); c.ellipse(9, 9, 2, 1.5, P.slateLight, 90) end
do local c = tile(371); concrete(c, 73, true)
  for x = 0, 15 do if x % 3 ~= 0 then c.px(x, 5, P.concreteDark); c.px(x, 10, P.concreteDark) end end
end
do local c = tile(372); concrete(c, 74, false) -- walkway, horizontal
  for x = 0, 15 do c.px(x, 1, P.hazard); c.px(x, 14, P.hazard) end
end
do local c = tile(383); concrete(c, 75, false) -- walkway, vertical
  for y = 0, 15 do c.px(1, y, P.hazard); c.px(14, y, P.hazard) end
end
do local c = tile(373); concrete(c, 76, true) -- robot charging pad
  c.ellipse(8, 8, 7, 5.5, P.slate); c.ellipse(8, 8, 6, 4.5, P.neonDark); c.ellipse(8, 8, 5, 3.5, P.slate)
  c.px(8, 5, P.neon); c.px(7, 6, P.neon); c.rect(6, 7, 4, 1, P.neonLight); c.px(8, 8, P.neon); c.px(7, 9, P.neon); c.px(8, 10, P.neon)
end
do local c = tile(374) -- traffic cone
  c.ellipse(8, 14, 6, 1.6, P.ink, 50)
  c.rect(3, 12, 10, 2, P.hazardDark)
  for y = 2, 11 do local half = 1 + (y - 2) * 4 // 9; c.rect(8 - half, y, half * 2, 1, P.primer) end
  c.rect(5, 7, 6, 2, P.robot); c.rect(7, 2, 2, 1, P.primerDark)
end
do local c = tile(375) -- hoarding, horizontal run
  c.rect(0, 14, 16, 2, P.ink, 60)
  c.rect(0, 3, 16, 11, P.slate); c.rect(0, 2, 16, 1, P.slateLight); c.rect(0, 13, 16, 1, P.slateMid)
  c.rect(0, 6, 16, 1, P.neonDark); c.rect(2, 6, 5, 1, P.neon); c.rect(10, 6, 4, 1, P.neon)
  c.rect(15, 3, 1, 10, P.slateMid)
end
do local c = tile(376) -- hoarding, vertical run (seen from above)
  c.rect(10, 0, 2, 16, P.ink, 50)
  c.rect(5, 0, 5, 16, P.slate); c.rect(5, 0, 1, 16, P.slateLight)
  c.rect(7, 0, 1, 16, P.neonDark); c.rect(7, 2, 1, 5, P.neon); c.rect(7, 10, 1, 4, P.neon)
end
local function post(c, glow)
  c.ellipse(8, 14, 5, 1.6, P.ink, 60)
  c.rect(4, 1, 8, 13, P.slateMid); c.rect(4, 1, 8, 1, P.slateLight); c.rect(4, 1, 1, 13, P.slateLight)
  c.rect(5, 2, 6, 1, glow and P.neonLight or P.neon)
  if glow then
    c.rect(7, 3, 2, 8, P.neon); c.rect(7, 4, 2, 2, P.neonLight)
    for y = 11, 13 do for x = 4, 11 do c.px(x, y, (x + y) % 4 < 2 and P.hazard or P.hazardDark) end end
  end
end
post(tile(377), false)
post(tile(378), true)
do local c = D.canvas(image, (379 % COLS) * T, (379 // COLS) * T) -- barrier, 2 tiles
  c.ellipse(16, 14, 14, 1.5, P.ink, 50)
  c.rect(3, 9, 2, 5, P.hazardDark); c.rect(27, 9, 2, 5, P.hazardDark)
  for y = 4, 8 do for x = 1, 30 do c.px(x, y, ((x + y) // 3) % 2 == 0 and P.hazard or P.hazardDark) end end
  c.rect(1, 4, 30, 1, P.spark)
end
do local c = D.canvas(image, (381 % COLS) * T, (381 // COLS) * T) -- rebar bundle, 2 tiles
  c.ellipse(16, 13, 14, 2, P.ink, 45)
  for i, y in ipairs({ 6, 7, 8, 9, 10, 11 }) do c.rect(2 + (i % 2), y, 27, 1, i % 2 == 0 and P.primerDark or P.primer) end
  for _, x in ipairs({ 8, 22 }) do c.rect(x, 5, 1, 8, P.steelBlueLight) end
end

do -- Beam stack (cols 0-1, row 24): primed steel I-beams on timber bearers.
  local c = region(0, 24)
  c.ellipse(16, 14, 15, 2, P.ink, 50)
  c.rect(5, 12, 3, 3, P.woodDark); c.rect(24, 12, 3, 3, P.woodDark)
  for i, y in ipairs({ 8, 4, 0 }) do
    local x0 = 1 + i
    c.rect(x0, y + 1, 28, 1, P.primerDark); c.rect(x0, y + 2, 28, 2, P.primer); c.rect(x0, y + 4, 28, 1, P.primerDark)
    c.rect(x0, y + 2, 28, 1, P.flowerTerracotta)
    c.rect(x0, y + 1, 1, 4, P.primerDark)
  end
end
do -- Glass panel rack (cols 2-3, rows 24-25).
  local c = region(2, 24)
  c.ellipse(16, 29, 15, 2.5, P.ink, 50)
  c.rect(2, 26, 28, 3, P.slate); c.rect(14, 4, 4, 23, P.slateMid)
  for i = 0, 2 do
    local x = 3 + i * 3
    c.rect(x, 6 + i, 10, 20 - i, P.towerGlassDark); c.rect(x + 1, 7 + i, 8, 18 - i, P.towerGlass)
    for k = 0, 6 do c.px(x + 2 + k, 20 - k + i, P.towerGlassLight) end
    c.rect(32 - x - 10, 6 + i, 10, 20 - i, P.towerGlassDark); c.rect(32 - x - 9, 7 + i, 8, 18 - i, P.towerGlass)
    for k = 0, 5 do c.px(32 - x - 7 + k, 18 - k + i, P.towerGlassLight) end
  end
  c.rect(13, 3, 6, 2, P.neon)
end
do -- Hologram planning table (cols 4-5, rows 24-25): the tower's wireframe, floating.
  local c = region(4, 24)
  c.ellipse(16, 29, 13, 2.5, P.ink, 50)
  c.rect(7, 24, 3, 5, P.slateMid); c.rect(22, 24, 3, 5, P.slateMid)
  c.rect(3, 19, 26, 5, P.slate); c.rect(3, 19, 26, 1, P.slateLight); c.rect(5, 21, 22, 1, P.neon)
  c.ellipse(16, 18, 9, 2, P.neon, 70)
  for y = 3, 17 do
    local a = 70 + (17 - y) * 4
    c.px(11, y, P.neon, a); c.px(21, y, P.neon, a); c.px(16, y, P.neonLight, a // 2)
    if y % 3 == 0 then for x = 11, 21 do c.px(x, y, P.neon, a) end end
  end
  c.rect(14, 1, 5, 2, P.neonLight, 140)
end
do -- Battery / power unit (cols 6-7, rows 24-25).
  local c = region(6, 24)
  c.ellipse(16, 29, 15, 2.5, P.ink, 50)
  c.rect(3, 8, 26, 20, P.robot); c.rect(3, 8, 26, 2, P.robotShade); c.rect(27, 8, 2, 20, P.robotShade)
  c.rect(3, 4, 26, 4, P.slateMid); c.rect(3, 4, 26, 1, P.slateLight)
  c.rect(6, 13, 12, 10, P.slate)
  for i = 0, 3 do c.rect(8, 21 - i * 2, 8, 1, i < 3 and P.neon or P.neonDark) end
  for y = 13, 22, 2 do c.rect(21, y, 5, 1, P.robotDark) end
  c.rect(1, 22, 3, 2, P.hazardDark); c.rect(0, 23, 2, 6, P.hazardDark)
end
do -- Floodlight mast (col 8, rows 24-26).
  local c = region(8, 24)
  c.ellipse(8, 46, 6, 1.6, P.ink, 60)
  c.rect(4, 42, 8, 4, P.slate); c.rect(7, 8, 2, 35, P.slateMid); c.rect(7, 8, 1, 35, P.slateLight)
  c.rect(1, 2, 14, 7, P.slate); c.rect(1, 2, 14, 1, P.slateLight)
  for x = 2, 13, 4 do c.rect(x, 4, 3, 3, P.neonLight); c.px(x + 1, 5, P.spark) end
end
do -- Site cabin (cols 9-12, rows 24-26): a modular robot-ops pod with solar roof.
  local c = region(9, 24)
  c.ellipse(32, 45, 30, 2.5, P.ink, 50)
  c.rect(2, 14, 60, 30, P.robot); c.rect(2, 14, 2, 30, P.robotShade); c.rect(60, 14, 2, 30, P.robotShade)
  c.rect(0, 4, 64, 10, P.robotShade); c.rect(0, 12, 64, 2, P.robotDark)
  for x = 2, 58, 14 do c.rect(x, 5, 12, 6, P.slate); c.rect(x, 7, 12, 1, P.neonDark); c.rect(x + 6, 5, 1, 6, P.neonDark) end
  c.rect(2, 18, 60, 1, P.neon)
  c.rect(6, 22, 22, 10, P.slate); c.rect(7, 23, 20, 8, P.towerGlass); c.rect(7, 23, 20, 2, P.towerGlassLight)
  c.rect(32, 21, 12, 23, P.slateMid); c.rect(33, 22, 10, 22, P.slate); c.rect(41, 32, 1, 2, P.neon)
  c.rect(47, 22, 12, 9, P.slate)
  for x = 0, 9 do c.px(48 + x, 29 - (D.hash(x, 0, 5) * 6) // 1, P.neon) end
  c.rect(46, 34, 14, 1, P.hazard); c.rect(30, 44, 16, 2, P.concreteDark)
end

do -- Skyscraper under construction (cols 0-7, rows 27-40): glass below, steel above.
  local c = region(0, 27)
  local left, right, side = 8, 104, 120
  local base, top = 190, 22
  local function floorY(k) return base - (k + 1) * 12 end
  -- Concrete core rising above the frame.
  c.rect(46, 4, 28, top - 2, P.concrete); c.rect(46, 4, 28, 1, P.concreteLight); c.rect(72, 4, 2, top - 2, P.concreteDark)
  for y = 8, top, 4 do c.rect(46, y, 28, 1, P.concreteDark) end
  c.rect(44, 2, 32, 2, P.neon); c.rect(44, 1, 32, 1, P.slate)
  for k = 0, 13 do
    local y = floorY(k)
    for x = left, side - 1 do
      local face = x >= right
      local bay = (x - left) // 16
      local clad = k <= 6 or (k <= 9 and (bay + k) % 3 ~= 0)
      local frame = k >= 12
      local hex
      if clad then
        hex = face and P.towerGlassDark or P.towerGlass
        if (x - left) % 8 == 0 then hex = P.towerGlassDark end
        -- Reflection streaks across the curtain wall.
        local d = (x - left) + (base - y) // 2
        if not face and (d % 47 < 3 or d % 61 < 2) then hex = P.towerGlassLight end
      elseif not frame then
        hex = face and P.slate or P.slateMid
      end
      for yy = y + 1, y + 11 do
        if hex then c.px(x, yy, (clad and yy == y + 1 and not face) and P.towerSky or hex) end
      end
      -- Slab edge / spandrel at each floor.
      if not frame or k == 12 then c.px(x, y, clad and P.slateMid or P.concreteLight) end
    end
    -- Steel members where the frame is exposed.
    if not (k <= 6) then
      for x = left, right, 16 do c.rect(x, y, 2, 12, face and P.steelBlueDark or P.steelBlue); c.px(x, y, P.steelBlueLight) end
      c.rect(right, y, 16, 12, P.ink, k >= 12 and 0 or 40)
      if k >= 10 then c.rect(left, y + 11, right - left + 2, 1, P.primer) end
      if k >= 11 and k % 2 == 1 then
        for i = 0, 15 do c.px(left + 32 + i, y + 11 - i * 11 // 16, P.steelBlueLight); c.px(left + 64 + 15 - i, y + 11 - i * 11 // 16, P.steelBlueLight) end
      end
    end
  end
  -- Top slab and column stubs waiting for the next lift.
  c.rect(left, top - 2, right - left + 2, 2, P.concreteLight)
  for x = left, right, 16 do c.rect(x, top - 8, 2, 8, P.steelBlue) end
  c.rect(right, top - 2, side - right, 2, P.concreteDark)
  -- Side face shading and edges.
  c.rect(right, top, 1, base - top, P.towerGlassDark); c.rect(side - 1, top, 1, base - top + 30, P.slate)
  -- Lobby with canopy and automatic doors.
  c.rect(left, base, side - left, 30, P.slateMid)
  c.rect(left + 2, base + 4, right - left - 4, 22, P.towerGlass)
  for x = left + 2, right - 4, 12 do c.rect(x, base + 4, 1, 22, P.slate) end
  c.rect(left + 2, base + 4, right - left - 4, 2, P.towerGlassLight)
  c.rect(right, base, side - right, 30, P.slate)
  c.rect(44, base + 6, 32, 20, P.slate); c.rect(46, base + 8, 13, 18, P.towerGlassDark); c.rect(61, base + 8, 13, 18, P.towerGlassDark)
  c.rect(46, base + 8, 28, 1, P.neonLight)
  c.rect(36, base, 48, 4, P.slate); c.rect(36, base + 3, 48, 1, P.neon)
  c.rect(left - 2, base + 26, side - left + 4, 4, P.concreteDark); c.rect(40, base + 28, 40, 2, P.concreteLight)
  c.ellipse(64, base + 31, 58, 2, P.ink, 40)
end

do -- Tower crane mast (cols 8-9, rows 27-42): yellow lattice on a concrete base.
  local c = region(8, 27)
  for y = 0, 239 do
    c.px(8, y, P.hazard); c.px(9, y, P.helmetDark); c.px(22, y, P.hazard); c.px(23, y, P.helmetDark)
    local k = y % 16
    c.px(10 + k * 12 // 16, y, P.helmetDark)
    if k == 0 then c.rect(8, y, 16, 1, P.hazard) end
  end
  c.ellipse(16, 252, 15, 3, P.ink, 50)
  c.rect(2, 238, 28, 14, P.concreteDark); c.rect(2, 238, 28, 2, P.concreteLight)
  for x = 2, 29 do c.px(x, 248, (x // 3) % 2 == 0 and P.hazard or P.hazardDark); c.px(x, 249, (x // 3) % 2 == 0 and P.hazard or P.hazardDark) end
  c.rect(14, 242, 4, 3, P.neon)
end

do -- Crane jib (cols 0-15, rows 43-45). The mast top sits at columns 12-13.
  local c = region(0, 43)
  local mastL, mastR = 200, 215
  -- Pendant lines from the apex to the jib tip and counter-jib.
  for i = 0, 160 do c.px(207 - i, 1 + i * 17 // 160, P.slateMid) end
  for i = 0, 40 do c.px(208 + i, 1 + i * 17 // 40, P.slateMid) end
  for y = 0, 18 do local w = y * 8 // 18; c.px(207 - w, y, P.hazard); c.px(208 + w, y, P.hazard) end
  -- Jib truss.
  for x = 2, mastL do
    c.px(x, 18, P.hazard); c.px(x, 19, P.helmetDark); c.px(x, 26, P.hazard); c.px(x, 27, P.helmetDark)
    local k = x % 12
    c.px(x, 20 + (k < 6 and k or 11 - k), P.helmetDark)
  end
  c.rect(0, 18, 3, 10, P.helmetDark)
  -- Mast through the slewing unit, and the autonomous cab.
  for y = 18, 47 do c.px(mastL, y, P.hazard); c.px(mastL + 1, y, P.helmetDark); c.px(mastR - 1, y, P.hazard); c.px(mastR, y, P.helmetDark) end
  c.rect(mastL - 2, 28, mastR - mastL + 5, 5, P.slate); c.rect(mastL - 2, 29, mastR - mastL + 5, 1, P.neon)
  c.rect(mastR + 2, 24, 16, 14, P.robot); c.rect(mastR + 2, 24, 16, 2, P.robotShade)
  c.rect(mastR + 4, 27, 12, 6, P.towerGlassDark); c.rect(mastR + 4, 27, 12, 1, P.neonLight)
  -- Counter-jib and counterweights.
  c.rect(mastR + 1, 18, 255 - mastR, 2, P.hazard); c.rect(mastR + 1, 22, 255 - mastR, 2, P.helmetDark)
  c.rect(236, 24, 18, 14, P.concreteDark)
  for y = 24, 37, 4 do c.rect(236, y, 18, 1, P.concrete) end
  c.rect(236, 24, 18, 1, P.concreteLight)
  c.px(207, 0, P.primer); c.px(208, 0, P.primer)
end

---------------------------------------------------------------- Village square and garden pieces (row 46)
local function cobbles(c, seed)
  c.rect(0, 0, T, T, P.grout)
  for row = 0, 3 do
    local offset = (row % 2) * 2
    for col = -1, 3 do
      local x, y = col * 4 + offset, row * 4
      local h = D.hash(col + seed, row, seed)
      c.rect(x, y, 3, 3, h < 0.3 and P.cobbleLight or h < 0.8 and P.cobble or P.cobbleDark)
      c.px(x, y, P.cobbleLight); c.rect(x, y + 2, 3, 1, P.cobbleDark)
    end
  end
end
cobbles(tile(736), 1); cobbles(tile(737), 5)
local function hedgeBody(c, x0, y0, w, h, seed)
  for y = y0, y0 + h - 1 do
    for x = x0, x0 + w - 1 do
      local hh = D.hash(x, y, seed)
      local top = y < y0 + 3
      c.px(x, y, top and (hh < 0.5 and P.hedgeLight or P.hedge) or (hh < 0.15 and P.hedgeLight or hh > 0.85 and P.hedgeDark or P.hedge))
    end
  end
  c.rect(x0, y0 + h - 1, w, 1, P.hedgeDark)
end
do local c = tile(738); c.rect(0, 13, 16, 2, P.ink, 45); hedgeBody(c, 0, 3, 16, 11, 1) end
do local c = tile(739); c.rect(12, 0, 2, 16, P.ink, 45); hedgeBody(c, 3, 0, 10, 16, 2) end
do local c = tile(740); c.ellipse(9, 14, 7, 1.5, P.ink, 45); hedgeBody(c, 3, 3, 13, 11, 3); c.px(3, 3, P.hedge, 0); c.px(3, 13, P.hedge, 0); c.px(4, 3, P.hedge, 0) end
do local c = tile(741); c.ellipse(7, 14, 7, 1.5, P.ink, 45); hedgeBody(c, 0, 3, 13, 11, 4); c.px(12, 3, P.hedge, 0); c.px(12, 13, P.hedge, 0); c.px(11, 3, P.hedge, 0) end
do -- 742 bush
  local c = tile(742)
  c.ellipse(8, 13.5, 7, 2, P.ink, 45)
  for y = 2, 14 do for x = 1, 14 do
    local dx, dy = (x + 0.5 - 8) / 7, (y + 0.5 - 8.5) / 6.5
    if dx * dx + dy * dy <= 1 then
      local h = D.hash(x, y, 9)
      c.px(x, y, (dy < -0.3 and h < 0.6) and P.hedgeLight or (dy > 0.5 and h < 0.6) and P.hedgeDark or P.hedge)
    end
  end end
  c.px(5, 6, P.flowerCream); c.px(10, 8, P.flowerCream); c.px(7, 10, P.flowerTerracotta)
end
do -- 743 picket fence (run), 744 vertical, 745 post
  local h, v, post = tile(743), tile(744), tile(745)
  h.rect(0, 14, 16, 1, P.ink, 40)
  h.rect(0, 7, 16, 2, P.picketShade); h.rect(0, 11, 16, 2, P.picketShade)
  for x = 1, 15, 4 do h.rect(x, 4, 2, 10, P.picket); h.px(x, 3, P.picket); h.rect(x + 1, 4, 1, 10, P.picketShade) end
  v.rect(9, 0, 1, 16, P.ink, 40); v.rect(7, 0, 2, 16, P.picketShade)
  for y = 1, 15, 4 do v.rect(6, y, 4, 2, P.picket) end
  post.rect(6, 3, 4, 11, P.picket); post.rect(9, 3, 1, 11, P.picketShade); post.rect(6, 2, 4, 1, P.picket); post.rect(6, 14, 4, 1, P.ink, 40)
end
do -- 746 postbox
  local c = tile(746)
  c.ellipse(8, 15, 5, 1.2, P.ink, 60)
  c.rect(4, 4, 8, 11, P.postRed); c.rect(4, 4, 1, 11, P.postRedDark); c.rect(11, 4, 1, 11, P.postRedDark)
  c.rect(3, 2, 10, 2, P.postRedDark); c.rect(4, 1, 8, 1, P.postRed); c.rect(5, 0, 6, 1, P.postRed)
  c.rect(5, 6, 6, 1, P.ink); c.rect(6, 9, 4, 3, P.knob); c.rect(3, 14, 10, 1, P.ink)
end
do -- 747 barrel, 748 crate
  local b, k = tile(747), tile(748)
  b.ellipse(8, 14.5, 6, 1.4, P.ink, 50)
  b.rect(3, 3, 10, 11, P.wood); b.rect(3, 3, 1, 11, P.woodDark); b.rect(12, 3, 1, 11, P.woodDark)
  b.rect(3, 5, 10, 1, P.slate); b.rect(3, 11, 10, 1, P.slate); b.ellipse(8, 3, 5, 1.5, P.woodMid)
  k.ellipse(8, 14.5, 7, 1.4, P.ink, 50)
  k.rect(2, 4, 12, 10, P.wood); k.rect(2, 4, 12, 1, P.flowerMustard); k.rect(2, 13, 12, 1, P.woodDark)
  k.rect(2, 4, 1, 10, P.woodDark); k.rect(13, 4, 1, 10, P.woodDark)
  for i = 0, 9 do k.px(3 + i, 5 + i * 8 // 10, P.woodDark) end
end
do -- 749 dense flower patch on grass
  local c = tile(749)
  for y = 0, T - 1 do for x = 0, T - 1 do c.copy(x, y, x, y) end end
  local colours = { P.flowerTerracotta, P.flowerCream, P.flowerMustard, P.plum }
  for k = 0, 13 do
    local x, y = 1 + math.floor(D.hash(k, 1, 77) * 13), 1 + math.floor(D.hash(1, k, 78) * 13)
    c.px(x, y + 1, P.leaf); c.px(x, y, colours[k % 4 + 1]); c.px(x + 1, y, colours[k % 4 + 1])
  end
end
do -- 750 sunflowers
  local c = tile(750)
  c.ellipse(8, 14.5, 6, 1.3, P.ink, 40)
  for _, f in ipairs({ { 4, 3 }, { 10, 1 }, { 13, 5 } }) do
    c.rect(f[1], f[2] + 2, 1, 14 - f[2] - 2, P.leaf); c.px(f[1] + 1, f[2] + 6, P.leafMid)
    c.ellipse(f[1] + 0.5, f[2] + 1.5, 2.5, 2.5, P.hazard); c.px(f[1], f[2] + 1, P.woodDeep); c.px(f[1] + 1, f[2] + 1, P.woodDeep)
  end
end
do -- 751 topiary pot
  local c = tile(751)
  c.ellipse(8, 15, 5, 1.2, P.ink, 50)
  c.rect(4, 10, 8, 5, P.flowerTerracotta); c.rect(4, 10, 8, 1, P.knob); c.rect(7, 7, 2, 3, P.trunk)
  c.ellipse(8, 5, 5, 5, P.hedge); c.ellipse(7, 4, 2.5, 2, P.hedgeLight)
end

do -- Fountain (cols 0-1, rows 47-48): stone basin with a spout.
  local c = region(0, 47)
  c.ellipse(16, 27, 15, 4, P.ink, 45)
  c.ellipse(16, 18, 15, 10, P.cobbleDark); c.ellipse(16, 17, 14, 9, P.cobbleLight)
  c.ellipse(16, 18, 11, 6.5, P.waterEdge); c.ellipse(16, 18, 10, 5.5, P.water)
  for x = 9, 23, 3 do c.px(x, 17 + (x % 2), P.waterLight) end
  c.rect(14, 6, 4, 12, P.cobbleDark); c.rect(14, 6, 1, 12, P.cobbleLight)
  c.ellipse(16, 6, 5, 2, P.cobble); c.ellipse(16, 5, 3, 1.5, P.water)
  for i = 0, 4 do c.px(13 - i, 7 + i * i // 3, P.waterLight); c.px(19 + i, 7 + i * i // 3, P.waterLight) end
  c.px(16, 2, P.waterLight); c.px(16, 3, P.waterLight)
end
do -- Market stall (cols 2-4, rows 47-48): striped awning over a fruit counter.
  local c = region(2, 47)
  c.ellipse(24, 29, 22, 2.5, P.ink, 45)
  c.rect(3, 6, 2, 22, P.woodDark); c.rect(43, 6, 2, 22, P.woodDark)
  for x = 1, 46 do
    local stripe = (x // 6) % 2 == 0
    c.rect(x, 2, 1, 8, stripe and P.postRed or P.picket)
    if x % 6 < 3 then c.px(x, 10, stripe and P.postRedDark or P.picketShade) end
  end
  c.rect(1, 1, 46, 1, P.postRedDark)
  c.rect(4, 18, 40, 10, P.wood); c.rect(4, 18, 40, 1, P.flowerMustard); c.rect(4, 27, 40, 1, P.woodDark)
  for x = 8, 38, 6 do c.rect(x, 21, 1, 6, P.woodDark) end
  for i, col in ipairs({ P.postRed, P.hazard, P.leafMid, P.flowerTerracotta, P.hoodie, P.leafLight }) do
    local x = 5 + (i - 1) * 6.5
    c.ellipse(x + 3, 16, 3, 2, col); c.px(math.floor(x) + 2, 15, P.picket)
  end
end
do -- Welcome sign (cols 5-6, row 47).
  local c = region(5, 47)
  c.ellipse(16, 14.5, 12, 1.4, P.ink, 45)
  c.rect(5, 6, 2, 9, P.woodDark); c.rect(25, 6, 2, 9, P.woodDark)
  c.rect(2, 1, 28, 9, P.wood); c.rect(2, 1, 28, 1, P.flowerMustard); c.rect(2, 9, 28, 1, P.woodDark)
  for x = 5, 26, 3 do c.rect(x, 4, 2, 3, P.woodDeep) end
end

do -- Post office: 6×5 tiles at cols 0-5, rows 49-53. Brick, slate roof, royal-blue door.
  local c = region(0, 49)
  roofRows(c, 2, 12, 92, 18, P.slateRoof, P.slateRoofDark, P.slateRoofLight)
  roofRows(c, 12, 4, 72, 8, P.slateRoof, P.slateRoofDark, P.slateRoofLight)
  c.rect(0, 28, 96, 4, P.slateRoofDark)
  c.rect(74, 0, 10, 12, P.brickDark); c.rect(73, 0, 12, 2, P.woodDeep)
  -- Brick walls.
  for y = 32, 75 do
    for x = 4, 91 do
      local course = (y - 32) // 4
      local mortar = (y - 32) % 4 == 3 or (x + (course % 2) * 4) % 8 == 7
      local h = D.hash(x // 8, course, 61)
      c.px(x, y, mortar and P.mortar or (h < 0.25 and P.brickLight or h > 0.85 and P.brickDark or P.brick))
    end
  end
  c.rect(4, 32, 88, 3, P.wallShadow); c.rect(4, 32, 88, 1, P.wallEdge)
  c.rect(4, 32, 1, 44, P.brickDark); c.rect(91, 32, 1, 44, P.brickDark)
  c.rect(3, 70, 90, 6, P.plinth); c.rect(3, 70, 90, 1, P.step)
  -- Sign with an envelope.
  c.rect(28, 36, 40, 10, P.royalDark); c.rect(29, 37, 38, 8, P.royal)
  c.rect(42, 38, 12, 6, P.picket); for i = 0, 5 do c.px(42 + i, 38 + i // 2, P.royalDark); c.px(53 - i, 38 + i // 2, P.royalDark) end
  for _, x in ipairs({ 31, 34, 60, 63 }) do c.px(x, 41, P.hazard) end
  -- Windows with cream frames and boxes.
  for _, x in ipairs({ 10, 72 }) do
    c.rect(x - 2, 46, 18, 20, P.picket); c.rect(x, 48, 14, 16, P.glass); c.rect(x, 48, 14, 2, P.glassLight)
    c.rect(x + 6, 48, 1, 16, P.picket); c.rect(x, 55, 14, 1, P.picket)
    flowerBox(c, x - 2, 68, 18)
  end
  -- Door with fanlight and step.
  c.rect(38, 48, 20, 28, P.picket); c.ellipse(48, 52, 8, 4, P.skyWindow); c.rect(40, 52, 16, 2, P.picket)
  c.rect(40, 54, 16, 22, P.royal); c.rect(40, 54, 1, 22, P.royalDark); c.rect(55, 54, 1, 22, P.royalDark)
  c.rect(42, 57, 12, 7, P.royalLight); c.rect(42, 66, 12, 7, P.royalLight); c.px(52, 65, P.knob)
  c.rect(45, 62, 6, 1, P.hazard) -- letterbox
  c.rect(36, 76, 24, 3, P.step); wallLamp(c, 31, 54); wallLamp(c, 61, 54)
end

---------------------------------------------------------------- Interiors (rows 54-62)
local function planks(c, seed)
  for y = 0, T - 1 do
    local row = y // 4
    for x = 0, T - 1 do
      local joint = (x + row * 7 + seed) % 16 == 0
      local seam = y % 4 == 3
      local h = D.hash(x, y, seed + 40)
      c.px(x, y, (seam or joint) and P.floorDark or (h < 0.1 and P.floorLight or P.floor))
    end
  end
end
planks(tile(864), 0); planks(tile(865), 5)
do local c = tile(866) -- chequered tiles
  for y = 0, 15 do for x = 0, 15 do c.px(x, y, ((x // 8) + (y // 8)) % 2 == 0 and P.tileLight or P.tileDark) end end
  c.rect(0, 0, 16, 1, P.cobbleDark); c.rect(0, 0, 1, 16, P.cobbleDark)
end
do local c = tile(867) -- carpet
  for y = 0, 15 do for x = 0, 15 do c.px(x, y, ((x + y) % 8 == 0 or (x - y) % 8 == 0) and P.carpetLight or P.carpet) end end
end
do local c = tile(868); c.rect(0, 0, 16, 16, P.wallTop); c.rect(0, 13, 16, 3, P.wallTopLight); c.rect(0, 15, 16, 1, P.woodDeep) end
-- Back walls are two tiles tall: a plain upper tile and a lower tile with wood panelling.
local function wallFace(c, paper, stripe, lower)
  c.rect(0, 0, 16, 16, paper)
  for x = 1, 15, 4 do c.rect(x, 0, 1, lower and 10 or 16, stripe) end
  if lower then
    c.rect(0, 10, 16, 5, P.wood); c.rect(0, 10, 16, 1, P.woodDark); c.rect(0, 12, 16, 1, P.woodMid)
    c.rect(0, 15, 16, 1, P.woodDeep)
  else
    c.rect(0, 0, 16, 1, P.wallTopLight)
  end
end
wallFace(tile(869), P.paperWall, P.paperStripe, false)
wallFace(tile(870), P.paperWall, P.paperStripe, true)
wallFace(tile(871), P.sageWall, P.sageStripe, false)
wallFace(tile(878), P.sageWall, P.sageStripe, true)
do local c = tile(872); c.rect(0, 0, 16, 16, P.wallTop); c.rect(13, 0, 3, 16, P.wallTopLight) end
do local c = tile(873); c.rect(0, 0, 16, 16, P.wallTop); c.rect(0, 0, 3, 16, P.wallTopLight) end
do local c = tile(874); c.rect(0, 0, 16, 16, P.wallTop); c.rect(0, 0, 16, 3, P.wallTopLight) end
do local c = tile(875); planks(c, 9) -- door mat (exit)
  c.rect(1, 4, 14, 12, P.postRedDark); c.rect(2, 5, 12, 10, P.postRed)
  for y = 7, 13, 3 do c.rect(3, y, 10, 1, P.flowerTerracotta) end
end
do local c = tile(876); c.rect(0, 0, 16, 16, P.wallTop); c.rect(0, 0, 16, 3, P.wallTopLight); c.rect(12, 0, 4, 16, P.woodDark); c.rect(12, 0, 1, 16, P.wood) end
do local c = tile(877); c.rect(0, 0, 16, 16, P.wallTop); c.rect(0, 0, 16, 3, P.wallTopLight); c.rect(0, 0, 4, 16, P.woodDark); c.rect(3, 0, 1, 16, P.wood) end
do local c = tile(879); wallFace(c, P.paperWall, P.paperStripe, false) -- clock
  c.ellipse(8, 5, 4.5, 4.5, P.woodDark); c.ellipse(8, 5, 3.5, 3.5, P.picket)
  c.rect(8, 2, 1, 3, P.ink); c.rect(8, 5, 3, 1, P.ink)
end

local function bench(c, w)
  c.ellipse(w / 2, 30, w / 2 - 1, 2, P.ink, 45)
  c.rect(1, 14, w - 2, 5, P.wood); c.rect(1, 14, w - 2, 1, P.floorLight); c.rect(1, 18, w - 2, 1, P.woodDark)
  c.rect(2, 19, w - 4, 9, P.woodMid); c.rect(2, 27, w - 4, 1, P.woodDeep)
  for x = 4, w - 8, 14 do c.rect(x, 21, 10, 5, P.wood); c.rect(x + 4, 23, 2, 1, P.knob) end
end
do -- Rug (cols 0-3, rows 55-56)
  local c = region(0, 55)
  c.rect(2, 4, 60, 24, P.flowerTerracotta); c.rect(4, 6, 56, 20, P.primerDark); c.rect(6, 8, 52, 16, P.primer)
  for i = 0, 7 do
    c.rect(32 - i * 3, 16 - i, i * 6 + 1, 1, P.noteWarm, 160); c.rect(32 - i * 3, 16 + i, i * 6 + 1, 1, P.noteWarm, 160)
  end
  for x = 3, 61, 2 do c.px(x, 3, P.noteWarm); c.px(x, 28, P.noteWarm) end
end
do -- Workbench: AI Structures (cols 4-6) — a monitor showing a knowledge graph and a frame model.
  local c = region(4, 55); bench(c, 48)
  c.rect(5, 1, 20, 13, P.slate); c.rect(6, 2, 18, 10, P.ink)
  local nodes = { { 9, 5 }, { 14, 4 }, { 19, 6 }, { 12, 9 }, { 20, 10 }, { 16, 7 } }
  for i = 1, #nodes - 1 do
    local a, b = nodes[i], nodes[i + 1]
    for t = 0, 6 do c.px(a[1] + (b[1] - a[1]) * t // 6, a[2] + (b[2] - a[2]) * t // 6, P.neonDark) end
  end
  for _, n in ipairs(nodes) do c.px(n[1], n[2], P.neonLight) end
  c.rect(13, 14, 4, 1, P.slateMid)
  c.rect(30, 4, 1, 10, P.steelBlue); c.rect(42, 4, 1, 10, P.steelBlue); c.rect(30, 4, 13, 1, P.steelBlue)
  for i = 0, 11 do c.px(31 + i, 5 + i * 8 // 12, P.steelBlueLight) end
  c.rect(28, 13, 17, 1, P.woodDeep)
end
do -- Workbench: Stage 2 Carbon Tool (cols 7-9) — portal frame model, pads and a carbon gauge.
  local c = region(7, 55); bench(c, 48)
  c.rect(4, 4, 2, 10, P.primer); c.rect(20, 4, 2, 10, P.primer)
  for i = 0, 8 do c.px(5 + i, 4 - i // 3, P.primer); c.px(21 - i, 4 - i // 3, P.primer) end
  c.rect(3, 13, 4, 1, P.concreteDark); c.rect(19, 13, 4, 1, P.concreteDark)
  c.rect(28, 2, 16, 12, P.paper); c.rect(28, 2, 16, 1, P.plinth)
  for i, h in ipairs({ 8, 6, 4, 3 }) do c.rect(29 + i * 3, 13 - h, 2, h, i == 1 and P.flowerTerracotta or P.leafMid) end
end
do -- Workbench: Heathrow Surveying App (cols 10-12) — tablet, survey instrument and drawings.
  local c = region(10, 55); bench(c, 48)
  c.rect(4, 6, 16, 8, P.slate); c.rect(5, 7, 14, 6, P.skyWindow)
  for x = 6, 17, 3 do c.rect(x, 8, 2, 1, P.royal) end; c.rect(6, 10, 9, 1, P.neonDark)
  c.rect(30, 0, 8, 4, P.hazard); c.rect(32, 4, 4, 2, P.slate); c.rect(33, 6, 2, 8, P.slateMid)
  c.px(29, 13, P.slateMid); c.px(38, 13, P.slateMid)
  c.rect(23, 9, 5, 4, P.picket); c.rect(23, 9, 5, 1, P.skyWindow)
  c.rect(40, 8, 6, 3, P.helmet); c.rect(39, 11, 8, 1, P.helmetDark)
end
do -- Project board (cols 13-15, rows 55-56) — mounted on the back wall.
  local c = region(13, 55)
  c.rect(2, 2, 44, 26, P.woodDark); c.rect(4, 4, 40, 22, P.cork)
  for y = 5, 24, 3 do for x = 5, 43, 5 do if D.hash(x, y, 3) < 0.3 then c.px(x, y, P.corkDark) end end end
  for i, card in ipairs({ { 7, 7, P.paper }, { 20, 9, P.skyWindow }, { 33, 6, P.noteWarm } }) do
    c.rect(card[1], card[2], 9, 11, card[3]); c.rect(card[1] + 1, card[2] + 3, 7, 1, P.plinth); c.rect(card[1] + 1, card[2] + 5, 5, 1, P.plinth)
    c.px(card[1] + 4, card[2], P.pin)
  end
  for x = 16, 20 do c.px(x, 12, P.postRed) end; for x = 29, 33 do c.px(x, 13 - (x - 29) // 3, P.postRed) end
end
local function bookshelf(c, seed)
  c.rect(1, 0, 30, 31, P.woodDark); c.rect(3, 2, 26, 27, P.woodDeep)
  local colours = { P.bookRed, P.bookBlue, P.bookGreen, P.bookGold, P.plum, P.paper }
  for shelf = 0, 2 do
    local y = 3 + shelf * 9
    local x = 3
    while x < 28 do
      local w = 2 + math.floor(D.hash(x, shelf, seed) * 2)
      local h = 6 + math.floor(D.hash(shelf, x, seed) * 2)
      c.rect(x, y + 8 - h, w, h, colours[math.floor(D.hash(x, shelf + 9, seed) * #colours) + 1])
      c.px(x, y + 8 - h + 1, P.picket, 120)
      x = x + w + (D.hash(x, 7, seed) < 0.1 and 2 or 0)
    end
    c.rect(3, y + 8, 26, 1, P.wood)
  end
end
bookshelf(region(0, 57), 1); bookshelf(region(2, 57), 2)
do -- Reading desk (cols 4-6, rows 57-58): banker's lamp, open notebook, books.
  local c = region(4, 57); bench(c, 48)
  c.rect(16, 6, 16, 8, P.paper); c.rect(24, 6, 1, 8, P.plinth)
  for y = 8, 12, 2 do c.rect(17, y, 6, 1, P.plinth); c.rect(26, y, 5, 1, P.plinth) end
  c.rect(4, 10, 2, 4, P.bookGold); c.rect(3, 13, 6, 1, P.bookGold); c.ellipse(6, 8, 4, 2.5, P.bookGreen); c.rect(3, 9, 7, 1, P.fireLight)
  c.rect(36, 10, 9, 2, P.bookRed); c.rect(37, 8, 8, 2, P.bookBlue); c.rect(36, 6, 9, 2, P.bookGreen)
end
do -- Armchair (cols 7-8, rows 57-58).
  local c = region(7, 57)
  c.ellipse(16, 30, 13, 2, P.ink, 45)
  c.rect(4, 4, 24, 14, P.carpet); c.rect(4, 4, 24, 2, P.carpetLight)
  c.rect(2, 12, 6, 16, P.carpetLight); c.rect(24, 12, 6, 16, P.carpetLight)
  c.rect(8, 16, 16, 10, P.carpet); c.rect(8, 16, 16, 2, P.carpetLight); c.rect(2, 27, 28, 1, P.hedgeDark)
end
do -- Plant pot (col 9) and floor lamp (col 10), rows 57-58.
  local p, l = region(9, 57), region(10, 57)
  p.ellipse(8, 30, 6, 1.5, P.ink, 45); p.rect(4, 22, 8, 8, P.flowerTerracotta); p.rect(4, 22, 8, 1, P.knob)
  for i, leaf in ipairs({ { 3, 6 }, { 10, 4 }, { 6, 12 }, { 11, 14 }, { 4, 16 }, { 8, 1 } }) do
    p.ellipse(leaf[1] + 1.5, leaf[2] + 2, 3, 2.5, i % 2 == 0 and P.hedgeLight or P.hedge)
  end
  p.rect(7, 8, 1, 14, P.trunk)
  l.ellipse(8, 30, 5, 1.3, P.ink, 45); l.rect(5, 28, 6, 2, P.slate); l.rect(7, 8, 2, 20, P.slateMid)
  l.rect(3, 2, 10, 7, P.noteWarm); l.rect(4, 1, 8, 1, P.noteWarm); l.rect(3, 8, 10, 1, P.fireLight)
end
do -- Drafting table (cols 11-13, rows 57-58): tilted board with drawings and set squares.
  local c = region(11, 57)
  c.ellipse(24, 30, 20, 2, P.ink, 45)
  c.rect(6, 18, 2, 11, P.woodDark); c.rect(40, 18, 2, 11, P.woodDark); c.rect(6, 24, 36, 1, P.woodDark)
  c.rect(2, 3, 44, 16, P.picket); c.rect(2, 3, 44, 1, P.picketShade); c.rect(2, 18, 44, 2, P.woodDark)
  c.rect(5, 5, 26, 12, P.skyWindow)
  for x = 7, 29, 4 do c.rect(x, 6, 1, 10, P.royalLight) end
  c.rect(7, 13, 20, 1, P.royal); c.rect(9, 7, 1, 7, P.royal); c.rect(24, 7, 1, 7, P.royal); c.rect(9, 7, 16, 1, P.royal)
  for i = 0, 8 do c.rect(34, 15 - i, i + 1, 1, P.neonDark, 160) end
  c.rect(36, 5, 8, 1, P.flowerMustard); c.rect(44, 5, 1, 1, P.ink)
end
do -- Pinboard (cols 14-15, rows 57-58): sketches and colour swatches.
  local c = region(14, 57)
  c.rect(1, 2, 30, 24, P.woodDark); c.rect(3, 4, 26, 20, P.cork)
  c.rect(5, 6, 10, 8, P.paper); for i = 0, 6 do c.px(6 + i, 12 - i // 2, P.royal) end
  for i, col in ipairs({ P.roofGreen, P.flowerTerracotta, P.hazard, P.royal }) do c.rect(17 + (i - 1) * 3, 7, 3, 6, col) end
  c.rect(6, 16, 20, 6, P.skyWindow); c.rect(8, 18, 6, 2, P.picket); c.px(10, 6, P.pin); c.px(22, 6, P.pin)
end
do -- Post office counter (cols 0-3, rows 59-60): bell, scales and stamps.
  local c = region(0, 59)
  c.ellipse(32, 30, 30, 2, P.ink, 45)
  c.rect(1, 12, 62, 5, P.wood); c.rect(1, 12, 62, 1, P.floorLight)
  c.rect(2, 17, 60, 11, P.royal); c.rect(2, 17, 60, 1, P.royalDark); c.rect(2, 27, 60, 1, P.royalDark)
  for x = 6, 56, 12 do c.rect(x, 19, 8, 6, P.royalLight) end
  c.ellipse(10, 10, 3, 2.5, P.hazard); c.px(10, 7, P.helmetDark)
  c.rect(26, 9, 12, 2, P.steelBlue); c.rect(31, 5, 2, 5, P.steelBlueDark); c.rect(27, 3, 10, 2, P.steelBlueLight)
  c.rect(46, 8, 10, 4, P.paper); c.rect(47, 9, 3, 2, P.postRed); c.rect(51, 9, 3, 2, P.royal)
end
do -- Sorting shelves (cols 4-6, rows 59-60): pigeonholes full of letters.
  local c = region(4, 59)
  c.rect(1, 0, 46, 30, P.woodDark)
  for row = 0, 2 do for col = 0, 4 do
    local x, y = 3 + col * 9, 2 + row * 9
    c.rect(x, y, 7, 7, P.woodDeep)
    if D.hash(col, row, 5) < 0.7 then c.rect(x + 1, y + 3, 5, 4, P.paper); c.rect(x + 1, y + 3, 5, 1, P.picketShade) end
  end end
end
do -- Parcels (cols 7-8, row 59), mail sack (col 9), letter desk (cols 10-11, rows 59-60).
  local c = region(7, 59)
  c.ellipse(16, 14.5, 14, 1.4, P.ink, 45)
  c.rect(2, 4, 14, 10, P.corkDark); c.rect(2, 4, 14, 1, P.cork); c.rect(8, 4, 2, 10, P.paper)
  c.rect(17, 7, 12, 7, P.cork); c.rect(17, 7, 12, 1, P.noteWarm); c.rect(17, 10, 12, 1, P.paper)
  local s = region(9, 59)
  s.ellipse(8, 14.5, 6, 1.3, P.ink, 45); s.ellipse(8, 9, 6, 6, P.noteWarm); s.rect(5, 2, 6, 2, P.corkDark)
  s.rect(4, 8, 8, 3, P.royal); s.ellipse(6, 8, 2, 2, P.knob, 120)
  local d = region(10, 59); bench(d, 32)
  d.rect(6, 6, 10, 8, P.paper); for y = 8, 12, 2 do d.rect(7, y, 8, 1, P.plinth) end
  d.rect(19, 9, 8, 5, P.picket); for i = 0, 3 do d.px(19 + i, 9 + i // 2, P.picketShade); d.px(26 - i, 9 + i // 2, P.picketShade) end
  d.rect(23, 3, 1, 7, P.ink); d.rect(24, 10, 3, 3, P.ink)
end
do -- Framed picture (cols 13-14, row 59) and cactus (col 15, row 59).
  local c = region(13, 59)
  c.rect(2, 1, 28, 12, P.bookGold); c.rect(4, 3, 24, 8, P.skyWindow)
  c.rect(4, 8, 24, 3, P.hedge); c.rect(12, 5, 6, 4, P.wall); c.rect(11, 4, 8, 2, P.roofGreen)
  local k = region(15, 59)
  k.rect(4, 10, 8, 5, P.flowerTerracotta); k.rect(6, 2, 4, 9, P.hedge); k.rect(3, 4, 2, 4, P.hedge); k.rect(11, 5, 2, 4, P.hedge)
end
do -- Tool pegboard (cols 0-2, rows 61-62), mounted on the wall.
  local c = region(0, 61)
  c.rect(2, 2, 44, 26, P.cork)
  for y = 4, 26, 3 do for x = 4, 44, 3 do c.px(x, y, P.corkDark) end end
  c.rect(8, 6, 2, 14, P.slate); c.rect(6, 6, 6, 3, P.slateMid) -- hammer
  c.rect(18, 6, 2, 16, P.steelBlue); c.rect(17, 5, 4, 3, P.steelBlueDark) -- spanner
  c.rect(27, 8, 12, 2, P.hazard); c.rect(27, 10, 2, 8, P.hazardDark) -- drill
  c.ellipse(40, 20, 4, 4, P.postRed); c.ellipse(40, 20, 2, 2, P.cork) -- tape
end
do -- Fireplace (cols 3-5, rows 61-62): stone surround with a fire.
  local c = region(3, 61)
  c.rect(2, 2, 44, 28, P.cobbleDark); c.rect(2, 2, 44, 3, P.wood); c.rect(0, 2, 48, 1, P.woodDark)
  for y = 6, 28, 4 do for x = 2 + (y // 4 % 2) * 4, 44, 8 do c.rect(x, y, 7, 3, P.cobble) end end
  c.rect(12, 10, 24, 20, P.ink); c.ellipse(24, 30, 12, 6, P.wallTop)
  c.ellipse(24, 24, 7, 6, P.fire); c.ellipse(24, 26, 4, 4, P.fireLight); c.px(22, 17, P.fire); c.px(26, 18, P.fireLight)
  c.rect(15, 27, 18, 2, P.trunkDark)
end
do -- Tall window (cols 6-7, rows 61-62) and portrait (cols 8-9).
  local w = region(6, 61)
  w.rect(3, 1, 26, 28, P.woodDark); w.rect(5, 3, 22, 24, P.skyWindow); w.rect(5, 3, 22, 4, P.window)
  w.rect(15, 3, 2, 24, P.woodDark); w.rect(5, 14, 22, 1, P.woodDark); w.rect(1, 28, 30, 2, P.sill)
  local p = region(8, 61)
  p.rect(6, 2, 20, 24, P.bookGold); p.rect(8, 4, 16, 20, P.sageWall)
  p.ellipse(16, 12, 4, 4.5, P.skin); p.rect(12, 7, 9, 3, P.helmet); p.rect(11, 9, 11, 1, P.helmetDark)
  p.rect(10, 17, 12, 7, P.shirt); p.px(14, 12, P.eye); p.px(18, 12, P.eye)
end
do -- Globe (col 10) and coat stand (col 11), rows 61-62.
  local g, s = region(10, 61), region(11, 61)
  g.ellipse(8, 30, 5, 1.3, P.ink, 45); g.rect(7, 18, 2, 10, P.woodDark); g.rect(4, 28, 8, 2, P.woodDark)
  g.ellipse(8, 11, 6, 6, P.bookBlue); g.ellipse(6, 9, 2.5, 2, P.leafMid); g.ellipse(10, 13, 2, 2.5, P.leafMid)
  for i = 0, 10 do g.px(2 + i // 2 + i // 3, 4 + i, P.bookGold) end
  s.ellipse(8, 30, 5, 1.3, P.ink, 45); s.rect(7, 4, 2, 25, P.woodDark); s.rect(4, 28, 8, 2, P.woodDark)
  s.rect(3, 6, 4, 9, P.royal); s.rect(9, 5, 4, 3, P.helmet); s.rect(9, 8, 4, 1, P.helmetDark)
end

-- Regional architecture is painted last, retaining stable tile IDs for interiors.
dofile(dir .. "cotswolds.lua")(image, D, P)
dofile(dir .. "construction-tech.lua")(image, D, P)

---------------------------------------------------------------- Save
local spr = Sprite(COLS * T, ROWS * T, ColorMode.RGB)
spr.cels[1].image = image
spr.layers[1].name = "Tiles"
spr.gridBounds = Rectangle(0, 0, T, T)
spr:saveAs(out)
print("Wrote " .. out)
