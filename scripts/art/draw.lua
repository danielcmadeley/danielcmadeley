-- Small drawing helpers shared by the Aseprite generator scripts.
local D = {}

local cache = {}
function D.color(hex, alpha)
  local key = hex .. (alpha or 255)
  if not cache[key] then
    local r, g, b = hex:match("#(%x%x)(%x%x)(%x%x)")
    cache[key] = app.pixelColor.rgba(tonumber(r, 16), tonumber(g, 16), tonumber(b, 16), alpha or 255)
  end
  return cache[key]
end

-- Deterministic 0..1 noise so regenerated art is identical.
function D.hash(x, y, seed)
  local n = (x * 374761393 + y * 668265263 + (seed or 0) * 982451653) & 0xffffffff
  n = ((n ~ (n >> 13)) * 1274126177) & 0xffffffff
  return ((n ~ (n >> 16)) & 0xffff) / 65536
end

-- A canvas draws into an image at an origin offset, clipped to the image.
function D.canvas(image, ox, oy)
  local c = { image = image, ox = ox or 0, oy = oy or 0 }
  function c.px(x, y, hex, alpha)
    local ax, ay = c.ox + x, c.oy + y
    if ax >= 0 and ay >= 0 and ax < image.width and ay < image.height then
      local pc = app.pixelColor
      local under = image:getPixel(ax, ay)
      if alpha and alpha > 0 and alpha < 255 and pc.rgbaA(under) > 0 then
        -- Blend translucent detail onto existing paint instead of punching a hole.
        local src, t = D.color(hex), alpha / 255
        local mix = function(a, b) return math.floor(a + (b - a) * t + 0.5) end
        image:drawPixel(ax, ay, pc.rgba(mix(pc.rgbaR(under), pc.rgbaR(src)),
          mix(pc.rgbaG(under), pc.rgbaG(src)), mix(pc.rgbaB(under), pc.rgbaB(src)), pc.rgbaA(under)))
      else
        image:drawPixel(ax, ay, D.color(hex, alpha))
      end
    end
  end
  function c.rect(x, y, w, h, hex, alpha)
    for yy = y, y + h - 1 do
      for xx = x, x + w - 1 do c.px(xx, yy, hex, alpha) end
    end
  end
  function c.ellipse(cx, cy, rx, ry, hex, alpha)
    for yy = math.floor(cy - ry), math.ceil(cy + ry) do
      for xx = math.floor(cx - rx), math.ceil(cx + rx) do
        local dx, dy = (xx + 0.5 - cx) / rx, (yy + 0.5 - cy) / ry
        if dx * dx + dy * dy <= 1 then c.px(xx, yy, hex, alpha) end
      end
    end
  end
  -- Copy a pixel verbatim from elsewhere in the image (e.g. a reference tile).
  function c.copy(x, y, sx, sy)
    image:drawPixel(c.ox + x, c.oy + y, image:getPixel(sx, sy))
  end
  function c.at(x, y) return D.canvas(image, c.ox + x, c.oy + y) end
  return c
end

-- A 1px ink outline around everything solid in the image, as the Field Book draws in ink.
-- Translucent paint (ground shadows, glows) counts as empty, so the outline sits over it.
function D.outline(image, hex)
  local pc = app.pixelColor
  local ink = D.color(hex)
  local solid = function(x, y)
    return x >= 0 and y >= 0 and x < image.width and y < image.height and pc.rgbaA(image:getPixel(x, y)) >= 200
  end
  local marks = {}
  for y = 0, image.height - 1 do
    for x = 0, image.width - 1 do
      if not solid(x, y) and (solid(x - 1, y) or solid(x + 1, y) or solid(x, y - 1) or solid(x, y + 1)) then
        marks[#marks + 1] = { x, y }
      end
    end
  end
  for _, m in ipairs(marks) do image:drawPixel(m[1], m[2], ink) end
end

return D
