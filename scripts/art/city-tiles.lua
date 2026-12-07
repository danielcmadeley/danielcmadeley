-- Native pixel architecture for seven full city districts. 16 tiles wide.
local D = dofile('scripts/art/draw.lua')
local image = Image(256, 200 * 16, ColorMode.RGB)
image:clear(app.pixelColor.rgba(0,0,0,0))
local styles = {
  {'#bb8065','#d7a083','#795848','#637078','terrace'}, -- Derby brick
  {'#ad7658','#ca9570','#79563f','#68716a','mill'},
  {'#b17865','#d7a38a','#785345','#596d75','lace'},
  {'#ded2b5','#efe3c8','#9e927a','#68554b','timber'},
  {'#a5634f','#cb8d6b','#74493f','#65727a','victorian'},
  {'#d5c9aa','#eee4c7','#b1a486','#6c7d77','campus'},
  {'#aac2ad','#dce4c4','#789b91','#657780','terrace'},
  {'#d3cbbb','#f0e7d4','#a49e8f','#648278','civic'},
  {'#c08666','#e0b083','#945e49','#5e6e7b','shop'},
  {'#8da6a4','#b8ccbf','#617f81','#506673','office'},
  {'#b19a80','#d9c9ac','#8b7968','#58626b','georgian'},
  {'#8caeaf','#b6d5d0','#5d858a','#465d69','tower'},
  {'#d4c18f','#efe0b6','#ad9c72','#858575','college'},
  {'#cfbd94','#e8d8b5','#a29373','#77766b','bookshop'},
  {'#a96c55','#d39370','#744c40','#536b68','station'},
  {'#c69c72','#ecd2a6','#a47d59','#648479','arcade'},
}
for i,s in ipairs(styles) do
  local c = D.canvas(image, ((i-1)%2)*96, ((i-1)//2)*96)
  local wall, pale, shade, roof, kind = table.unpack(s)
  local function brick(x,y,w,h)
    c.rect(x,y,w,h,wall)
    for yy=y,y+h-1 do for xx=x,x+w-1 do
      if (yy-y)%5==4 or (xx+((yy-y)//5%2)*5)%12==0 then c.px(xx,yy,shade,100)
      elseif D.hash(xx,yy,i)<.12 then c.px(xx,yy,pale,70) end
    end end
  end
  local function win(x,y,w,h)
    c.rect(x-1,y-1,w+2,h+2,pale); c.rect(x,y,w,h,'#3e5959')
    c.rect(x+1,y+1,w-2,2,'#a7c6bf'); c.rect(x+w//2,y,1,h,pale)
    c.rect(x,y+h//2,w,1,pale); c.rect(x-2,y+h+1,w+4,2,shade)
  end
  local function pitched(x,y,w,h)
    for yy=0,h do
      local inset=math.floor((h-yy)*.5)
      c.rect(x+inset,y+yy,w-inset*2,1,yy%5==0 and shade or roof)
      if yy%5==1 then c.rect(x+inset+1,y+yy,w-inset*2-2,1,pale,65) end
    end
  end
  c.ellipse(49,93,45,3,'#718365',100)
  local top = (kind=='tower' or kind=='lace' or kind=='mill') and 17 or 31
  brick(5,top,86,91-top); c.rect(87,top,4,91-top,shade)
  if kind=='tower' or kind=='office' then
    c.rect(8,top-8,80,8,roof)
    for y=top+4,80,12 do for x=12,77,13 do win(x,y,8,8) end end
    for x=8,88,13 do c.rect(x,top,2,90-top,shade) end
    c.rect(11,top-15,23,7,shade); c.rect(72,top-18,1,10,roof)
  elseif kind=='campus' or kind=='civic' or kind=='college' then
    pitched(2,10,92,21)
    c.rect(2,31,92,4,pale); c.rect(2,61,92,3,shade)
    for x=12,76,16 do win(x,41,8,14); win(x,70,8,13); c.rect(x-5,36,3,54,pale) end
    c.rect(37,14,23,30,wall); c.rect(34,12,29,4,pale)
    if kind=='college' then
      for x=34,60,8 do c.rect(x,6,5,9,pale) end
      c.ellipse(48,66,9,9,shade); c.rect(39,66,18,24,shade)
      c.ellipse(48,68,6,7,'#435747'); c.rect(42,68,12,22,'#435747')
    else
      c.rect(39,66,20,24,'#435747'); c.rect(36,65,4,26,pale); c.rect(59,65,4,26,pale)
    end
  else
    pitched(2,5,92,top-5)
    for x=13,75,31 do brick(x,2,6,16); c.rect(x-1,1,8,3,shade) end
    local step = (kind=='lace' or kind=='mill') and 15 or 24
    for y=top+9,65,23 do for x=13,79,step do win(x,y,10,14) end end
    if kind=='shop' or kind=='bookshop' or kind=='arcade' then
      c.rect(8,67,80,7,kind=='shop' and '#9d514b' or '#496858')
      for x=12,81,6 do c.rect(x,70,3,1,pale) end
      win(11,78,24,10); win(63,78,20,10)
      c.rect(41,76,15,15,'#415e58')
      for x=7,87,8 do c.rect(x,75,4,3,pale) end
    elseif kind=='station' then
      c.rect(1,65,94,9,'#607e75'); c.rect(4,65,88,2,pale)
      for x=9,87,26 do c.rect(x,73,3,18,shade) end
      c.rect(31,77,34,14,'#3c5556')
    else
      for x=21,69,24 do c.rect(x,73,10,18,roof); c.rect(x+7,82,1,1,pale) end
    end
    if kind=='timber' then
      for x=7,87,20 do c.rect(x,32,3,59,'#695649') end
      c.rect(5,59,86,3,'#695649')
    elseif kind=='victorian' then
      for x=12,78,22 do c.rect(x,24,13,4,pale); c.rect(x+4,18,5,6,pale) end
    elseif kind=='lace' then
      c.rect(3,17,90,3,pale); c.rect(5,47,86,2,pale)
    end
  end
  c.rect(3,91,90,3,pale)
end
-- Ground tiles, row 48. Roads, pavement, rail and quay.
local function tile(id) return D.canvas(image,(id%16)*16,(id//16)*16) end
for id=768,783 do
  local c=tile(id)
  local colors={'#7c8580','#a5aaa0','#c6c6b6','#8b9790','#c2b8a0','#bdb39d','#8aa0a0','#c7c3af'}
  local base=id==775 and '#7c8580' or colors[(id-768)%8+1]
  c.rect(0,0,16,16,base)
  for y=0,15 do for x=0,15 do if D.hash(x,y,id)<.09 then c.px(x,y,'#f0e7d4',28) end end end
  if id==769 or id==770 then c.rect(0,15,16,1,'#909b90'); c.rect(7,0,1,16,'#909b90',80) end
  if id==771 then c.rect(0,0,16,2,'#ddd8bb') end
  if id==772 then
    for y=2,14,4 do c.rect(0,y,16,2,'#786e60') end
    c.rect(3,0,2,16,'#c8ccbd'); c.rect(11,0,2,16,'#c8ccbd')
  end
  if id==773 then c.rect(0,0,2,16,'#ddd8bb') end
  if id==775 then c.rect(5,7,6,2,'#e5dec3') end
end
-- Bus (4x2), narrowboat (4x2), cycle racks, bollards, flower pots.
local bus=D.canvas(image,0,49*16)
bus.ellipse(32,29,30,3,'#718365',100); bus.rect(2,4,60,24,'#ad5148'); bus.rect(4,2,56,4,'#d27e60')
for x=7,51,11 do bus.rect(x,8,8,9,'#a4c1be'); bus.rect(x,20,8,4,'#dfac85') end
bus.rect(4,27,10,4,'#414d48');bus.rect(49,27,10,4,'#414d48')
local boat=D.canvas(image,64,49*16)
boat.ellipse(32,18,31,11,'#516a64'); boat.rect(5,10,54,15,'#776b5b'); boat.rect(12,7,40,17,'#617f8a')
for x=18,42,12 do boat.rect(x,10,6,5,'#d1d2b4') end
boat.rect(10,6,44,3,'#b66b57'); boat.rect(28,3,4,4,'#4b5856')
local c=tile(800); c.rect(6,7,4,9,'#4f655b'); c.ellipse(8,7,5,4,'#bd9570'); c.ellipse(8,4,6,4,'#799160')
c=tile(801);c.rect(6,5,4,11,'#53665b');c.rect(5,4,6,2,'#a9b1a0')
c=tile(802); c.rect(0,9,16,2,'#627e70');for x=2,14,6 do c.rect(x,4,2,10,'#627e70') end
-- Iron bridge deck is walkable over water.
c=tile(803);c.rect(0,0,16,16,'#999d8b');for y=2,14,4 do c.rect(0,y,16,1,'#747f70') end
c=tile(804);for x=1,15,4 do c.rect(x,3,1,13,'#4f6a60') end;c.rect(0,3,16,2,'#728779')
dofile('scripts/art/city-streets.lua')(image, D)
dofile('scripts/art/country-tiles.lua')(image, D)
dofile('scripts/art/city-blocks.lua')(image, D)
-- Town buildings from row 105; the atlas is cut to the rows they use (CITY_ROWS in osm/tiles.mjs).
local rows = 105 + dofile('scripts/art/city-houses.lua')(image, D, 105)
local atlas = Image(256, rows * 16, ColorMode.RGB)
for y = 0, rows * 16 - 1 do for x = 0, 255 do atlas:drawPixel(x, y, image:getPixel(x, y)) end end
print('city atlas: ' .. rows .. ' rows')
local spr=Sprite(256,rows*16,ColorMode.RGB)
spr:newCel(spr.layers[1],1,atlas,Point(0,0))
spr:saveAs('art/city-tiles.aseprite')
atlas:saveAs('public/village/city-tiles.png')
