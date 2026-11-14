-- Souvenir icons, one per place, 16×16 each in a horizontal strip:
-- derby, nottingham, leeds, cardiff, reading, london, oxford, cotswolds.
-- Writes art/souvenirs.aseprite and public/village/souvenirs.png (see src/village/souvenirs.ts).
local D = dofile('scripts/art/draw.lua')
local N = 9
local image = Image(16 * N, 16, ColorMode.RGB)
image:clear(app.pixelColor.rgba(0, 0, 0, 0))
local function icon(i) return D.canvas(image, i * 16, 0) end
local ink = '#263b32'

-- Derby: a round enamel badge with a curly-horned ram.
local c = icon(0)
c.ellipse(8, 8, 7.5, 7.5, '#9c7a32'); c.ellipse(8, 8, 6.5, 6.5, '#d9b45a'); c.ellipse(8, 8, 5.5, 5.5, '#f3ead2')
-- Ram's head in profile: woolly crown, dark muzzle, curled horn.
c.ellipse(9, 8.5, 4, 3.5, '#ece4d0'); c.ellipse(5, 10, 2.4, 1.8, '#b9a58e'); c.px(4, 10, ink)
c.px(6, 8, ink); c.rect(8, 11, 4, 2, '#ddd2bc')
c.ellipse(10, 7, 2.8, 2.8, '#8a5a3c'); c.ellipse(10, 7, 1.5, 1.5, '#c79a6a'); c.px(10, 7, '#8a5a3c'); c.px(9, 9, '#8a5a3c')

-- Nottingham: an archer's arrow, flying up and to the right.
c = icon(1)
for k = 0, 10 do c.px(3 + k, 12 - k, '#8a6646'); c.px(3 + k, 13 - k, '#6a4c34', 120) end
c.rect(10, 1, 5, 1, '#a9b1b0'); c.rect(12, 2, 3, 1, '#a9b1b0'); c.rect(13, 3, 2, 1, '#a9b1b0'); c.rect(14, 4, 1, 2, '#a9b1b0'); c.rect(11, 1, 3, 1, '#e3e8e4')
c.rect(1, 12, 2, 2, '#c3352b'); c.px(2, 11, '#c3352b'); c.px(3, 14, '#f3ead2'); c.px(4, 13, '#f3ead2'); c.px(1, 14, '#f3ead2')

-- Leeds: a graduation cap with a gold tassel.
c = icon(2)
for k = 0, 4 do c.rect(8 - 2 * k, 3 + k, 1 + 4 * k, 1, '#2f3a3e') end
for k = 0, 3 do c.rect(2 + 2 * k, 8 + k, 13 - 4 * k, 1, '#2f3a3e') end
c.rect(7, 2, 2, 1, '#46555a'); c.rect(5, 9, 6, 4, '#3b484c'); c.rect(5, 12, 6, 1, '#2a3335')
c.px(8, 6, '#e2b84f'); for x = 9, 12 do c.px(x, 6 + (x - 9) // 2, '#e2b84f') end
c.rect(12, 8, 1, 4, '#e2b84f'); c.rect(11, 12, 3, 2, '#e2b84f')

-- Cardiff: a carved Welsh love spoon with a heart in the handle.
c = icon(3)
c.ellipse(8, 12.5, 3, 3, '#b48a5e'); c.ellipse(8, 12, 2, 2, '#d1a978')
c.rect(7, 5, 2, 5, '#b48a5e'); c.rect(7, 5, 1, 5, '#d1a978')
c.ellipse(6, 2.5, 2.2, 2.2, '#b48a5e'); c.ellipse(10, 2.5, 2.2, 2.2, '#b48a5e')
for k = 0, 2 do c.rect(4 + k, 4 + k, 8 - 2 * k, 1, '#b48a5e') end
c.px(6, 2, '#c3352b'); c.px(9, 2, '#c3352b'); c.rect(6, 3, 4, 1, '#c3352b'); c.rect(7, 4, 2, 1, '#c3352b')

-- Reading: a Reading–London return ticket.
c = icon(4)
c.rect(1, 4, 14, 9, '#efe3c3'); c.rect(1, 4, 14, 2, '#d4733f'); c.rect(1, 12, 14, 1, '#c9b892')
c.rect(3, 7, 4, 1, ink); c.rect(9, 7, 4, 1, ink); c.px(8, 7, '#d4733f')
c.rect(3, 9, 6, 1, '#8c8a7a'); c.rect(3, 10, 3, 1, '#8c8a7a')
c.rect(12, 9, 2, 2, '#7a6e5a')

-- London: a little red double-decker bus.
c = icon(5)
c.rect(1, 3, 14, 10, '#c3352b'); c.rect(2, 2, 12, 1, '#c3352b'); c.rect(1, 8, 14, 1, '#f3ead2')
for x = 2, 12, 3 do c.rect(x, 4, 2, 3, '#a7c6bf'); c.rect(x, 9, 2, 2, '#a7c6bf') end
c.rect(13, 9, 2, 3, '#e8d79b')
c.rect(3, 13, 3, 2, '#2d3431'); c.rect(10, 13, 3, 2, '#2d3431')

-- Oxford: a chrome bicycle bell.
c = icon(6)
c.ellipse(8, 9, 6, 4.5, '#8e9a9c'); c.ellipse(8, 8.5, 5, 3.5, '#c7d0d0'); c.ellipse(6.5, 7.5, 1.5, 1, '#f4f7f5')
c.rect(7, 3, 2, 3, '#6f7b7d'); c.rect(9, 3, 4, 1, '#6f7b7d'); c.rect(12, 2, 2, 2, '#2f6b55')
c.rect(3, 13, 10, 1, '#5d6767')

-- Cotswolds: a brass house key.
c = icon(7)
c.ellipse(5, 6, 4, 4, '#a9823a'); c.ellipse(5, 6, 3, 3, '#e2bd62'); c.ellipse(5, 6, 1.3, 1.3, '#00000000')
c.rect(4, 5, 2, 2, '#00000000')
c.rect(8, 5, 7, 2, '#d0a94c'); c.rect(8, 5, 7, 1, '#ead08a')
c.rect(12, 7, 1, 2, '#d0a94c'); c.rect(14, 7, 1, 3, '#d0a94c')

-- Punch the keyhole through: the ellipse helper blends, so clear explicitly.
local clear = app.pixelColor.rgba(0, 0, 0, 0)
for _, p in ipairs({{116, 5}, {117, 5}, {116, 6}, {117, 6}}) do image:drawPixel(p[1], p[2], clear) end

-- Peak District: a little walking boot, remembered days in the hills.
c = icon(8)
c.rect(3,2,6,8,'#9b7651'); c.rect(3,2,6,2,'#d7b684'); c.rect(2,9,12,4,'#9b7651')
c.rect(1,12,14,2,'#45574f'); c.rect(10,8,3,2,'#ba9667')
for y=5,9,2 do c.rect(6,y,4,1,'#e4d7af') end

local spr = Sprite(16 * N, 16, ColorMode.RGB)
spr:newCel(spr.layers[1], 1, image, Point(0, 0))
spr:saveAs('art/souvenirs.aseprite')
image:saveAs('public/village/souvenirs.png')
