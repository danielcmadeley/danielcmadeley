-- Country details in unused rows of the shared atlas (74–79).
return function(image, D)
  local function at(x,y) return D.canvas(image,x*16,y*16) end
  for v=0,1 do
    local c=at(v,74); c.rect(0,0,16,16,v==0 and '#788961' or '#87936c')
    for k=0,(v==0 and 9 or 3) do
      local x,y=math.floor(D.hash(k,1,v)*16),math.floor(D.hash(k,2,v)*16)
      c.px(x,y,v==0 and '#a88b9e' or '#a5af82'); c.px(x,y+1,'#657657')
    end
  end
  local c=at(2,74) -- gritstone edge
  c.rect(0,4,16,12,'#7a7766'); c.rect(0,3,16,4,'#b7ac8b'); c.rect(2,1,11,4,'#b7ac8b'); c.rect(3,1,9,1,'#d2c9ad')
  c.rect(0,8,16,1,'#555f53'); c.rect(5,4,1,4,'#626b59'); c.rect(11,9,1,6,'#555f53'); c.rect(0,14,16,2,'#53654d')
  c=at(3,74) -- dry stone wall
  c.rect(0,5,16,10,'#8d9181'); c.rect(0,4,16,3,'#d2d0b5')
  for y=8,14,3 do c.rect(0,y,16,1,'#656f60'); c.rect((y*3)%13,y-2,1,2,'#656f60') end
  for x=1,15,3 do c.rect(x,2,2,3,'#bbbca3') end
  c=at(4,74) -- river stones: full walkable tile with visible water in the seams
  c.rect(0,0,16,16,'#789d91'); c.rect(0,5,16,1,'#a9c1a5')
  c.rect(1,3,13,10,'#949c85'); c.rect(2,2,11,9,'#d6d1af'); c.rect(3,3,9,1,'#ece5c9')
  c=at(5,74) -- trig point
  c.ellipse(8,14,7,2,'#55664e',120); c.rect(4,5,8,9,'#bcbda4'); c.rect(5,3,6,3,'#dedcc1')
  c.rect(4,12,8,2,'#939d85'); c.rect(6,1,4,3,'#edf0d8'); c.px(8,2,'#6b7763')
  c=at(0,75) -- tent 2x2
  c.ellipse(16,29,15,3,'#4d6551',110)
  for y=0,23 do c.rect(15-math.floor(y*.6),4+y,2+math.floor(y*.6)*2,1,'#c98b59') end
  for y=0,18 do c.rect(15-math.floor(y*.35),9+y,2+math.floor(y*.35)*2,1,'#4e6657') end
  c.rect(3,27,26,2,'#845d43'); c.rect(15,5,2,23,'#e7bb78')
  c=at(2,75) -- hay bales 2x2
  for _,p in ipairs({{1,15},{15,15},{8,4}}) do
    c.rect(p[1],p[2],14,12,'#b29858'); c.rect(p[1],p[2],14,2,'#dfc57f')
    c.rect(p[1]+3,p[2],1,12,'#8d784b'); c.rect(p[1]+10,p[2],1,12,'#8d784b')
    c.rect(p[1]+1,p[2]+10,12,1,'#9a814f')
  end
  c=at(0,77) -- picnic table 2x1
  c.rect(4,5,24,6,'#ac8c59'); c.rect(4,5,24,1,'#d1b477'); c.rect(7,11,2,5,'#64543c'); c.rect(23,11,2,5,'#64543c')
  c.rect(1,12,30,2,'#ac8c59'); c.rect(10,3,4,3,'#e2d5b5'); c.rect(20,2,2,4,'#758b67')
  c=at(2,77) -- trail marker
  c.rect(7,3,2,13,'#786344'); c.rect(1,2,13,5,'#d7c692'); c.rect(2,3,7,1,'#58704e'); c.rect(10,4,3,1,'#58704e')
  c=at(3,77) -- boot prints, walkable
  c.rect(4,3,2,4,'#877e61',110); c.rect(9,9,2,4,'#877e61',110)
end
