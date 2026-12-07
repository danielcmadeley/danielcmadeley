-- Front-facing town buildings for the city districts: terraced houses, shops, pubs, townhouses,
-- villas, offices, mills and civic halls, drawn whole at 16px a tile in the Cotswolds' manner
-- (pitched roof seen from the street, chimneys on the party walls, sash windows, panelled doors).
-- Called from city-tiles.lua with the atlas image and the first free row. Packs every stamp onto
-- shelves 16 tiles wide and writes scripts/art/osm/houses.json, which the map generators read to
-- place them (see `houses` in scripts/art/osm/tiles.mjs). Returns the number of rows used.
return function(image, D, firstRow)
  local T = 16
  local ink = '#26323a'
  local glass, glassDeep, glint = '#3e5959', '#2f4747', '#a7c6bf'

  ---------------------------------------------------------------- materials
  local walls = {
    redbrick = { '#b5634a', '#cf8466', '#8c4636', 'brick', '#e4cdb2' },
    bluebrick = { '#9a5544', '#b8735c', '#6f3a2f', 'brick', '#e4cdb2' },
    yellowbrick = { '#c9ad7f', '#e0c79a', '#9e855d', 'brick', '#f1e7cf' },
    stone = { '#d8c08a', '#efdcae', '#a99363', 'ashlar', '#f3e7c6' },
    darkstone = { '#a89a80', '#c4b89c', '#7d725f', 'ashlar', '#e6dcc4' },
    cream = { '#ece2c8', '#fbf4e0', '#c5b89a', 'render', '#ffffff' },
    pink = { '#e3b3a6', '#f2cdc2', '#b98a7e', 'render', '#fbf3ea' },
    blue = { '#a9c4cf', '#c9dde3', '#7f9da9', 'render', '#f7f7ef' },
    mint = { '#b7d3bb', '#d3e6d2', '#8aab90', 'render', '#f7f7ef' },
    lemon = { '#e8d28c', '#f4e4ad', '#bba762', 'render', '#fbf6e6' },
    stucco = { '#efe9dc', '#fffaf0', '#c9c0ac', 'render', '#ffffff' },
    concrete = { '#bdbab0', '#d6d3c9', '#8f8c83', 'panel', '#e8e5da' },
  }
  local roofs = {
    slate = { '#5f6b73', '#7f8c92', '#47535b', '#36414a' },
    clay = { '#b4644c', '#d08767', '#8b4a39', '#6e3a2d' },
    stoneslate = { '#89877a', '#a5a18b', '#6c6e63', '#55574e' },
    lead = { '#7d8a8c', '#9fadad', '#5f6b6d', '#4a5557' },
  }
  local doors = { '#2f4f6f', '#7a2f2f', '#2f5a3f', '#1f2a2a', '#b9893a', '#5b3f6b', '#3d6f73' }

  ---------------------------------------------------------------- packing
  local manifest = {}
  local shelfRow, shelfCol, shelfH = firstRow, 0, 0
  local function place(w, h)
    if shelfCol + w > 16 then shelfRow = shelfRow + shelfH; shelfCol = 0; shelfH = 0 end
    local col, row = shelfCol, shelfRow
    shelfCol = shelfCol + w
    if h > shelfH then shelfH = h end
    return col, row
  end

  ---------------------------------------------------------------- drawing helpers
  local function surface(c, x, y, w, h, m, seed)
    local fill, light, dark, kind = m[1], m[2], m[3], m[4]
    c.rect(x, y, w, h, fill)
    for yy = y, y + h - 1 do for xx = x, x + w - 1 do
      local ly, lx = yy - y, xx - x
      if kind == 'brick' then
        if ly % 4 == 3 then c.px(xx, yy, dark, 90)
        elseif (lx + (ly // 4 % 2) * 4) % 8 == 0 then c.px(xx, yy, dark, 70)
        elseif D.hash(lx // 4, ly // 4, seed) < 0.18 then c.px(xx, yy, light, 70)
        elseif D.hash(lx // 4, ly // 4, seed + 7) < 0.12 then c.px(xx, yy, dark, 40) end
      elseif kind == 'ashlar' then
        if ly % 6 == 5 then c.px(xx, yy, dark, 80)
        elseif (lx + (ly // 6 % 2) * 6) % 12 == 0 then c.px(xx, yy, dark, 60)
        elseif ly % 6 == 0 then c.px(xx, yy, light, 90)
        elseif D.hash(lx // 3, ly // 6, seed) < 0.1 then c.px(xx, yy, light, 60) end
      elseif kind == 'panel' then
        if ly % 10 == 9 or lx % 12 == 11 then c.px(xx, yy, dark, 70)
        elseif D.hash(lx, ly, seed) < 0.05 then c.px(xx, yy, light, 80) end
      else -- render
        if D.hash(lx, ly, seed) < 0.06 then c.px(xx, yy, light, 90)
        elseif D.hash(lx, ly, seed + 3) < 0.04 then c.px(xx, yy, dark, 50) end
      end
    end end
  end
  -- A pitched roof seen from the street: ridge along the top, courses down to the eaves.
  local function pitched(c, x, y, w, h, r, opts)
    opts = opts or {}
    local fill, light, dark, deep = r[1], r[2], r[3], r[4]
    for yy = 0, h - 1 do
      local t = yy / math.max(1, h - 1)
      local inset = opts.hip and math.max(0, math.floor((h - 1 - yy) * 0.9)) or 0
      for xx = x + inset, x + w - 1 - inset do
        local px = fill
        local course = opts.tile and 3 or 4
        if yy % course == course - 1 then px = dark
        elseif ((xx - x) + (yy // course % 2) * 3) % 6 == 0 then px = dark
        elseif D.hash((xx - x) // 3, yy // course, w + h) < 0.14 then px = light end
        if t > 0.75 and px == fill and (xx + yy) % 3 == 0 then px = dark end
        c.px(xx, y + yy, px)
      end
      if inset > 0 then c.px(x + inset, y + yy, deep); c.px(x + w - 1 - inset, y + yy, deep) end
    end
    -- Ridge tiles and the eaves' shadow.
    local top = opts.hip and math.max(0, h - 1) or 0
    c.rect(x + (opts.hip and math.floor((h - 1) * 0.9) or 0), y, w - (opts.hip and math.floor((h - 1) * 0.9) * 2 or 0), 2, light)
    c.rect(x + (opts.hip and math.floor((h - 1) * 0.9) or 0), y + 2, w - (opts.hip and math.floor((h - 1) * 0.9) * 2 or 0), 1, deep)
    c.rect(x - 1, y + h, w + 2, 2, deep)
    c.rect(x - 1, y + h + 2, w + 2, 1, '#2c3438', 120)
    if not opts.hip then c.rect(x, y, 1, h, deep); c.rect(x + w - 1, y, 1, h, deep) end
    local _ = top
  end
  local function chimney(c, x, y, h, m)
    c.rect(x, y, 6, h, m[1]); c.rect(x + 4, y, 2, h, m[3])
    for yy = y + 3, y + h - 1, 4 do c.rect(x, yy, 6, 1, m[3], 120) end
    c.rect(x - 1, y, 8, 2, m[2]); c.rect(x - 1, y + 2, 8, 1, m[3])
    c.rect(x, y - 3, 2, 3, '#a86a50'); c.rect(x + 4, y - 3, 2, 3, '#a86a50')
    c.px(x, y - 3, '#c9876a'); c.px(x + 4, y - 3, '#c9876a')
  end
  local function sash(c, x, y, w, h, frame, opts)
    opts = opts or {}
    if opts.arch then c.ellipse(x + w / 2, y + 1, w / 2 + 1, 3, frame) end
    c.rect(x - 1, y - 1, w + 2, h + 2, frame)
    c.rect(x, y, w, h, glass)
    c.rect(x, y + h // 2, w, h - h // 2, glassDeep)
    c.rect(x, y, w, 1, glint); c.px(x, y + 1, glint)
    c.rect(x + w // 2, y, 1, h, frame); c.rect(x, y + h // 2, w, 1, frame)
    if opts.curtain then c.rect(x, y, 1, h, opts.curtain); c.rect(x + w - 1, y, 1, h, opts.curtain) end
    -- Lintel and sill.
    c.rect(x - 2, y - 2, w + 4, 1, opts.lintel or frame)
    c.rect(x - 2, y + h + 1, w + 4, 2, opts.sill or frame); c.rect(x - 2, y + h + 2, w + 4, 1, '#2c3438', 70)
    if opts.box then
      c.rect(x - 1, y + h + 3, w + 2, 2, '#7c5a40')
      for xx = x, x + w - 1 do if xx % 2 == 0 then c.px(xx, y + h + 2, ({ '#d86a5a', '#f0d27a', '#e7a8c4' })[(xx // 2) % 3 + 1]) end end
    end
  end
  local function door(c, x, y, h, colour, frame, opts)
    opts = opts or {}
    local w = opts.w or 8
    c.rect(x - 2, y - (opts.fan and 4 or 2), w + 4, h + (opts.fan and 4 or 2), frame)
    if opts.fan then c.rect(x, y - 3, w, 2, glass); c.px(x + w // 2, y - 3, frame) end
    c.rect(x, y, w, h, colour)
    c.rect(x + 1, y + 1, w // 2 - 1, h // 2 - 2, '#ffffff', 40)
    c.rect(x + w // 2 + 1, y + 1, w // 2 - 2, h // 2 - 2, '#ffffff', 40)
    c.rect(x + 1, y + h // 2, w - 2, h // 2 - 2, '#000000', 40)
    c.px(x + w - 2, y + h // 2, '#e8d79b')
    c.rect(x - 3, y + h, w + 6, 2, '#bdb6a2'); c.rect(x - 3, y + h, w + 6, 1, '#e6e0cc')
    if opts.number then c.rect(x + w // 2 - 1, y + 2, 2, 2, '#e8d79b') end
  end
  local function plinth(c, x, y, w, m)
    c.rect(x, y, w, 3, m[3]); c.rect(x, y, w, 1, m[2], 120)
  end
  -- Ink outline round the drawn silhouette, inside the stamp's own box.
  local function outline(col, row, w, h)
    local x0, y0, pw, ph = col * T, row * T, w * T, h * T
    local pc = app.pixelColor
    local solid = function(x, y)
      return x >= x0 and y >= y0 and x < x0 + pw and y < y0 + ph and pc.rgbaA(image:getPixel(x, y)) >= 200
    end
    local marks = {}
    for y = y0, y0 + ph - 1 do for x = x0, x0 + pw - 1 do
      if not solid(x, y) and (solid(x - 1, y) or solid(x + 1, y) or solid(x, y - 1) or solid(x, y + 1)) then marks[#marks + 1] = { x, y } end
    end end
    for _, m in ipairs(marks) do image:drawPixel(m[1], m[2], D.color(ink)) end
  end
  local function stamp(id, kind, style, w, h, draw)
    local col, row = place(w, h)
    for y = row * T, (row + h) * T - 1 do for x = col * T, (col + w) * T - 1 do image:drawPixel(x, y, 0) end end
    local c = D.canvas(image, col * T, row * T)
    local info = { lights = {}, smoke = {} }
    draw(c, w * T, h * T, info)
    outline(col, row, w, h)
    manifest[#manifest + 1] = { id = id, kind = kind, style = style, col = col, row = row, w = w, h = h, lights = info.lights, smoke = info.smoke }
  end

  ---------------------------------------------------------------- terraced houses, 3×4
  -- The roof runs the full width so a row of them reads as one terrace; each has its own chimney
  -- stack on the left party wall and a thin party line, so every house still reads as a house.
  local function house(id, style, wallKey, roofKey, doorColour, doorRight, bay)
    stamp(id, 'house', style, 3, 4, function(c, w, h, info)
      local m, r = walls[wallKey], roofs[roofKey]
      local eave = 26
      surface(c, 0, eave, w, h - eave, m, #id)
      pitched(c, 0, 7, w, eave - 7, r, { tile = roofKey == 'clay' })
      chimney(c, 1, 2, 8, walls[wallKey:find('brick') and wallKey or 'redbrick'])
      c.rect(0, eave + 2, 1, h - eave - 2, m[3])
      -- Upstairs: two sashes. Downstairs: the door and either a bay or a sash.
      local frame = m[5]
      local dx = doorRight and 32 or 8
      local wx = doorRight and 6 or 26
      sash(c, 6, 32, 10, 11, frame, { curtain = '#e8dcc0' })
      sash(c, 30, 32, 10, 11, frame, { box = bay ~= true and true or nil })
      if bay then
        c.rect(wx - 3, 46, 18, 16, frame); c.rect(wx - 2, 44, 16, 2, r[1]); c.rect(wx - 3, 43, 18, 1, r[3])
        sash(c, wx, 49, 12, 9, frame)
      else
        sash(c, wx, 48, 12, 10, frame, { box = true })
      end
      door(c, dx, 46, 15, doorColour, frame, { fan = true, number = true })
      plinth(c, 0, h - 3, w, m)
      c.rect(dx - 3, h - 3, 14, 3, '#cfc8b4')
      info.lights[#info.lights + 1] = { 11, 38 }; info.lights[#info.lights + 1] = { wx + 6, 53 }
      info.smoke[#info.smoke + 1] = { 4, 0 }
    end)
  end
  local houseStyles = {
    { 'redbrick', 'redbrick', 'slate' }, { 'redbrick-clay', 'redbrick', 'clay' }, { 'bluebrick', 'bluebrick', 'slate' },
    { 'yellowbrick', 'yellowbrick', 'slate' }, { 'stone', 'stone', 'stoneslate' }, { 'darkstone', 'darkstone', 'slate' },
    { 'cream', 'cream', 'slate' }, { 'pink', 'pink', 'slate' }, { 'blue', 'blue', 'slate' }, { 'mint', 'mint', 'slate' },
    { 'lemon', 'lemon', 'slate' }, { 'stucco', 'stucco', 'slate' },
  }
  for i, s in ipairs(houseStyles) do
    for v = 0, 1 do
      house('house-' .. s[1] .. '-' .. v, s[1], s[2], s[3], doors[(i + v * 3) % #doors + 1], v == 1, (i + v) % 3 == 0)
    end
  end

  ---------------------------------------------------------------- narrow terraced houses, 2×4
  -- Two-up two-down: one window over the door and one over the front-room window. Fills the
  -- two-tile gaps a row of wider buildings leaves at a street corner.
  local function narrow(id, style, wallKey, roofKey, doorColour, doorRight)
    stamp(id, 'narrow', style, 2, 4, function(c, w, h, info)
      local m, r = walls[wallKey], roofs[roofKey]
      local eave = 26
      surface(c, 0, eave, w, h - eave, m, #id + 3)
      pitched(c, 0, 7, w, eave - 7, r, { tile = roofKey == 'clay' })
      chimney(c, 1, 2, 8, walls[wallKey:find('brick') and wallKey or 'redbrick'])
      c.rect(0, eave + 2, 1, h - eave - 2, m[3])
      local frame = m[5]
      local dx, wx = doorRight and 19 or 5, doorRight and 4 or 17
      sash(c, 5, 32, 8, 11, frame, { curtain = '#e8dcc0' }); sash(c, 19, 32, 8, 11, frame)
      sash(c, wx, 49, 10, 9, frame, { box = true })
      door(c, dx, 46, 15, doorColour, frame, { fan = true, w = 8 })
      plinth(c, 0, h - 3, w, m)
      info.lights[#info.lights + 1] = { wx + 5, 53 }
      info.smoke[#info.smoke + 1] = { 4, 0 }
    end)
  end
  for i, s in ipairs(houseStyles) do narrow('narrow-' .. s[1], s[1], s[2], s[3], doors[(i + 4) % #doors + 1], i % 2 == 0) end

  ---------------------------------------------------------------- shops, 3×4
  local function shop(id, style, wallKey, roofKey, awning, fascia)
    stamp(id, 'shop', style, 3, 4, function(c, w, h, info)
      local m, r = walls[wallKey], roofs[roofKey]
      local eave = 24
      surface(c, 0, eave, w, h - eave, m, #id)
      pitched(c, 0, 7, w, eave - 7, r)
      chimney(c, 1, 2, 8, walls.redbrick)
      sash(c, 6, 29, 10, 10, m[5]); sash(c, 30, 29, 10, 10, m[5])
      -- Fascia, striped awning, a big window and a glazed door.
      c.rect(0, 42, w, 6, fascia); c.rect(0, 42, w, 1, '#ffffff', 60)
      for x = 6, w - 7, 4 do c.rect(x, 44, 2, 2, '#efe6cc') end
      for x = 0, w - 1 do
        local band = (x // 4) % 2 == 0
        c.rect(x, 48, 1, 4, band and awning or '#f3ecd8')
        if x % 4 == 1 then c.px(x, 52, band and awning or '#f3ecd8') end
      end
      c.rect(0, 52, w, 1, '#2c3438', 80)
      c.rect(2, 53, 28, 9, glass); c.rect(2, 53, 28, 1, glint); c.rect(15, 53, 1, 9, fascia)
      for x = 4, 27, 5 do c.rect(x, 58, 3, 3, ({ '#e7c36a', '#d86a5a', '#a7c6bf', '#f0e6cc', '#86a96a' })[(x // 5) % 5 + 1]) end
      c.rect(33, 52, 11, 11, fascia); c.rect(35, 54, 7, 9, glass); c.rect(35, 54, 7, 1, glint)
      plinth(c, 0, h - 2, w, m)
      info.lights[#info.lights + 1] = { 16, 57 }; info.lights[#info.lights + 1] = { 38, 57 }
      info.smoke[#info.smoke + 1] = { 4, 0 }
    end)
  end
  shop('shop-red', 'brick', 'redbrick', 'slate', '#c35f4c', '#2f4a3f')
  shop('shop-green', 'brick', 'yellowbrick', 'slate', '#4f7a5a', '#3a2f2a')
  shop('shop-blue', 'render', 'cream', 'slate', '#3f6a8a', '#2f4f6f')
  shop('shop-plum', 'render', 'stucco', 'slate', '#7a4a6a', '#3a2f2a')
  shop('shop-mustard', 'stone', 'stone', 'stoneslate', '#c9993a', '#2f4a3f')
  shop('shop-teal', 'render', 'pink', 'slate', '#3d7f7a', '#5b3f6b')

  ---------------------------------------------------------------- the pub, 4×4
  local function pub(id, style, wallKey, paint, sign)
    stamp(id, 'pub', style, 4, 4, function(c, w, h, info)
      local m, r = walls[wallKey], roofs.slate
      local eave = 24
      surface(c, 0, eave, w, h - eave, m, #id)
      pitched(c, 0, 7, w, eave - 7, r)
      chimney(c, 2, 2, 8, walls.redbrick); chimney(c, w - 9, 2, 8, walls.redbrick)
      for _, x in ipairs({ 6, 26, 46 }) do sash(c, x, 29, 10, 10, m[5]) end
      -- Painted ground floor with the name board, etched windows and a lantern.
      c.rect(0, 42, w, h - 44, paint)
      c.rect(0, 42, w, 5, '#2c2420'); for x = 8, w - 9, 3 do c.rect(x, 44, 2, 1, '#e8c25a') end
      for _, x in ipairs({ 4, 40 }) do
        c.rect(x, 50, 18, 10, glass); c.rect(x, 50, 18, 1, glint); c.rect(x, 55, 18, 1, '#d6b46a', 150)
        c.rect(x + 8, 50, 1, 10, paint)
      end
      door(c, 27, 48, 14, '#2c2420', paint, { w = 9 })
      c.rect(w - 4, 30, 2, 2, '#2c2420'); c.rect(w - 4, 32, 1, 3, '#2c2420')
      c.rect(w - 8, 35, 8, 9, sign); c.rect(w - 7, 36, 6, 7, '#e8c25a'); c.rect(w - 6, 38, 4, 3, sign)
      c.rect(23, 46, 2, 2, '#e8c25a')
      plinth(c, 0, h - 2, w, m)
      info.lights[#info.lights + 1] = { 13, 55 }; info.lights[#info.lights + 1] = { 49, 55 }; info.lights[#info.lights + 1] = { 24, 47 }
      info.smoke[#info.smoke + 1] = { 5, 0 }
    end)
  end
  pub('pub-green', 'brick', 'redbrick', '#2f5a3f', '#7a2f2f')
  pub('pub-oxblood', 'render', 'cream', '#6e2f2f', '#2f4f6f')

  ---------------------------------------------------------------- townhouses, 3×5
  -- Three storeys behind a parapet: London stucco, yellow stock brick, Oxford stone.
  local function townhouse(id, style, wallKey, base, doorColour)
    stamp(id, 'townhouse', style, 3, 5, function(c, w, h, info)
      local m = walls[wallKey]
      local top = 14
      c.rect(0, 6, w, 8, roofs.slate[1]); c.rect(0, 6, w, 1, roofs.slate[2])
      for x = 3, w - 4, 6 do c.rect(x, 4, 3, 4, '#a86a50') end
      chimney(c, 1, 2, 9, walls[wallKey:find('brick') and wallKey or 'yellowbrick'])
      surface(c, 0, top, w, h - top, m, #id)
      c.rect(0, top, w, 3, m[2]); c.rect(0, top + 3, w, 1, m[3])
      local frame = m[5]
      for _, y in ipairs({ 21, 37 }) do
        sash(c, 7, y, 8, 11, frame); sash(c, 31, y, 8, 11, frame)
      end
      -- Wrought-iron balcony on the first floor.
      c.rect(4, 48, 40, 1, '#26302c'); for x = 4, 43, 3 do c.rect(x, 49, 1, 3, '#26302c') end
      if base then surface(c, 0, 53, w, h - 53, walls[base], 5); c.rect(0, 53, w, 1, walls[base][2]) end
      for yy = 56, h - 4, 4 do c.rect(0, yy, w, 1, m[3], 90) end
      sash(c, 6, 58, 12, 11, frame)
      c.rect(27, 55, 16, 2, frame); c.rect(27, 57, 2, 16, frame); c.rect(41, 57, 2, 16, frame)
      door(c, 31, 58, 15, doorColour, frame, { fan = true, number = true })
      -- Area railings along the pavement.
      c.rect(0, h - 5, w, 1, '#26302c'); for x = 0, w - 1, 3 do c.rect(x, h - 8, 1, 4, '#26302c') end
      plinth(c, 0, h - 3, w, m)
      info.lights[#info.lights + 1] = { 11, 26 }; info.lights[#info.lights + 1] = { 35, 42 }; info.lights[#info.lights + 1] = { 12, 63 }
      info.smoke[#info.smoke + 1] = { 4, 0 }
    end)
  end
  townhouse('townhouse-stucco', 'stucco', 'stucco', nil, '#1f2a2a')
  townhouse('townhouse-yellowbrick', 'yellowbrick', 'yellowbrick', 'stucco', '#2f4f6f')
  townhouse('townhouse-stone', 'stone', 'stone', nil, '#2f5a3f')
  townhouse('townhouse-redbrick', 'redbrick', 'redbrick', 'stucco', '#7a2f2f')

  ---------------------------------------------------------------- detached villas, 4×4
  local function villa(id, style, wallKey, roofKey, doorColour)
    stamp(id, 'villa', style, 4, 4, function(c, w, h, info)
      local m, r = walls[wallKey], roofs[roofKey]
      local eave = 27
      surface(c, 3, eave, w - 6, h - eave, m, #id)
      pitched(c, 1, 5, w - 2, eave - 5, r, { hip = true, tile = roofKey == 'clay' })
      chimney(c, 12, 1, 9, walls.redbrick); chimney(c, w - 18, 1, 9, walls.redbrick)
      -- A gabled bay on the left, the porch on the right.
      for yy = 14, eave + 1 do
        local half = math.min(13, (yy - 14))
        c.rect(15 - half, yy, half * 2 + 1, 1, yy % 3 == 0 and r[3] or r[1])
      end
      c.rect(4, eave, 23, h - eave - 2, m[1]); c.rect(4, eave, 23, 2, m[3])
      sash(c, 9, 31, 13, 10, m[5]); sash(c, 8, 47, 15, 11, m[5], { box = true })
      sash(c, 40, 31, 10, 10, m[5])
      c.rect(34, 44, 22, 3, r[1]); c.rect(34, 47, 2, 14, m[5]); c.rect(54, 47, 2, 14, m[5])
      door(c, 41, 48, 14, doorColour, m[5], { fan = false })
      plinth(c, 3, h - 3, w - 6, m)
      info.lights[#info.lights + 1] = { 15, 52 }; info.lights[#info.lights + 1] = { 45, 36 }
      info.smoke[#info.smoke + 1] = { 15, 0 }
    end)
  end
  villa('villa-redbrick', 'redbrick', 'redbrick', 'clay', '#2f5a3f')
  villa('villa-cream', 'cream', 'cream', 'slate', '#2f4f6f')
  villa('villa-stone', 'stone', 'stone', 'stoneslate', '#7a2f2f')

  ---------------------------------------------------------------- offices, 4×5
  local function office(id, style, panel, pane)
    stamp(id, 'office', style, 4, 5, function(c, w, h, info)
      local m = walls[panel]
      c.rect(1, 2, w - 2, 6, m[3]); c.rect(1, 2, w - 2, 1, m[2])
      c.rect(8, 0, 14, 3, '#8f978f'); c.rect(44, 0, 8, 3, '#8f978f')
      surface(c, 1, 8, w - 2, h - 8, m, #id)
      for y = 12, h - 22, 11 do for x = 5, w - 9, 9 do
        c.rect(x, y, 7, 8, pane); c.rect(x, y, 7, 1, glint); c.rect(x, y + 4, 7, 4, glassDeep, 120)
      end end
      -- Glazed lobby and a canopy.
      c.rect(6, h - 16, w - 12, 14, pane); c.rect(6, h - 16, w - 12, 1, glint)
      for x = 6, w - 7, 8 do c.rect(x, h - 16, 1, 14, m[3]) end
      c.rect(20, h - 19, 24, 3, '#2c3438'); c.rect(26, h - 13, 12, 11, glassDeep)
      info.lights[#info.lights + 1] = { 12, 20 }; info.lights[#info.lights + 1] = { 40, 31 }; info.lights[#info.lights + 1] = { 32, 70 }
    end)
  end
  office('office-glass', 'glass', 'concrete', '#5d8a92')
  office('office-stone', 'stone', 'stone', glass)

  ---------------------------------------------------------------- mills and warehouses, 5×5
  local function mill(id, style, wallKey)
    stamp(id, 'mill', style, 5, 5, function(c, w, h, info)
      local m = walls[wallKey]
      pitched(c, 0, 4, w, 10, roofs.slate)
      surface(c, 0, 14, w, h - 14, m, #id)
      c.rect(0, 14, w, 2, m[2])
      for _, y in ipairs({ 19, 34, 49 }) do for x = 5, w - 10, 11 do
        sash(c, x, y, 7, 9, m[5], { arch = true })
      end end
      -- Loading doors with a hoist beam, and the yard gates.
      c.rect(35, 16, 10, 2, '#26302c'); c.rect(39, 18, 1, 6, '#26302c')
      c.rect(28, 62, 24, h - 64, '#4a3f35'); c.rect(28, 62, 24, 1, m[2]); c.rect(39, 62, 1, h - 64, '#2c2420')
      for x = 30, 50, 4 do c.rect(x, 64, 1, h - 67, '#5d5146') end
      c.rect(60, 4, 8, 10, m[1]); c.rect(60, 2, 8, 2, m[3])
      plinth(c, 0, h - 3, w, m)
      info.lights[#info.lights + 1] = { 8, 24 }; info.lights[#info.lights + 1] = { 52, 39 }; info.lights[#info.lights + 1] = { 19, 54 }
      info.smoke[#info.smoke + 1] = { 64, 0 }
    end)
  end
  mill('mill-redbrick', 'redbrick', 'redbrick')
  mill('mill-darkstone', 'darkstone', 'darkstone')

  ---------------------------------------------------------------- civic halls and colleges, 6×5
  local function civic(id, style, wallKey, college)
    stamp(id, college and 'college' or 'civic', style, 6, 5, function(c, w, h, info)
      local m = walls[wallKey]
      if college then
        -- Crenellated range with a gate tower and Gothic windows.
        surface(c, 0, 12, w, h - 12, m, #id)
        for x = 0, w - 1, 6 do c.rect(x, 8, 4, 4, m[1]); c.rect(x, 8, 4, 1, m[2]) end
        surface(c, 36, 0, 24, h, m, 9)
        for x = 36, 59, 6 do c.rect(x, 0, 4, 3, m[2]) end
        c.rect(36, 3, 24, 1, m[3])
        for _, x in ipairs({ 8, 20, 68, 80 }) do
          for _, y in ipairs({ 22, 46 }) do sash(c, x, y, 6, 12, m[5], { arch = true }) end
        end
        sash(c, 44, 14, 8, 14, m[5], { arch = true })
        c.ellipse(48, 56, 9, 8, m[3]); c.rect(39, 56, 18, h - 58, m[3])
        c.ellipse(48, 57, 7, 6, '#435747'); c.rect(41, 57, 14, h - 59, '#435747')
        c.rect(47, 57, 1, h - 59, '#2c3a30')
      else
        -- Portico: pediment on four columns, steps, tall windows either side.
        pitched(c, 0, 6, w, 8, roofs.lead)
        surface(c, 0, 14, w, h - 14, m, #id)
        for yy = 0, 12 do
          local half = math.floor(yy * 1.9)
          c.rect(48 - half, 12 + yy, half * 2, 1, yy == 12 and m[3] or m[2])
        end
        c.rect(22, 25, 52, 3, m[3])
        for _, x in ipairs({ 26, 38, 54, 66 }) do c.rect(x, 28, 5, 40, m[2]); c.rect(x + 4, 28, 1, 40, m[3]); c.rect(x - 1, 28, 7, 2, m[5]) end
        c.rect(32, 50, 21, 22, '#3d4a44'); c.rect(42, 50, 1, 22, '#2c3438')
        for _, x in ipairs({ 6, 80 }) do sash(c, x, 22, 9, 14, m[5]); sash(c, x, 46, 9, 14, m[5]) end
        for k = 0, 2 do c.rect(18 + k * 2, h - 6 + k * 2, 60 - k * 4, 2, k % 2 == 0 and '#d8d2bd' or '#bdb6a2') end
        c.rect(46, 2, 1, 6, '#26302c'); c.rect(47, 2, 6, 4, '#c35f4c')
      end
      plinth(c, 0, h - 3, w, m)
      info.lights[#info.lights + 1] = { 11, 29 }; info.lights[#info.lights + 1] = { 85, 53 }; info.lights[#info.lights + 1] = { 48, 60 }
    end)
  end
  civic('civic-stone', 'stone', 'stone', false)
  civic('civic-darkstone', 'darkstone', 'darkstone', false)
  civic('college-stone', 'stone', 'stone', true)

  ---------------------------------------------------------------- garden things, 1–2 tiles
  stamp('shed', 'shed', 'wood', 2, 2, function(c, w, h)
    c.rect(4, 8, 24, 20, '#8a6a4a'); for x = 4, 27, 3 do c.rect(x, 8, 1, 20, '#6f523a') end
    pitched(c, 2, 2, 28, 7, roofs.lead)
    c.rect(13, 14, 7, 14, '#5d4a36'); c.rect(6, 12, 5, 5, glass)
  end)
  stamp('greenhouse', 'shed', 'glass', 2, 2, function(c, w, h)
    c.rect(3, 6, 26, 22, '#bcd8cf'); for x = 3, 28, 5 do c.rect(x, 6, 1, 22, '#e8efe6') end
    c.rect(3, 6, 26, 1, '#ffffff'); c.rect(3, 16, 26, 1, '#e8efe6')
    for x = 5, 26, 3 do c.rect(x, 20, 2, 7, '#6f9a5a') end
  end)

  ---------------------------------------------------------------- manifest
  local out = {}
  for _, s in ipairs(manifest) do
    local function pts(list)
      local p = {}
      for _, q in ipairs(list) do p[#p + 1] = string.format('[%d,%d]', q[1], q[2]) end
      return '[' .. table.concat(p, ',') .. ']'
    end
    out[#out + 1] = string.format('{"id":"%s","kind":"%s","style":"%s","col":%d,"row":%d,"w":%d,"h":%d,"lights":%s,"smoke":%s}',
      s.id, s.kind, s.style, s.col, s.row, s.w, s.h, pts(s.lights), pts(s.smoke))
  end
  local f = assert(io.open('scripts/art/osm/houses.json', 'w'))
  f:write('[\n' .. table.concat(out, ',\n') .. '\n]\n')
  f:close()
  return shelfRow + shelfH - firstRow
end
