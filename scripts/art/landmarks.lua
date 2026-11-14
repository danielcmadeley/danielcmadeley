-- Code-native pixel architecture, using the same palette and tools as the village.
local D = dofile("scripts/art/draw.lua")
local stone, light, shade, dark, roof = "#c8b998", "#e2d5b5", "#a49378", "#45574f", "#6c7065"
local ids = {"derby","nottingham","leeds","cardiff","reading","london","oxford","cotswolds"}
for _, id in ipairs(ids) do
  local img = Image(160,144,ColorMode.RGB)
  img:clear(app.pixelColor.rgba(0,0,0,0))
  local c = D.canvas(img)
  local function wall(x,y,w,h,color)
    c.rect(x,y,w,h,color or stone)
    c.rect(x+w-3,y,3,h,shade)
    for yy=y+6,y+h-1,7 do
      c.rect(x,yy,w,1,shade,65)
      for xx=x+(yy%2)*4, x+w-2,11 do c.rect(xx,yy-5,1,5,shade,60) end
    end
  end
  local function window(x,y,w,h)
    c.rect(x-1,y-1,w+2,h+2,light)
    c.rect(x,y,w,h,dark)
    c.rect(x+math.floor(w/2),y,1,h,stone)
    c.rect(x,y+math.floor(h/2),w,1,stone)
  end
  local function arch(x,y,w,h)
    c.ellipse(x+w/2,y+w/2,w/2,w/2,light)
    c.rect(x,y+w/2,w,h-w/2,light)
    c.ellipse(x+w/2,y+w/2,w/2-3,w/2-3,dark)
    c.rect(x+3,y+w/2,w-6,h-w/2,dark)
  end
  local function triangle(x,y,w,h,color)
    for yy=0,h-1 do
      local half=math.floor(w/2*yy/h)
      c.rect(x+math.floor(w/2)-half,y+yy,half*2+1,1,color)
    end
  end
  local function clock(x,y,r)
    c.ellipse(x,y,r+2,r+2,shade)
    c.ellipse(x,y,r,r, "#f3e8cd")
    c.rect(x,y-r+2,1,r-1,dark); c.rect(x,y,math.floor(r*.65),1,dark)
  end
  local function dome(x,y,w,h)
    c.ellipse(x+w/2,y+h,w/2,h,roof)
    c.rect(x,y+h,w,4,shade)
    for i=1,4 do c.rect(x+i*w/5,y+h/2,1,h/2,light,100) end
  end
  c.ellipse(84,134,72,7,"#718365",75)
  if id=="derby" then
    wall(62,78,83,54); triangle(57,58,94,22,roof)
    for x=76,130,18 do arch(x,93,10,24) end
    wall(20,25,38,107,light)
    for x=18,54,36 do wall(x,20,6,112,light); c.rect(x,11,6,10,stone) end
    c.rect(20,24,38,5,shade); c.rect(20,69,38,4,shade)
    for x=27,45,18 do arch(x,35,7,25) end
    clock(39,85,9); arch(31,110,16,22)
    for x=22,52,10 do c.rect(x,18,5,7,stone) end
  elseif id=="nottingham" then
    wall(14,87,132,45); c.rect(10,83,140,5,light)
    dome(53,30,54,28); wall(60,61,40,19)
    c.rect(76,18,8,14,stone); c.rect(79,9,2,9,dark)
    triangle(43,68,74,19,light)
    for x=23,137,19 do window(x,96,8,22) end
    for x=49,109,12 do c.rect(x,89,5,35,light) end
    c.rect(42,125,77,4,shade); c.rect(38,130,85,4,light)
  elseif id=="leeds" then
    wall(10,89,140,43); c.rect(8,84,144,6,light)
    wall(62,32,36,58,light); dome(62,13,36,16)
    c.rect(76,5,8,10,roof); clock(80,50,10)
    for x=67,91,8 do window(x,68,4,13) end
    triangle(39,70,82,18,light)
    for x=19,139,15 do c.rect(x,91,5,34,light); window(x+6,97,6,19) end
    c.rect(36,125,89,4,shade); c.rect(30,130,101,4,light)
  elseif id=="cardiff" then
    -- Norman keep above a grassy motte, with its irregular polygonal walls.
    for yy=91,137 do c.rect(80-(yy-65),yy,(yy-65)*2,1,"#81966b") end
    wall(32,51,96,49); wall(42,36,76,62,light)
    for x=40,116,12 do wall(x,29,7,12,light) end
    for x=31,127,12 do wall(x,45,7,12) end
    for x=49,109,20 do window(x,53,5,15) end
    arch(71,70,18,29)
    for yy=101,132,5 do c.rect(73-(yy-101)/5,yy,15+(yy-101)/3,3,stone) end
    c.rect(111,12,1,18,dark); c.rect(112,13,13,7,"#a65346")
  elseif id=="reading" then
    -- Roofless abbey ruins: broken flint walls and the tall surviving arches.
    wall(16,70,23,62); wall(122,54,23,78)
    wall(35,51,90,81)
    for x=41,103,31 do arch(x,69,24,63) end
    for x=16,138,17 do wall(x,45+(x%3)*8,9,20) end
    for x=20,138,13 do c.rect(x,104+(x%4)*5,3,2,light) end
    c.rect(12,129,140,4,shade)
    c.rect(50,128,12,5,"#81966b"); c.rect(116,125,9,8,"#81966b")
  elseif id=="london" then
    wall(17,99,126,33); triangle(12,87,136,14,roof)
    wall(61,40,38,92,light)
    triangle(58,8,44,29,roof); c.rect(77,1,6,12,dark)
    c.rect(57,37,46,5,shade); c.rect(58,70,44,5,shade)
    clock(80,55,12)
    for x=63,95,8 do c.rect(x,78,2,50,shade) end
    for x=24,132,12 do window(x,107,5,18) end
    for x=58,98,40 do c.rect(x,29,4,105,stone) end
  elseif id=="oxford" then
    wall(33,79,94,53); dome(34,31,92,42)
    wall(70,20,20,14,light); dome(69,11,22,8)
    c.rect(78,6,4,6,shade)
    c.rect(29,76,102,6,light); c.rect(29,105,102,4,shade)
    for x=40,112,18 do arch(x,85,12,18); c.rect(x-4,82,4,47,light); window(x,113,10,15) end
    c.rect(26,130,108,4,light)
  elseif id=="cotswolds" then
    for i=0,3 do
      local x=7+i*36; local y=77-i*7
      wall(x,y,38,132-y,light)
      triangle(x-4,y-30,46,33,roof)
      wall(x+26,y-27,7,16)
      window(x+6,y+9,8,11); window(x+23,y+9,7,11)
      c.rect(x+17,112,10,20,"#6b7767")
      for yy=y-22,y,5 do c.rect(x+12-(yy-y+22)/2,yy,20+(yy-y+22),1,shade,80) end
    end
    c.rect(3,136,154,4,"#7ea99f"); c.rect(11,136,134,1,"#b3cec1")
    for x=7,150,19 do c.rect(x,129,7,4,"#81966b") end
  end
  img:saveAs("public/village/landmarks/"..id..".png")
end
