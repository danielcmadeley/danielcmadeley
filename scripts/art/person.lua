-- Shared 16×24 person drawing for the engineer and villagers.
-- draw(c, pose, step, look): pose is "down", "up" or "side" (facing right);
-- step is 0-3 (stand, left step, stand, right step). `look` supplies colours and
-- optional hat/detail functions so each character keeps one body and walk cycle.
return function(P)
  local function frontBody(c, step, back, look)
    -- Arms swing opposite to the stepping leg.
    local leftHand = step == 3 and 18 or step == 1 and 16 or 17
    local rightHand = step == 1 and 18 or step == 3 and 16 or 17
    c.rect(3, 12, 1, leftHand - 12, look.shirtDark); c.px(3, leftHand, look.skinShade)
    c.rect(12, 12, 1, rightHand - 12, look.shirtDark); c.px(12, rightHand, look.skinShade)
    c.rect(4, 12, 8, 6, look.shirt)
    c.rect(4, 12, 1, 6, look.shirtDark); c.rect(11, 12, 1, 6, look.shirtDark)
    if back then
      if look.back then look.back(c) end
    elseif look.front then
      look.front(c)
    end
    c.rect(4, 17, 8, 1, look.trousersDark) -- belt
    -- Legs: the stepping leg lifts one pixel.
    local function leg(x, lifted)
      local top = lifted and 17 or 18
      c.rect(x, top, 2, 3, look.trousers); c.rect(x, top + 3, 2, 2, look.shoe)
      if look.sock then c.rect(x, top + 2, 2, 1, look.sock) end
      if look.sole then c.rect(x, top + 4, 2, 1, look.sole) end
    end
    leg(5, step == 1); leg(9, step == 3)
    c.rect(7, 18, 2, 2, look.trousersDark)
    if look.skirt then c.rect(4, 17, 8, 3, look.trousers); c.rect(4, 19, 8, 1, look.trousersDark) end
  end

  local function hairTop(c, look)
    if not look.hat then c.rect(5, 3, 6, 1, look.hair); c.rect(4, 4, 8, 2, look.hair) end
  end

  local function down(c, step, look)
    frontBody(c, step, false, look)
    c.rect(4, 6, 8, 6, look.skin)
    c.px(4, 11, look.skinShade, 0); c.px(11, 11, look.skinShade, 0)
    c.rect(5, 11, 6, 1, look.skinShade)
    c.rect(4, 6, 1, 2, look.hair); c.rect(11, 6, 1, 2, look.hair)
    c.px(6, 8, P.eye); c.px(9, 8, P.eye)
    c.px(5, 9, P.flowerTerracotta, 110); c.px(10, 9, P.flowerTerracotta, 110)
    if look.glasses then c.rect(5, 8, 2, 1, P.ink, 160); c.rect(9, 8, 2, 1, P.ink, 160); c.px(7, 7, P.ink, 120); c.px(8, 7, P.ink, 120) end
    hairTop(c, look)
    if look.hat then look.hat(c, "front") end
  end

  local function up(c, step, look)
    frontBody(c, step, true, look)
    c.rect(4, 6, 8, 5, look.hair); c.rect(5, 10, 6, 1, look.hair)
    c.rect(6, 11, 4, 1, look.skinShade)
    hairTop(c, look)
    if look.hat then look.hat(c, "back") end
  end

  local function side(c, step, look)
    -- Legs: back leg darker. Steps 1 and 3 stride in opposite phases.
    if step == 0 or step == 2 then
      c.rect(6, 18, 2, 4, look.trousersDark); c.rect(8, 18, 2, 4, look.trousers)
      c.rect(6, 22, 5, 1, look.shoe)
      if look.sock then c.rect(6, 21, 4, 1, look.sock) end
    else
      local fx, bx = 9, 5
      local front, back = look.trousers, look.trousersDark
      if step == 3 then front, back = look.trousersDark, look.trousers end
      c.rect(bx, 18, 2, 4, back); c.rect(bx - 1, 22, 3, 1, look.shoe)
      c.rect(fx, 18, 2, 4, front); c.rect(fx, 22, 3, 1, look.shoe)
      if look.sock then c.rect(bx, 21, 2, 1, look.sock); c.rect(fx, 21, 2, 1, look.sock) end
      c.rect(7, 18, 2, 1, look.trousers)
    end
    c.rect(5, 12, 6, 6, look.shirt); c.rect(5, 12, 1, 6, look.shirtDark)
    if look.sideDetail then look.sideDetail(c) end
    c.rect(5, 17, 6, 1, look.trousersDark)
    if look.skirt then c.rect(5, 17, 6, 3, look.trousers); c.rect(5, 19, 6, 1, look.trousersDark) end
    -- Arm swings forward and back.
    if step == 1 then c.rect(8, 12, 2, 4, look.shirtDark); c.px(10, 16, look.skinShade)
    elseif step == 3 then c.rect(6, 12, 2, 4, look.shirtDark); c.px(5, 16, look.skinShade)
    else c.rect(7, 12, 2, 5, look.shirtDark); c.px(7, 17, look.skinShade) end
    c.rect(5, 6, 7, 6, look.skin); c.rect(6, 11, 5, 1, look.skinShade)
    c.rect(4, 6, 3, 3, look.hair); c.rect(5, 9, 1, 2, look.hair)
    c.px(7, 8, look.skinShade) -- ear
    c.px(10, 8, P.eye)
    if look.glasses then c.rect(9, 8, 3, 1, P.ink, 150); c.px(8, 7, P.ink, 120) end
    c.px(12, 9, look.skin)
    if not look.hat then c.rect(5, 4, 7, 2, look.hair); c.rect(6, 3, 5, 1, look.hair) end
    if look.hat then look.hat(c, "side") end
  end

  local poses = { down = down, up = up, side = side }
  return function(c, pose, step, look)
    c.ellipse(8, 22.5, 5, 1.6, P.ink, 45)
    poses[pose](c, step, look)
  end
end
