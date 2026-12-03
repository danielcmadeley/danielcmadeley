const {
  Cam, disposer, facing, fillet, fit, mk, open, pointer, poly, prism, proj,
  put, register, rings, solid, tdone, tset, tval, tween, unproj,
} = HL;

const edges = [0, 49, 110, 144];
const depth = 75;
const eaves = 42;
const ridge = [61, 67, 57];
const rest = [5, 2, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let spread = value;
  let active = -1;
  const camera = Cam(45, 0.5, 1.8);
  fit(camera, [[-8, -7, -5], [152, 82, 0], [0, 0, 73], [144, 75, 73]], 200, 166);
  const project = proj(camera);
  const front = facing(camera);
  const group = mk("g", {}, svg);
  const [base, inset] = rings(-8, -7, 152, 82, 4, 2);
  put(solid(group), prism(project, front, base, inset, -5, 0));

  function drawFrame(y) {
    const points = [[0, y, 0], [0, y, eaves]];
    for (let i = 0; i < ridge.length; i++) {
      const right = edges[i + 1];
      points.push([(edges[i] + right) / 2, y, ridge[i]], [right, y, eaves], [right, y, 0]);
      if (i < ridge.length - 1) points.push([right, y, eaves]);
    }
    mk("path", { d: open(points.map(point => project(...point))), class: "nf lo" }, group);
  }
  drawFrame(0);
  drawFrame(depth);

  const roofs = ridge.map((top, index) => {
    const left = edges[index];
    const right = edges[index + 1];
    const mid = (left + right) / 2;
    const layers = mk("g", {}, group);
    const far = mk("path", { class: "sil" }, layers);
    const near = mk("path", { class: "sil" }, layers);
    const seam = mk("path", { class: "nf lo" }, layers);
    const lift = tween(rest[index]);
    let last;
    function draw(height) {
      if (height === last) return;
      last = height;
      const lip = eaves + height;
      const peak = top + height;
      const corners = [
        project(left, 0, lip), project(mid, 0, peak), project(right, 0, lip),
        project(left, depth, lip), project(mid, depth, peak), project(right, depth, lip),
      ];
      const face = (ids) => poly(fillet(ids.map(i => corners[i]), [1.8, 1.8, 1.8, 1.8]));
      far.setAttribute("d", face([0, 1, 4, 3]));
      near.setAttribute("d", face([1, 2, 5, 4]));
      seam.setAttribute("d", open([project(mid + 2, 3, peak - 1), project(mid + 2, depth - 3, peak - 1)]));
    }
    function highlight(on) {
      far.classList.toggle("hi", on);
      near.classList.toggle("hi", on);
    }
    draw(rest[index]);
    highlight(index === 0);
    return { lift, draw, highlight };
  });
  const clock = register(stage, (_dt, now) => {
    let moving = false;
    for (const roof of roofs) {
      roof.draw(tval(roof.lift, now));
      if (!tdone(roof.lift, now)) moving = true;
    }
    return moving;
  });
  bag.add(clock.unregister);

  function pick(index) {
    if (active === index) return;
    const previous = active;
    active = index;
    const from = index < 0 ? previous : index;
    const now = performance.now();
    roofs.forEach((roof, i) => {
      const distance = Math.abs(i - from);
      const rise = index < 0 ? 0 : [13, 6, 2][distance];
      tset(roof.lift, rest[i] + rise, now, distance * spread);
      roof.highlight(i === (index < 0 ? 0 : index));
    });
    read.textContent = index < 0 ? "rest" : index === 0 ? "left upwind" : "right upwind";
    clock.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => {
      const [across, along] = unproj(camera, x, y, 55);
      pick(across < -20 || across > 165 || along < -33 || along > 108 ? -1 : across < 75 ? 0 : 2);
    },
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: next => { spread = next; }, destroy: bag.dispose };
}

hairline({
  name: "wind-spans",
  means: "Reverse the wind over a roof model: its upwind bay lifts first, and its neighbours follow.",
  rules: [1, 2, 4, 6, 7, 8],
  range: [30, 45, 60],
  tour: [[134, 105], [258, 166], null],
  mount,
});
