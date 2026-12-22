import { force, length } from '../../lib/hall';
import { along, answers, beat, clamp, lerp, spans } from '../../lib/previews';
import { setupShell } from '../story-shell';

type Model = ReturnType<typeof answers>;
type Point = { x: number; y: number; hide?: boolean };
/** A room is a pure function of time, so it can run forwards, backwards or stop anywhere. */
type Room = { rest: number; duration: number; run: (t: number, model: Model, top: number) => Point };

export function setupStoreys(root: HTMLElement) {
  const ball = root.querySelector<HTMLElement>('[data-ball]')!;
  const building = root.querySelector<HTMLElement>('.building')!;
  const boards = [...root.querySelectorAll<HTMLElement>('[data-room]')];
  const drawings = boards.map(board => board.querySelector('svg')!);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const single = matchMedia('(max-width: 899px)');
  const get = (room: number, name: string) => drawings[room].querySelector<SVGElement>(`[data-${name}]`)!;
  const all = (room: number, name: string) => [...drawings[room].querySelectorAll<SVGElement>(`[data-${name}]`)];
  const d = (el: Element, path: string) => el.setAttribute('d', path);
  const move = (el: Element, transform: string) => el.setAttribute('transform', transform);
  const old = answers(20);

  const rooms: Room[] = [
    { rest: 0, duration: 900, run(t) {
      const swing = t < .12 ? 0 : 1;
      move(get(0, 'hook'), swing ? 'translate(0 -10)' : '');
      return along(t, [[0, 640, 150], [.12, 640, 150], [1, 640, 760, 'fall']]);
    } },
    { rest: .9, duration: 4600, run(t, m, top) {
      const drop = beat(t, .36, .74), kn = m.tie * drop, x = 310 + kn * 20, cup = lerp(290, 440, drop);
      const pour = beat(t, .9, .93);
      d(get(1, 'pull'), `M310 520H${x}`);
      // The rafter force runs parallel to the finished line, so the triangle only closes at the end.
      const shut = beat(t, .7, .78);
      d(get(1, 'force'), `M310 520V400L${lerp(310, 310 + m.tie * 20, shut)} ${lerp(400, 520, shut)}`);
      move(get(1, 'pencil'), `translate(${x} 520)`);
      move(get(1, 'cup'), `translate(160 ${cup}) rotate(${pour * 62})`);
      d(get(1, 'string'), `M160 ${cup - 108}V84Q160 52 192 52L${x + 96} 402`);
      const half = lerp(10, m.run, beat(t, .3, .44)) * 9;
      d(get(1, 'mini-roof'), `M${600 - half} 356 600 311 ${600 + half} 356`);
      d(get(1, 'mini-tie'), `M${600 - half} 356H${600 + half}`);
      get(1, 'mini-span').textContent = `${t > .4 ? m.spanM : 20} m`;
      get(1, 'read').textContent = `${force(kn)} kN`;
      get(1, 'read').style.opacity = String(beat(t, .38, .44));
      return along(t, [[0, 640, top], [.1, 640, 122, 'fall'], [.3, 214, 184, 'roll'], [.36, 160, 268, 'fall'], [.74, 160, 418], [.9, 160, 418], [1, 160, 760, 'fall']]);
    } },
    { rest: .88, duration: 4400, run(t, m, top) {
      const busy = beat(t, .14, .7);
      all(2, 'reel').forEach((reel, i) => move(reel, `translate(${160 + i * 160} 346) rotate(${busy * 1080 * (i ? 1 : .8)})`));
      const on = t > .14 && t < .68;
      all(2, 'lamp').forEach((lamp, i) => lamp.classList.toggle('on', on && Math.floor(t * 60) % 6 === (i * 5) % 6 || t >= .68));
      all(2, 'card').forEach((card, i) => {
        const out = beat(t, .24 + i * .13, .36 + i * .13);
        move(card, `translate(${lerp(300, 462, out)} ${lerp(300, 244 + i * 104, out)}) rotate(${(1 - out) * -14}) scale(${lerp(.3, 1, out)})`);
        card.style.opacity = out < .05 ? '0' : '1';
        card.querySelector('[data-card-length]')!.textContent = length(m.schedule[i].length);
      });
      return { ...along(t, [[0, 160, top], [.14, 160, 236, 'fall'], [.68, 390, 574], [.88, 640, 592, 'roll'], [1, 640, 760, 'fall']]), hide: t > .14 && t < .68 };
    } },
    { rest: .86, duration: 4400, run(t, m, top) {
      const span = lerp(20, m.spanM, beat(t, .3, .8)), right = 210 + span * 11, mid = (210 + right) / 2;
      d(get(3, 'hall'), `M210 372V322L${mid} 267 ${right} 322V372M210 322H${right}`);
      d(get(3, 'middle'), `M${mid} 220V410`);
      get(3, 'ridge').setAttribute('cx', String(mid));
      const a = get(3, 'half-a'), b = get(3, 'half-b'), half = Math.round(span) / 2;
      a.setAttribute('x', String((210 + mid) / 2)); b.setAttribute('x', String((mid + right) / 2));
      a.textContent = b.textContent = String(half);
      const press = beat(t, .14, .2) * (1 - beat(t, .3, .38));
      move(get(3, 'pedal'), `translate(0 ${press * 24})`);
      return along(t, [[0, 640, top], [.14, 640, 482, 'fall'], [.2, 640, 506], [.28, 640, 506], [.34, 590, 534, 'hop'], [.86, 160, 534, 'roll'], [1, 160, 760, 'fall']]);
    } },
    { rest: .84, duration: 4600, run(t, m, top) {
      const typed = t >= .26, rafter = t >= .4, tie = t >= .54;
      const row = (key: string) => drawings[4].querySelector<SVGElement>(`[data-row=${key}]`)!;
      const cell = (key: string, value: string, at: number) => {
        const el = row(key);
        el.querySelector('[data-value]')!.textContent = value;
        el.querySelector<SVGElement>('[data-hot]')!.style.opacity = String(t >= at ? 1 - beat(t, at + .1, at + .5) * .55 : 0);
      };
      cell('span', `${typed ? m.spanM : 20} m`, .26);
      cell('rafter', `${length(rafter ? m.rafter : old.rafter)} m`, .4);
      cell('tie', `${force(tie ? m.tie : old.tie)} kN`, .54);
      get(4, 'link').style.opacity = String(beat(t, .26, .34));
      return along(t, [[0, 160, top], [.13, 160, 472, 'fall'], [.26, 262, 404, 'hop'], [.4, 356, 404, 'hop'], [.54, 450, 404, 'hop'], [.68, 552, 404, 'hop'], [.84, 640, 594, 'hop'], [1, 640, 760, 'fall']]);
    } },
    { rest: .88, duration: 4800, run(t, m, top) {
      const cut = 220 + m.rafter * 30, saw = lerp(220 + old.rafter * 30, cut, beat(t, .12, .34));
      const down = beat(t, .36, .46) * (1 - beat(t, .54, .64)), fall = clamp((t - .47) / .13), through = t >= .47;
      move(get(5, 'saw'), `translate(${saw} 0)`);
      move(get(5, 'drop'), `translate(0 ${down * 104})`);
      move(get(5, 'blade'), `translate(0 330) rotate(${t * 2600})`);
      const end = through ? cut : 752;
      d(get(5, 'beam'), `M220 424H${end}V466H220Z`);
      d(get(5, 'grain'), `M232 438H${end - 14}M240 452H${end - 30}`);
      const spare = get(5, 'offcut');
      d(spare, `M${cut} 424H752V466H${cut}Z`);
      move(spare, `translate(${fall * 26} ${fall * fall * 150}) rotate(${fall * 9} ${cut} 440)`);
      spare.style.opacity = through ? String(1 - beat(t, .56, .62)) : '0';
      d(get(5, 'size'), `M220 514H${saw}M220 504V524M${saw} 504V524`);
      const size = get(5, 'cut');
      size.setAttribute('x', String((220 + saw) / 2));
      size.textContent = `${length((saw - 220) / 30)} m`;
      const press = beat(t, .7, .75) * (1 - beat(t, .8, .86));
      move(get(5, 'stamp'), `translate(0 ${press * 42})`);
      get(5, 'mark').style.opacity = t >= .75 ? '1' : '0';
      return along(t, [[0, 640, top], [.12, 640, 124, 'fall'], [.56, 172, 124, 'roll'], [.69, 160, 316, 'fall'], [.75, 160, 356], [.88, 160, 356], [1, 160, 760, 'fall']]);
    } },
    { rest: .5, duration: 6000, run(t, m, top) {
      const out = along(t, [[.52, 420, 452], [.6, 420, 594, 'fall'], [.74, 176, 594, 'roll']]);
      const size = lerp(1, .6, beat(t, .52, .58));
      move(get(6, 'old'), `translate(${out.x} ${out.y}) scale(${size}) rotate(${(out.x - 420) * 1.6})`);
      const says = get(6, 'says'), fresh = t >= .76;
      says.textContent = `${force(fresh ? m.tie : old.tie)} kN`;
      says.classList.toggle('wrong', !fresh);
      get(6, 'bubble').style.opacity = String(t < .7 ? beat(t, .14, .18) : t < .76 ? .15 : 1);
      get(6, 'new').style.opacity = t > .68 && t < .84 ? '1' : '0';
      get(6, 'new-text').textContent = String(m.spanM);
      return { ...along(t, [[0, 160, top], [.1, 160, 274, 'fall'], [.62, 160, 274], [.68, 246, 290, 'roll'], [.84, 596, 580], [.92, 640, 594, 'roll'], [1, 640, 760, 'fall']]), hide: t > .68 && t < .84 };
    } },
    { rest: 1, duration: 2600, run(t, m, top) {
      const half = m.run * 22, a = 400 - half, b = 400 + half;
      d(get(7, 'inside'), `M${a} 620V366L400 256 ${b} 366V620Z`);
      d(get(7, 'posts'), `M${a - 12} 366H${a + 12}V620H${a - 12}ZM${b - 12} 366H${b + 12}V620H${b - 12}Z`);
      d(get(7, 'rafters'), `M${a - 24} 376 400 256 ${b + 24} 376`);
      d(get(7, 'hall-tie'), `M${a} 366H${b}`);
      d(get(7, 'hall-size'), `M${a} 604H${b}M${a} 594V614M${b} 594V614`);
      get(7, 'hall-pull').textContent = `${force(m.tie)} kN`;
      return along(t, [[0, 640, top], [.3, 610, 594, 'fall'], [1, 210, 594]]);
    } },
  ];

  let model = answers(24), room = 0, t = 0, goal = 0, cleared = false, clock = 0, spin = 0, lastX = 0;
  const done = rooms.map(() => -1);
  function rest(index: number) { return index === 6 && cleared ? .92 : rooms[index].rest; }

  function show(index: number, time: number) {
    const drawing = drawings[index], board = boards[index];
    const matrix = drawing.getScreenCTM();
    if (!matrix) return null;
    const scale = matrix.a;
    // Enter from the floor above, however tall this room is.
    const top = (board.getBoundingClientRect().top - matrix.f) / scale - 34;
    const point = rooms[index].run(time, model, top);
    done[index] = time;
    return { point, matrix, scale, drawing };
  }
  function place() {
    const shown = show(room, t);
    if (!shown) return;
    const { point, matrix, scale, drawing } = shown;
    const home = building.getBoundingClientRect();
    const size = 54 * scale;
    // On one column the copy sits between rooms, so the ball leaves through the floor and arrives by pipe.
    const away = single.matches && (point.y > 650 || point.y < 0);
    ball.hidden = !!point.hide || away;
    spin += (point.x - lastX) * 2.1;
    lastX = point.x;
    ball.style.width = ball.style.height = `${size}px`;
    ball.style.fontSize = `${size * .46}px`;
    ball.style.transform = `translate3d(${matrix.e + point.x * scale - home.left - size / 2}px,${matrix.f + point.y * scale - home.top - size / 2}px,0) rotate(${spin}deg)`;
    drawing.querySelectorAll<SVGElement>('[data-cat]').forEach(cat => {
      const [x, y] = cat.dataset.cat!.split(',').map(Number);
      const angle = Math.atan2(point.y - y, point.x - x), flip = cat.getAttribute('transform')!.includes('scale(-1') ? -1 : 1;
      move(cat.querySelector('[data-pupils]')!, `translate(${Math.cos(angle) * 3.6 * flip} ${Math.sin(angle) * 3.6})`);
    });
  }
  /** Rooms above have finished. Rooms below are waiting. */
  function settle() {
    rooms.forEach((_, index) => {
      const wanted = index < room ? 1 : index > room ? 0 : t;
      if (index !== room && done[index] !== wanted) show(index, wanted);
    });
  }
  function tell() {
    const n = model.spanM, tie = force(model.tie);
    const lines = [`The tie pulls ${tie} kN`, `Bar 1–3 is ${n} m long`, `${n / 2} + ${n / 2} = ${n} m`, `Rafter ${length(model.rafter)} m. Tie ${tie} kN`, `Cut R-01 at ${length(model.rafter)} m`,
      cleared ? `With your number, it says ${tie} kN` : 'It says 12.0 kN. Your ball is still outside.'];
    root.querySelectorAll<HTMLElement>('[data-out]').forEach((out, i) => { if (out.textContent !== lines[i]) out.textContent = lines[i]; });
    root.querySelectorAll('[data-span]').forEach(label => { label.textContent = `${n} m`; });
    root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button => {
      button.disabled = !(spans as readonly number[]).includes(n + Number(button.dataset.step) * 2);
    });
    root.querySelector('[data-verdict]')!.innerHTML = `The assistant had yesterday’s number. A 20 m roof pulls 12.0 kN. Yours is ${n} m wide and pulls ${tie} kN, <strong>${model.more}% more</strong>. The sum was fine. The number going in was old.`;
    ball.querySelector('span')!.textContent = String(n);
    root.querySelector<HTMLInputElement>(`[name=span][value="${n}"]`)!.checked = true;
    const clear = root.querySelector<HTMLButtonElement>('[data-clear]')!;
    clear.textContent = cleared ? 'Put the old ball back' : 'Take out the old ball';
  }
  function choose(span: number) {
    model = answers(span);
    done.fill(-1);
    tell();
    settle();
    shell.queue();
  }
  function rerun(from = .08) {
    if (reduce.matches) { t = rest(room); done.fill(-1); }
    else t = from;
    shell.queue();
  }

  const shell = setupShell(root, {
    observe: boards,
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
        t += step / rooms[room].duration * (t > rest(room) - .01 || room === 0 ? 1 : 2.4);
        if (room === 6 && t > .8) cleared = true;
        if (t >= 1) { room++; t = 0; }
      } else if (room > goal) {
        t -= step / rooms[room].duration * 3.4;
        if (t <= 0) { room--; t = 1; }
      } else if (t < target) t = Math.min(target, t + step / rooms[room].duration);
      else if (t > target) t = Math.max(target, t - step / rooms[room].duration * 2.4);
      settle();
      place();
      const moving = room !== goal || Math.abs(t - rest(goal)) > 1e-4;
      if (!moving) { clock = 0; if (room === 6 || room === 7) tell(); }
      return moving;
    },
  });

  root.querySelectorAll<HTMLElement>('[data-controls]').forEach(controls => { controls.hidden = false; });
  root.querySelectorAll<HTMLElement>('[data-out]').forEach(out => out.setAttribute('aria-live', 'polite'));
  root.querySelector('[data-picker]')!.addEventListener('change', event => choose(Number((event.target as HTMLInputElement).value)));
  root.querySelectorAll<HTMLButtonElement>('[data-step]').forEach(button => button.addEventListener('click', () => {
    choose(model.spanM + Number(button.dataset.step) * 2);
    if (room === 6) { cleared = false; tell(); }
    rerun();
  }));
  root.querySelectorAll('[data-again]').forEach(button => button.addEventListener('click', () => rerun()));
  root.querySelector('[data-clear]')!.addEventListener('click', () => {
    cleared = !cleared;
    tell();
    if (!cleared && !reduce.matches) t = .1;
    shell.queue();
  });
  tell();
  shell.queue();
}
