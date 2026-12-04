-- Generates art/robots.aseprite: 32×32 construction robots, drones and the crane hook.
-- Run via `npm run art:generate` (or force regenerate with --script-param force=1).
-- Frames (tags): 1-4 rover (driving right), 5-6 welder (facing the work, spark on 6),
-- 7-8 survey drone (rotors), 9-10 cargo drone with a limestone panel, 11 crane hook + beam.
-- Ground robots stand on the bottom row; drones and the hook are centred.
local dir = debug.getinfo(1, "S").source:match("^@(.*/)") or "./"
local P = dofile(dir .. "palette.lua")
local D = dofile(dir .. "draw.lua")
local out = app.params.out or "art/robots.aseprite"
if app.fs.isFile(out) and app.params.force ~= "1" then
  error(out .. " already exists; pass --script-param force=1 to overwrite hand edits")
end

local S = 32

-- Soft elliptical ground contact under a ground robot.
local function groundShadow(c, cx, cy, rx, ry)
  c.ellipse(cx, cy, rx, ry, P.ink, 45)
end

-- Small status LED that blinks by frame.
local function led(c, x, y, on)
  c.px(x, y, on and P.neon or P.neonDark)
  if on then c.px(x, y - 1, P.neonLight, 160) end
end

-- Rounded chassis highlight / shade for a metal body.
local function chassis(c, x, y, w, h, fill, shade, light)
  c.rect(x, y, w, h, fill)
  c.rect(x, y, 1, h, shade)
  c.rect(x + w - 1, y, 1, h, shade)
  c.rect(x + 1, y, w - 2, 1, light or fill)
  c.rect(x + 1, y + h - 1, w - 2, 1, shade)
end

