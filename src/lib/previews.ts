// Data for the local previews only. The homepage's is in house.ts.
export * from './house';

/** The local homepage studies. Each has its own route, renderer, script and stylesheet. */
export const concepts = [
  { slug: 'bench', letter: 'A', name: 'The workbench', title: 'One roof. Six eras.', theme: 'light' },
  { slug: 'drawing', letter: 'B', name: 'The drawing', title: 'From pencil to code.', theme: 'dark' },
  { slug: 'storeys', letter: 'C', name: 'Six storeys', title: 'Six storeys.', theme: 'light' },
  { slug: 'change', letter: 'D', name: 'One small change', title: 'One small change.', theme: 'light' },
  { slug: 'house', letter: 'E', name: 'The painted house', title: 'Going down.', theme: 'light' },
] as const;
export type Concept = (typeof concepts)[number]['slug'];

/* A. The little roof laid out on the cutting mat. One state per era, blended as the camera moves. */
export const matStates = [
  { span: 20, post: 0, nodes: 0, rule: 0, lift: 0, ghost: 0 },
  { span: 20, post: 0, nodes: 1, rule: 0, lift: 0, ghost: 0 },
  { span: 20, post: 0, nodes: 0, rule: 1, lift: 0, ghost: 0 },
  { span: 24, post: 0, nodes: 0, rule: 0, lift: 0, ghost: 0 },
  { span: 24, post: 0, nodes: 0, rule: 0, lift: 1, ghost: 0 },
  { span: 24, post: 0, nodes: 0, rule: 0, lift: 0, ghost: 1 },
] as const;
export type MatState = { -readonly [key in keyof (typeof matStates)[number]]: number };
export const matNotes = [
  ['12.0 kN', 'The tie does the post’s job.'],
  ['1, 2, 3', 'Three joints. Three bars.'],
  ['Half each', 'Move a wall. The ridge follows.'],
  ['14.4 kN', 'Four metres wider. 20% more pull.'],
  ['13.00 m', 'R-01, the left rafter. Cut one.'],
  ['12.0 kN?', 'That’s the answer for the small roof.'],
] as const;

export function matRoof(state: MatState) {
  const scale = 17, cx = 236, floor = 128;
  const half = state.span / 2 * scale, top = floor - 5 * scale;
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const slide = state.lift * 24;
  return {
    left: `M${p(cx - half - slide * .5, floor - slide)}L${p(cx - slide * .5, top - slide)}`,
    right: `M${p(cx, top)}L${p(cx + half, floor)}`,
    tie: `M${p(cx - half, floor)}L${p(cx + half, floor)}`,
    post: `M${p(cx, top + 6 - state.post * 6)}V${floor}`,
    rule: `M${p(cx, top - 14)}V${floor + 16}M${p(cx - half, floor + 11)}H${(cx + half).toFixed(1)}M${p(cx - half, floor + 6)}v10M${p(cx + half, floor + 6)}v10`,
    ghost: `M${p(cx - 10 * scale, floor)}L${p(cx, top)} ${p(cx + 10 * scale, floor)}Z`,
    nodes: [[cx - half, floor], [cx, top], [cx + half, floor]] as const,
    tag: [cx - half / 2 - slide * .5, (floor + top) / 2 - slide] as const,
    right_x: cx + half, floor,
  };
}
