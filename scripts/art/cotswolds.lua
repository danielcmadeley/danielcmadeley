-- Cotswold limestone architecture, authored at the game's native 16px tile scale.
-- Existing destination footprints stay stable; new scenery occupies rows 63-90.
return function(image, D, P)
  local stone, pale, mortar, shade = '#d5c494', '#eadbbb', '#bcad8a', '#cbbb95'
  local roof, roofDark, roofLight = '#89877a', '#6c6e63', '#a5a18b'
  local function canvas(col, row) return D.canvas(image, col * 16, row * 16) end
  local function clear(col, row, w, h)
    for y = row * 16, (row + h) * 16 - 1 do
      for x = col * 16, (col + w) * 16 - 1 do image:drawPixel(x, y, 0) end
    end
    return canvas(col, row)
  end
  local function masonry(c, x, y, w, h)
    c.rect(x, y, w, h, stone)
    for yy = y, y + h - 1 do
      for xx = x, x + w - 1 do
        local course = (yy-y)//4
        local joint = (xx + course%2*5 + math.floor(D.hash(course, y, 2)*3))%11
        if (yy-y)%4 == 3 or joint == 0 then c.px(xx, yy, mortar)
        elseif D.hash(xx//5, course, 19) < .28 then c.px(xx, yy, shade)
        elseif (yy-y)%4 == 0 and D.hash(xx//4, course, 6) < .45 then c.px(xx, yy, pale) end
      end
    end
  end
  local function window(c, x, y, w, h)
    c.rect(x-2, y-2, w+4, h+4, pale)
    c.rect(x, y, w, h, '#4e665d')
    c.rect(x+1, y+1, w-2, 2, '#a5bdb0')
    c.rect(x+w//2, y, 1, h, pale); c.rect(x, y+h//2, w, 1, pale)
    c.rect(x-3, y+h+1, w+6, 2, mortar)
  end
  local function flowers(c, x, y, w)
    c.rect(x, y, w, 3, P.woodDark)
    for xx = x, x+w-1 do
      c.px(xx, y-1, P.hedge)
      if xx%3 == 0 then c.px(xx, y-3, '#ac809f'); c.px(xx, y-2, '#d6b5ce') end
    end
  end
  local function cottage(col, row, tw, th, doorColour, emblem, style)
    style = style or "dormer"
    local c = clear(col, row, tw, th)
    local w, h = tw*16, th*16
    local eave = math.floor(h*.43)
    c.ellipse(w/2+2, h-3, w/2-2, 3, P.shadow)
    masonry(c, 5, eave, w-10, h-eave-4)
    c.rect(w-10, eave, 5, h-eave-4, mortar)
    c.rect(5, eave, w-10, 5, '#a99c7e')
    -- Steep pitched stone-slate roof, with diminishing courses and ridge caps.
    for y = 6, eave do
      local inset = math.max(0, math.floor((eave-y)*.32))
      c.rect(inset, y, w-inset*2, 1, y%5 == 0 and roofDark or roof)
      for x = inset+1, w-inset-2 do
        if y%5 == 1 then c.px(x, y, roofLight)
        elseif (x+(y//5%2)*4)%9 == 0 then c.px(x, y, roofDark) end
      end
    end
    c.rect(0, eave, w, 3, roofDark)
    -- A front-facing gable or a leaded dormer breaks up the long roof plane.
    local gx = style == "gable" and w//2 or w//3
    local gy = style == "gable" and 3 or 6
    local gw = style == "gable" and 20 or 11
    for yy=gy,eave+3 do
      local half=math.min(gw, math.floor((yy-gy)*.7))
      c.rect(gx-half,yy,half*2+1,1,yy%4==0 and shade or stone)
      c.rect(gx-half-2,yy,2,2,roofDark); c.rect(gx+half+1,yy,2,2,roofDark)
    end
    window(c,gx-5,gy+15,10,math.min(12,eave-gy-15))
    c.rect(gx-gw,eave+3,gw*2,2,mortar)
    masonry(c, w-27, 2, 10, 20)
    c.rect(w-29, 2, 14, 3, pale)
    for _, x in ipairs({w-26,w-21}) do c.rect(x, 0, 3, 3, '#95715a') end
    local wy, wh = eave+12, math.max(12, math.floor((h-eave)*.33))
    window(c, 13, wy, 13, wh); window(c, w-27, wy, 13, wh)
    flowers(c, 11, wy+wh+5, 17); flowers(c, w-29, wy+wh+5, 17)
    local dx, dy = w//2-7, h-29
    c.rect(dx-3, dy-3, 20, 28, pale); c.rect(dx, dy, 14, 25, doorColour)
    c.rect(dx+2, dy+3, 10, 6, '#a1b6a7'); c.rect(dx+6, dy+3, 1, 6, pale)
    c.rect(dx+2, dy+13, 10, 1, roofDark); c.px(dx+11, dy+15, '#ead492')
    c.rect(dx-5, h-4, 24, 3, shade); c.rect(dx-5, h-4, 24, 1, pale)
    -- Small hanging trade sign and black iron lantern.
    if emblem then
      c.rect(w//2-13, eave+5, 26, 10, '#4f6251')
      c.rect(w//2-11, eave+6, 22, 1, '#c5ba8e')
      if emblem == 'book' then
        c.rect(w//2-6, eave+8, 12, 5, pale); c.rect(w//2, eave+8, 1, 5, mortar)
      elseif emblem == 'post' then c.rect(w//2-5,eave+8,10,5,pale); c.rect(w//2-3,eave+9,6,1,shade)
      else c.rect(w//2-7,eave+10,14,2,pale); c.rect(w//2-7,eave+8,3,5,pale) end
    end
    c.rect(dx+18, dy+3, 4, 7, P.slate); c.rect(dx+19, dy+5, 2, 3, P.flowerCream)
    -- Roses/ivy at a corner, irregular enough to read as climbing plants.
    for y = eave+9, h-6 do
      for x = 5, 10 do
        if D.hash(x,y,9) < .45 then c.px(x,y,P.hedge)
          if D.hash(x,y,12) < .16 then c.px(x,y,'#c18d9c') end
        end
      end
    end
  end
  cottage(0,11,8,7,'#526e61','tools','gable')
  cottage(8,11,6,6,'#5c6858','book')
  cottage(0,18,6,5,'#657b75','tools','gable')
  cottage(0,49,6,5,'#954e40','post')
  cottage(0,63,6,5,'#596f60')
  cottage(6,63,6,5,'#6f8290',nil,'gable')
  -- Parish church: square battlemented tower beside a steep nave.
  local c = clear(0,68,9,8)
  masonry(c, 7, 20, 40, 104)
  masonry(c, 44, 70, 94, 54)
  for y=34,72 do
    local inset=math.floor((72-y)*.7)
    c.rect(43+inset,y,98-2*inset,1,y%5==0 and roofDark or roof)
  end
  c.rect(43,72,98,3,roofDark)
  c.rect(5,18,44,5,pale)
  for x=6,43,9 do masonry(c,x,10,6,11) end
  c.rect(7,42,40,3,pale); c.rect(7,86,40,3,pale)
  for _,x in ipairs({14,30}) do window(c,x,27,6,12) end
  c.ellipse(27,62,10,10,roofDark); c.ellipse(27,62,8,8,pale)
  c.rect(26,56,1,7,roofDark); c.rect(27,62,5,1,roofDark)
  for _,x in ipairs({62,91,119}) do
    c.ellipse(x+5,88,6,8,pale); window(c,x,88,10,20)
  end
  c.ellipse(27,103,9,10,mortar); c.rect(18,103,18,21,P.woodDark)
  c.rect(26,101,1,23,P.woodDeep); c.rect(13,124,28,3,pale)
  -- Dry stone boundary wall, coping stones laid on edge.
  local wall = clear(0,76,1,1)
  masonry(wall,0,5,16,10)
  for x=0,15,4 do wall.rect(x,2,3,5,pale); wall.px(x,2,mortar) end
  wall.rect(0,15,16,1,P.shadow)
  -- A sheep, two tiles wide, facing east: a lumpy fleece, dark face and ears, four legs (the far
  -- pair darker). pose: idle, graze (head down to the grass), step1/step2 (legs striding).
  local function drawSheep(c, pose)
    local wool, woolShade, woolLight, face, faceLight, leg = '#f1ebd9', '#d4cbb6', '#fbf8ee', '#3f3a33', '#5a534a', '#2f2b26'
    c.ellipse(15, 14, 11, 1.2, P.shadow)
    local stride = pose == 'step1' and 1 or pose == 'step2' and -1 or 0
    local outline = '#8f8778'
    -- Far legs, then near legs.
    c.rect(10 - stride, 11, 1, 4, leg); c.rect(19 + stride, 11, 1, 4, leg)
    c.rect(8 + stride, 11, 2, 4, face); c.rect(20 - stride, 11, 2, 4, face)
    -- Fleece: a body of overlapping tufts, a soft dark edge, shaded underneath and lit on top.
    local tufts = { { 9, 6 }, { 13, 4 }, { 17, 4 }, { 21, 6 }, { 8, 9 }, { 22, 9 }, { 15, 8 } }
    for _, t in ipairs(tufts) do c.ellipse(t[1], t[2], 3.4, 3.2, outline) end
    c.ellipse(15, 8, 8.6, 4.2, outline)
    for _, t in ipairs(tufts) do c.ellipse(t[1], t[2], 2.6, 2.4, wool) end
    c.ellipse(15, 8, 7.8, 3.4, wool)
    c.rect(9, 11, 13, 1, woolShade)
    for _, p in ipairs({ { 11, 9 }, { 15, 10 }, { 19, 9 }, { 12, 6 }, { 18, 6 } }) do c.px(p[1], p[2], woolShade) end
    for _, p in ipairs({ { 12, 3 }, { 16, 2 }, { 19, 3 }, { 14, 4 }, { 9, 5 } }) do c.px(p[1], p[2], woolLight) end
    c.rect(4, 7, 2, 2, wool); c.px(4, 6, outline) -- tail
    -- Head: up and looking about, or down to the grass.
    local hx, hy = 26, pose == 'graze' and 11 or 6
    c.rect(hx - 3, hy + 1, 3, 2, face)                -- neck
    c.ellipse(hx, hy, 2.6, 2.4, face); c.rect(hx + 1, hy, 3, 2, face)
    c.px(hx + 3, hy + 1, faceLight); c.px(hx + 1, hy - 1, '#e6e0cf')
    c.rect(hx - 3, hy - 2, 2, 1, face); c.px(hx - 4, hy - 1, face) -- ear
  end
  drawSheep(clear(1,76,2,1), 'idle')
  -- The Woolpack: a taller coaching inn, with two dormers and a hanging sign.
  cottage(0,77,8,7,'#445a4b','book','gable')
  local inn=canvas(0,77)
  window(inn,14,60,25,19); window(inn,88,60,25,19)
  inn.rect(42,55,44,12,P.woodDeep); inn.rect(43,56,42,10,'#4c6250')
  -- Tiny hand-lettered INN sign; kept in the source art, not HTML.
  local letters={{1,1,1,0,1,0,0,1,0,0,1,0,1,1,1},{1,0,1,1,1,1,1,1,1,1,1,1,1,0,1}}
  for k, glyph in ipairs({letters[1],letters[2],letters[2]}) do
    for i,v in ipairs(glyph) do if v==1 then inn.px(54+(k-1)*6+(i-1)%3,59+(i-1)//3,pale) end end
  end
  inn.rect(115,69,2,18,P.woodDeep); inn.rect(114,69,13,2,P.woodDeep)
  inn.rect(117,73,10,13,'#4c6250'); inn.rect(118,74,8,11,pale)
  inn.ellipse(122,80,3,2,P.duck); inn.px(124,80,P.woodDeep)

  -- Two attached weavers' cottages with unequal eaves and different doors.
  cottage(0,84,5,6,'#667d84',nil,'gable')
  cottage(5,84,5,6,'#806652',nil,'dormer')

  -- Side-on drystone wall, gate, lavender, river reeds, stiles and garden clutter.
  local side=clear(3,76,1,1)
  masonry(side,5,0,7,16); side.rect(4,0,3,16,pale)
  local gate=clear(4,76,2,1)
  for _,x in ipairs({1,28}) do gate.rect(x,2,3,14,P.woodDark); gate.rect(x,2,1,12,P.wood) end
  gate.rect(4,5,24,2,P.wood); gate.rect(4,10,24,2,P.wood)
  for x=5,26 do gate.px(x,5+(x-5)//4,P.woodDark) end
  local lavender=clear(6,76,1,1)
  lavender.ellipse(8,12,7,3,'#879966')
  for x=2,14,3 do
    local y=3+math.floor(D.hash(x,1,7)*5)
    lavender.rect(x,y,1,11-y,'#647e50'); lavender.rect(x-1,y,2,4,'#9584a6'); lavender.px(x,y,'#c2acc9')
  end
  local reeds=clear(7,76,1,1)
  for _,b in ipairs({{3,6},{6,2},{9,4},{12,7}}) do
    reeds.rect(b[1],b[2],1,14-b[2],'#607f51'); reeds.px(b[1]-1,b[2]+3,'#8ca06d')
    reeds.rect(b[1],b[2],1,3,'#8d7754')
  end
  local veg=clear(8,76,1,1)
  veg.rect(0,2,16,13,'#aa9b79')
  for y=3,12,5 do
    veg.rect(0,y+3,16,1,'#988967')
    for x=2,14,5 do veg.ellipse(x,y,2,2,'#6c8756'); veg.px(x-1,y-1,'#a2b67a') end
  end
  local rose=clear(9,76,1,1)
  rose.ellipse(8,10,6,5,P.hedge)
  for _,f in ipairs({{5,6},{9,9},{12,6},{4,11},{10,12}}) do
    rose.rect(f[1],f[2],2,2,'#b87487'); rose.px(f[1],f[2],'#dfb0b2')
  end
  local grave=clear(10,76,1,1)
  grave.ellipse(8,14,5,1,P.shadow); grave.ellipse(8,6,4,4,shade)
  grave.rect(4,6,8,7,shade); grave.rect(5,6,1,6,pale); grave.rect(6,7,4,1,mortar)
  local stepping=clear(11,76,1,1)
  stepping.ellipse(5,5,4,3,shade); stepping.ellipse(11,12,4,3,pale)
  local pot=clear(12,76,1,1)
  pot.rect(5,9,7,6,'#a77960'); pot.rect(4,8,9,2,'#bd9275')
  pot.ellipse(8,5,5,4,P.hedge); pot.px(7,3,'#bd9bbe'); pot.px(10,5,'#d5b9d1')
  local stile=clear(13,76,1,1)
  stile.rect(2,3,2,12,P.woodDark); stile.rect(12,3,2,12,P.woodDark)
  stile.rect(1,10,14,3,P.wood); stile.rect(4,6,8,2,P.wood)
  local waterEdge=clear(14,76,1,1)
  waterEdge.ellipse(8,12,7,2,P.waterDeep)
  waterEdge.rect(2,12,11,1,P.waterLight)
  local clover=clear(15,76,1,1)
  for _,f in ipairs({{3,10},{7,5},{12,11}}) do
    clover.rect(f[1],f[2],2,2,P.leafLight); clover.px(f[1],f[2]-1,P.flowerCream)
  end
  -- Pub garden picnic table (three by two tiles).
  local table=clear(0,90,3,1)
  table.ellipse(24,13,21,2,P.shadow)
  table.rect(8,2,32,6,P.wood); table.rect(8,4,32,1,P.woodDark)
  table.rect(4,10,40,3,P.wood); table.rect(4,12,40,1,P.woodDark)
  for _,x in ipairs({11,34}) do table.rect(x,8,2,7,P.woodDeep) end
  table.rect(17,1,2,3,P.paper); table.px(17,0,P.woodDark)
  -- A bicycle leaned against a garden wall, at the same scale as the villagers.
  local bike=clear(3,90,2,1)
  for _,x in ipairs({7,24}) do bike.ellipse(x,10,5,5,P.slate); bike.ellipse(x,10,4,4,P.grass) end
  for i=0,8 do bike.px(8+i,10-i//2,'#786257'); bike.px(15+i,6+i//2,'#786257') end
  bike.rect(14,3,2,7,P.slate); bike.rect(12,2,6,1,P.slate); bike.rect(23,3,1,7,P.slate)
  bike.rect(23,2,4,1,P.slate)

  -- Limestone bridge: parapets at the edges, paving underfoot.
  for _,id in ipairs({112,113,114}) do
    local b=clear(id%16,id//16,1,1)
    if id==113 then masonry(b,0,0,16,16)
    else masonry(b,0,id==112 and 7 or 0,16,8); b.rect(0,id==112 and 6 or 0,16,2,pale) end
  end
  -- Broad worn flagstones in the square: quiet texture at walking zoom.
  for col=0,1 do
    local paving=clear(col,46,1,1)
    paving.rect(0,0,16,16,'#c8bda4')
    for y=0,15 do for x=0,15 do
      local course=y//8
      local joint=(x+course*4+col*3)%12
      if y%8==7 or joint==0 then paving.px(x,y,'#b6ad94')
      elseif y%8==0 then paving.px(x,y,'#d4cab3') end
    end end
  end
  -- One continuous low arch, seen below the parapet, with dark water underneath.
  local arch=clear(9,68,6,2)
  masonry(arch,0,3,96,23)
  arch.rect(0,0,96,4,pale); arch.rect(0,5,96,2,mortar)
  for y=9,31 do for x=13,82 do
    local dx=(x-47.5)/35
    if y > 27-17*math.sqrt(math.max(0,1-dx*dx)) then
      image:drawPixel(9*16+x,68*16+y,0)
      if y<29 then arch.px(x,y,P.waterDeep) end
    end
  end end
  for x=13,82 do
    local dx=(x-47.5)/35
    local y=math.floor(27-17*math.sqrt(math.max(0,1-dx*dx)))
    arch.rect(x,y-2,1,3,x%6==0 and mortar or pale)
  end
  -- Broad oak and riverside willow. Foliage is clustered, not pixel noise.
  local function broadTree(col, willow)
    local c=clear(col,77,4,5)
    c.ellipse(34,75,27,4,P.shadow)
    c.rect(29,48,7,27,P.trunkDark); c.rect(29,48,3,24,P.trunk)
    for i=0,13 do c.rect(30-i,57-i,3,2,P.trunk); c.rect(34+i,59-i,2,2,P.trunkDark) end
    local clusters={{16,35,15,18},{42,38,18,18},{29,21,19,18},{15,19,12,12},{47,23,13,15},{30,43,19,16}}
    for i,b in ipairs(clusters) do
      c.ellipse(b[1],b[2]+3,b[3],b[4],P.leafDark)
      c.ellipse(b[1]-1,b[2]-2,b[3]-1,b[4]-3,P.leaf)
      c.ellipse(b[1]-3,b[2]-6,b[3]-4,b[4]-7,P.leafMid)
      for j=1,12 do
        local x=b[1]-b[3]+3+math.floor(D.hash(i,j,3)*(b[3]*2-6))
        local y=b[2]-b[4]+3+math.floor(D.hash(j,i,4)*(b[4]*2-6))
        c.rect(x,y,2,1,j%3==0 and P.leafLight or P.leafMid)
      end
    end
    if willow then
      for x=6,58,4 do
        local y=28+math.floor(D.hash(x,2,6)*10)
        local length=15+math.floor(D.hash(x,1,8)*13)
        for yy=y,y+length do c.px(x,yy,yy%3==0 and P.leafLight or P.leafMid) end
      end
    end
  end
  broadTree(8,false); broadTree(12,true)
  -- Sheep frames share the scenery atlas; animation requires no extra download.
  for frame, pose in ipairs({ 'graze', 'step1', 'step2' }) do drawSheep(clear(5 + (frame - 1) * 2, 90, 2, 1), pose) end
end
