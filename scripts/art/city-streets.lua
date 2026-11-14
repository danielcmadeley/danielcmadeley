-- Street-scale city art: narrow terraced houses, street furniture and garden fills.
-- Called from city-tiles.lua after the large buildings. Atlas rows 56–71.
return function(image, D)
  local function at(col, row) return D.canvas(image, col * 16, row * 16) end
  local glass, glint = '#3e5959', '#a7c6bf'

  -- Narrow houses, 4×6 tiles. Rows 56–61 and 62–67, four per row.
  local houses = {
    -- wall, pale, shade, roof, door, kind
    {'#b5735c','#d9a184','#7c4f40','#5e6b73','#3f5f7a','brick'},   -- red-brick two-up two-down
    {'#9c5a48','#c98b6c','#6d4136','#596870','#46664f','bay'},     -- Victorian bay terrace
    {'#e3b2a8','#f5dcd3','#b9877e','#5f6f78','#2f5a6b','painted'}, -- pink painted terrace
    {'#e6cf8e','#f6e9bf','#bba166','#5d6c72','#8e3e3a','painted'}, -- yellow painted terrace
    {'#ece6d6','#ffffff','#bfb7a3','#59636a','#2c3438','stucco'},  -- white stucco townhouse
    {'#c9b07a','#e3d0a1','#957f55','#55616a','#2c3438','brick'},   -- yellow London stock brick
    {'#d8c08a','#efdcae','#a99363','#7c7a6a','#5b6e5a','stone'},   -- honey limestone
    {'#a8674f','#d49a77','#734638','#56666c','#3f5c58','shop'},    -- corner shop
  }
  local function brick(c, x, y, w, h, wall, pale, shade, seed)
    c.rect(x, y, w, h, wall)
    for yy = y, y + h - 1 do for xx = x, x + w - 1 do
      if (yy - y) % 5 == 4 or (xx + ((yy - y) // 5 % 2) * 5) % 10 == 0 then c.px(xx, yy, shade, 90)
      elseif D.hash(xx, yy, seed) < .1 then c.px(xx, yy, pale, 70) end
    end end
  end
  local function win(c, x, y, w, h, pale, shade)
    c.rect(x - 1, y - 1, w + 2, h + 2, pale); c.rect(x, y, w, h, glass)
    c.rect(x + 1, y + 1, w - 2, 2, glint); c.rect(x + w // 2, y, 1, h, pale)
    c.rect(x, y + h // 2, w, 1, pale); c.rect(x - 2, y + h + 1, w + 4, 2, shade)
  end
  local function roofTo(c, top, roof, pale, shade, w)
    for yy = 0, top - 8 do
      local inset = math.floor((top - 8 - yy) * .45)
      c.rect(1 + inset, 8 + yy, w - 2 - inset * 2, 1, yy % 5 == 0 and shade or roof)
      if yy % 5 == 2 then c.rect(2 + inset, 8 + yy, w - 4 - inset * 2, 1, pale, 55) end
    end
  end
  for i, h in ipairs(houses) do
    local wall, pale, shade, roof, door, kind = table.unpack(h)
    local c = at(((i - 1) % 4) * 4, 56 + ((i - 1) // 4) * 6)
    local top = 31
    c.ellipse(32, 93, 31, 3, '#718365', 100)
    if kind == 'painted' or kind == 'stucco' then
      c.rect(3, top, 58, 91 - top, wall)
      for yy = top + 3, 89, 9 do c.rect(3, yy, 58, 1, shade, 45) end
    elseif kind == 'stone' then
      c.rect(3, top, 58, 91 - top, wall)
      for yy = top + 5, 89, 6 do
        c.rect(3, yy, 58, 1, shade, 60)
        for xx = 3 + (yy // 6 % 2) * 7, 58, 14 do c.rect(xx, yy - 5, 1, 5, shade, 50) end
      end
    else
      brick(c, 3, top, 58, 91 - top, wall, pale, shade, i)
    end
    c.rect(57, top, 4, 91 - top, shade)
    roofTo(c, top, roof, pale, shade, 64)
    if kind == 'stone' then
      -- A small gabled dormer, as in Oxford's stone terraces.
      for yy = 0, 12 do c.rect(26 + yy // 2 - 6, 14 + yy, 12 - (yy // 2 - 6) * 2 + 0, 1, wall) end
      c.rect(20, 26, 24, 6, wall); win(c, 27, 20, 10, 9, pale, shade)
    else
      c.rect(44, 3, 7, 14, wall); c.rect(43, 2, 9, 3, shade); c.rect(45, 0, 2, 2, '#8e6a5a'); c.rect(48, 0, 2, 2, '#8e6a5a')
    end
    c.rect(3, top, 58, 2, shade, 120)
    -- Upper floor.
    win(c, 11, 40, 11, 13, pale, shade); win(c, 39, 40, 11, 13, pale, shade)
    -- Ground floor.
    if kind == 'shop' then
      c.rect(3, 60, 58, 6, '#3f5c58'); for x = 7, 56, 7 do c.rect(x, 62, 4, 1, pale) end
      for x = 3, 60, 6 do c.rect(x, 66, 3, 4, '#c35f4c'); c.rect(x + 3, 66, 3, 4, '#f0e7d4') end
      win(c, 6, 72, 26, 15, pale, shade)
      c.rect(10, 80, 4, 4, '#d58f63'); c.rect(16, 81, 4, 3, '#a6b86d'); c.rect(23, 80, 4, 4, '#e2c26b')
      c.rect(38, 70, 15, 21, door); c.rect(40, 72, 11, 8, glint, 160)
    else
      c.rect(7, 66, 14, 25, pale); c.rect(9, 68, 10, 23, door)
      c.rect(9, 68, 10, 3, glint, 150); c.rect(16, 80, 1, 1, '#e8d79b')
      if kind == 'bay' then
        c.rect(29, 61, 29, 30, pale); c.rect(31, 58, 25, 4, roof); c.rect(30, 57, 27, 1, shade)
        win(c, 32, 65, 6, 16, pale, shade); win(c, 40, 65, 7, 16, pale, shade); win(c, 49, 65, 6, 16, pale, shade)
      else
        win(c, 32, 66, 18, 15, pale, shade)
      end
      if kind == 'stucco' then
        -- Portico, then black railings across the area in front.
        c.rect(5, 63, 18, 3, pale); c.rect(5, 66, 2, 25, pale); c.rect(21, 66, 2, 25, pale)
        c.rect(25, 85, 34, 1, '#2c3438')
        for x = 25, 58, 3 do c.rect(x, 85, 1, 7, '#2c3438'); c.px(x, 84, '#2c3438') end
      end
    end
    c.rect(5, 90, 18, 2, shade)
    c.rect(2, 91, 60, 3, pale)
  end

  -- Vehicles and street furniture, rows 68–69.
  local function car(col, body, roofc)
    local c = at(col, 68)
    c.ellipse(16, 14, 15, 2, '#5d6b5c', 90)
    c.rect(2, 6, 28, 7, body); c.rect(1, 8, 30, 4, body)
    c.rect(8, 2, 15, 5, roofc); c.rect(9, 3, 6, 3, glint); c.rect(16, 3, 6, 3, glint)
    c.rect(2, 7, 28, 1, '#ffffff', 60); c.rect(29, 8, 2, 2, '#f3e3a1'); c.rect(1, 8, 1, 2, '#c55c4b')
    c.rect(5, 12, 5, 4, '#2d3431'); c.rect(21, 12, 5, 4, '#2d3431')
    c.rect(6, 13, 3, 2, '#7e8780'); c.rect(22, 13, 3, 2, '#7e8780')
  end
  car(0, '#b44f45', '#933f38')
  car(2, '#4d7392', '#3d5d77')
  car(4, '#2e3334', '#232727'); local cab = at(4, 68); cab.rect(13, 1, 5, 1, '#f1c95c')

  local box = at(6, 68)                     -- red telephone box
  box.ellipse(8, 30, 7, 2, '#5d6b5c', 90)
  box.rect(3, 3, 10, 27, '#b8392f'); box.rect(2, 2, 12, 3, '#9a2f27'); box.rect(4, 1, 8, 1, '#9a2f27')
  box.rect(4, 6, 8, 2, '#1f2a2a'); box.rect(5, 6, 6, 1, '#f3ead2')
  for y = 10, 24, 5 do box.rect(5, y, 6, 4, glint, 200) end
  box.rect(12, 3, 1, 27, '#7f2620')

  local tube = at(7, 68)                    -- underground roundel
  tube.ellipse(8, 30, 5, 2, '#5d6b5c', 90)
  tube.rect(7, 12, 2, 18, '#384446')
  tube.ellipse(8, 7, 6, 6, '#c3352b'); tube.ellipse(8, 7, 3, 3, '#f3ead2')
  tube.rect(1, 6, 14, 3, '#24418c')

  local stop = at(8, 68)                    -- bus shelter
  stop.ellipse(8, 30, 8, 2, '#5d6b5c', 90)
  stop.rect(1, 9, 14, 2, '#4f6d6a'); stop.rect(2, 11, 12, 15, glint, 140)
  stop.rect(1, 11, 1, 19, '#4f6d6a'); stop.rect(14, 11, 1, 19, '#4f6d6a')
  stop.rect(3, 22, 10, 2, '#7a6656'); stop.rect(12, 1, 2, 8, '#4f6d6a'); stop.ellipse(13, 2, 3, 3, '#c94c40')

  local statue = at(9, 68)                  -- civic statue on a plinth
  statue.ellipse(8, 30, 8, 2, '#5d6b5c', 90)
  statue.rect(2, 20, 12, 10, '#c9c2ad'); statue.rect(1, 19, 14, 2, '#e3dcc5'); statue.rect(1, 29, 14, 1, '#a39d89')
  statue.rect(6, 6, 4, 13, '#6f8a7f'); statue.ellipse(8, 4, 2, 2, '#6f8a7f')
  statue.rect(4, 8, 2, 6, '#6f8a7f'); statue.rect(10, 6, 2, 3, '#6f8a7f'); statue.rect(11, 3, 1, 4, '#6f8a7f')

  local tram = at(10, 68)                   -- Nottingham-style tram, 4×2
  tram.ellipse(32, 29, 31, 2, '#5d6b5c', 90)
  tram.rect(1, 6, 62, 21, '#ece7da'); tram.rect(1, 20, 62, 6, '#2f6b55'); tram.rect(0, 9, 2, 14, '#2f6b55'); tram.rect(62, 9, 2, 14, '#2f6b55')
  for x = 5, 55, 10 do tram.rect(x, 9, 7, 8, glint) end
  tram.rect(1, 4, 62, 2, '#9aa39b'); tram.rect(30, 0, 2, 4, '#3c4444'); tram.rect(24, 0, 14, 1, '#3c4444')
  tram.rect(4, 26, 8, 3, '#2d3431'); tram.rect(52, 26, 8, 3, '#2d3431')

  local punt = at(14, 68)                   -- Oxford punt, sits on water
  punt.rect(1, 6, 30, 7, '#8a6646'); punt.rect(2, 7, 28, 5, '#b48a5e'); punt.rect(3, 9, 26, 1, '#8a6646')
  punt.rect(8, 8, 5, 2, '#d9cdb0'); punt.rect(20, 8, 4, 2, '#7d8fa3'); punt.rect(24, 1, 1, 11, '#5b4734')

  local bollards = at(14, 69)
  for x = 3, 11, 8 do bollards.rect(x, 7, 3, 8, '#3a4544'); bollards.rect(x, 9, 3, 1, '#d7d1bd') end
  local bikes = at(15, 69)
  bikes.rect(1, 12, 14, 1, '#56635f')
  for x = 4, 12, 8 do bikes.ellipse(x, 10, 3, 3, '#3a4544'); bikes.ellipse(x, 10, 2, 2, '#c2d6a6', 0) end
  bikes.rect(2, 6, 12, 1, '#2f6b55'); bikes.rect(5, 6, 1, 4, '#2f6b55'); bikes.rect(11, 6, 1, 4, '#2f6b55')

  -- Ground and garden tiles, row 70. Grass shows through transparent edges.
  local cob = at(0, 70)
  cob.rect(0, 0, 16, 16, '#a69f8c')
  for y = 0, 15, 4 do for x = (y // 4 % 2) * 2, 15, 4 do cob.rect(x, y, 3, 3, '#bdb5a0'); cob.px(x, y, '#d2cab4') end end
  local flags = at(1, 70)
  flags.rect(0, 0, 16, 16, '#bdb6a2'); flags.rect(0, 7, 16, 1, '#9f9884'); flags.rect(7, 0, 1, 7, '#9f9884'); flags.rect(11, 8, 1, 8, '#9f9884')
  local veg = at(2, 70)
  veg.rect(0, 1, 16, 14, '#6e5440'); veg.rect(0, 0, 16, 1, '#8a6c4c'); veg.rect(0, 15, 16, 1, '#8a6c4c')
  for y = 3, 13, 5 do for x = 2, 14, 4 do veg.rect(x, y, 2, 2, '#7da05a'); veg.px(x, y - 1, '#9cc06c') end end
  local hedge = at(3, 70)
  hedge.rect(0, 2, 16, 12, '#557447'); hedge.rect(0, 2, 16, 3, '#6d8f58')
  for x = 1, 15, 3 do hedge.px(x, 6 + x % 4, '#47633d'); hedge.px(x + 1, 3, '#88aa6c') end
  hedge.rect(0, 13, 16, 2, '#405a38')
  local rail = at(4, 70)
  rail.rect(0, 5, 16, 1, '#2c3438'); rail.rect(0, 13, 16, 1, '#2c3438')
  for x = 1, 15, 3 do rail.rect(x, 4, 1, 10, '#2c3438'); rail.px(x, 3, '#2c3438') end
  local low = at(5, 70)
  low.rect(0, 6, 16, 9, '#a9654f'); low.rect(0, 5, 16, 2, '#cfc3a8')
  for y = 9, 13, 4 do low.rect(0, y, 16, 1, '#7c4a3c') end; low.rect(7, 7, 1, 2, '#7c4a3c'); low.rect(3, 10, 1, 3, '#7c4a3c'); low.rect(11, 10, 1, 3, '#7c4a3c')
  local bed = at(6, 70)
  bed.rect(0, 5, 16, 10, '#7b5c45'); bed.rect(0, 4, 16, 1, '#b9ad94')
  for x = 1, 14, 3 do bed.rect(x, 3 + x % 2, 2, 5, '#6e9b57'); bed.px(x, 2 + x % 2, ({'#e07a6a','#f0cf6a','#c993d6','#f5f0e6'})[x % 4 + 1]) end
  local gate = at(7, 70)                    -- canal lock gate (drawn over water)
  gate.rect(0, 5, 16, 6, '#5c4a39'); gate.rect(0, 6, 16, 1, '#7d6650'); gate.rect(1, 2, 2, 12, '#3f342a'); gate.rect(13, 2, 2, 12, '#3f342a')
  gate.rect(3, 3, 10, 1, '#ece2c8')
  local line = at(8, 70)                    -- back-yard washing line
  line.rect(1, 2, 1, 13, '#7a6656'); line.rect(14, 2, 1, 13, '#7a6656'); line.rect(1, 3, 14, 1, '#d6d0bf')
  line.rect(3, 4, 3, 4, '#dfe7ec'); line.rect(7, 4, 2, 5, '#c26557'); line.rect(10, 4, 3, 3, '#7fa3c4')
  local bins = at(9, 70)
  bins.rect(1, 5, 6, 10, '#3f4d48'); bins.rect(0, 4, 8, 2, '#56665f'); bins.rect(9, 5, 6, 10, '#4c6c87'); bins.rect(8, 4, 8, 2, '#5f83a1')
  local pit = at(10, 70)
  pit.rect(0, 0, 16, 16, '#b4ad99'); pit.rect(3, 3, 10, 10, '#6b6555'); for x = 4, 12, 2 do pit.rect(x, 4, 1, 8, '#8c8574') end
  local lawn = at(11, 70)
  lawn.rect(0, 0, 16, 16, '#9dbb7d'); lawn.rect(0, 0, 8, 16, '#a8c486')
  local zebra = at(12, 70)
  zebra.rect(0, 0, 16, 16, '#7c8580'); zebra.rect(0, 2, 16, 4, '#ece6d4'); zebra.rect(0, 10, 16, 4, '#ece6d4')
  local planter = at(13, 70)
  planter.rect(1, 7, 14, 8, '#7a6a58'); planter.rect(1, 7, 14, 1, '#a39279')
  planter.ellipse(5, 6, 4, 4, '#6e9b57'); planter.ellipse(11, 5, 4, 4, '#80aa63'); planter.px(4, 4, '#f0cf6a'); planter.px(11, 3, '#e07a6a')
  local cycles = at(14, 70)
  for x = 3, 13, 5 do cycles.ellipse(x, 11, 2, 3, '#3a4544'); cycles.rect(x, 4, 1, 6, '#c2b38b') end
  cycles.rect(1, 13, 14, 1, '#56635f')
  local crates = at(15, 70)
  crates.rect(1, 7, 7, 8, '#a5814f'); crates.rect(8, 9, 7, 6, '#8f6c42'); crates.rect(3, 3, 7, 5, '#b8935e')
  crates.rect(4, 4, 5, 2, '#e07a6a'); crates.rect(9, 10, 5, 2, '#9cc06c')

  -- Sheds and greenhouses for back gardens and allotments, 2×2, row 71.
  local shed = at(0, 71)
  shed.ellipse(16, 30, 14, 2, '#5d6b5c', 90)
  shed.rect(3, 10, 26, 19, '#7d6550'); for x = 5, 28, 4 do shed.rect(x, 10, 1, 19, '#6a5443') end
  for yy = 0, 8 do shed.rect(1 + yy // 3, 2 + yy, 30 - (yy // 3) * 2, 1, yy % 3 == 0 and '#4f5653' or '#5f6863') end
  shed.rect(12, 16, 8, 13, '#5a4637'); shed.rect(22, 14, 5, 5, glint)
  local glasshouse = at(2, 71)
  glasshouse.ellipse(16, 30, 14, 2, '#5d6b5c', 90)
  glasshouse.rect(2, 10, 28, 19, '#cfe1d8'); glasshouse.rect(2, 3, 28, 7, '#e4efe9')
  for x = 2, 30, 7 do glasshouse.rect(x, 3, 1, 26, '#ecf0e6') end
  glasshouse.rect(2, 10, 28, 1, '#ecf0e6'); glasshouse.rect(4, 20, 24, 8, '#7da05a', 140)
end
