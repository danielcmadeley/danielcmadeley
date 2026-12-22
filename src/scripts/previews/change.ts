import { force, length } from '../../lib/hall';
import { after, answers, before, clamp } from '../../lib/previews';
import { setupShell } from '../story-shell';

const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));

/** One edit in one era. `auto` makes the next move for keyboard readers, Watch and anyone in a hurry. */
type Job = { reset: () => void; auto: () => void | Promise<void>; label: () => string; alt?: () => void };
type Desk = {
  scene: HTMLElement;
  one: <T extends Element = HTMLElement>(selector: string) => T;
  every: <T extends Element = HTMLElement>(selector: string) => T[];
  /** Count a move, say what happened and finish if that was the last one. */
  move: (say: string, finished?: boolean) => void;
  say: (text: string) => void;
  refresh: () => void;
  calm: () => boolean;
};

function pencil({ scene, every, one, move, refresh, calm }: Desk): Job {
  const boards = [one<SVGSVGElement>('.board'), one<SVGSVGElement>('.scale-sheet')];
  const old = one<SVGPathElement>('[data-old]'), strokes = every<SVGPathElement>('[data-stroke]');
  const lines = [old, ...strokes];
  const labels = ['Rub out the old roof', 'Draw the left rafter', 'Draw the right rafter', 'Draw the tie', 'Measure the pull'];
  const said = ['Gone. Now draw the left rafter.', 'One rafter. Now the other side.', 'Now join their feet with the tie.', 'New roof. New forces. Draw the pull on the second sheet.', 'It reads 14.4 kN. If the hall changes again, so does all of this.'];
  let step = 0, progress = 0, busy = false, dragging = 0;
  const paint = () => {
    lines.forEach((line, i) => {
      const p = i < step ? 1 : i === step ? progress : 0;
      line.style.strokeDasharray = '1';
      line.style.strokeDashoffset = String(i === 0 ? -p : 1 - p);
      line.style.opacity = (i === 0 ? p < 1 : p > 0) ? '1' : '0';
    });
    boards.forEach((board, k) => {
      const tool = board.querySelector<SVGGElement>('[data-tool]')!;
      const here = step < 5 && k === (step === 4 ? 1 : 0);
      tool.toggleAttribute('data-off', !here);
      if (!here) return;
      const line = lines[step], at = line.getPointAtLength(line.getTotalLength() * progress);
      tool.setAttribute('transform', `translate(${at.x} ${at.y})`);
      tool.classList.toggle('rubbing', step === 0);
    });
    one('[data-pull]').textContent = step > 4 ? `${force(after.tie)} kN` : step === 4 && progress ? `${force(after.tie * progress)} kN` : '? kN';
  };
  const finish = () => {
    move(said[step], step === 4);
    step++; progress = 0; dragging = 0;
    paint(); refresh();
  };
  boards.forEach(board => {
    const tool = board.querySelector<SVGGElement>('[data-tool]')!;
    tool.addEventListener('pointerdown', e => {
      if (busy || step > 4) return;
      dragging = e.pointerId; tool.setPointerCapture(e.pointerId); e.preventDefault();
    });
    tool.addEventListener('pointermove', e => {
      if (dragging !== e.pointerId || !tool.hasPointerCapture(e.pointerId)) return;
      const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM()!.inverse());
      const line = lines[step], total = line.getTotalLength();
      // Follow the nearest point just ahead of the pencil. It never slips backwards.
      let best = progress, distance = Infinity;
      for (let p = progress; p <= Math.min(1, progress + .22); p += .01) {
        const at = line.getPointAtLength(p * total), gap = Math.hypot(at.x - point.x, at.y - point.y);
        if (gap < distance) { distance = gap; best = p; }
      }
      progress = best > .965 ? 1 : best;
      if (progress === 1) { tool.releasePointerCapture(e.pointerId); finish(); } else paint();
    });
    for (const event of ['pointerup', 'pointercancel']) tool.addEventListener(event, () => { dragging = 0; });
  });
  return {
    label: () => labels[Math.min(step, 4)],
    reset() { step = progress = 0; paint(); },
    async auto() {
      if (busy || step > 4) return;
      busy = true;
      scene.classList.add('drawing-now');
      const from = progress, begun = performance.now(), time = calm() ? 1 : 620;
      while (progress < 1) {
        await new Promise(requestAnimationFrame);
        progress = clamp(from + (performance.now() - begun) / time);
        paint();
      }
      busy = false;
      scene.classList.remove('drawing-now');
      finish();
    },
  };
}

