import { hall, revisionA, revisionB } from './hall';
import { chapters } from './history';

export const tools = ['Graphic statics', 'Digital analysis', 'Sketchpad', 'VisiCalc', 'Digital fabrication', 'Generative AI'] as const;
export const images = '/field-book/history/';
export const pad = (n: number) => String(n).padStart(2, '0');

export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(low, n));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function ease(n: number) {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
}

/* Balls you can drop. The old hall was 20 m, so every choice is a real change. */
export const spans = [22, 24, 26, 28] as const;
export function answers(spanM: number) {
  const model = hall({ ...revisionA, spanM });
  return { ...model, more: Math.round((model.tie / hall(revisionA).tie - 1) * 100) };
}

/* Where the ruler and the workbench start in their paintings, and how many units make a kilonewton or a metre. */
export const house = { ruler: { x: 330, k: 28 }, bench: { x: 158, k: 36 } } as const;

type Frame = readonly [at: number, x: number, y: number, how?: 'fall' | 'roll' | 'hop' | 'leap'];
/** Position along a list of timed points. Falls accelerate, hops arc, everything else eases. Fully reversible. */
export function along(t: number, frames: readonly Frame[]) {
  const last = frames[frames.length - 1];
  if (t <= frames[0][0]) return { x: frames[0][1], y: frames[0][2] };
  if (t >= last[0]) return { x: last[1], y: last[2] };
  const i = frames.findIndex(frame => frame[0] >= t);
  const [a, ax, ay] = frames[i - 1], [b, bx, by, how] = frames[i];
  const f = (t - a) / (b - a);
  if (how === 'fall') return { x: lerp(ax, bx, f), y: lerp(ay, by, f * f) };
  if (how === 'hop') return { x: lerp(ax, bx, f), y: lerp(ay, by, f) - 4 * 62 * f * (1 - f) };
  if (how === 'leap') return { x: lerp(ax, bx, f), y: lerp(ay, by, f) - 4 * 150 * f * (1 - f) };
  if (how === 'roll') return { x: lerp(ax, bx, f * f * .5 + f * .5), y: lerp(ay, by, f * f * .5 + f * .5) };
  return { x: lerp(ax, bx, ease(f)), y: lerp(ay, by, ease(f)) };
}
/** Progress of one beat inside a longer sequence. */
export const beat = (t: number, from: number, to: number) => ease((t - from) / (to - from));

export const before = hall(revisionA), after = hall(revisionB);

/** The six floors, in the same order as the chapters in history.ts. Site search reads these too. */
export const rooms = [
  { floor: 'Sixth floor', title: 'The pencil', accent: 'does the sum.', wall: '#bf8521', pipe: 435, hole: 868,
    text: 'Your ball rolls along the top of the board with a pencil hanging from it. The red line is the pull in the tie, the bar that stops the roof spreading. Lay a ruler under it and read off the answer.',
    alt: 'A painted attic. A little robot with a ruler watches a pencil draw the hall and a red force line on a huge drawing board.' },
  { floor: 'Fifth floor', title: 'Three bars', accent: 'on a list.', wall: '#10868e', pipe: 188, hole: 690,
    text: 'A computer can’t see a roof. It can read a list. Number the joints, then say which two each bar connects. The picture is for us. Pick a bar and find it on the printout.',
    alt: 'A computer the size of a wardrobe swallows the ball through a brass funnel and prints the hall with its three joints numbered.' },
  { floor: 'Fourth floor', title: 'Move a wall.', accent: 'The ridge follows.', wall: '#697ec1', pipe: 420, hole: 872,
    text: 'Someone gave this drawing a rule: keep the ridge halfway between the walls. Your ball pushes one wall and the roof keeps up. Now you try. Grab the green handle.',
    alt: 'A round screen shows the hall in glowing green lines. As the right wall moves, the ridge stays in the middle.' },
  { floor: 'Third floor', title: 'Type it once.', accent: 'Watch it bounce.', wall: '#b0c957', pipe: 400, hole: 880,
    text: 'No picture this time, just the numbers behind it. The first bounce types your width. The rafter and the tie both depend on it, so they change too. The rise and the load stay put.',
    alt: 'The ball bounces along a giant keyboard. Each bounce updates a row on the spreadsheet.' },
  { floor: 'Second floor', title: 'The drawing', accent: 'comes apart.', wall: '#e59f19', pipe: 108, hole: 705,
    text: 'Every piece now has a mark that links the model to a length on the bench. The rafter is R‑01. Someone still has to check the joints before cutting. Pick a part and find it on the blueprint.',
    alt: 'A workshop. The hall comes apart on a blueprint and the left rafter, R-01, is cut to length on the bench below.' },
  { floor: 'First floor', title: 'Quick answer.', accent: 'Old hall?', wall: '#e38796', pipe: 162, hole: 605,
    text: 'The assistant answered before your ball went in, and it has drawn the old hall. Look through its window. Which number is it using?',
    alt: 'A smooth white machine shows a drawing of the old 20 metre hall. An old ball marked 20 is stuck in its porthole. The new ball waits on a brass tray.' },
];

/** What each floor says on the homepage, for site search and llms.txt. */
export const floors = chapters.map((chapter, i) => ({
  id: chapter.id, era: chapter.era, tool: tools[i], title: `${rooms[i].title} ${rooms[i].accent}`, text: rooms[i].text, note: chapter.note,
}));
