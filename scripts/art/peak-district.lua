-- Mam Tor as a miniature landscape in the existing village palette.
local D=dofile('scripts/art/draw.lua')
local image=Image(160,144,ColorMode.RGB)
image:clear(app.pixelColor.rgba(0,0,0,0))
local c=D.canvas(image)
c.ellipse(80,131,76,8,'#53684e',100)
-- The rounded ridge, terraced contours and a pale winding summit path.
for y=0,98 do
  local width=math.floor(17+y*.61)
  c.rect(80-width,30+y,width*2,1,y<24 and '#9aa773' or y<54 and '#859765' or '#71865b')
end
for y=58,120,18 do
  local width=math.floor(17+(y-30)*.61)
  c.rect(80-width,y,width*2,2,'#5d7951')
  c.rect(81-width,y+2,width*2-2,1,'#a4ae7b')
end
for y=41,128 do
  local x=math.floor(80+math.sin(y/13)*(y-35)*.25)
  c.rect(x,y,4,1,'#d3c5a0'); c.px(x+4,y,'#ada482')
end
for k=0,95 do
  local x,y=math.floor(D.hash(k,0,9)*150),math.floor(50+D.hash(k,1,9)*76)
  if math.abs(x-80)<17+(y-30)*.57 and math.abs(x-80)>8 then c.px(x,y,'#b0b985'); c.px(x+1,y,'#637e55') end
end
-- Summit trig pillar and a couple of resting stones.
c.rect(76,24,8,14,'#b7bda1'); c.rect(78,21,4,4,'#e7e5ca'); c.rect(76,24,8,2,'#d7d8bc')
c.rect(79,19,2,3,'#5d6b59')
c.rect(32,113,9,5,'#bab69a'); c.rect(115,115,14,6,'#a7ad91'); c.rect(116,114,11,2,'#d2ceb0')
local spr=Sprite(160,144,ColorMode.RGB)
spr:newCel(spr.layers[1],1,image,Point(0,0))
spr:saveAs('art/peak-district.aseprite')
image:saveAs('public/village/landmarks/peak-district.png')
