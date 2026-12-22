import { force, length } from '../lib/hall';
import { projectRoof } from '../lib/preview-roof';
import { along, answers, beat, clamp, house, lerp, spans } from '../lib/house';
import { puppets } from '../lib/puppets';
import { setupShell } from './story-shell';

type Model = ReturnType<typeof answers>;
/** `look` is what the robot watches when that isn't the ball.
 * `over` and `under` hide the part of the ball still inside a pipe, funnel or hole. `behind` hides it to the left. */
type Point = { x: number; y: number; hide?: boolean; over?: number; under?: number; behind?: number; size?: number; look?: { x: number; y: number } };
/** A room is a pure function of time, so it can run forwards, backwards or stop anywhere. */
type Room = { rest: number; duration: number; run: (t: number, model: Model) => Point };

const mouth = 92, floor = 970, radius = 37;
const cast = ['roof', 'forces', 'analysis', 'constraints', 'spreadsheet', 'fabrication', 'check', 'hall'].map(id => puppets[id]);
/** On between `a` and `d`, easing in to `b` and out from `c`. */
const during = (t: number, a: number, b: number, c: number, d: number) => beat(t, a, b) * (1 - beat(t, c, d));
/** One smooth there-and-back. */
const bump = (t: number, a: number, b: number) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI) ** 2;
const wave = (t: number, times: number) => Math.sin(t * times * Math.PI * 2);
const between = (a: { x: number; y: number }, b: { x: number; y: number }, n: number) => ({ x: lerp(a.x, b.x, n), y: lerp(a.y, b.y, n) });

