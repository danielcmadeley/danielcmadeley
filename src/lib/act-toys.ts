// The four toys in the homepage act "The job, now". Pure functions, shared by the static HTML (Astro renders the
// first state on the server) and the browser (src/scripts/fb/act.ts redraws on input). No DOM in here.
// The numbers are illustrative and say so on the page: they are toys that show a way of working, not designs.

export type Line = [number, number, number, number];

/** Toy 1, parametric: a bowstring truss whose members follow from two rules, span and rise. */
export function bowstring(span: number, risePct: number) {
  const rise = (span * risePct) / 100;
  const bays = Math.max(4, Math.round(span / 2)); // a panel point roughly every 2 m
  const top = (x: number) => rise * (1 - ((2 * x) / span - 1) ** 2); // parabolic top chord
  const xs = Array.from({ length: bays + 1 }, (_, i) => (i * span) / bays);
  const members: Line[] = [];
  const chord: Line[] = [];
  for (let i = 0; i < bays; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    chord.push([a, top(a), b, top(b)]);
    members.push([a, 0, b, 0]); // the tie
    if (i > 0) members.push([a, 0, a, top(a)]); // verticals
    // Diagonals lean towards midspan.
    members.push(i < bays / 2 ? [a, 0, b, top(b)] : [a, top(a), b, 0]);
  }
  return { span, rise, bays, chord, members, count: chord.length + members.length };
}

/** Map metres to an SVG box (y up in metres, y down in pixels), centred, at a fixed scale so a longer span looks longer. */
export type Box = { width: number; height: number; scale: number; ground: number };
export function toSvg(lines: Line[], span: number, box: Box) {
  const ox = (box.width - span * box.scale) / 2;
  return lines.map(([x1, y1, x2, y2]) => [ox + x1 * box.scale, box.ground - y1 * box.scale, ox + x2 * box.scale, box.ground - y2 * box.scale]);
}

/** A pin at each end of the span, as one SVG path. */
export function supports(span: number, box: Box) {
  const ox = (box.width - span * box.scale) / 2;
  const pin = (x: number) => `M${x} ${box.ground}l-9 13h18z`;
  return pin(ox) + pin(ox + span * box.scale);
}

/** A small seeded random number generator, so the server and the first client render agree. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export type Option = { panels: number; depth: number; kind: 'pratt' | 'warren' | 'howe'; mass: number; lines: Line[] };

/**
 * Toy 2, computation: one flat truss of a 24 m span under 10 kN/m, drawn many ways. The mass is a rough proxy:
 * chord force from M = wL²/8 over the depth, web force from the end shear over sin θ, each sized at 355 MPa and
 * multiplied by its length, with a minimum section so very deep trusses are not free. Fine for ranking a toy.
 */
export function trussOption(panels: number, depth: number, kind: Option['kind']): Option {
  const L = 24, w = 10, fy = 355e3; // m, kN/m, kN/m²
  const p = L / panels;
  const lines: Line[] = [];
  for (let i = 0; i < panels; i++) {
    const [a, b] = [i * p, (i + 1) * p];
    lines.push([a, 0, b, 0], [a, depth, b, depth]);
    if (kind === 'warren') lines.push(i % 2 ? [a, depth, b, 0] : [a, 0, b, depth]);
    else if ((kind === 'pratt') === i < panels / 2) lines.push([a, depth, b, 0]);
    else lines.push([a, 0, b, depth]);
    if (kind !== 'warren' || i === 0) lines.push([a, 0, a, depth]);
  }
  lines.push([L, 0, L, depth]);
  const chordForce = (w * L * L) / 8 / depth;
  const diag = Math.hypot(p, depth);
  const webForce = ((w * L) / 2) * (diag / depth);
  const minArea = 6e-4; // m²
  const area = (f: number) => Math.max(minArea, f / fy);
  let mass = 0;
  for (const [x1, y1, x2, y2] of lines) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    mass += len * area(y1 === y2 ? chordForce : webForce) * 7850; // kg
  }
  return { panels, depth, kind, mass, lines };
}

export function trussOptions(seed: number, count = 32): Option[] {
  const r = rng(seed);
  const kinds: Option['kind'][] = ['pratt', 'warren', 'howe'];
  return Array.from({ length: count }, () =>
    trussOption(4 + Math.floor(r() * 7) * 2, +(1.2 + r() * 3.2).toFixed(1), kinds[Math.floor(r() * 3)]));
}

/** A thumbnail of an option: the 24 m box drawn into 96 × 32, centred on its depth so shallow and deep trusses both
 *  sit mid-tile but keep their true proportions against each other. */
export function thumbPath({ lines, depth }: Option) {
  const y0 = 16 + depth * 2.7;
  return lines.map(([x1, y1, x2, y2]) => `M${x1 * 3.8 + 2.4} ${(y0 - y1 * 5.4).toFixed(1)}L${x2 * 3.8 + 2.4} ${(y0 - y2 * 5.4).toFixed(1)}`).join('');
}

/** The lightest option and how it compares, for the readout under the grid. */
export function lightest(options: Option[]) {
  const i = options.reduce((best, o, j) => (o.mass < options[best].mass ? j : best), 0);
  const avg = options.reduce((s, o) => s + o.mass, 0) / options.length;
  const o = options[i];
  return {
    index: i,
    label: `${o.kind[0].toUpperCase()}${o.kind.slice(1)} · ${o.panels} panels · ${o.depth} m deep`,
    pct: Math.round((o.mass / avg) * 100),
  };
}

/** Toy 3, software: a restrained steel beam in bending. 203×133×25 UB, S355: W_pl,y = 258 cm³. */
export const BEAM = { name: '203 × 133 × 25 UB', wpl: 258, fy: 355, gamma: 1.0 };
export function beamCheck(span: number, load: number) {
  const M = (load * span * span) / 8; // kNm
  const Mrd = (BEAM.wpl * BEAM.fy) / BEAM.gamma / 1000; // 258 cm³ × 355 N/mm² = 91.6 × 10⁶ Nmm = 91.6 kNm
  return { M, Mrd, util: M / Mrd };
}

/** Toy 4, AI: answers written in advance. The page says so; nothing is sent anywhere. */
export const ASKS = [
  {
    ask: 'Draft a beam check',
    answer: 'Draft: 6 m simply supported beam at 6 kN/m. M = wL²/8 = 27 kNm. Try a 203 × 133 × 25 UB: M_c,Rd = 91.6 kNm, so utilisation 0.29. Deflection and lateral restraint still to check.',
  },
  {
    ask: 'Sketch roof options',
    answer: 'Three for a 24 m hall: a bowstring truss, a steel portal frame and a timber gridshell. The bowstring is lightest at this span. The gridshell is the most fun. Want me to run all three?',
  },
  {
    ask: 'Find the wind clause',
    answer: 'Peak velocity pressure is BS EN 1991-1-4, clause 4.5, with the UK National Annex values. I have pulled the terrain category and orography steps into a checklist for you.',
  },
];
