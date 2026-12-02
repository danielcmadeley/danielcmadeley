// Small isometric drawing kit for the site's line art. Coordinates are model units:
// x runs right-and-down, y left-and-down, z up. Everything is a true 30° isometric projection,
// so a frame drawn here has parallel columns and equal bays, like the real thing.

export type P3 = [number, number, number];

const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;

export function iso(origin: [number, number], scale: number) {
  const [ox, oy] = origin;
  const pt = ([x, y, z]: P3) => [ox + (x - y) * COS * scale, oy + (x + y) * SIN * scale - z * scale] as const;
  const f = (n: number) => Number(n.toFixed(1));
  /** An open polyline through the given model points. */
  const line = (...pts: P3[]) => pts.map((p, i) => { const [x, y] = pt(p); return `${i ? 'L' : 'M'}${f(x)} ${f(y)}`; }).join('');
  /** A closed polygon through the given model points. */
  const poly = (...pts: P3[]) => `${line(...pts)}Z`;
  /** Several separate segments in one path. */
  const segs = (pairs: [P3, P3][]) => pairs.map(([a, b]) => line(a, b)).join('');
  const at = (p: P3) => { const [x, y] = pt(p); return { x: f(x), y: f(y) }; };
  return { pt, line, poly, segs, at };
}

/** A portal-frame shed: frames at each y in `bays`, span `span`, eaves `eave`, ridge `ridge`. */
export function portalFrames(k: ReturnType<typeof iso>, opts: { bays: number[]; span: number; eave: number; ridge: number }) {
  const { bays, span, eave, ridge } = opts;
  const mid = span / 2;
  const frame = (y: number) => k.line([0, y, 0], [0, y, eave], [mid, y, ridge], [span, y, eave], [span, y, 0]);
  const first = bays[0], last = bays[bays.length - 1];
  const longitudinal = k.segs([
    [[0, first, eave], [0, last, eave]],
    [[mid, first, ridge], [mid, last, ridge]],
    [[span, first, eave], [span, last, eave]],
  ]);
  const purlins = k.segs([0.25, 0.5, 0.75].flatMap((t) => [
    [[mid * t, first, eave + (ridge - eave) * t], [mid * t, last, eave + (ridge - eave) * t]],
    [[span - mid * t, first, eave + (ridge - eave) * t], [span - mid * t, last, eave + (ridge - eave) * t]],
  ] as [P3, P3][]));
  const bracing = k.segs([[[0, last, 0], [0, bays[bays.length - 2], eave]], [[0, last, eave], [0, bays[bays.length - 2], 0]]]);
  return { frame, longitudinal, purlins, bracing };
}