function punch({ every, one, move, say }: Desk): Job {
  const cards = every<HTMLButtonElement>('[data-card]'), print = one('[data-print]');
  const set = (card: HTMLButtonElement, value: string) => {
    card.dataset.value = value;
    card.querySelector('[data-card-value]')!.textContent = `${Number(value)} m`;
    card.setAttribute('aria-label', `Joint ${card.dataset.card}, ${Number(value)} metres across`);
    card.querySelectorAll<HTMLElement>('[data-hole]').forEach(hole => {
      const [column, row] = hole.dataset.hole!;
      hole.classList.toggle('hole', value[Number(column)] === row);
    });
    card.classList.toggle('stale', value !== card.dataset.now);
  };
  const stale = () => cards.filter(card => card.dataset.value !== card.dataset.now);
  const change = (card: HTMLButtonElement) => {
    if (card.dataset.card === '1') return say('Joint 1 hasn’t moved. Leave that card alone.');
    if (card.dataset.value === card.dataset.now) return say('That card is already right.');
    set(card, card.dataset.now!);
    card.classList.remove('clunk'); void card.offsetWidth; card.classList.add('clunk');
    move(stale().length ? 'Clunk. One more card to change.' : 'Clunk. Now feed the pack through.');
  };
  function run() {
    const left = stale();
    print.classList.remove('feeding'); void print.offsetWidth; print.classList.add('feeding');
    if (left.length === 2) {
      print.textContent = `BAR 1-2   ${length(before.rafter)} M\nBAR 2-3   ${length(before.rafter)} M\nBAR 1-3   ${length(before.spanM)} M\nPULL IN TIE  ${force(before.tie)} KN`;
      move('Same cards in, same answer out. It can’t know the architect rang.');
    } else if (left.length) {
      print.textContent = `RIDGE OFF CENTRE\nCHECK CARD ${left[0].dataset.card}`;
      move('A lopsided roof. The machine draws exactly what it’s told.');
    } else {
      print.textContent = `BAR 1-2   ${length(after.rafter)} M\nBAR 2-3   ${length(after.rafter)} M\nBAR 1-3   ${length(after.spanM)} M\nPULL IN TIE  ${force(after.tie)} KN`;
      move('Two new cards and the machine worked out every bar again.', true);
    }
  }
  cards.forEach(card => { card.disabled = false; card.addEventListener('click', () => change(card)); });
  let watching = false;
  return {
    label: () => 'Run the cards',
    reset() { cards.forEach(card => set(card, card.dataset.was!)); print.textContent = 'READY'; watching = false; },
    auto() {
      // The button always runs the pack. Watch changes the cards first.
      const left = stale();
      if (watching && left.length) change(left[0]); else run();
    },
    alt() { watching = true; },
  };
}

function wall({ one, move, say, scene, calm }: Desk): Job {
  const svg = one<SVGSVGElement>('.tube'), grip = one<SVGGElement>('[data-wall-grip]'), range = one<HTMLInputElement>('[data-range] input');
  let span = 20, held: { x: number; span: number } | null = null, run = 0;
  one('[data-range]').hidden = false;
  grip.removeAttribute('data-off');
  const paint = () => {
    const right = 170 + span * 20, mid = (170 + right) / 2, half = String(Math.round(span) / 2);
    one('[data-hall]').setAttribute('d', `M170 270V200L${mid} 100 ${right} 200V270M170 200H${right}`);
    one('[data-middle]').setAttribute('d', `M${mid} 60V290`);
    one('[data-ridge]').setAttribute('cx', String(mid));
    grip.setAttribute('transform', `translate(${right} 200)`);
    for (const [name, x] of [['left', (170 + mid) / 2], ['right', (mid + right) / 2]] as const) {
      const text = one(`[data-${name}]`);
      text.setAttribute('x', String(x)); text.textContent = half;
    }
    range.value = String(Math.round(span));
    range.setAttribute('aria-valuetext', `${Math.round(span)} metres`);
  };
  const release = () => {
    span = Math.round(span); paint();
    if (span === 20) return;
    move(span === 24 ? '12 + 12 = 24 m. You moved one wall. The ridge moved itself.' : `${span / 2} + ${span / 2} = ${span} m. The ridge is still in the middle. The architect wants 24.`, span === 24);
  };
  grip.addEventListener('pointerdown', e => { cancelAnimationFrame(run); held = { x: e.clientX, span }; grip.setPointerCapture(e.pointerId); e.preventDefault(); scene.classList.add('touched'); });
  grip.addEventListener('pointermove', e => { if (held) { span = clamp(held.span + (e.clientX - held.x) / svg.getScreenCTM()!.a / 20, 16, 28); if (Math.abs(span - 24) < .3) span = 24; paint(); } });
  for (const event of ['pointerup', 'pointercancel']) grip.addEventListener(event, () => { if (held) { held = null; release(); } });
  range.addEventListener('input', () => { span = range.valueAsNumber; paint(); say(`${span / 2} + ${span / 2} = ${span} m`); });
  range.addEventListener('change', release);
  return {
    label: () => 'Move it for me',
    reset() { span = 20; paint(); },
    async auto() {
      const from = span, begun = performance.now(), time = calm() ? 1 : 1100;
      for (let p = 0; p < 1;) {
        await new Promise(resolve => { run = requestAnimationFrame(resolve); });
        p = clamp((performance.now() - begun) / time);
        span = from + (24 - from) * (1 - (1 - p) ** 3);
        paint();
      }
      release();
    },
  };
}

