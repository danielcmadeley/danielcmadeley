// The painted heads of the content pages (desktop only). Wall and floor colours are sampled from
// each painting, so the head band runs on past the picture's edge without a seam.
export type Paint = 'studio' | 'work' | 'writing' | 'contact';

export const paints: Record<Paint, { wall: string; floor: string; alt: string }> = {
  studio: {
    wall: '#95b581', floor: '#ebc697',
    alt: 'The engineer in his lilac work suit reads a long printout of calculations and ticks a line in red; his small cream robot holds up the other end.',
  },
  work: {
    wall: '#97bbe7', floor: '#eccdaa',
    alt: 'At a pale timber workbench the engineer tightens a bolt on a model portal-frame shed while his robot holds up a blank luggage tag for it.',
  },
  writing: {
    wall: '#c4d35e', floor: '#e9c398',
    alt: 'The engineer sits on a library step reading a large book open at a cutaway drawing of a house; his robot balances a tall stack of books beside him.',
  },
  contact: {
    wall: '#e88c81', floor: '#e6c094',
    alt: 'The engineer posts a sealed envelope into a red pillar box and glances back; his robot waits beside him with a bundle of letters.',
  },
};

