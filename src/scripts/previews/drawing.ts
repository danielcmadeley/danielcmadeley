import { force, hall, length, revisionA } from '../../lib/hall';
import { projectRoof } from '../../lib/preview-roof';
import { answers, clamp, ease, lerp } from '../../lib/previews';
import { setupHistoryExercises } from '../history-exercises';
import { chase, followCopy } from './follow';
import { setupShell } from '../story-shell';

const bars: Record<string, string> = { '01': 'rafter', '02': 'rafter2', '03': 'tie' };

export function setupDrawing(root: HTMLElement) {
  const tour = root.querySelector<HTMLElement>('.tour')!;
  const model = tour.querySelector<HTMLElement>('.model')!;
  const svg = model.querySelector<SVGSVGElement>('svg')!;
  const angle = model.querySelector<HTMLInputElement>('.spin input')!;
  const paths = [...svg.querySelectorAll<SVGPathElement>('[data-path]')];
  const joints = [...svg.querySelectorAll<SVGGElement>('[data-node]')];
  const dimension = svg.querySelector<SVGGElement>('[data-dimension]')!;
  const grip = svg.querySelector<SVGGElement>('[data-grip]')!;
  const callout = svg.querySelector<SVGGElement>('[data-callout]')!;
  const labels = [...svg.querySelectorAll<SVGGElement>('[data-label]')];
  const links = [...tour.querySelectorAll('.scale a')];
  const wide = matchMedia('(min-width:900px) and (min-height:660px) and (prefers-reduced-motion:no-preference)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const stops = [...root.querySelectorAll<HTMLElement>('[data-stop]')];
  const camera = chase(830), follow = followCopy(tour);
  const live = (name: string) => tour.querySelector<HTMLElement>(`[data-live=${name}]`)!;
  tour.querySelectorAll<HTMLElement>('[data-live]').forEach(control => { control.hidden = false; });
  setupHistoryExercises();

  // What the reader has set, and where the drawing is on its way there.
  const wish = { wall: 20, sheet: 24 };
  let position = 0, era = 'start', span = 20, axis: readonly number[] = [1, 0];

  /** The story sets a span for each date. In 1963 and 1979 the reader can overrule it. */
  function wanted() {
    if (era === 'constraints') return wish.wall;
    if (era === 'spreadsheet') return wish.sheet;
    return position > 3.5 ? 24 : 20;
  }
  function draw() {
    const spread = ease((position - 4.1) / .75) - ease((position - 5.1) / .75);
    const roof = projectRoof(span, angle.valueAsNumber * Math.PI / 180, spread);
    axis = roof.axis;
    paths.forEach(path => path.setAttribute('d', roof.paths[path.dataset.path as keyof typeof roof.paths]));
    joints.forEach((node, i) => node.setAttribute('transform', `translate(${roof.nodes[i].join(' ')})`));
    grip.setAttribute('transform', `translate(${roof.nodes[2].join(' ')})`);
    dimension.setAttribute('transform', `translate(${roof.label.join(' ')})`);
    dimension.querySelector('text')!.textContent = `${Math.round(span)} m`;
    callout.setAttribute('transform', `translate(${roof.marks.rafter.join(' ')})`);
    for (const label of labels) {
      const key = label.dataset.label === 'mark' ? 'rafter' : label.dataset.label as keyof typeof roof.marks;
      label.setAttribute('transform', `translate(${roof.marks[key].join(' ')})`);
    }
    svg.querySelector('[data-label=tie] text')!.textContent = `${force(hall({ ...revisionA, spanM: Math.round(span) }).tie)} kN`;
  }
  function pick(id?: string) {
    model.dataset.bar = id ? bars[id] : '';
  }
  const checked = (name: string) => live(name).querySelector<HTMLInputElement>(':checked')?.value;

  angle.closest('label')!.hidden = false;
  angle.addEventListener('input', draw);

  const wall = tour.querySelector<HTMLInputElement>('[data-wall]')!;
  function setWall(value: number) {
    wish.wall = clamp(Math.round(value), 16, 28);
    wall.value = String(wish.wall);
    wall.setAttribute('aria-valuetext', `${wish.wall} metres`);
    const out = tour.querySelector('[data-wall-out]')!;
    out.innerHTML = `<b>${wish.wall / 2} + ${wish.wall / 2}</b> = ${wish.wall} m`;
    shell.queue();
  }
  wall.addEventListener('input', () => setWall(wall.valueAsNumber));
  let held: { x: number; y: number; span: number } | null = null;
  grip.addEventListener('pointerdown', e => {
    held = { x: e.clientX, y: e.clientY, span: wish.wall };
    grip.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  grip.addEventListener('pointermove', e => {
    if (!held) return;
    // Project the pointer on to the hall's width. The ridge is halfway, so the walls share each metre.
    const zoom = svg.getScreenCTM()!.a, [ax, ay] = axis;
    const metres = ((e.clientX - held.x) * ax + (e.clientY - held.y) * ay) / zoom / (ax * ax + ay * ay);
    setWall(held.span + metres * 2);
  });
  for (const event of ['pointerup', 'pointercancel']) grip.addEventListener(event, () => { held = null; });

  live('analysis').addEventListener('change', () => pick(checked('analysis')));
  live('fabrication').addEventListener('change', () => pick(checked('fabrication')));
  live('spreadsheet').addEventListener('change', () => {
    wish.sheet = Number(checked('spreadsheet'));
    const result = answers(wish.sheet);
    const cells = live('spreadsheet');
    cells.querySelector('[data-cell-rafter]')!.textContent = `${length(result.rafter)} m`;
    cells.querySelector('[data-cell-tie]')!.textContent = `${force(result.tie)} kN`;
    cells.querySelector('[data-cell-say]')!.textContent = `Span ${wish.sheet} metres. Rafter ${length(result.rafter)} metres. The tie pulls ${force(result.tie)} kilonewtons.`;
    shell.queue();
  });
  live('check').addEventListener('change', () => {
    const old = checked('check') === '20';
    model.dataset.answer = old ? 'old' : 'new';
    live('check').querySelector('[data-check-say]')!.textContent = old
      ? 'Yes. The assistant used the old 20 m span.'
      : 'That one pulls 14.4 kN. Look at the dashed roof.';
  });

  const shell = setupShell(root, {
    observe: [tour.querySelector('.draft')!],
    theme: view => view.position < 6.94 ? 'dark' : 'light',
    frame(view, now) {
      const last = view.end - 1;
      const { value, moving } = camera(Math.min(last, view.nearest), now, !reduce.matches);
      position = value;
      const current = Math.round(value);
      const id = view.nearest > last ? 'check' : stops[current].id;
      if (id !== era) {
        era = model.dataset.era = id;
        delete model.dataset.answer;
        pick(era === 'analysis' || era === 'fabrication' ? checked(era) : undefined);
        model.querySelector('b')!.textContent = current === 6 ? 'A + B' : current >= 4 ? 'Rev B' : 'Rev A';
        links.forEach((link, i) => i === current - 1 ? link.setAttribute('aria-current', 'step') : link.removeAttribute('aria-current'));
      }
      follow(wide.matches, view.position, Math.min(last, view.nearest), value, last);
      const target = wanted();
      const settled = Math.abs(target - span) < .02;
      span = settled || reduce.matches ? target : lerp(span, target, held ? .5 : .13);
      draw();
      return moving || !settled;
    },
  });
}
