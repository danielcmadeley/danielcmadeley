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

local function shadow(c, cx, cy, rx)
  c.ellipse(cx, cy, rx, 1.6, P.ink, 60)
end
-- A road vehicle in three views. `long` is the side length, `tall` the side height.
local function roadVehicle(body, dark, roof, opts)
  opts = opts or {}
  local long, tall = opts.long or 22, opts.tall or 11
  local side = function(c)
    local x0, base = math.floor((S - long) / 2), 27
    shadow(c, 16, base + 1, long / 2 + 1)
    c.rect(x0, base - tall + 4, long, tall - 4, body)
    c.rect(x0, base - 3, long, 2, dark)
    if opts.box then
      c.rect(x0 + 6, base - tall - 2, long - 6, tall - 2, opts.box)
      c.rect(x0 + 6, base - tall - 2, long - 6, 1, '#ffffff', 120)
      c.rect(x0, base - tall + 1, 7, 4, glass); c.rect(x0 + 1, base - tall + 1, 2, 1, glint)
    elseif opts.deck then
      c.rect(x0, base - tall - 4, long, 8, body)
      for x = x0 + 2, x0 + long - 4, 5 do c.rect(x, base - tall - 2, 4, 3, glass); c.rect(x, base - tall + 4, 4, 3, glass) end
      c.rect(x0, base - tall - 4, long, 1, roof)
    elseif opts.coach then
      c.rect(x0, base - tall, long, 4, body)
      c.rect(x0 + 2, base - tall + 1, long - 4, 3, glass); c.rect(x0, base - 6, long, 1, opts.stripe)
    else
      local cab = math.floor(long * 0.55)
      c.rect(x0 + 4, base - tall, cab, 5, roof)
      c.rect(x0 + 5, base - tall + 1, math.floor(cab / 2) - 1, 3, glass)
      c.rect(x0 + 5 + math.floor(cab / 2), base - tall + 1, math.floor(cab / 2) - 2, 3, glass)
      c.px(x0 + 6, base - tall + 1, glint)
      if opts.sign then c.rect(x0 + 4 + math.floor(cab / 2) - 1, base - tall - 2, 3, 2, opts.sign) end
    end
    c.px(x0 + long - 1, base - 6, light); c.px(x0, base - 6, tail)
    for _, wx in ipairs({ x0 + 4, x0 + long - 5 }) do c.ellipse(wx, base - 1, 2.5, 2.5, tyre); c.px(wx, base - 1, hub) end
    if opts.stripe and not opts.coach then c.rect(x0, base - 5, long, 1, opts.stripe) end
  end
  local front = function(c, back)
    local w, x0 = opts.deck and 14 or opts.box and 14 or 12, 0
    x0 = math.floor((S - w) / 2)
    local h = opts.deck and 20 or (opts.box or opts.coach) and 16 or 12
    local top = 27 - h
    shadow(c, 16, 28, w / 2 + 1)
    c.rect(x0, top, w, h - 2, body)
    c.rect(x0 + 1, top, w - 2, 1, roof)
    if back then
      c.rect(x0 + 2, top + 2, w - 4, opts.deck and 4 or 3, glass)
      if opts.deck then c.rect(x0 + 2, top + 9, w - 4, 3, glass) end
      c.px(x0 + 1, 27 - 5, tail); c.px(x0 + w - 2, 27 - 5, tail)
      c.rect(x0 + 4, 27 - 4, w - 8, 2, '#efe8d0')
    else
      c.rect(x0 + 1, top + 2, w - 2, opts.deck and 4 or 4, glass); c.px(x0 + 2, top + 2, glint)
      if opts.deck then c.rect(x0 + 1, top + 9, w - 2, 3, glass) end
      c.px(x0 + 1, 27 - 5, light); c.px(x0 + w - 2, 27 - 5, light)
      c.rect(x0 + 3, 27 - 5, w - 6, 1, dark)
      if opts.sign then c.rect(x0 + w // 2 - 1, top - 2, 3, 2, opts.sign) end
    end
    c.rect(x0, 25, 2, 3, tyre); c.rect(x0 + w - 2, 25, 2, 3, tyre)
    c.rect(x0, 23, w, 2, dark)
  end
  frames[#frames + 1] = side
  frames[#frames + 1] = function(c) front(c, false) end
  frames[#frames + 1] = function(c) front(c, true) end
end

-- 0–2 red car, 3–5 blue car, 6–8 black cab, 9–11 white van, 12–14 red double-decker bus,
-- 15–17 lorry, 18–20 coach.
roadVehicle('#d0533f', '#8f3529', '#b9442f')
roadVehicle('#4f7fb8', '#2f527e', '#3f6a9c')
roadVehicle('#2b3134', '#151a1c', '#3a4246', { sign = '#f2c14e' })
roadVehicle('#eeeae0', '#a8a497', '#d9d4c6', { long = 22, tall = 13, stripe = '#ff7a45' })
roadVehicle('#d0453a', '#8f2e27', '#b23a31', { long = 28, tall = 12, deck = true })
roadVehicle('#5e7d73', '#3c5450', '#4c6a61', { long = 28, tall = 12, box = '#efe8d0' })
roadVehicle('#f3efe4', '#a9a597', '#dcd7c9', { long = 28, tall = 12, coach = true, stripe = '#6f93d8' })

-- 21–23 locomotive, 24–26 carriage, 27–29 tram: long and low, on rails.
local function railVehicle(body, dark, nose, isLoco)
  frames[#frames + 1] = function(c)
    shadow(c, 16, 27, 15)
    c.rect(1, 15, 30, 10, body); c.rect(1, 23, 30, 2, dark); c.rect(1, 14, 30, 1, '#efe8d0')
    if isLoco then
      c.rect(24, 15, 7, 10, nose); c.rect(25, 16, 5, 4, glass); c.px(26, 16, glint)
      for x = 4, 18, 7 do c.rect(x, 17, 4, 3, glass) end
    else
      for x = 3, 27, 5 do c.rect(x, 17, 4, 4, glass) end
      c.px(15, 22, '#efe8d0')
    end
    for _, x in ipairs({ 5, 10, 22, 27 }) do c.ellipse(x, 26, 1.8, 1.8, tyre) end
  end
  for _, back in ipairs({ false, true }) do
    frames[#frames + 1] = function(c)
      shadow(c, 16, 28, 8)
      c.rect(9, 8, 14, 18, body); c.rect(9, 24, 14, 2, dark); c.rect(10, 8, 12, 1, '#efe8d0')
      if isLoco and not back then c.rect(9, 18, 14, 6, nose) end
      c.rect(11, 10, 10, 6, glass); c.px(12, 10, glint)
      c.px(10, 22, back and tail or light); c.px(21, 22, back and tail or light)
      c.rect(9, 26, 3, 2, tyre); c.rect(20, 26, 3, 2, tyre)
    end
  end
end
railVehicle('#5b6f8f', '#34425a', '#f2c14e', true)
railVehicle('#e8e1cf', '#8f8a7c', '#e8e1cf', false)
railVehicle('#7cae79', '#4c7a54', '#efe8d0', true)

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
local function boat(hull, trim, cabin, long)
  frames[#frames + 1] = function(c)
    local x0 = math.floor((S - long) / 2)
    c.ellipse(16, 25, long / 2 + 2, 2, '#e1f2de', 110)
    c.rect(x0, 20, long, 4, hull); c.rect(x0, 20, long, 1, trim)
    if cabin then
      c.rect(x0 + 4, 15, long - 9, 5, cabin); c.rect(x0 + 4, 15, long - 9, 1, trim)
      for x = x0 + 6, x0 + long - 8, 4 do c.rect(x, 17, 2, 2, glass) end
      c.rect(x0 + long - 3, 13, 1, 3, '#3c4a46')
    else
      c.rect(x0 + 6, 8, 1, 12, '#8a6a46'); c.rect(x0 + 5, 14, 3, 6, '#6f93d8'); c.ellipse(x0 + 6, 12, 1.5, 1.5, P.skin)
    end
  end
  for _, back in ipairs({ false, true }) do
    frames[#frames + 1] = function(c)
      c.ellipse(16, 26, 6, 2, '#e1f2de', 110)
      c.rect(12, 14, 8, 11, hull); c.rect(12, 14, 8, 1, trim)
      if cabin then c.rect(13, 11, 6, 6, cabin); c.rect(14, 12, 4, 2, glass) end
    end
  end
end
boat('#2f6b4f', '#d9b24a', '#b8433a', 28)
boat('#8a6a46', '#b48c5c', nil, 22)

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
