-- Conservation work and construction technology within the Cotswolds village.
-- Applied after cotswolds.lua. Church overlays retain its existing solid footprint.
return function(image, D, P)
  local function c(col,row) return D.canvas(image,col*16,row*16) end
  local steel, bright, dark = '#7b8c8e', '#c5cfbf', '#465a58'
  local function tube(a,x,y,h)
    a.rect(x,y,2,h,steel); a.rect(x,y,1,h,bright)
  end
  local church=c(0,68)
  -- Four scaffold lifts, slender tubes, couplers, guardrails and timber decks.
  -- Clock and public doorway remain visible through the open bays.
  for _,x in ipairs({1,49}) do
    tube(church,x,1,125); church.rect(x-1,124,4,3,dark)
  end
  for _,y in ipairs({21,52,84,115}) do
    church.rect(0,y,54,3,P.woodDark); church.rect(0,y,54,1,P.wood)
    church.rect(1,y-13,50,1,bright); church.rect(1,y-7,50,1,steel)
    for _,x in ipairs({1,49}) do church.rect(x-1,y-1,4,3,dark); church.px(x,y-1,bright) end
    -- Braces are confined to the side bay so the clock face stays legible.
    for i=0,24 do church.px(40+i//3,y-25+i,steel) end
  end
  -- Access ladder and restrained green debris netting on the right-hand bay.
  for _,x in ipairs({42,48}) do church.rect(x,28,1,82,bright) end
  for y=29,107,5 do church.rect(42,y,7,1,steel) end
  for y=25,112 do for x=51,57 do
    if (x+y)%3==0 then church.px(x,y,'#608777',150) end
  end end
  -- Small fixed hoist, visibly attached to the scaffold instead of a tower crane.
  tube(church,50,1,18); church.rect(50,1,21,2,P.hazard)
  church.rect(69,3,1,26,dark); church.rect(65,29,9,4,P.hazard)
  church.rect(68,33,2,3,dark); church.rect(67,36,3,1,dark)
  -- Slates lifted from part of the nave, exposing battens and rafters.
  for y=42,65 do
    local left=109-(y-42)//3
    church.rect(left,y,24,1,'#746b56')
    if y%5==0 then church.rect(left,y,24,2,'#b9a078') end
    for x=left,132 do if x%8==0 then church.px(x,y,'#cfb58a') end end
  end
  church.rect(104,67,32,2,P.roofSageDark)
  -- Wireless monitoring nodes on the tower and nave.
  for _,p in ipairs({{10,82},{83,117}}) do
    church.rect(p[1],p[2],4,4,P.robot); church.px(p[1]+2,p[2]+1,P.neon)
    church.rect(p[1]+1,p[2]-3,1,3,steel)
  end

  -- Site information screen: a little wireframe church / digital twin.
  local board=c(0,91)
  board.ellipse(16,30,15,2,P.shadow)
  board.rect(4,20,3,11,dark); board.rect(25,20,3,11,dark)
  board.rect(1,2,30,22,dark); board.rect(3,4,26,18,'#244b48')
  board.rect(5,6,6,12,P.neonDark); board.rect(6,7,4,10,'#244b48')
  board.rect(11,12,14,6,P.neonDark); board.rect(12,13,12,4,'#244b48')
  for i=0,7 do board.px(11+i,12-i//2,P.neon); board.px(25-i,12-i//2,P.neon) end
  board.rect(5,20,10,1,P.neon); board.rect(18,20,5,1,P.hazard)
  board.rect(1,2,30,2,P.robotShade)
  -- Reclaimed slate pallet and dressed limestone blocks, two tiles each.
  local slate=c(2,91)
  slate.rect(1,13,30,3,P.woodDark); slate.rect(3,14,3,2,P.wood); slate.rect(25,14,3,2,P.wood)
  for y=3,11,3 do
    slate.rect(3,y,26,3,P.slateRoofDark); slate.rect(3,y,26,1,P.slateRoofLight)
    for x=8,25,8 do slate.rect(x,y,1,3,steel) end
  end
  local stone=c(4,91)
  stone.rect(1,13,30,3,P.woodDark)
  for y=3,10,7 do for x=2,23,10 do
    stone.rect(x,y,9,6,'#cbbb95'); stone.rect(x,y,9,1,'#e8d7af'); stone.rect(x,y,1,6,'#d6c49c')
  end end
  -- Robotic total station: tripod, rotating head, screen and lens.
  local survey=c(6,91)
  survey.ellipse(8,30,7,2,P.shadow)
  for i=0,17 do survey.px(8-i//3,12+i,P.hazard); survey.px(8+i//3,12+i,P.hazard) end
  survey.rect(7,12,2,18,steel); survey.rect(4,11,8,3,dark)
  survey.rect(4,4,8,7,P.robot); survey.rect(4,4,8,1,P.hazard)
  survey.rect(9,6,4,4,dark); survey.px(11,7,P.neon); survey.rect(5,6,3,2,P.neonDark)
  survey.rect(7,1,1,3,steel)
  local cone=c(7,91)
  cone.rect(2,13,12,2,dark)
  for y=3,12 do cone.rect(7-(y-3)//3,y,2+2*((y-3)//3),1,(y==7 or y==8) and P.paper or P.primer) end
  -- Low temporary barriers (collision belongs to the feet, not the open sky).
  local barrier=c(8,91)
  barrier.rect(2,3,28,7,P.primer); barrier.rect(2,3,28,1,P.flowerTerracotta)
  for x=4,27,7 do barrier.rect(x,5,4,3,P.paper) end
  barrier.rect(4,10,2,5,dark); barrier.rect(26,10,2,5,dark)
  barrier.rect(1,14,8,1,dark); barrier.rect(23,14,8,1,dark)
  -- Charging pad with a modest solar canopy, teal status indicators.
  local dock=c(10,91)
  dock.rect(1,24,30,7,P.concreteDark); dock.rect(2,25,28,4,P.slateMid)
  dock.rect(4,13,2,12,steel); dock.rect(26,13,2,12,steel)
  dock.rect(1,4,30,10,dark); dock.rect(3,5,26,7,'#4c6d7b')
  for x=3,28,6 do dock.rect(x,5,1,7,'#9aaeb2') end
  dock.rect(3,8,26,1,'#9aaeb2'); dock.rect(7,27,18,1,P.neonDark)
  dock.rect(12,19,8,5,P.robot); dock.px(18,20,P.neon)
  -- Outdoor robot maintenance bench with plans and a laptop.
  local bench=c(12,91)
  bench.rect(3,22,42,3,P.wood); bench.rect(5,25,3,7,dark); bench.rect(40,25,3,7,dark)
  bench.rect(6,16,19,6,P.paper); bench.rect(8,18,12,1,P.royalLight)
  bench.rect(30,10,13,11,dark); bench.rect(31,11,11,8,'#427f78')
  bench.rect(33,13,7,1,P.neon); bench.rect(33,15,4,1,P.neon)
  bench.rect(28,21,17,1,P.robotShade); bench.rect(9,26,27,4,P.woodDark)
end
