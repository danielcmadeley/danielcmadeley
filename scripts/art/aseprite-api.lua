-- The slice of Aseprite's Lua scripting API that the art generators use, in plain Lua 5.4.
--
-- The generators were written for Aseprite. LibreSprite scripts in JavaScript instead, so this file
-- lets the same Lua run under `lua5.4` with no editor at all: Image, Sprite, Point, app.pixelColor,
-- app.params, app.fs and json. Images save as PNG; sprites save as .aseprite files (raw cels, one
-- layer, frames, durations and tags) that LibreSprite opens, edits and exports.
--
--   lua5.4 scripts/art/aseprite-api.lua scripts/art/engineer.lua force=1
--
-- Reading PNGs (Image{ fromFile = ... }) goes through scripts/art/png-raw.mjs, which uses sharp.

---------------------------------------------------------------- Colours (Aseprite's packing: ABGR)
local pixelColor = {}
function pixelColor.rgba(r, g, b, a)
  return (r & 255) | ((g & 255) << 8) | ((b & 255) << 16) | (((a or 255) & 255) << 24)
end
function pixelColor.rgbaR(c) return c & 255 end
function pixelColor.rgbaG(c) return (c >> 8) & 255 end
function pixelColor.rgbaB(c) return (c >> 16) & 255 end
function pixelColor.rgbaA(c) return (c >> 24) & 255 end

ColorMode = { RGB = "rgb" }
BlendMode = { NORMAL = "normal", SRC = "src" }
function Point(x, y) return { x = x, y = y } end
function Rectangle(x, y, w, h) return { x = x, y = y, width = w, height = h } end

---------------------------------------------------------------- PNG in (via sharp) and out (stored deflate)
local here = debug.getinfo(1, "S").source:match("^@(.*/)") or "./"

local function readPng(path)
  local pipe = assert(io.popen(string.format('node %q %q', here .. "png-raw.mjs", path), "r"))
  local header = pipe:read("l")
  local w, h = header:match("^(%d+) (%d+)$")
  assert(w, "png-raw.mjs could not read " .. path)
  local bytes = pipe:read("a")
  pipe:close()
  return tonumber(w), tonumber(h), bytes
end

local crcTable = {}
for i = 0, 255 do
  local c = i
  for _ = 1, 8 do c = (c & 1 ~= 0) and (0xEDB88320 ~ (c >> 1)) or (c >> 1) end
  crcTable[i] = c
end
local function crc32(s)
  local c = 0xFFFFFFFF
  for i = 1, #s do c = crcTable[(c ~ s:byte(i)) & 255] ~ (c >> 8) end
  return c ~ 0xFFFFFFFF
end
local function adler32(s)
  local a, b = 1, 0
  for i = 1, #s do a = (a + s:byte(i)) % 65521; b = (b + a) % 65521 end
  return (b << 16) | a
end
local function chunk(kind, data)
  return string.pack(">I4", #data) .. kind .. data .. string.pack(">I4", crc32(kind .. data))
end
local function writePng(path, w, h, rows)
  local raw = table.concat(rows)
  local blocks, i = { "\x78\x01" }, 1
  repeat
    local part = raw:sub(i, i + 65534)
    i = i + #part
    blocks[#blocks + 1] = string.pack("<BI2I2", i > #raw and 1 or 0, #part, (~#part) & 0xFFFF) .. part
  until i > #raw
  blocks[#blocks + 1] = string.pack(">I4", adler32(raw))
  local file = assert(io.open(path, "wb"))
  file:write("\137PNG\r\n\26\n",
    chunk("IHDR", string.pack(">I4I4BBBBB", w, h, 8, 6, 0, 0, 0)),
    chunk("IDAT", table.concat(blocks)), chunk("IEND", ""))
  file:close()
end

---------------------------------------------------------------- Image
local ImageMethods = {}
ImageMethods.__index = ImageMethods

function Image(a, b)
  local img = setmetatable({ pixels = {} }, ImageMethods)
  if type(a) == "table" then
    -- Image{ fromFile = "x.png" }
    local w, h, bytes = readPng(a.fromFile)
    img.width, img.height = w, h
    for i = 0, w * h - 1 do
      local r, g, bl, al = bytes:byte(i * 4 + 1, i * 4 + 4)
      img.pixels[i] = pixelColor.rgba(r, g, bl, al)
    end
  else
    img.width, img.height = a, b
    for i = 0, a * b - 1 do img.pixels[i] = 0 end
  end
  return img
end

function ImageMethods:clear(color)
  for i = 0, self.width * self.height - 1 do self.pixels[i] = color or 0 end
end
function ImageMethods:getPixel(x, y)
  x, y = math.floor(x), math.floor(y) -- Aseprite truncates fractional coordinates
  if x < 0 or y < 0 or x >= self.width or y >= self.height then return 0 end
  return self.pixels[y * self.width + x]
end
function ImageMethods:drawPixel(x, y, color)
  x, y = math.floor(x), math.floor(y)
  if x < 0 or y < 0 or x >= self.width or y >= self.height then return end
  self.pixels[y * self.width + x] = color
end
local function over(dst, src, opacity)
  local sa = pixelColor.rgbaA(src) * opacity // 255
  if sa == 0 then return dst end
  local da = pixelColor.rgbaA(dst)
  if sa == 255 or da == 0 then
    return pixelColor.rgba(pixelColor.rgbaR(src), pixelColor.rgbaG(src), pixelColor.rgbaB(src), sa)
  end
  local outA = sa + da * (255 - sa) // 255
  local function mix(s, d) return (s * sa + d * da * (255 - sa) // 255) // outA end
  return pixelColor.rgba(mix(pixelColor.rgbaR(src), pixelColor.rgbaR(dst)),
    mix(pixelColor.rgbaG(src), pixelColor.rgbaG(dst)), mix(pixelColor.rgbaB(src), pixelColor.rgbaB(dst)), outA)
end
--- Composites `src` at `at` (default: normal blending, as Aseprite's drawImage does for RGB images).
function ImageMethods:drawImage(src, at, opacity, blend)
  at = at or Point(0, 0)
  opacity = opacity or 255
  local ox, oy = math.floor(at.x), math.floor(at.y)
  for sy = 0, src.height - 1 do
    local y = oy + sy
    if y >= 0 and y < self.height then
      for sx = 0, src.width - 1 do
        local x = ox + sx
        if x >= 0 and x < self.width then
          local i = y * self.width + x
          local s = src.pixels[sy * src.width + sx]
          self.pixels[i] = blend == BlendMode.SRC and s or over(self.pixels[i], s, opacity)
        end
      end
    end
  end
end
function ImageMethods:rgbaBytes()
  local out = {}
  for y = 0, self.height - 1 do
    local row = {}
    for x = 0, self.width - 1 do
      local c = self.pixels[y * self.width + x]
      row[x + 1] = string.pack("BBBB", c & 255, (c >> 8) & 255, (c >> 16) & 255, (c >> 24) & 255)
    end
    out[y + 1] = table.concat(row)
  end
  return out
end
function ImageMethods:saveAs(path)
  local rows = self:rgbaBytes()
  for i, row in ipairs(rows) do rows[i] = "\0" .. row end
  writePng(path, self.width, self.height, rows)
end

---------------------------------------------------------------- Sprite, saved as .aseprite
local SpriteMethods = {}
SpriteMethods.__index = SpriteMethods

function Sprite(w, h)
  local spr = setmetatable({ width = w, height = h, layers = { { name = "Layer 1" } }, frames = {}, tags = {}, celMap = {} }, SpriteMethods)
  spr.frames[1] = { frameNumber = 1, duration = 0.1 }
  -- `spr.cels[1].image = image` replaces the first cel, as in Aseprite.
  spr.cels = setmetatable({}, {
    __index = function(_, i)
      if i ~= 1 then return nil end
      return setmetatable({}, { __newindex = function(_, key, value) if key == "image" then spr.celMap[1] = { image = value, x = 0, y = 0 } end end })
    end,
  })
  return spr
end
function SpriteMethods:newEmptyFrame()
  local frame = { frameNumber = #self.frames + 1, duration = 0.1 }
  self.frames[#self.frames + 1] = frame
  return frame
end
function SpriteMethods:newCel(_, frame, image, at)
  local n = type(frame) == "table" and frame.frameNumber or frame
  self.celMap[n] = { image = image, x = at and at.x or 0, y = at and at.y or 0 }
end
function SpriteMethods:newTag(from, to)
  local tag = { from = from, to = to, name = "Tag" }
  self.tags[#self.tags + 1] = tag
  return tag
end

local function str(s) return string.pack("<I2", #s) .. s end
local function asepriteChunk(kind, data) return string.pack("<I4I2", #data + 6, kind) .. data end

function SpriteMethods:saveAs(path)
  local frames = {}
  for n, frame in ipairs(self.frames) do
    local chunks = {}
    if n == 1 then
      chunks[#chunks + 1] = asepriteChunk(0x2004, string.pack("<I2I2I2I2I2I2B", 3, 0, 0, 0, 0, 0, 255) .. "\0\0\0" .. str(self.layers[1].name))
      if #self.tags > 0 then
        local tags = { string.pack("<I2", #self.tags), string.rep("\0", 8) }
        for _, tag in ipairs(self.tags) do
          tags[#tags + 1] = string.pack("<I2I2B", tag.from - 1, tag.to - 1, 0) .. string.rep("\0", 8) .. "\0\0\0\0" .. str(tag.name)
        end
        chunks[#chunks + 1] = asepriteChunk(0x2018, table.concat(tags))
      end
    end
    local cel = self.celMap[n]
    if cel then
      chunks[#chunks + 1] = asepriteChunk(0x2005, string.pack("<I2i2i2BI2", 0, cel.x, cel.y, 255, 0) .. string.rep("\0", 7)
        .. string.pack("<I2I2", cel.image.width, cel.image.height) .. table.concat(cel.image:rgbaBytes()))
    end
    local body = table.concat(chunks)
    frames[n] = string.pack("<I4I2I2I2", #body + 16, 0xF1FA, math.min(#chunks, 0xFFFF), math.floor(frame.duration * 1000 + 0.5))
      .. "\0\0" .. string.pack("<I4", #chunks) .. body
  end
  local body = table.concat(frames)
  local grid = self.gridBounds or Rectangle(0, 0, 16, 16)
  local header = string.pack("<I4I2I2I2I2I2I4I2I4I4B", 128 + #body, 0xA5E0, #self.frames, self.width, self.height, 32, 1, 100, 0, 0, 0)
    .. "\0\0\0" .. string.pack("<I2BBi2i2I2I2", 0, 1, 1, grid.x, grid.y, grid.width, grid.height)
  header = header .. string.rep("\0", 128 - #header)
  local file = assert(io.open(path, "wb"))
  file:write(header, body)
  file:close()
end

---------------------------------------------------------------- json.decode (enough for Tiled maps)
json = {}
function json.decode(text)
  local i = 1
  local function ws() i = text:find("[^%s]", i) or #text + 1 end
  local value
  local function string_()
    local out, j = {}, i + 1
    while true do
      local c = text:sub(j, j)
      if c == '"' then i = j + 1; return table.concat(out) end
      if c == "\\" then
        local e = text:sub(j + 1, j + 1)
        if e == "u" then out[#out + 1] = utf8.char(tonumber(text:sub(j + 2, j + 5), 16)); j = j + 6
        else out[#out + 1] = ({ n = "\n", t = "\t", r = "\r", b = "\b", f = "\f" })[e] or e; j = j + 2 end
      else out[#out + 1] = c; j = j + 1 end
    end
  end
  function value()
    ws()
    local c = text:sub(i, i)
    if c == "{" then
      local obj = {}; i = i + 1; ws()
      if text:sub(i, i) == "}" then i = i + 1; return obj end
      while true do
        ws(); local key = string_(); ws(); i = i + 1
        obj[key] = value(); ws()
        local sep = text:sub(i, i); i = i + 1
        if sep == "}" then return obj end
      end
    elseif c == "[" then
      local arr = {}; i = i + 1; ws()
      if text:sub(i, i) == "]" then i = i + 1; return arr end
      while true do
        arr[#arr + 1] = value(); ws()
        local sep = text:sub(i, i); i = i + 1
        if sep == "]" then return arr end
      end
    elseif c == '"' then return string_()
    elseif text:sub(i, i + 3) == "true" then i = i + 4; return true
    elseif text:sub(i, i + 4) == "false" then i = i + 5; return false
    elseif text:sub(i, i + 3) == "null" then i = i + 4; return nil
    else
      local num = text:match("^-?%d+%.?%d*[eE]?[-+]?%d*", i)
      i = i + #num
      return tonumber(num)
    end
  end
  return value()
end

---------------------------------------------------------------- app, then run the script
app = { pixelColor = pixelColor, params = {}, fs = {} }
function app.fs.isFile(path)
  local file = io.open(path, "rb")
  if file then file:close() return true end
  return false
end

local script = assert(arg[1], "usage: lua5.4 scripts/art/aseprite-api.lua <script.lua> [key=value ...]")
for k = 2, #arg do
  local key, value = arg[k]:match("^([^=]+)=(.*)$")
  if key then app.params[key] = value end
end
dofile(script)