export function setupHouse(root: HTMLElement) {
  const ball = root.querySelector<HTMLElement>('[data-ball]')!;
  const roll = ball.querySelector<HTMLElement>('div')!;
  const building = root.querySelector<HTMLElement>('.building')!;
  const drawings = [...root.querySelectorAll<SVGSVGElement>('svg[data-room]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const get = (room: number, name: string) => drawings[room].querySelector<SVGElement>(`[data-${name}]`)!;
  const set = (el: Element, name: string, value: string | number) => el.setAttribute(name, String(value));
  const old = answers(20);
  let turn = 37 * Math.PI / 180, held: number | null = null;

  const halls = drawings.map(drawing => {
    const group = drawing.querySelector<SVGGElement>('[data-hall]');
    if (!group) return null;
    const [cx, cy, k] = group.dataset.hall!.split(',').map(Number);
    return { group, cx, cy, k, paths: [...group.querySelectorAll<SVGPathElement>('[data-path]')], pins: [...group.querySelectorAll<SVGGElement>('[data-at]')], metres: group.querySelector('[data-metres]')! };
  });
  /** Redraw the hall on this floor's surface. Returns where the right-hand eave is, in the room. */
  function draw(room: number, span: number, spread = 0) {
    const hall = halls[room]!, roof = projectRoof(span, turn, spread);
    hall.paths.forEach(path => set(path, 'd', roof.paths[path.dataset.path as keyof typeof roof.paths]));
    hall.pins.forEach(pin => {
      const at = pin.dataset.at!;
      const point = at === 'label' ? roof.label : at.startsWith('node') ? roof.nodes[+at.slice(4)] : roof.marks[at as keyof typeof roof.marks];
      set(pin, 'transform', `translate(${point.join(' ')})`);
    });
    hall.metres.textContent = `${Math.round(span)} m`;
    const [x, y] = roof.nodes[2];
    return { x: hall.cx + (x - 390) * hall.k, y: hall.cy + (y - 340) * hall.k, axis: roof.axis };
  }

  const limbs = drawings.map((drawing, index) => new Map([...cast[index].parts, ...(cast[index].body ? [cast[index].body!] : [])]
    .map(part => [part.name, { joint: part.joint, el: drawing.querySelector<SVGGElement>(`[data-part=${part.name}]`)! }])));
  /** Turn one part of a robot about its joint. Zero is always the painting as it was painted. */
  function bend(room: number, name: string, degrees: number, x = 0, y = 0) {
    const { el, joint } = limbs[room].get(name)!;
    set(el, 'transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${degrees.toFixed(2)} ${joint.join(' ')})`);
  }
  /** How far a robot would tip its head to look straight at something. */
  function tip(room: number, { x, y }: { x: number; y: number }) {
    const { facing, eyes: [[ex, ey]] } = cast[room];
    return facing * Math.atan2(y - ey, Math.max(90, (x - ex) * facing)) * 57.3 * .3;
  }

  const rooms: Room[] = [
    { rest: 0, duration: 850, run(t) {
      const gone = t > .06;
      // Without the weight the rod springs up, and the end of the line goes with it.
      const u = Math.max(0, t - .06), spring = -3.4 * (1 - Math.exp(-6 * u) * Math.cos(24 * u)), a = spring / 57.3, [jx, jy] = cast[0].parts[0].joint;
      bend(0, 'arm', spring);
      const x = jx + (765 - jx) * Math.cos(a) - (136 - jy) * Math.sin(a), y = jy + (765 - jx) * Math.sin(a) + (136 - jy) * Math.cos(a);
      set(get(0, 'thread'), 'd', gone ? `M${x} ${y}v70q0 16 12 14` : 'M765 136V262');
      return { ...along(t, [[0, 765, 290], [.06, 765, 290], [.8, 765, 480, 'fall']]), under: 409, size: .72 };
    } },
    { rest: .84, duration: 4600, run(t, m) {
      // The pencil hangs from the ball, so whatever the ball does the pencil does too.
      const kn = m.tie * beat(t, .2, .74), x = house.ruler.x + kn * house.ruler.k, lift = beat(t, .84, .88) * 14;
      draw(1, m.spanM);
      // It conducts while the pencil draws.
      bend(1, 'arm', during(t, .16, .26, .7, .82) * (22 + 7 * wave(t, 9)));
      set(get(1, 'reveal'), 'width', Math.max(0, lerp(0, 600, beat(t, .2, .76))));
      set(get(1, 'pull'), 'd', `M${house.ruler.x} 590H${x}`);
      set(get(1, 'pencil'), 'transform', `translate(${x} ${590 - lift})`);
      set(get(1, 'string'), 'd', `M${x + 105} 200V${476 - lift}`);
      get(1, 'string').style.opacity = String(beat(t, .09, .12));
      const read = get(1, 'read');
      read.textContent = `${force(kn)} kN`;
      read.style.opacity = String(beat(t, .22, .27));
      const end = house.ruler.x + 105 + m.tie * house.ruler.k;
      if (t >= .2 && t <= .84) return { x: x + 105, y: 163 };
      return { ...along(t, [[0, 435, 30], [.1, 435, 163, 'fall'], [.15, 435, 146], [.2, 435, 163, 'fall'], [.84, end, 163], [.93, 868, 925, 'fall'], [1, 868, 1010, 'fall']]), over: mouth, under: floor };
    } },
    { rest: .9, duration: 4800, run(t, m) {
      const busy = beat(t, .14, .64);
      drawings[2].querySelectorAll('[data-reel]').forEach((reel, i) => set(reel, 'transform', `rotate(${busy * 1440 * (i ? 1 : .86)})`));
      draw(2, m.spanM);
      bend(2, 'arm', during(t, .14, .2, .58, .66) * 3.2 * wave(t, 14) + bump(t, .66, .84) * 6);
      const page = { x: 640, y: lerp(300, 640, beat(t, .2, .56)) };
      // A line printer works from the top down, in steps.
      set(get(2, 'reveal'), 'height', Math.round(beat(t, .2, .64) * 22) * 20);
      if (t < .14) return { ...along(t, [[0, 188, 30], [.14, 188, 420, 'fall']]), over: mouth, under: 367 };
      if (t < .58) return { x: 188, y: 420, hide: true, look: between({ x: 188, y: 420 }, page, beat(t, .14, .22)) };
      const out = along(t, [[.58, 270, 905], [.68, 400, 905], [.8, 655, 915, 'leap'], [.9, 690, 915], [1, 690, 1030, 'fall']]);
      return { ...out, look: between(page, out, beat(t, .58, .66)), behind: 322, under: floor };
    } },
    { rest: .84, duration: 4600, run(t, m) {
      const push = beat(t, .36, .72), span = held ?? lerp(20, m.spanM, push);
      const start = draw(3, 20), now = draw(3, span);
      bend(3, 'arm', during(t, .34, .4, .68, .74) * 4 * wave(t, 12));
      const inside = (p: { x: number; y: number }) => [p.x - 52, p.y - 8] as const;
      if (t >= .36 && t <= .72) { const [x, y] = inside(now); return { x, y }; }
      const from = inside(start), to = t > .72 ? inside(held === null ? now : draw(3, m.spanM)) : from;
      if (held !== null) draw(3, held);
      return { ...along(t, [[0, 420, 30], [.1, 420, 253, 'fall'], [.22, 520, 253, 'hop'], [.34, ...from, 'hop'], [.36, ...from], [.72, ...to], [.8, 862, 915, 'fall'], [.84, 872, 915], [1, 872, 1030, 'fall']]), over: mouth, under: floor };
    } },
    { rest: .8, duration: 4600, run(t, m) {
      const cell = (key: string, value: string, at: number) => {
        const row = drawings[4].querySelector<SVGElement>(`[data-row=${key}]`)!;
        row.querySelector('[data-value]')!.textContent = value;
        row.querySelector<SVGElement>('[data-hot]')!.style.opacity = String(t >= at ? 1 - beat(t, at + .1, at + .5) * .5 : 0);
      };
      cell('span', `${t >= .28 ? m.spanM : 20} m`, .28);
      cell('rafter', `${length(t >= .44 ? m.rafter : old.rafter)} m`, .44);
      cell('tie', `${force(t >= .6 ? m.tie : old.tie)} kN`, .6);
      // One tap for each bounce, landing with the ball.
      bend(4, 'arm', [.28, .44, .6, .76].reduce((sum, hit) => sum - 13 * bump(t, hit - .11, hit) + 4 * bump(t, hit, hit + .04), 0));
      return { ...along(t, [[0, 400, 30], [.12, 400, 193, 'fall'], [.28, 330, 822, 'hop'], [.44, 480, 822, 'leap'], [.6, 630, 822, 'leap'], [.76, 770, 822, 'leap'], [.8, 780, 822], [.92, 880, 925, 'hop'], [1, 880, 1030, 'fall']]), over: mouth, under: floor };
    } },
    { rest: .84, duration: 5000, run(t, m) {
      const cut = house.bench.x + m.rafter * house.bench.k, down = beat(t, .54, .62) * (1 - beat(t, .68, .76)), through = t >= .62;
      draw(5, m.spanM, beat(t, .12, .5));
      // It saws the air while the real blade does the cutting.
      const saw = during(t, .5, .55, .7, .78) * (1 + wave(t, 16));
      bend(5, 'arm', saw * 2.4, saw * 4, saw);
      set(get(5, 'kerf'), 'opacity', through ? 1 : 0);
      set(get(5, 'kerf').querySelector('.kerf')!, 'd', `M${cut} 656H730V687H${cut}Z`);
      set(get(5, 'offcut-clip'), 'x', cut);
      set(get(5, 'offcut-clip'), 'width', Math.max(0, 740 - cut));
      set(get(5, 'offcut'), 'transform', `translate(${beat(t, .64, .74) * 9} 0)`);
      const blade = get(5, 'blade');
      set(blade, 'transform', `translate(${cut} ${560 + down * 98})`);
      set(blade, 'opacity', beat(t, .48, .53) * (1 - beat(t, .76, .82)));
      set(get(5, 'teeth'), 'transform', `rotate(${t * 3000})`);
      set(get(5, 'stamp'), 'opacity', beat(t, .74, .77));
      return { ...along(t, [[0, 108, 30], [.12, 200, 628, 'fall'], [.5, cut - 74, 628], [.84, cut - 74, 628], [.89, cut - 30, 628], [.95, 705, 925, 'fall'], [1, 705, 1015, 'fall']]), over: mouth, under: floor };
    } },
    { rest: .24, duration: 6400, run(t, m) {
      const fresh = t >= .72;
      draw(6, fresh ? lerp(20, m.spanM, beat(t, .72, .8)) : 20);
      const out = along(t, [[.3, 499, 654], [.38, 499, 918, 'fall'], [.52, 322, 918, 'roll']]);
      set(get(6, 'old'), 'transform', `translate(${out.x} ${out.y}) scale(${lerp(1, .64, beat(t, .3, .38))}) rotate(${(out.x - 499) * 1.5})`);
      // The lens comes up for each new answer.
      bend(6, 'arm', 7 * bump(t, .08, .23) + 5 * bump(t, .3, .5) + 9 * bump(t, .66, .83));
      const says = get(6, 'says');
      says.textContent = `${force(fresh ? m.tie : old.tie)} kN`;
      says.classList.toggle('wrong', !fresh);
      says.style.opacity = String(t > .5 && !fresh ? .15 : beat(t, .12, .18));
      set(get(6, 'new'), 'opacity', t >= .68 && t < .9 ? 1 : 0);
      get(6, 'new-text').textContent = String(m.spanM);
      const at = along(t, [[0, 162, 30], [.12, 162, 516, 'fall'], [.54, 162, 516], [.68, 499, 654, 'leap'], [.9, 499, 654], [.96, 605, 920, 'fall'], [1, 605, 1010, 'fall']]);
      return { ...at, look: between(at, out, during(t, .26, .32, .52, .58)), hide: t >= .68 && t < .9, size: lerp(1, 1.5, beat(t, .56, .68)) * lerp(1, .667, beat(t, .9, .96)), over: mouth, under: floor };
    } },
    { rest: 1, duration: 6000, run(t, m) {
      get(7, 'hall-pull').textContent = `${force(m.tie)} kN`;
      // Eight steps, then it holds the pose it was painted in.
      const go = during(t, 0, .08, .86, 1), step = wave(t, 4), hop = Math.abs(step);
      bend(7, 'body', go * 5 * step, 0, go * -16 * hop);
      bend(7, 'arm', go * (12 * step - 2 * hop), go * 6);
      bend(7, 'arm2', go * (14 * step + 6 * hop));
      bend(7, 'leg', go * (16 * hop - 10));
      return { ...along(t, [[0, 250, 30], [.07, 250, 263, 'fall'], [.17, 48, 446, 'roll'], [.26, 26, 905, 'fall'], [.5, 462, 900], [1, 462, 900]]), over: mouth };
    } },
  ];

  let model = answers(24), room = 0, t = 0, goal = 0, cleared = false, clock = 0;
  const done = rooms.map(() => -1);
  const rest = (index: number) => index === 6 && cleared ? .84 : rooms[index].rest;

  /** How each head is tipped in the painting, when the ball is at rest. */
  let level = rooms.map(() => 0);
  const measure = () => { level = rooms.map((item, index) => { const point = item.run(item.rest, model); return tip(index, point.look ?? point); }); };
  function show(index: number, time: number) {
    done[index] = time;
    const point = rooms[index].run(time, model);
    const nod = index === 7 ? during(time, 0, .08, .86, 1) * -6 * wave(time, 4) : 0;
    bend(index, 'head', clamp(tip(index, point.look ?? point) - level[index], -9, 9) + nod);
    return point;
  }
  function place() {
    const home = show(room, rest(room)), point = show(room, t);
    const matrix = drawings[room].getScreenCTM();
    if (!matrix) return;
    const scale = matrix.a, half = radius * (point.size ?? 1), box = building.getBoundingClientRect(), px = (n: number) => `${Math.max(0, n * scale)}px`;
    ball.hidden = !!point.hide;
    ball.style.width = ball.style.height = `${half * 2 * scale}px`;
    ball.style.fontSize = `${half * .8 * scale}px`;
    ball.style.transform = `translate3d(${matrix.e + (point.x - half) * scale - box.left}px,${matrix.f + (point.y - half) * scale - box.top}px,0)`;
    ball.style.clipPath = `inset(${px((point.over ?? -1e3) - point.y + half)} 0 ${px(point.y + half - (point.under ?? 1e4))} ${px((point.behind ?? -1e3) - point.x + half)})`;
    // It rolls with the distance it has covered and always comes to rest the right way up.
    roll.style.transform = `rotate(${(point.x - home.x) / radius * 57.3}deg)`;
  }
  /** Rooms above have finished. Rooms below are waiting. */
  function settle() {
    rooms.forEach((_, index) => {
      const wanted = index < room ? 1 : index > room ? 0 : t;
      if (index !== room && done[index] !== wanted) show(index, wanted);
    });
  }
  const checked = (group: string) => root.querySelector<HTMLInputElement>(`[data-${group}] :checked`)!.value;
  function pick() {
    const bar = model.schedule.find(item => item.id === checked('bars'))!, part = model.schedule.find(item => item.id === checked('parts'))!;
    halls[2]!.group.dataset.bar = bar.id;
    halls[5]!.group.dataset.bar = part.id;
    get(2, 'bar-line').textContent = `Bar ${bar.ends.join('–')} ${length(bar.length)} m`;
    get(5, 'part-line').textContent = `${part.mark} ${length(part.length)} m`;
  }
  function tell() {
    const n = model.spanM, tie = force(model.tie), L = length(model.rafter);
    const lines: Record<string, string> = {
      forces: `The tie pulls ${tie} kN`, constraints: `${n / 2} + ${n / 2} = ${n} m`, spreadsheet: `Rafter ${L} m. Tie ${tie} kN`,
      check: cleared ? `With your number, it says ${tie} kN` : 'It says 12.0 kN. Your ball is still outside.',
    };
    root.querySelectorAll<HTMLElement>('[data-out]').forEach(out => { const line = lines[out.dataset.out!]; if (out.textContent !== line) out.textContent = line; });
    root.querySelectorAll('[data-span]').forEach(label => { label.textContent = `${n} m`; });
    root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button => {
      button.disabled = !(spans as readonly number[]).includes(n + Number(button.dataset.step) * 2);
    });
    root.querySelector('[data-verdict]')!.innerHTML = `The assistant had yesterday’s number. A 20 m roof pulls 12.0 kN. Yours is ${n} m wide and pulls ${tie} kN, <strong>${model.more}% more</strong>. The sum was fine. The number going in was old.`;
    ball.querySelector('span')!.textContent = String(n);
    root.querySelector<HTMLInputElement>(`[name=span][value="${n}"]`)!.checked = true;
    root.querySelector('[data-clear]')!.textContent = cleared ? 'Put the old ball back' : 'Take out the old ball';
    pick();
  }
  function redraw() {
    measure();
    done.fill(-1);
    settle();
    shell.queue();
  }
  function choose(span: number) {
    model = answers(span);
    tell();
    redraw();
  }
  function rerun() {
    t = reduce.matches ? rest(room) : 0;
    shell.queue();
  }

  const shell = setupShell(root, {
    observe: drawings,
    dwell: index => index === 0 ? 4200 : index === 6 ? 13000 : 9500,
    arrive(index) { goal = index; },
    frame(_, now) {
      const step = Math.min(50, now - clock || 16);
      clock = now;
      const target = rest(goal);
      if (reduce.matches || Math.abs(goal - room) > 1) {
        // A jump arrives at the top of the chosen floor. Reduced motion shows the finished room.
        room = goal;
        t = reduce.matches ? target : 0;
      } else if (room < goal) {
        // The last room is a long one. Hurry, or the dancer is left waiting.
        t += step / rooms[room].duration * (t > rest(room) - .01 && room !== 6 ? 1 : 2.4);
        if (room === 6 && t > .72) cleared = true;
        if (t >= 1) { room++; t = 0; }
      } else if (room > goal) {
        t -= step / rooms[room].duration * 3.4;
        if (t <= 0) { room--; t = 1; }
      } else if (t < target) t = Math.min(target, t + step / rooms[room].duration);
      else if (t > target) t = Math.max(target, t - step / rooms[room].duration * 2.4);
      settle();
      place();
      const moving = room !== goal || Math.abs(t - rest(goal)) > 1e-4;
      if (!moving) { clock = 0; if (room >= 6) tell(); }
      return moving;
    },
  });

  root.querySelectorAll<HTMLElement>('[data-controls]').forEach(controls => { controls.hidden = false; });
  root.querySelectorAll<HTMLElement>('[data-out]').forEach(out => out.setAttribute('aria-live', 'polite'));
  root.querySelector('[data-picker]')!.addEventListener('change', event => choose(Number((event.target as HTMLInputElement).value)));
  root.querySelectorAll('[data-bars],[data-parts]').forEach(group => group.addEventListener('change', pick));
  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button => button.addEventListener('click', () => {
    if (goal === 6) cleared = false;
    choose(model.spanM + Number(button.dataset.step) * 2);
    rerun();
  }));
  root.querySelectorAll('[data-again]').forEach(button => button.addEventListener('click', rerun));
  root.querySelector('[data-clear]')!.addEventListener('click', () => {
    cleared = !cleared;
    tell();
    if (!cleared && !reduce.matches) t = .1;
    shell.queue();
  });

  // One hall, seen from one angle, on every floor. Drag any drawing or use the slider.
  const sliders = [...root.querySelectorAll<HTMLInputElement>('[data-turn]')];
  function face(degrees: number) {
    const value = clamp(degrees, 17, 66);
    turn = value * Math.PI / 180;
    sliders.forEach(slider => { slider.value = String(value); });
    redraw();
  }
  sliders.forEach(slider => slider.addEventListener('input', () => face(slider.valueAsNumber)));
  halls.forEach((hall, index) => {
    if (!hall) return;
    const drawing = drawings[index];
    let from: { x: number; degrees: number } | null = null;
    hall.group.addEventListener('pointerdown', event => {
      from = { x: event.clientX, degrees: turn * 180 / Math.PI };
      hall.group.setPointerCapture(event.pointerId);
    });
    hall.group.addEventListener('pointermove', event => {
      if (from) face(from.degrees - (event.clientX - from.x) / drawing.getScreenCTM()!.a * .14);
    });
    for (const name of ['pointerup', 'pointercancel']) hall.group.addEventListener(name, () => { from = null; });
  });

  // Pull the wall and the ridge stays in the middle.
  const grip = get(3, 'grip');
  let start: { x: number; y: number; span: number } | null = null;
  grip.addEventListener('pointerdown', event => {
    event.stopPropagation();
    event.preventDefault();
    if (goal !== 3) return;
    room = 3; t = rest(3);
    start = { x: event.clientX, y: event.clientY, span: model.spanM };
    held = model.spanM;
    grip.setPointerCapture(event.pointerId);
    shell.queue();
  });
  grip.addEventListener('pointermove', event => {
    if (!start) return;
    event.stopPropagation();
    const { axis: [ax, ay] } = draw(3, held!), zoom = drawings[3].getScreenCTM()!.a * halls[3]!.k;
    held = clamp(start.span + ((event.clientX - start.x) * ax + (event.clientY - start.y) * ay) / zoom / (ax * ax + ay * ay) * 2, 20, 28);
    const n = Math.round(held);
    root.querySelector('[data-out=constraints]')!.textContent = `${n / 2} + ${n / 2} = ${n} m`;
    shell.queue();
  });
  for (const name of ['pointerup', 'pointercancel']) grip.addEventListener(name, () => {
    if (!start) return;
    // The wall settles on the nearest ball, and every other floor follows.
    const span = clamp(Math.round(held! / 2) * 2, spans[0], spans[spans.length - 1]);
    start = held = null;
    choose(span);
  });
  tell();
  measure();
  shell.queue();
}
