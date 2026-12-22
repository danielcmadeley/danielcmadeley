export type HallInput = Readonly<{ spanM: number; riseM: number; loadKN: number }>;

export const revisionA = Object.freeze({ spanM: 20, riseM: 5, loadKN: 12 }) satisfies HallInput;
export const revisionB = Object.freeze({ ...revisionA, spanM: 24 }) satisfies HallInput;

export const members = [
  { id: '01', mark: 'R-01', name: 'Left rafter', ends: [1, 2], letters: 'A–B' },
  { id: '02', mark: 'R-02', name: 'Right rafter', ends: [2, 3], letters: 'B–C' },
  { id: '03', mark: 'T-03', name: 'Tie', ends: [1, 3], letters: 'A–C' },
] as const;

export function hall({ spanM, riseM, loadKN }: HallInput) {
  if (![spanM, riseM, loadKN].every(value => Number.isFinite(value) && value > 0)) {
    throw new RangeError('Hall dimensions and load must be positive finite numbers');
  }
  const run = spanM / 2;
  const rafter = Math.hypot(run, riseM);
  const reaction = loadKN / 2;
  const tie = loadKN * spanM / (4 * riseM);
  return {
    spanM, riseM, loadKN, run, rafter, reaction, tie,
    compression: Math.hypot(tie, reaction),
    joints: [[0, 0], [run, riseM], [spanM, 0]] as const,
    schedule: members.map(member => ({ ...member, length: member.id === '03' ? spanM : rafter })),
    forcePolygon: [[0, 0], [0, reaction], [tie, reaction], [0, 0]] as const,
  };
}

export const drawing = { width: 390, height: 190, left: 37, floor: 114, scale: 11 } as const;
export const drawX = (metres: number) => drawing.left + metres * drawing.scale;
export const drawY = (metres: number) => drawing.floor - metres * drawing.scale;
export const length = (metres: number) => metres.toFixed(2);
export const force = (kilonewtons: number) => kilonewtons.toFixed(1);
