-- Generates art/vehicles.aseprite: everything that moves on the roads, rails, rivers and in the sky.
-- Run via `npm run art:draw`; once the .aseprite exists it is the source of truth, edited in LibreSprite.
-- Every frame is 32×32. Road, rail and water craft have three views: side (facing east; the game
-- flips it for west), front (coming south, toward you) and back (going north). Aircraft are seen from
-- above facing east and the game turns them to their heading; each has a shadow frame.
-- Frame order is listed in `vehicleFrames` in src/village/game.ts.
local dir = debug.getinfo(1, "S").source:match("^@(.*/)") or "./"
local P = dofile(dir .. "palette.lua")
local D = dofile(dir .. "draw.lua")
local out = app.params.out or "art/vehicles.aseprite"
if app.fs.isFile(out) and app.params.force ~= "1" then
  error(out .. " already exists; pass force=1 to overwrite hand edits")
end

local S = 32
local frames = {}
local glass, glint, tyre, hub, light, tail = '#3e5959', '#a7c6bf', '#26302c', '#8c948f', '#fff1b8', '#d9473a'
local chrome, plateF, plateB, indicator = '#a9b0aa', '#f3f1e6', '#f2c94c', '#f2a03c'

local function shadow(c, cx, cy, rx)
  c.ellipse(cx, cy, rx, 1.6, P.ink, 60)
end
local function wheel(c, x, y)
  c.ellipse(x, y, 2.6, 2.6, tyre); c.px(x, y, hub); c.px(x - 1, y - 1, '#4a524d')
end
-- Rows of a shape: { {y, x0, x1, colour}, … } relative to an origin.
local function rows(c, ox, oy, list)
  for _, r in ipairs(list) do c.rect(ox + r[2], oy + r[1], r[3] - r[2] + 1, 1, r[4]) end
end