function sheet({ one, every, move, say }: Desk): Job {
  const input = one<HTMLInputElement>('#span-cell');
  let last = 20;
  const paint = (span: number) => {
    const model = answers(span);
    one('[data-rafter]').textContent = length(model.rafter);
    one('[data-tie]').textContent = force(model.tie);
  };
  const enter = () => {
    const value = Number(input.value), good = /^\d+$/.test(input.value) && value >= 10 && value <= 40;
    input.setAttribute('aria-invalid', String(input.value.length > 1 && !good));
    if (!good) { if (input.value.length > 1) say('This sheet likes a span from 10 to 40 metres.'); return; }
    if (value === last) return;
    last = value; paint(value);
    every('[data-dependent]').forEach(row => { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); });
    move(value === 24 ? 'You typed one number. The rafter and the tie changed on their own.' : `At ${value} m the tie pulls ${force(answers(value).tie)} kN. The architect wants 24.`, value === 24);
  };
  input.addEventListener('input', enter);
  input.addEventListener('focus', () => input.select());
  return {
    label: () => 'Type 24 for me',
    reset() { last = 20; input.value = '20'; input.removeAttribute('aria-invalid'); paint(20); },
    auto() { input.value = '24'; enter(); },
  };
}

function saw({ every, move }: Desk): Job {
  const timbers = every<HTMLButtonElement>('[data-timber]');
  const pick = (timber: HTMLButtonElement) => {
    const right = timber.dataset.timber === 'new';
    timbers.forEach(option => { option.classList.toggle('cut', option === timber && right); option.classList.toggle('short', option === timber && !right); });
    move(right ? 'R-01, 13.00 m. The parts list changed when the model did. Check the joints before you cut.' :
      `That one fits the old roof. It would stop ${length(after.rafter - before.rafter)} m short of the ridge.`, right);
  };
  timbers.forEach(timber => { timber.disabled = false; timber.addEventListener('click', () => pick(timber)); });
  return {
    label: () => 'Pick for me',
    reset() { timbers.forEach(timber => timber.classList.remove('cut', 'short')); },
    auto() { pick(timbers[1]); },
  };
}

function ask({ one, move, say, refresh, calm }: Desk, sent: (value: boolean) => void): Job {
  const parts = ['draft', 'reply', 'fixed'].map(name => one(`[data-${name}]`)), alt = one<HTMLButtonElement>('[data-alt]');
  let step = 0, busy = false;
  one('[data-thread]').setAttribute('aria-live', 'polite');
  const type = async (part: HTMLElement) => {
    part.classList.add('typing'); part.hidden = false;
    await wait(calm() ? 0 : 900);
    part.classList.remove('typing');
  };
  alt.addEventListener('click', () => {
    alt.hidden = true; sent(true);
    move('Sent. That answer belongs to the 20 m roof. You worked out the 24 m one five times today. Want it back?');
    refresh();
    one<HTMLButtonElement>('[data-next-move]').focus();
  });
  return {
    label: () => step ? 'Hold on. That’s the old roof' : 'Ask the assistant',
    reset() { step = 0; busy = false; parts.forEach(part => { part.hidden = true; }); alt.hidden = true; sent(false); },
    async auto() {
      if (busy) return;
      busy = true;
      if (step === 0) {
        await type(parts[0]);
        step = 1; alt.hidden = false;
        move('Quick, polite and confident. Does 12.0 kN match what you got before?');
      } else {
        alt.hidden = true; parts[1].hidden = false;
        await wait(calm() ? 0 : 500);
        await type(parts[2]);
        step = 2;
        move('Good catch. The sum was right. The drawing was old.', true);
      }
      busy = false; refresh();
    },
    alt() { say(''); },
  };
}

