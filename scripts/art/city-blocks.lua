-- Building blocks that take any real footprint: roofs that join as blob autotiles, and a front wall
-- along each block's southern edge. Also kerbs, rail, runways, hedges, walls, crops and country roads.
-- Called from city-tiles.lua. Atlas rows 80–104; ids are row * 16 + col and are referenced by
-- scripts/art/osm-districts.mjs and compose-world.mjs (see `blocks` in scripts/art/osm/tiles.mjs).
return function(image, D)
  local T = 16
  local function at(col, row) return D.canvas(image, col * T, row * T) end
  local function canonical(m)
    local n, e, s, w = m & 1 ~= 0, m & 4 ~= 0, m & 16 ~= 0, m & 64 ~= 0
    if not (n and e) then m = m & ~2 end
    if not (s and e) then m = m & ~8 end
    if not (s and w) then m = m & ~32 end
    if not (n and w) then m = m & ~128 end
    return m
  end
  local order, seen = {}, {}
  for m = 0, 255 do local cm = canonical(m); if not seen[cm] then seen[cm] = true; order[#order + 1] = cm end end

  -- Inside test for a blob tile with `margin` pixels of inset where a neighbour is missing.
  local function shape(mask, margin)
    local has = function(bit) return mask & bit ~= 0 end
    return function(x, y)
      if x < 0 or y < 0 or x > T - 1 or y > T - 1 then
        -- Outside this tile: inside only if the neighbour in that direction is present.
        local dx = x < 0 and -1 or x > T - 1 and 1 or 0
        local dy = y < 0 and -1 or y > T - 1 and 1 or 0
        local bit = ({ [-1] = { [-1] = 128, [0] = 64, [1] = 32 }, [0] = { [-1] = 1, [1] = 16 }, [1] = { [-1] = 2, [0] = 4, [1] = 8 } })[dx][dy]
        return has(bit)
      end
      local l, r, t, b = x < margin, x > T - 1 - margin, y < margin, y > T - 1 - margin
      if (l and not has(64)) or (r and not has(4)) or (t and not has(1)) or (b and not has(16)) then return false end
      if (l and t and not has(128)) or (r and t and not has(2)) or (l and b and not has(32)) or (r and b and not has(8)) then return false end
      if x == margin and y == margin and not has(1) and not has(64) then return false end
      if x == T - 1 - margin and y == margin and not has(1) and not has(4) then return false end
      if x == margin and y == T - 1 - margin and not has(16) and not has(64) then return false end
      if x == T - 1 - margin and y == T - 1 - margin and not has(16) and not has(4) then return false end
      return true
    end
  end

  ------------------------------------------------------------------ Roofs, rows 80–91
  -- fill, light, dark, outline, pattern
  local roofs = {
    { '#5f6b73', '#7f8c92', '#47535b', '#26323a', 'slate' },
    { '#b4644c', '#d08767', '#8b4a39', '#4e2a22', 'clay' },
    { '#8f978f', '#b3b9ad', '#6e766f', '#3b4440', 'flat' }, -- gravel and bitumen, darker than paving
    { '#7aa293', '#a3c4b4', '#577d70', '#2f4a42', 'copper' },
  }
  for r, roof in ipairs(roofs) do
    local fill, light, dark, line, kind = table.unpack(roof)
    for i, mask in ipairs(order) do
      local index = i - 1
      local c = at(index % 16, 80 + (r - 1) * 3 + index // 16)
      local inside = shape(mask, 0)
      for y = 0, T - 1 do for x = 0, T - 1 do
        if inside(x, y) then
          local px = fill
          if kind == 'slate' then
            if y % 4 == 3 then px = dark elseif (x + (y // 4) * 3) % 7 == 0 then px = dark
            elseif D.hash(x // 2, y // 4, 3) < 0.12 then px = light end
          elseif kind == 'clay' then
            if y % 3 == 2 then px = dark elseif (x + (y // 3) * 2) % 4 == 0 then px = light end
          elseif kind == 'flat' then
            local h = D.hash(x, y, 11)
            if h < 0.06 then px = dark elseif h < 0.12 then px = light end
          else
            if (x + y) % 6 == 0 then px = light elseif D.hash(x, y, 5) < 0.08 then px = dark end
          end
          -- Bevel: lit along the top and left edges of the block, shaded along the bottom and right.
          if not inside(x, y - 1) or not inside(x - 1, y) then px = light end
          if not inside(x, y + 1) or not inside(x + 1, y) then px = dark end
          if not inside(x, y - 2) and kind == 'flat' then px = light end
          if not (inside(x - 1, y) and inside(x + 1, y) and inside(x, y - 1) and inside(x, y + 1)) then
            -- The outermost pixel is the ink outline.
            local outer = not inside(x - 1, y) or not inside(x + 1, y) or not inside(x, y - 1) or not inside(x, y + 1)
            if outer then px = line end
          end
          c.px(x, y, px)
        end
      end end
      -- Flat roofs carry a little plant: a vent or a skylight on full tiles.
      if kind == 'flat' and mask == 255 then c.rect(5, 5, 4, 3, dark); c.rect(5, 5, 4, 1, light) end
    end
  end

  ------------------------------------------------------------------ Front walls, rows 92–93
  -- Each wall: single, left end, windows, windows (alt), door, shop, right end, tall windows.
  local walls = {
    { '#b5735c', '#d9a184', '#7c4f40', 'brick', 0, 92 },
    { '#d8c08a', '#efdcae', '#a99363', 'stone', 8, 92 },
    { '#ece6d6', '#fffaf0', '#bfb7a3', 'render', 0, 93 },
    { '#7f9ea3', '#b9d2d0', '#546f77', 'glass', 8, 93 },
  }
  local glass, glint = '#3e5959', '#a7c6bf'
  for _, wall in ipairs(walls) do
    local fill, pale, shade, kind, col, row = table.unpack(wall)
    for v = 0, 7 do
      local c = at(col + v, row)
      c.rect(0, 0, 16, 16, fill)
      if kind == 'brick' then
        for y = 0, 15 do for x = 0, 15 do
          if y % 4 == 3 or (x + (y // 4 % 2) * 4) % 8 == 0 then c.px(x, y, shade, 80) end
        end end
      elseif kind == 'stone' then
        for y = 3, 15, 4 do c.rect(0, y, 16, 1, shade, 70); for x = (y // 4 % 2) * 5, 15, 10 do c.rect(x, y - 3, 1, 3, shade, 60) end end
      elseif kind == 'glass' then
        for x = 0, 15, 4 do c.rect(x, 0, 1, 16, shade) end
        for y = 5, 15, 5 do c.rect(0, y, 16, 1, shade) end
        c.rect(1, 1, 3, 4, pale, 120); c.rect(9, 6, 3, 4, pale, 90)
      end
      -- Eaves: the roof's shadow along the top of the wall.
      c.rect(0, 0, 16, 2, '#2c3438', 150)
      c.rect(0, 15, 16, 1, shade)
      local function window(x, y, w, h)
        c.rect(x - 1, y - 1, w + 2, h + 2, pale); c.rect(x, y, w, h, glass)
        c.rect(x, y, w, 1, glint); c.rect(x + w // 2, y, 1, h, pale, 160); c.rect(x - 1, y + h + 1, w + 2, 1, shade)
      end
      if kind ~= 'glass' then
        if v == 4 then
          c.rect(5, 5, 6, 10, pale); c.rect(6, 6, 4, 9, '#3f5f7a'); c.rect(6, 6, 4, 2, glint, 150); c.px(9, 11, '#e8d79b')
        elseif v == 5 then
          for x = 0, 15, 4 do c.rect(x, 3, 2, 3, '#c35f4c'); c.rect(x + 2, 3, 2, 3, '#f0e7d4') end
          window(2, 7, 12, 6)
        elseif v == 7 then
          window(3, 4, 3, 9); window(10, 4, 3, 9); c.px(4, 3, pale); c.px(11, 3, pale)
        else
          local alt = v == 3 and 1 or 0
          window(2 + alt, 5, 4, 5); window(10 - alt, 5, 4, 5)
        end
      elseif v == 4 then
        c.rect(5, 6, 6, 10, '#2c3438'); c.rect(6, 7, 4, 9, glint, 140)
      end
      -- End walls get a shaded return so separate buildings read as separate.
      if v == 0 or v == 1 then c.rect(0, 0, 1, 16, '#26323a') end
      if v == 0 or v == 6 then c.rect(15, 0, 1, 16, '#26323a') end
      if v == 1 then c.rect(1, 2, 1, 13, pale, 140) end
      if v == 6 then c.rect(14, 2, 1, 13, shade) end
    end
  end

  ------------------------------------------------------------------ Pavement with kerbs, row 94
  -- Mask bits: road to the N=1, E=2, S=4, W=8.
  for m = 0, 15 do
    local c = at(m, 94)
    c.rect(0, 0, 16, 16, '#cdc6b1')
    for y = 0, 15 do for x = 0, 15 do
      if x % 8 == 7 or y % 8 == 7 then c.px(x, y, '#b3ac98')
      elseif D.hash(x, y, 40 + m) < 0.05 then c.px(x, y, '#e2dcc8') end
    end end
    if m & 1 ~= 0 then c.rect(0, 0, 16, 2, '#8f8f84'); c.rect(0, 2, 16, 1, '#ece6d2') end
    if m & 4 ~= 0 then c.rect(0, 14, 16, 2, '#8f8f84'); c.rect(0, 13, 16, 1, '#ece6d2') end
    if m & 2 ~= 0 then c.rect(14, 0, 2, 16, '#8f8f84'); c.rect(13, 0, 1, 16, '#ece6d2') end
    if m & 8 ~= 0 then c.rect(0, 0, 2, 16, '#8f8f84'); c.rect(2, 0, 1, 16, '#ece6d2') end
  end

  ------------------------------------------------------------------ Road extras, row 95
  local tarmac, tarmacLight = '#6f7873', '#87908a'
  local function road(c)
    c.rect(0, 0, 16, 16, tarmac)
    for y = 0, 15 do for x = 0, 15 do if D.hash(x, y, 77) < 0.08 then c.px(x, y, tarmacLight) end end end
  end
  local c = at(0, 95); road(c) -- 1520 plain tarmac
  c = at(1, 95); road(c); c.rect(4, 7, 8, 2, '#efe8d0') -- 1521 centre dash, along x
  c = at(2, 95); road(c); c.rect(7, 4, 2, 8, '#efe8d0') -- 1522 centre dash, along y
  c = at(3, 95); road(c); for x = 0, 15, 4 do c.rect(x, 1, 2, 14, '#efe8d0') end -- 1523 zebra across y-running road
  c = at(4, 95); road(c); for y = 0, 15, 4 do c.rect(1, y, 14, 2, '#efe8d0') end -- 1524 zebra across x-running road
  -- 1525 / 1526: rail running along x / along y, on ballast.
  c = at(5, 95); c.rect(0, 0, 16, 16, '#9a9283')
  for x = 1, 15, 4 do c.rect(x, 2, 2, 12, '#6c5a46') end
  c.rect(0, 4, 16, 1, '#c8ccbd'); c.rect(0, 11, 16, 1, '#c8ccbd'); c.rect(0, 5, 16, 1, '#5b625e'); c.rect(0, 12, 16, 1, '#5b625e')
  c = at(6, 95); c.rect(0, 0, 16, 16, '#9a9283')
  for y = 1, 15, 4 do c.rect(2, y, 12, 2, '#6c5a46') end
  c.rect(4, 0, 1, 16, '#c8ccbd'); c.rect(11, 0, 1, 16, '#c8ccbd'); c.rect(5, 0, 1, 16, '#5b625e'); c.rect(12, 0, 1, 16, '#5b625e')
  -- 1527 parking bay, 1528 yellow box / bus lane, 1529 platform edge.
  c = at(7, 95); road(c); c.rect(0, 0, 1, 16, '#efe8d0'); c.rect(15, 0, 1, 16, '#efe8d0')
  c = at(8, 95); road(c); c.rect(0, 0, 16, 16, '#a6574a', 120); c.rect(0, 7, 16, 2, '#efe8d0')
  c = at(9, 95); c.rect(0, 0, 16, 16, '#cdc6b1'); c.rect(0, 13, 16, 3, '#e8c25a'); c.rect(0, 12, 16, 1, '#8f8f84')
  -- 1530 / 1531: motorway lanes along x / along y (lane dashes either side).
  c = at(10, 95); road(c); for x = 0, 15, 8 do c.rect(x, 0, 4, 1, '#efe8d0'); c.rect(x + 4, 15, 4, 1, '#efe8d0') end
  c = at(11, 95); road(c); for y = 0, 15, 8 do c.rect(0, y, 1, 4, '#efe8d0'); c.rect(15, y + 4, 1, 4, '#efe8d0') end
  -- 1532–1535: two-lane town roads. Each lane tile carries half of the dashed centre line on the
  -- edge it shares with the other lane: south edge, north edge, east edge, west edge.
  c = at(12, 95); road(c); c.rect(3, 15, 9, 1, '#efe8d0')
  c = at(13, 95); road(c); c.rect(3, 0, 9, 1, '#efe8d0')
  c = at(14, 95); road(c); c.rect(15, 3, 1, 9, '#efe8d0')
  c = at(15, 95); road(c); c.rect(0, 3, 1, 9, '#efe8d0')

  ------------------------------------------------------------------ Hedges and stone walls, rows 96–97
  -- 4-bit masks of joined neighbours: N=1, E=2, S=4, W=8. A hedge is a rounded run of bushes.
  for m = 0, 15 do
    local h = at(m, 96)
    local function bush(cx, cy, r)
      h.ellipse(cx, cy + 1, r, r - 1, '#2f5a33')
      h.ellipse(cx, cy, r, r - 1, '#4a7d45')
      h.ellipse(cx - 1, cy - 1, r - 2, r - 3, '#5f9455')
      h.px(math.floor(cx - 2), math.floor(cy - 2), '#86b46a')
    end
    h.ellipse(8, 13, 6, 2, '#26432a', 90)
    if m & 8 ~= 0 then h.rect(0, 5, 8, 8, '#4a7d45'); h.rect(0, 12, 8, 1, '#2f5a33') end
    if m & 2 ~= 0 then h.rect(8, 5, 8, 8, '#4a7d45'); h.rect(8, 12, 8, 1, '#2f5a33') end
    if m & 1 ~= 0 then h.rect(3, 0, 10, 8, '#4a7d45') end
    if m & 4 ~= 0 then h.rect(3, 8, 10, 8, '#4a7d45'); h.rect(3, 15, 10, 1, '#2f5a33') end
    bush(8, 8, 6)
    if m & 8 ~= 0 then bush(2, 8, 4) end
    if m & 2 ~= 0 then bush(14, 8, 4) end
    if m & 1 ~= 0 then bush(8, 2, 4) end
    if m & 4 ~= 0 then bush(8, 14, 4) end
    for k = 0, 5 do
      local x, y = math.floor(D.hash(k, m, 1) * 12) + 2, math.floor(D.hash(k, m, 2) * 10) + 3
      h.px(x, y, '#2f5a33')
    end
    -- Dry stone wall in the same shapes.
    local w = at(m, 97)
    local function stones(x, y, wd, ht)
      w.rect(x, y, wd, ht, '#8d9181'); w.rect(x, y, wd, 2, '#d2d0b5')
      for yy = y + 3, y + ht - 1, 3 do w.rect(x, yy, wd, 1, '#656f60') end
      for xx = x + 1, x + wd - 1, 4 do w.rect(xx, y + 2, 1, 2, '#656f60') end
    end
    w.ellipse(8, 14, 6, 2, '#26432a', 70)
    stones(5, 6, 6, 7)
    if m & 8 ~= 0 then stones(0, 6, 6, 7) end
    if m & 2 ~= 0 then stones(10, 6, 6, 7) end
    if m & 1 ~= 0 then stones(5, 0, 6, 8) end
    if m & 4 ~= 0 then stones(5, 8, 6, 8) end
  end

  ------------------------------------------------------------------ Crops and runways, row 98
  local crops = {
    { '#c9a54e', '#e3c56c', '#a6833a', 'rows' },   -- 1568 ripe wheat
    { '#8aa648', '#a7c060', '#6c8836', 'rows' },   -- 1569 young barley
    { '#8b6a4a', '#a8865f', '#6b4f36', 'furrow' }, -- 1570 ploughed
    { '#d9c048', '#e8cc58', '#a8903a', 'bloom' },  -- 1571 rapeseed: golden, below the grade's green band so it stays yellow
    { '#97b65a', '#b7cf75', '#7a9645', 'grid' },   -- 1572 market garden
    { '#b5a6c9', '#cfc3de', '#8e7fa6', 'bloom' },  -- 1573 lavender / flax
  }
  for i, crop in ipairs(crops) do
    local fill, light, dark, kind = table.unpack(crop)
    local c = at(i - 1, 98)
    c.rect(0, 0, 16, 16, fill)
    for y = 0, 15 do for x = 0, 15 do
      if kind == 'rows' and y % 4 == 3 then c.px(x, y, dark)
      elseif kind == 'rows' and y % 4 == 0 and D.hash(x, y, i) < 0.5 then c.px(x, y, light)
      elseif kind == 'furrow' and y % 3 == 0 then c.px(x, y, dark)
      elseif kind == 'furrow' and y % 3 == 1 then c.px(x, y, light)
      elseif kind == 'bloom' and D.hash(x, y, i) < 0.12 then c.px(x, y, light)
      elseif kind == 'bloom' and D.hash(x, y, i + 9) < 0.08 then c.px(x, y, dark)
      elseif kind == 'grid' and (x % 6 == 0 or y % 6 == 0) then c.px(x, y, dark)
      elseif kind == 'grid' and D.hash(x, y, i) < 0.15 then c.px(x, y, light) end
    end end
  end
  -- Runways: cols 8–11 run along x (top edge, centre, bottom edge, threshold); cols 12–15 along y.
  for v = 0, 7 do
    local c = at(8 + v, 98)
    c.rect(0, 0, 16, 16, '#5d6661')
    for y = 0, 15 do for x = 0, 15 do if D.hash(x, y, 88) < 0.06 then c.px(x, y, '#727b75') end end end
    local along = v < 4
    local k = v % 4
    if k == 0 then if along then c.rect(0, 1, 16, 1, '#f3eedb') else c.rect(1, 0, 1, 16, '#f3eedb') end end
    if k == 2 then if along then c.rect(0, 14, 16, 1, '#f3eedb') else c.rect(14, 0, 1, 16, '#f3eedb') end end
    if k == 1 then if along then c.rect(2, 7, 9, 2, '#f3eedb') else c.rect(7, 2, 2, 9, '#f3eedb') end end
    if k == 3 then for p = 1, 15, 3 do if along then c.rect(2, p, 12, 2, '#f3eedb') else c.rect(p, 2, 2, 12, '#f3eedb') end end end
  end

  ------------------------------------------------------------------ Tall country sights, rows 99–101
  -- 1584: cooling tower, 2×3 tiles (cols 0–1). Steam is added by the game as chimney smoke.
  c = D.canvas(image, 0, 99 * T)
  c.ellipse(16, 45, 15, 3, '#26432a', 100)
  for y = 0, 45 do
    local t = y / 45
    local half = math.floor(9 + 5 * (2 * t - 1) ^ 2 + (t > 0.6 and (t - 0.6) * 4 or 0))
    c.rect(16 - half, 2 + y, half * 2, 1, '#c9c4b2')
    c.rect(16 - half, 2 + y, 3, 1, '#e2ddca')
    c.rect(16 + half - 4, 2 + y, 4, 1, '#a19b88')
  end
  c.ellipse(16, 3, 10, 2.5, '#5d5a50'); c.ellipse(16, 3, 8, 1.5, '#3a3833')
  for x = 4, 28, 4 do c.rect(x, 44, 1, 3, '#6f6b60') end
  -- 1586: electricity pylon, 1×3 (col 2).
  c = D.canvas(image, 2 * T, 99 * T)
  c.ellipse(8, 46, 6, 1.5, '#26432a', 90)
  for y = 4, 46 do
    local half = math.floor(1 + (y - 4) * 0.13)
    c.px(8 - half, y, '#5d6661'); c.px(8 + half, y, '#5d6661')
    if y % 5 == 0 then for x = 8 - half, 8 + half do if (x + y) % 2 == 0 then c.px(x, y, '#7a837d') end end end
  end
  for _, y in ipairs({ 8, 16 }) do c.rect(1, y, 14, 1, '#5d6661'); c.px(1, y + 1, '#c8ccbd'); c.px(14, y + 1, '#c8ccbd') end
  c.rect(7, 2, 3, 3, '#5d6661')
  -- 1587: wind turbine, 1×3 (col 3), blades drawn still; the hub turns in the game.
  c = D.canvas(image, 3 * T, 99 * T)
  c.ellipse(8, 46, 4, 1.2, '#26432a', 90)
  c.rect(7, 12, 2, 35, '#e7e4d8'); c.rect(8, 12, 1, 35, '#b8b5a9')
  c.rect(6, 9, 5, 3, '#e7e4d8')
  for k = 0, 10 do c.px(8, 9 - k, '#f3f0e6'); c.px(8 + k, 10 + k // 2, '#f3f0e6'); c.px(8 - k, 10 + k // 2, '#f3f0e6') end

  ------------------------------------------------------------------ Country roads, rows 102–104
  -- Tarmac lanes with a grass verge, as a blob autotile drawn over the grass (transparent outside).
  for i, mask in ipairs(order) do
    local index = i - 1
    local c = at(index % 16, 102 + index // 16)
    local inside = shape(mask, 2)
    for y = 0, T - 1 do for x = 0, T - 1 do
      if inside(x, y) then
        local edge = not (inside(x - 1, y) and inside(x + 1, y) and inside(x, y - 1) and inside(x, y + 1))
        c.px(x, y, edge and '#a9a58f' or (D.hash(x, y, 61) < 0.08 and tarmacLight or tarmac))
      elseif inside(x - 1, y) or inside(x + 1, y) or inside(x, y - 1) or inside(x, y + 1) then
        c.px(x, y, '#4f6b45', 120)
      end
    end end
  end
end