-- A car from the side, facing east, with a raked windscreen, a B-pillar, wheel arches and a sill.
-- kind: hatch, saloon, cab (London taxi: upright, high roof, roof sign), van (tall load box behind the cab).
local function carSide(c, body, dark, roof, kind, stripe, sign)
  local L, x0, base = 24, 4, 27
  shadow(c, 16, base, 13)
  if kind == 'van' then
    -- Load box over the back three-quarters, then a sloping cab.
    rows(c, x0, 0, {
      { 10, 0, 16, roof }, { 11, 0, 17, body }, { 12, 0, 18, body }, { 13, 0, 19, body },
      { 14, 0, 20, body }, { 15, 0, 21, body }, { 16, 0, 22, body } })
    c.rect(x0, 17, L, 6, body)
    rows(c, x0, 0, { { 12, 17, 17, glass }, { 13, 17, 18, glass }, { 14, 17, 19, glass }, { 15, 17, 20, glass } })
    c.px(x0 + 17, 12, glint)
    c.rect(x0 + 15, 11, 1, 11, dark) -- cab door
    c.rect(x0 + 6, 11, 1, 11, dark, 120) -- sliding door
    if stripe then c.rect(x0, 18, L, 1, stripe) end
  else
    local top = kind == 'cab' and 11 or 13
    if kind == 'cab' then
      rows(c, x0, 0, { { 11, 6, 17, roof }, { 12, 5, 18, body }, { 13, 5, 19, body }, { 14, 4, 19, body }, { 15, 4, 20, body }, { 16, 3, 20, body } })
    elseif kind == 'saloon' then
      rows(c, x0, 0, { { 13, 8, 15, roof }, { 14, 7, 17, body }, { 15, 6, 18, body }, { 16, 5, 19, body } })
    else
      rows(c, x0, 0, { { 13, 4, 15, roof }, { 14, 3, 17, body }, { 15, 3, 18, body }, { 16, 2, 19, body } })
    end
    -- Glass, split by the B-pillar.
    if kind == 'cab' then
      rows(c, x0, 0, { { 12, 7, 10, glass }, { 12, 12, 16, glass }, { 13, 7, 10, glass }, { 13, 12, 17, glass },
        { 14, 6, 10, glass }, { 14, 12, 17, glass }, { 15, 6, 10, glass }, { 15, 12, 18, glass } })
      c.px(x0 + 13, 12, glint)
    elseif kind == 'saloon' then
      rows(c, x0, 0, { { 14, 8, 11, glass }, { 14, 13, 16, glass }, { 15, 7, 11, glass }, { 15, 13, 17, glass }, { 16, 6, 11, glass }, { 16, 13, 18, glass } })
      c.px(x0 + 14, 14, glint)
    else
      rows(c, x0, 0, { { 14, 4, 10, glass }, { 14, 12, 16, glass }, { 15, 4, 10, glass }, { 15, 12, 17, glass }, { 16, 3, 10, glass }, { 16, 12, 18, glass } })
      c.px(x0 + 13, 14, glint)
    end
    -- Bonnet, flanks and the boot (a saloon's boot is a step down at the back).
    rows(c, x0, 0, { { 17, 1, L - 2, body } })
    if kind == 'saloon' then c.rect(x0, 18, L, 5, body); c.px(x0, 17, body)
    else c.rect(x0, 18, L, 5, body) end
    c.rect(x0 + 1, 18, L - 3, 1, '#ffffff', 70) -- shoulder highlight
    c.rect(x0 + 11, 17, 1, 6, dark, 150)         -- door shut line
    c.px(x0 + 13, 19, chrome)                     -- door handle
    c.px(x0 + 19, 16, dark)                       -- wing mirror
    if stripe then c.rect(x0, 20, L, 1, stripe) end
    if sign then c.rect(x0 + 10, top - 2, 3, 2, sign) end
  end
  -- Sill, bumpers, lights, arches and wheels.
  c.rect(x0 + 1, 23, L - 2, 1, dark)
  c.rect(x0, 21, 1, 2, chrome); c.rect(x0 + L - 1, 21, 1, 2, chrome)
  c.rect(x0 + L - 1, 18, 1, 2, light); c.px(x0 + L - 2, 18, light)
  c.rect(x0, 18, 1, 2, tail)
  for _, wx in ipairs({ x0 + 5, x0 + L - 6 }) do
    c.ellipse(wx, 23, 3.4, 3.2, dark)
    wheel(c, wx, 24)
  end
end

-- A car head on (coming toward you) or from behind (going away).
local function carEnd(c, body, dark, roof, back, kind, sign)
  local w, x0 = 16, 8
  local tall = kind == 'van' and 4 or kind == 'cab' and 2 or 0
  local y = 14 - tall
  shadow(c, 16, 28, 9)
  -- Roof, then glass with pillars, then the body flaring out to the mirrors.
  c.rect(x0 + 3, y, w - 6, 1, roof)
  c.rect(x0 + 2, y + 1, w - 4, 4 + tall, body)
  c.rect(x0 + 3, y + 1, w - 6, 3 + tall, glass)
  c.px(x0 + 4, y + 1, glint); c.px(x0 + 5, y + 1, glint)
  if not back then c.px(x0 + 1, y + 3 + tall, body); c.px(x0 + w - 2, y + 3 + tall, body) end -- mirrors
  local b = y + 5 + tall
  c.rect(x0 + 1, b, w - 2, 1, body)
  c.rect(x0, b + 1, w, 5, body)
  c.rect(x0 + 1, b + 1, w - 2, 1, '#ffffff', 60)
  if back then
    c.rect(x0 + 1, b + 2, 3, 1, tail); c.rect(x0 + w - 4, b + 2, 3, 1, tail)
    c.px(x0 + 1, b + 3, indicator); c.px(x0 + w - 2, b + 3, indicator)
    c.rect(x0 + 5, b + 3, w - 10, 2, plateB)
  else
    c.rect(x0 + 1, b + 2, 3, 1, light); c.rect(x0 + w - 4, b + 2, 3, 1, light)
    c.rect(x0 + 5, b + 2, w - 10, 2, dark); c.rect(x0 + 6, b + 2, w - 12, 1, chrome) -- grille
    c.rect(x0 + 5, b + 4, w - 10, 1, plateF)
  end
  c.rect(x0, b + 5, w, 1, chrome) -- bumper
  c.rect(x0 + 1, b + 6, 3, 2, tyre); c.rect(x0 + w - 4, b + 6, 3, 2, tyre)
  c.rect(x0 + 4, b + 6, w - 8, 1, dark)
  if sign then c.rect(x0 + w // 2 - 2, y - 2, 4, 2, sign) end
end

local function car(body, dark, roof, kind, opts)
  opts = opts or {}
  frames[#frames + 1] = function(c) carSide(c, body, dark, roof, kind, opts.stripe, opts.sign) end
  frames[#frames + 1] = function(c) carEnd(c, body, dark, roof, false, kind, opts.sign) end
  frames[#frames + 1] = function(c) carEnd(c, body, dark, roof, true, kind, opts.sign) end
end

-- Big road vehicles: double-decker bus, lorry, coach. Side facing east; then front and back.
local function bigSide(c, kind, body, dark, roof, trim)
  local L, x0 = 28, 2
  shadow(c, 16, 27, 15)
  if kind == 'bus' then
    rows(c, x0, 0, { { 5, 2, L - 3, roof }, { 6, 1, L - 2, body } })
    c.rect(x0, 7, L, 17, body)
    -- Upper deck windows, cream band, lower deck windows, platform at the back.
    for x = x0 + 2, x0 + L - 5, 5 do c.rect(x, 8, 4, 4, glass); c.px(x, 8, glint) end
    c.rect(x0, 13, L, 1, trim)
    for x = x0 + 5, x0 + L - 8, 5 do c.rect(x, 15, 4, 4, glass) end
    c.rect(x0 + 1, 15, 3, 7, glass, 180)                        -- open platform
    c.rect(x0 + L - 4, 15, 3, 5, glass); c.px(x0 + L - 3, 15, glint) -- cab
    c.rect(x0 + L - 6, 8, 4, 2, '#1f2624'); c.rect(x0 + L - 5, 9, 2, 1, indicator) -- destination blind
    c.rect(x0, 22, L, 2, dark)
  elseif kind == 'lorry' then
    -- Box body behind, cab with a sloping screen in front.
    c.rect(x0, 8, 20, 14, trim); c.rect(x0, 8, 20, 1, '#ffffff', 120); c.rect(x0 + 19, 9, 1, 13, dark, 90)
    rows(c, x0, 0, { { 11, 21, 25, roof }, { 12, 21, 26, body }, { 13, 21, 26, body }, { 14, 21, 27, body } })
    c.rect(x0 + 21, 15, L - 21, 8, body)
    rows(c, x0, 0, { { 12, 23, 25, glass }, { 13, 23, 25, glass }, { 14, 23, 26, glass } })
    c.px(x0 + 24, 12, glint); c.rect(x0 + 21, 13, 1, 9, dark, 140)
    c.rect(x0, 22, L, 2, dark); c.rect(x0 + 21, 18, 4, 1, chrome)
  else
    rows(c, x0, 0, { { 9, 2, L - 2, roof }, { 10, 1, L - 1, body } })
    c.rect(x0, 11, L, 12, body)
    c.rect(x0 + 2, 12, L - 6, 5, glass)
    for x = x0 + 6, x0 + L - 6, 5 do c.rect(x, 12, 1, 5, body) end
    rows(c, x0, 0, { { 12, L - 3, L - 2, glass }, { 13, L - 3, L - 1, glass }, { 14, L - 3, L - 1, glass }, { 15, L - 3, L - 1, glass }, { 16, L - 3, L - 1, glass } })
    c.px(x0 + 3, 12, glint)
    c.rect(x0, 19, L, 1, trim); c.rect(x0, 20, L, 1, trim, 140)
    c.rect(x0 + L - 6, 18, 1, 5, dark, 140) -- door
    c.rect(x0, 22, L, 2, dark)
  end
  c.rect(x0 + L - 1, 20, 1, 2, light); c.rect(x0, 20, 1, 2, tail)
  for _, wx in ipairs(kind == 'lorry' and { x0 + 5, x0 + 10, x0 + L - 5 } or { x0 + 5, x0 + L - 6 }) do
    c.ellipse(wx, 23, 3.2, 3.2, dark); wheel(c, wx, 24)
  end
end
local function bigEnd(c, kind, body, dark, roof, trim, back)
  local w, x0 = 18, 7
  local top = kind == 'bus' and 5 or kind == 'lorry' and 8 or 9
  shadow(c, 16, 28, 10)
  c.rect(x0 + 1, top, w - 2, 1, roof)
  c.rect(x0, top + 1, w, 26 - top - 3, body)
  if kind == 'bus' then
    c.rect(x0 + 2, top + 1, w - 4, 2, '#1f2624'); if not back then c.rect(x0 + 4, top + 2, w - 8, 1, indicator) end
    c.rect(x0 + 1, top + 4, w - 2, 4, glass); c.px(x0 + 2, top + 4, glint)
    c.rect(x0, top + 9, w, 1, trim)
    c.rect(x0 + 1, top + 11, w - 2, 5, glass)
    if not back then c.rect(x0 + 8, top + 11, 1, 5, body) end
  elseif kind == 'lorry' then
    if back then c.rect(x0, top, w, 15, trim); c.rect(x0 + 8, top + 1, 1, 13, dark, 90); c.rect(x0 + 1, top + 14, w - 2, 1, '#ffd04a')
    else c.rect(x0 + 2, top + 3, w - 4, 5, glass); c.px(x0 + 3, top + 3, glint); c.rect(x0 + 2, top, w - 4, 2, roof)
      c.rect(x0 + 3, top + 10, w - 6, 3, dark); for x = x0 + 4, x0 + w - 5, 2 do c.px(x, top + 11, chrome) end end
  else
    c.rect(x0 + 1, top + 2, w - 2, back and 4 or 7, glass); c.px(x0 + 2, top + 2, glint)
    c.rect(x0, top + 10, w, 1, trim)
  end
  local b = 21
  if back then c.rect(x0 + 1, b - 1, 2, 2, tail); c.rect(x0 + w - 3, b - 1, 2, 2, tail); c.rect(x0 + 6, b, w - 12, 2, plateB)
  else c.rect(x0 + 1, b - 1, 2, 2, light); c.rect(x0 + w - 3, b - 1, 2, 2, light); c.rect(x0 + 6, b + 1, w - 12, 1, plateF) end
  c.rect(x0, 23, w, 1, dark)
  c.rect(x0 + 1, 24, 3, 3, tyre); c.rect(x0 + w - 4, 24, 3, 3, tyre)
end
local function big(kind, body, dark, roof, trim)
  frames[#frames + 1] = function(c) bigSide(c, kind, body, dark, roof, trim) end
  frames[#frames + 1] = function(c) bigEnd(c, kind, body, dark, roof, trim, false) end
  frames[#frames + 1] = function(c) bigEnd(c, kind, body, dark, roof, trim, true) end
end

-- 0–2 red car, 3–5 blue car, 6–8 black cab, 9–11 white van, 12–14 red double-decker bus,
-- 15–17 lorry, 18–20 coach.
car('#d0533f', '#8f3529', '#b9442f', 'hatch')
car('#4f7fb8', '#2f527e', '#3f6a9c', 'saloon')
car('#2b3134', '#151a1c', '#3a4246', 'cab', { sign = '#f2c14e' })
car('#eeeae0', '#a8a497', '#d9d4c6', 'van', { stripe = '#ff7a45' })
big('bus', '#d0453a', '#8f2e27', '#b23a31', '#efe8d0')
big('lorry', '#5e7d73', '#3c5450', '#4c6a61', '#efe8d0')
big('coach', '#f3efe4', '#a9a597', '#dcd7c9', '#6f93d8')

-- 21–23 locomotive, 24–26 carriage, 27–29 tram: long and low, on bogies.
local function railVehicle(body, dark, nose, kind)
  frames[#frames + 1] = function(c)
    shadow(c, 16, 28, 15)
    rows(c, 0, 0, { { 12, 2, 29, '#efe8d0' }, { 13, 1, 30, body } })
    c.rect(1, 14, 30, 10, body)
    if kind == 'loco' then
      -- Raked cab at the east end with a yellow warning panel, grilles along the engine room.
      rows(c, 0, 0, { { 12, 30, 30, P.grass }, { 13, 30, 30, P.grass } })
      c.rect(24, 15, 5, 4, glass); c.px(25, 15, glint)
      c.rect(29, 18, 2, 6, nose); c.rect(26, 20, 5, 4, nose)
      for x = 4, 18, 3 do c.rect(x, 16, 2, 4, dark, 150) end
      c.rect(21, 15, 1, 8, dark, 150) -- cab door
    elseif kind == 'tram' then
      c.rect(13, 9, 1, 3, '#3c4a46'); c.rect(9, 8, 9, 1, '#3c4a46')  -- pantograph
      c.rect(2, 15, 28, 5, glass)
      for x = 7, 27, 5 do c.rect(x, 15, 1, 5, body) end
      c.px(3, 15, glint); c.rect(1, 20, 30, 1, nose)
      c.rect(14, 15, 4, 8, glass, 200); c.rect(16, 15, 1, 8, body) -- doors
    else
      for x = 3, 27, 4 do c.rect(x, 16, 3, 3, glass) end
      c.rect(1, 21, 30, 1, nose)
      c.rect(6, 15, 1, 8, dark, 140); c.rect(25, 15, 1, 8, dark, 140) -- doors
    end
    c.rect(1, 24, 30, 1, dark)
    for _, x in ipairs({ 5, 9, 22, 26 }) do c.ellipse(x, 26, 1.8, 1.8, tyre); c.px(x, 26, hub) end
    c.rect(4, 25, 7, 1, dark); c.rect(21, 25, 7, 1, dark) -- bogie frames
  end
  for _, back in ipairs({ false, true }) do
    frames[#frames + 1] = function(c)
      shadow(c, 16, 28, 9)
      rows(c, 0, 0, { { 7, 11, 20, '#efe8d0' }, { 8, 10, 21, body } })
      c.rect(9, 9, 14, 16, body)
      if kind == 'tram' then c.rect(13, 4, 6, 1, '#3c4a46'); c.rect(15, 5, 1, 2, '#3c4a46') end
      c.rect(10, 10, 12, 6, glass); c.px(11, 10, glint); c.rect(15, 10, 1, 6, body)
      if kind == 'loco' and not back then c.rect(9, 17, 14, 7, nose) end
      c.rect(10, 20, 2, 1, back and tail or light); c.rect(20, 20, 2, 1, back and tail or light)
      c.rect(8, 23, 2, 1, chrome); c.rect(22, 23, 2, 1, chrome) -- buffers
      c.rect(9, 24, 14, 1, dark)
      c.rect(10, 25, 3, 2, tyre); c.rect(19, 25, 3, 2, tyre)
    end
  end
end
railVehicle('#5b6f8f', '#34425a', '#f2c14e', 'loco')
railVehicle('#e8e1cf', '#8f8a7c', '#6f93d8', 'carriage')
railVehicle('#7cae79', '#4c7a54', '#efe8d0', 'tram')

-- 30 aeroplane, 31 its shadow: from above, facing east.
local function plane(c, fill, dark, flat)
  local function shape(col, alpha)
    c.rect(4, 14, 24, 4, col, alpha)               -- fuselage
    c.rect(28, 15, 2, 2, col, alpha)                -- nose
    for k = 0, 9 do c.rect(14 - k // 2, 14 - k, 5, 1, col, alpha); c.rect(14 - k // 2, 17 + k, 5, 1, col, alpha) end -- wings
    for k = 0, 3 do c.rect(4 - k // 2, 14 - k, 3, 1, col, alpha); c.rect(4 - k // 2, 17 + k, 3, 1, col, alpha) end -- tailplane
  end
  if flat then shape(P.ink, 90); return end
  shape(fill)
  c.rect(5, 15, 23, 1, '#ffffff', 140); c.rect(4, 17, 24, 1, dark)
  for x = 8, 24, 3 do c.px(x, 15, glass) end
  c.rect(27, 15, 1, 2, glass)
  c.px(10, 6, '#ff7a45'); c.px(10, 25, '#6f93d8') -- wingtip lights
  c.rect(13, 8, 2, 2, dark); c.rect(13, 22, 2, 2, dark) -- engines
end
frames[#frames + 1] = function(c) plane(c, '#f3f0e6', '#b8b5a9') end
frames[#frames + 1] = function(c) plane(c, nil, nil, true) end
-- 32–33 helicopter (rotor positions), 34 shadow.
local function heli(c, phase, flat)
  local body, dark = flat and P.ink or '#3f6a9c', flat and P.ink or '#2a4870'
  local alpha = flat and 90 or nil
  c.ellipse(15, 16, 6, 4, body, alpha); c.rect(4, 15, 9, 2, body, alpha); c.rect(2, 13, 2, 6, dark, alpha)
  if not flat then c.ellipse(18, 16, 3, 2.5, glass); c.px(19, 15, glint); c.rect(9, 15, 4, 1, '#f2c14e') end
  local blade = flat and P.ink or '#d9dcd6'
  local ba = flat and 60 or 200
  if phase == 0 then c.rect(3, 16, 25, 1, blade, ba); c.rect(15, 4, 1, 25, blade, ba)
  else for k = -11, 11 do c.px(15 + k, 16 + k, blade, ba); c.px(15 + k, 16 - k, blade, ba) end end
end
frames[#frames + 1] = function(c) heli(c, 0) end
frames[#frames + 1] = function(c) heli(c, 1) end
frames[#frames + 1] = function(c) heli(c, 0, true) end
-- 35–37 narrowboat, 38–40 punt.
local function wake(c, cx, cy, rx) c.ellipse(cx, cy, rx, 2, '#e1f2de', 110) end
frames[#frames + 1] = function(c)
  -- Narrowboat: black hull, green cabin with red and yellow trim, portholes, chimney, tiller at the stern.
  wake(c, 16, 25, 15)
  rows(c, 0, 0, { { 20, 2, 29, '#2a2f2c' }, { 21, 2, 30, '#2a2f2c' }, { 22, 3, 29, '#2a2f2c' }, { 23, 4, 28, '#2a2f2c' } })
  c.rect(2, 20, 28, 1, '#d9b24a')
  c.rect(6, 14, 19, 6, '#2f6b4f'); c.rect(6, 14, 19, 1, '#b8433a'); c.rect(6, 19, 19, 1, '#b8433a')
  for x = 8, 22, 4 do c.ellipse(x, 16.5, 1.2, 1.2, '#d9b24a'); c.px(x, 16, glass) end
  c.rect(21, 10, 1, 4, '#2a2f2c'); c.px(21, 9, '#8c948f')            -- chimney
  c.rect(2, 16, 1, 4, '#8a6a46'); c.rect(1, 16, 3, 1, '#8a6a46')     -- tiller
  c.rect(26, 18, 2, 2, '#b8433a')                                     -- bow fender
end
for _, back in ipairs({ false, true }) do
  frames[#frames + 1] = function(c)
    wake(c, 16, 26, 6)
    rows(c, 0, 0, { { 22, 12, 19, '#2a2f2c' }, { 23, 12, 19, '#2a2f2c' }, { 24, 13, 18, '#2a2f2c' }, { 25, 14, 17, '#2a2f2c' } })
    c.rect(12, 21, 8, 1, '#d9b24a')
    c.rect(13, 13, 6, 8, '#2f6b4f'); c.rect(13, 13, 6, 1, '#b8433a')
    c.rect(14, 15, 4, 3, back and '#7a4a2e' or glass)
    if back then c.rect(15, 15, 1, 3, '#d9b24a') end
    c.rect(17, 9, 1, 4, '#2a2f2c')
  end
end
frames[#frames + 1] = function(c)
  -- Punt: a long flat boat, the punter at the stern in a straw boater, leaning on the pole.
  wake(c, 16, 25, 13)
  c.rect(4, 21, 24, 3, '#8a6a46'); c.rect(4, 21, 24, 1, '#b48c5c'); c.rect(5, 23, 22, 1, '#665d49')
  for x = 9, 21, 6 do c.rect(x, 21, 1, 2, '#665d49') end
  c.rect(8, 15, 3, 6, '#efe8d0'); c.rect(8, 18, 3, 3, '#3c5a7a')     -- punter
  c.ellipse(9, 13, 1.5, 1.5, P.skin); c.rect(7, 11, 5, 1, '#e8c25a'); c.rect(8, 10, 3, 1, '#e8c25a')
  for k = 0, 14 do c.px(12 + k // 3, 4 + k, '#a6916d') end           -- pole
  c.rect(18, 19, 4, 2, '#b8433a'); c.ellipse(20, 18, 1.4, 1.4, P.skin) -- passenger
end
for _, back in ipairs({ false, true }) do
  frames[#frames + 1] = function(c)
    wake(c, 16, 26, 5)
    c.rect(13, 14, 6, 11, '#8a6a46'); c.rect(13, 14, 6, 1, '#b48c5c')
    if not back then c.rect(15, 9, 3, 5, '#efe8d0'); c.ellipse(16, 8, 1.5, 1.5, P.skin); c.rect(14, 6, 5, 1, '#e8c25a')
    else c.rect(15, 18, 3, 4, '#b8433a'); c.ellipse(16, 17, 1.4, 1.4, P.skin) end
  end
end

local spr = Sprite(S, S, ColorMode.RGB)
spr.layers[1].name = "Vehicles"
for _ = 2, #frames do spr:newEmptyFrame() end
for f, draw in ipairs(frames) do
  local image = Image(S, S, ColorMode.RGB)
  draw(D.canvas(image, 0, 0))
  D.outline(image, P.ink)
  spr:newCel(spr.layers[1], spr.frames[f], image, Point(0, 0))
  spr.frames[f].duration = 0.1
end
spr:saveAs(out)
print("Wrote " .. out .. " (" .. #frames .. " frames)")