export function setupChange(root: HTMLElement) {
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const watch = document.querySelector<HTMLButtonElement>('[data-watch]')!;
  const jobs = new Map<string, { job: Job; done: () => boolean; redo: () => void }>();
  const notice = root.querySelector<HTMLElement>('[data-bill-notice]')!;
  let sentOld = false;
  const makers: Record<string, (desk: Desk) => Job> = {
    forces: pencil, analysis: punch, constraints: wall, spreadsheet: sheet, fabrication: saw,
    check: desk => ask(desk, value => { if (value) sentOld = true; }),
  };
  root.querySelectorAll<HTMLElement>('[data-job]').forEach(scene => {
    const id = scene.dataset.job!;
    const one = <T extends Element>(selector: string) => scene.querySelector<T>(selector)!;
    const how = one<HTMLElement>('[data-how]'), brief = how.textContent!;
    const moves = one<HTMLElement>('[data-moves]'), next = one<HTMLButtonElement>('[data-next-move]'), redo = one<HTMLButtonElement>('[data-redo]');
    const bill = root.querySelector<HTMLElement>(`[data-bill=${id}]`)!;
    let count = 0, finished = false;
    how.setAttribute('aria-live', 'polite');
    moves.hidden = false;
    bill.textContent = 'Not tried';
    const refresh = () => {
      moves.innerHTML = `<b>${count}</b> ${count === 1 ? 'move' : 'moves'}`;
      const focused = document.activeElement === next;
      next.textContent = job.label();
      next.hidden = finished; redo.hidden = !finished;
      if (finished && focused) redo.focus({ preventScroll: true });
      scene.classList.toggle('done', finished);
    };
    const desk: Desk = {
      scene, one, calm, refresh,
      every: <T extends Element>(selector: string) => [...scene.querySelectorAll<T>(selector)],
      say(text) { how.textContent = text; },
      move(text, end = false) {
        count++;
        how.textContent = text;
        if (end) {
          finished = true;
          bill.textContent = `${count} ${count === 1 ? 'move' : 'moves'}`;
          if (id === 'check') notice.textContent = sentOld ? 'You, eventually' : 'You';
        } else finished = false;
        refresh();
      },
    };
    const job = makers[id](desk);
    const start = () => { count = 0; finished = false; job.reset(); how.textContent = brief; refresh(); };
    next.addEventListener('click', () => void job.auto());
    redo.addEventListener('click', () => { start(); next.focus({ preventScroll: true }); });
    jobs.set(id, { job, done: () => finished, redo: start });
    start();
  });
  notice.textContent = 'Up to you';

  /** Watch plays each scene, one move at a time, until the reader takes over. */
  async function perform(id: string) {
    const entry = jobs.get(id);
    if (!entry) return;
    await wait(1900);
    const watching = () => watch.getAttribute('aria-pressed') === 'true';
    if (!watching()) return;
    if (entry.done()) entry.redo();
    if (id === 'analysis') entry.job.alt?.();
    while (watching() && !entry.done()) {
      await entry.job.auto();
      await wait(id === 'check' ? 2200 : 950);
    }
  }
  const stops = [...root.querySelectorAll<HTMLElement>('[data-stop]')];
  setupShell(root, {
    theme: ({ y, offsets }) => stops[Math.max(0, offsets.findLastIndex(top => y + 34 >= top))].dataset.theme ?? 'light',
    dwell(_, stop) {
      if (stop.dataset.job) void perform(stop.dataset.job);
      return ({ start: 6000, forces: 14500, analysis: 11000, check: 13500 } as Record<string, number>)[stop.id] ?? 9000;
    },
  });
}
