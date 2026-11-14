-- Renders public/village/poster.png from the Tiled map, tileset and engineer sprite,
-- so the static poster always matches the playable village. Run via `npm run art:export`.
local root = app.params.root or "public/village"
local mapPath = app.params.map or (root .. "/village.tmj")
local outPath = app.params.out or (root .. "/poster.png")
local file = io.open(mapPath, "r")
local map = json.decode(file:read("a"))
file:close()

local T = map.tilewidth
local tileset = map.tilesets[1]
local sheet = Image{ fromFile = root .. "/tiles.png" }
local sheets = {}
for _, set in ipairs(map.tilesets) do
  sheets[set.firstgid] = Image{ fromFile = root .. "/" .. set.image:gsub("^%.%./", "") }
end
local engineer = Image{ fromFile = root .. "/engineer.png" }
local robots = Image{ fromFile = root .. "/robots.png" }
local villagers = Image{ fromFile = root .. "/villagers.png" }
-- First frame of each character in villagers.png (see scripts/art/villagers.lua).
local villagerFrame = { gardener = 0, librarian = 12, postie = 24, kid = 36, architect = 48, mechanic = 60, vendor = 72, cat = 86, duck = 88 }
local poster = Image(map.width * T, map.height * T, ColorMode.RGB)
poster:clear(app.pixelColor.rgba(232, 237, 223, 255))

local tiles = {}
local function tileImage(id)
  if not tiles[id] then
    local img = Image(T, T, ColorMode.RGB)
    local set = tileset
    for _, candidate in ipairs(map.tilesets) do if id >= candidate.firstgid - 1 then set = candidate end end
    local localId = id - set.firstgid + 1
    img:drawImage(sheets[set.firstgid], Point(-(localId % set.columns) * T, -(localId // set.columns) * T))
    tiles[id] = img
  end
  return tiles[id]
end
local function drawLayer(name)
  for _, layer in ipairs(map.layers) do
    if layer.name == name then
      for i, gid in ipairs(layer.data) do
        if gid > 0 then
          local x, y = (i - 1) % map.width, (i - 1) // map.width
          poster:drawImage(tileImage(gid - tileset.firstgid), Point(x * T, y * T), 255, BlendMode.NORMAL)
        end
      end
    end
  end
end

local function sprite(sheet, w, h, frame, x, y)
  local img = Image(w, h, ColorMode.RGB)
  img:drawImage(sheet, Point(-frame * w, 0))
  poster:drawImage(img, Point(math.floor(x), math.floor(y)), 255, BlendMode.NORMAL)
end
local objects = {}
for _, layer in ipairs(map.layers) do
  for _, object in ipairs(layer.objects or {}) do objects[#objects + 1] = object end
end
local function actorsOf(kinds, draw)
  for _, object in ipairs(objects) do
    for _, p in ipairs(object.properties or {}) do
      if p.name == "actor" and kinds[p.value] then draw(p.value, object) end
    end
  end
end

drawLayer("Ground")
drawLayer("Detail")
for _, object in ipairs(objects) do
  for _, p in ipairs(object.properties or {}) do
    if p.name == "landmark" then
      local landmark = Image{ fromFile = root .. "/landmarks/" .. p.value .. ".png" }
      poster:drawImage(landmark, Point(object.x, object.y))
    end
  end
end
-- Ground robots and the engineer stand on the map; drones and the crane hook fly above it.
actorsOf({ rover = 0, welder = 4 }, function(kind, o)
  sprite(robots, 32, 32, kind == "rover" and 0 or 4, o.x - 16, o.y - 32)
end)
for _, object in ipairs(objects) do
  if object.name == "spawn" then sprite(engineer, 16, 24, 0, object.x - 8, object.y - 24) end
  for _, p in ipairs(object.properties or {}) do
    if p.name == "npc" and p.value == "sheep" then
      local sheep = Image(32, 16, ColorMode.RGB)
      sheep:drawImage(sheet, Point(-16, -76*16))
      poster:drawImage(sheep, Point(object.x-16, object.y-16))
    end
    if p.name == "npc" and villagerFrame[p.value] then
      sprite(villagers, 16, 24, villagerFrame[p.value], object.x - 8, object.y - 24)
    end
  end
end
drawLayer("Above")
actorsOf({ drone = 6, cargo = 8, crane = 10 }, function(kind, o)
  if kind == "crane" then
    local hookY = o.y + 60
    for y = o.y, hookY do poster:drawPixel(math.floor(o.x), y, app.pixelColor.rgba(69, 87, 79, 255)) end
    sprite(robots, 32, 32, 10, o.x - 16, hookY)
  else
    sprite(robots, 32, 32, kind == "drone" and 6 or 8, o.x - 16, o.y - 16)
  end
end)
poster:saveAs(outPath)
print("Wrote " .. outPath)