-- Material-carrying tracked rover facing right. step 0..3 drives tread + bob.
local function rover(c, step)
  local bob = (step % 2 == 1) and 1 or 0
  local tread = step % 4
  groundShadow(c, 16, 30.5, 11, 1.8)

  -- Tracks: dual bogies with shifting tread teeth.
  c.rect(6, 24, 20, 7, P.slate)
  c.rect(7, 25, 18, 5, P.slateMid)
  for _, axle in ipairs({ 10, 16, 22 }) do
    c.ellipse(axle, 27.5, 2.2, 2.2, P.robotDark)
    c.px(axle, 27, P.steelBlueLight)
  end
  for x = 7, 24 do
    if (x + tread) % 3 == 0 then
      c.px(x, 24, P.steelBlueLight)
      c.px(x, 30, P.hazardDark)
    end
  end
  c.rect(6, 26, 1, 3, P.hazardDark)
  c.rect(25, 26, 1, 3, P.hazardDark)

  -- Lower hull and hazard waistband.
  chassis(c, 8, 15 + bob, 16, 10, P.robot, P.robotShade, P.paper)
  c.rect(9, 16 + bob, 3, 7, P.slateMid) -- side panel
  c.rect(20, 16 + bob, 3, 7, P.slateMid)
  for x = 8, 23 do
    local stripe = ((x + step) // 2) % 2 == 0
    c.px(x, 22 + bob, stripe and P.hazard or P.hazardDark)
  end
  led(c, 14, 18 + bob, step % 2 == 0)
  led(c, 17, 18 + bob, step % 2 == 1)

  -- Articulated arm carrying a Cotswolds limestone ashlar.
  c.rect(22, 17 + bob, 3, 2, P.robotShade)
  c.rect(24, 12 + bob, 2, 7, P.steelBlue)
  c.rect(24, 12 + bob, 2, 1, P.steelBlueLight)
  c.rect(23, 10 + bob, 4, 3, P.robotDark) -- claw
  c.rect(18, 7 + bob, 12, 4, P.wall)
  c.rect(18, 7 + bob, 12, 1, P.wallWarm)
  c.rect(18, 10 + bob, 12, 1, P.plinth)
  c.rect(18, 7 + bob, 1, 4, P.wallEdge)
  c.rect(29, 7 + bob, 1, 4, P.plinth)
  c.px(20, 8 + bob, P.wallWarm)
  c.px(25, 9 + bob, P.wallShade)
  -- Tread dust kicked by motion.
  if step % 2 == 1 then
    c.px(5, 29, P.pathEdge, 120)
    c.px(4, 30, P.path, 90)
  else
    c.px(26, 30, P.pathEdge, 100)
  end

  -- Cab / head with cyan survey visor looking forward.
  chassis(c, 10, 7 + bob, 11, 8, P.robot, P.robotShade, P.paper)
  c.rect(11, 6 + bob, 9, 1, P.robot)
  c.rect(15, 8 + bob, 7, 4, P.slate)
  c.rect(16, 9 + bob, 5, 2, P.neon)
  c.px(20, 9 + bob, P.neonLight)
  c.px(16, 10 + bob, P.neonDark)
  -- Antenna with blinker.
  c.rect(12, 3 + bob, 1, 3, P.steelBlue)
  c.px(12, 2 + bob, step < 2 and P.primer or P.spark)
end

-- Repair welder facing the work (slightly toward camera), torch arm raised.
local function welder(c, spark)
  groundShadow(c, 16, 30.5, 10, 1.8)

  -- Stable base pads instead of driving tracks.
  c.rect(8, 26, 16, 5, P.slate)
  c.rect(9, 27, 14, 3, P.slateMid)
  c.ellipse(11, 28.5, 2, 2, P.robotDark)
  c.ellipse(21, 28.5, 2, 2, P.robotDark)
  c.px(11, 28, P.steelBlueLight)
  c.px(21, 28, P.steelBlueLight)

  -- Torso with back pack / gas bottle.
  chassis(c, 9, 13, 14, 13, P.robot, P.robotShade, P.paper)
  c.rect(7, 15, 3, 9, P.steelBlueDark) -- cylinder
  c.rect(7, 15, 3, 1, P.steelBlue)
  c.ellipse(8.5, 14, 1.5, 1, P.steelBlueLight)
  c.rect(11, 15, 10, 2, P.slateMid) -- chest plate
  for x = 9, 22 do
    c.px(x, 23, ((x // 2) % 2 == 0) and P.hazard or P.hazardDark)
  end
  led(c, 13, 18, not spark)
  led(c, 18, 18, spark)

  -- Welding mask head (amber glass).
  chassis(c, 11, 5, 10, 8, P.robotDark, P.slate, P.robotShade)
  c.rect(12, 4, 8, 1, P.robotShade)
  c.rect(13, 7, 6, 3, P.helmetDark)
  c.rect(14, 8, 4, 1, P.helmet)
  c.px(16, 8, P.helmetLight)
  c.rect(15, 2, 1, 2, P.steelBlue)
  c.px(15, 1, P.neon)

  -- Torch arm up to the work face.
  c.rect(22, 14, 3, 3, P.robotShade)
  c.rect(24, 7, 2, 8, P.steelBlue)
  c.rect(23, 5, 4, 3, P.slate)
  c.px(24, 4, P.neonLight)
  c.px(25, 4, P.steelBlueLight)
  if spark then
    c.ellipse(25.5, 2.5, 4, 3, P.spark, 100)
    c.ellipse(25.5, 2.5, 2, 1.5, P.neonLight, 160)
    for _, p in ipairs({
      { 25, 1 }, { 24, 0 }, { 27, 1 }, { 26, 0 }, { 23, 2 }, { 28, 3 },
      { 22, 1 }, { 29, 2 }, { 25, 3 }, { 27, 0 }, { 21, 3 }, { 30, 1 },
    }) do
      c.px(p[1], p[2], (p[1] + p[2]) % 2 == 0 and P.spark or P.hazard)
    end
    c.px(25, 2, P.paper)
  end
end

-- Quad-arm survey drone. frame 0/1 spins rotors; cargo hangs a limestone panel.
local function drone(c, frame, cargo)
  local y = cargo and 3 or 10
  local blur = frame == 0

  -- Soft under-shadow of the airframe.
  c.ellipse(16, y + (cargo and 27 or 14), cargo and 9 or 7, 1.8, P.ink, 40)

  -- Four thick arms on a + / X hybrid for a readable 32px silhouette.
  local arms = {
    { 5, y + 2, true }, { 26, y + 2, false },
    { 7, y + 8, true }, { 24, y + 8, false },
  }
  for i, a in ipairs(arms) do
    local ax, ay, port = a[1], a[2], a[3]
    -- Arm spar into the hub.
    if ax < 16 then
      c.rect(ax + 1, y + 4, 16 - ax - 1, 2, P.slateMid)
      c.rect(ax + 1, y + 4, 16 - ax - 1, 1, P.steelBlue)
    else
      c.rect(16, y + 4, ax - 16, 2, P.slateMid)
      c.rect(16, y + 4, ax - 16, 1, P.steelBlue)
    end
    -- Motor bell.
    c.ellipse(ax, ay, 2.4, 2.4, P.slate)
    c.ellipse(ax, ay, 1.4, 1.4, P.steelBlue)
    c.px(ax, ay, P.steelBlueLight)
    if blur then
      -- Motion disc: denser so rotors read at village scale.
      c.ellipse(ax, ay, 6.2, 2.2, P.robotShade, 160)
      c.ellipse(ax, ay, 5.2, 1.4, P.steelBlueLight, 120)
      c.ellipse(ax, ay, 3.5, 0.8, P.robot, 90)
    else
      c.rect(ax - 5, ay - 1, 11, 1, P.robotShade, 200)
      c.rect(ax - 1, ay - 4, 1, 9, P.robotShade, 160)
      c.px(ax - 6, ay - 1, P.robotShade, 110)
      c.px(ax + 5, ay - 1, P.robotShade, 110)
    end
    -- Nav lights: red port / cyan starboard.
    if frame == (i % 2) then
      c.px(ax, ay - 2, port and P.primer or P.neon)
      c.px(ax, ay - 3, port and P.primer or P.neonLight, 140)
    end
  end

  -- Central survey pod — chunkier than the ground robots' white so it reads in flight.
  chassis(c, 10, y + 1, 12, 8, P.robot, P.robotShade, P.paper)
  c.rect(11, y, 10, 1, P.steelBlue)
  c.rect(12, y + 2, 8, 4, P.slate)
  c.rect(13, y + 3, 6, 2, P.neon)
  c.px(frame == 0 and 13 or 17, y + 3, P.neonLight)
  c.px(frame == 0 and 14 or 18, y + 4, P.neonDark)
  -- Side sensors.
  c.px(10, y + 4, P.neonDark)
  c.px(21, y + 4, P.primer)
  -- GNSS stub.
  c.rect(15, y - 3, 1, 3, P.steelBlue)
  c.px(15, y - 4, P.neonLight)
  c.px(16, y - 3, P.steelBlueLight)

  if cargo then
    -- Twin winch lines and a honey limestone ashlar (church repair theme).
    c.rect(13, y + 9, 1, 2, P.slateMid)
    c.rect(18, y + 9, 1, 2, P.slateMid)
    for k = 0, 4 do
      c.px(13, y + 11 + k, P.slateLight)
      c.px(18, y + 11 + k, P.slateLight)
    end
    c.rect(7, y + 16, 18, 11, P.wall)
    c.rect(7, y + 16, 18, 1, P.wallWarm)
    c.rect(7, y + 26, 18, 1, P.plinth)
    c.rect(7, y + 16, 1, 11, P.wallEdge)
    c.rect(24, y + 16, 1, 11, P.plinth)
    -- Ashlar joints.
    c.rect(7, y + 21, 18, 1, P.wallEdge, 140)
    c.rect(15, y + 16, 1, 11, P.wallEdge, 120)
    c.px(9, y + 18, P.wallWarm)
    c.px(20, y + 23, P.plinth)
  else
    -- Gimbal camera looking down, with a faint range tip.
    c.rect(13, y + 9, 6, 4, P.slate)
    c.rect(14, y + 10, 4, 2, P.slateMid)
    c.rect(15, y + 11, 2, 1, P.neon)
    c.px(15, y + 13, P.neonLight)
    c.px(16, y + 13, P.neonDark)
  end
end

-- Crane hook block with a steel I-beam load.
local function hook(c)
  -- Cable stub from the jib.
  c.rect(15, 0, 2, 5, P.slateMid)
  c.px(15, 0, P.slateLight)
  c.px(16, 0, P.slateLight)

  -- Pulley / sheave block with hazard cheeks.
  c.rect(11, 5, 10, 6, P.hazard)
  c.rect(11, 5, 10, 1, P.helmetLight)
  c.rect(11, 10, 10, 1, P.helmetDark)
  c.rect(13, 6, 6, 4, P.slate)
  c.ellipse(16, 8, 2, 2, P.steelBlueLight)
  c.px(16, 8, P.slateLight)

  -- Shackle and sling.
  c.rect(15, 11, 2, 3, P.steelBlue)
  c.px(14, 14, P.steelBlue)
  c.px(17, 14, P.steelBlue)
  for k = 0, 8 do
    c.px(14 - k, 15 + k // 2, P.slateMid)
    c.px(17 + k, 15 + k // 2, P.slateMid)
  end

  -- Steel I-beam (clearer construction read than a timber plank).
  c.rect(1, 20, 30, 1, P.steelBlueDark)
  c.rect(1, 21, 30, 3, P.steelBlue)
  c.rect(1, 21, 30, 1, P.steelBlueLight)
  c.rect(1, 24, 30, 1, P.steelBlueDark)
  -- Web cutouts suggest an I-section.
  for x = 4, 27, 5 do
    c.px(x, 22, P.steelBlueDark)
    c.px(x + 1, 22, P.steelBlueDark)
  end
end

local frames = {
  function(c) rover(c, 0) end, function(c) rover(c, 1) end,
  function(c) rover(c, 2) end, function(c) rover(c, 3) end,
  function(c) welder(c, false) end, function(c) welder(c, true) end,
  function(c) drone(c, 0, false) end, function(c) drone(c, 1, false) end,
  function(c) drone(c, 0, true) end, function(c) drone(c, 1, true) end,
  hook,
}
local spr = Sprite(S, S, ColorMode.RGB)
spr.layers[1].name = "Robots"
for _ = 2, #frames do spr:newEmptyFrame() end
for f, draw in ipairs(frames) do
  local image = Image(S, S, ColorMode.RGB)
  draw(D.canvas(image, 0, 0))
  D.outline(image, P.ink)
  spr:newCel(spr.layers[1], spr.frames[f], image, Point(0, 0))
  spr.frames[f].duration = f >= 7 and f <= 10 and 0.05 or 0.12
end
for _, t in ipairs({
  { "rover", 1, 4 }, { "welder", 5, 6 }, { "drone", 7, 8 },
  { "cargo", 9, 10 }, { "hook", 11, 11 },
}) do
  local tag = spr:newTag(t[2], t[3]); tag.name = t[1]
end
spr:saveAs(out)
print("Wrote " .. out)
