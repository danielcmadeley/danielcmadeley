export const historyTitle = 'A history of computational design';
export const historyDescription = 'Follow one roof from pencil drawings to parametric models and AI. An interactive history of computation in architecture, engineering and construction.';

export const chapters = [
  { id: 'forces', short: 'Forces', title: 'Draw the forces.', accent: 'forces.', era: '1866', colour: '#f2d7a2',
    intro: 'I sketch a triangle across the gap. Under the weight of the roof, the two sloping rafters want to spread apart. The bottom bar, called a tie, holds their feet together. How hard does it pull?',
    note: 'Karl Culmann published Graphic Statics in 1866. Draw each force as a line to scale and you can read the answer with a ruler.',
    action: 'Measure the pull', sourceIds: [1] },
  { id: 'analysis', short: 'Analysis', title: 'A roof in three rows.', accent: 'three rows.', era: '1958–62', colour: '#86d3c3',
    intro: 'One triangle is easy enough. Imagine drawing hundreds. To give a computer the job, number the joints. Now the tie is simply the bar that runs from 1 to 3.',
    note: 'In Sydney, the curves of the Opera House roof kept changing. Arup used early computers to help work out how to build Jørn Utzon’s shells.',
    action: 'Trace a bar', sourceIds: [2, 3] },
  { id: 'constraints', short: 'Constraints', title: 'Teach a line a rule.', accent: 'a rule.', era: '1963', colour: '#9db4f7',
    intro: '“What if we move this wall?” I could draw the roof again. Or I could tell the drawing to keep the ridge, the very top of the roof, halfway between the walls.',
    note: 'With Ivan Sutherland’s Sketchpad, you could draw with a light pen and give shapes rules to follow. It was an early form of computer-aided design.',
    action: 'Move the wall', sourceIds: [4] },
  { id: 'spreadsheet', short: 'Spreadsheet', title: 'Four more metres.', accent: 'metres.', era: '1979', colour: '#dced94',
    intro: 'A note from the architect lands on my desk. “Make it 24 metres across. Same height, please.” I change one cell. The rafters get longer. What happens to the tie?',
    note: 'VisiCalc put a spreadsheet on the Apple II in 1979. Changing one number recalculated every formula that depended on it.',
    action: 'Compare revisions', sourceIds: [5] },
  { id: 'fabrication', short: 'Fabrication', title: 'Which piece do I cut?', accent: 'do I cut?', era: '2000s', colour: '#f4c542',
    intro: 'The workshop rings. They have two lengths for the left rafter. I look up R-01 in the model. At our new span, with a five-metre rise, it measures thirteen metres. Does the parts list agree?',
    note: 'At Melbourne’s AAMI Park, the team used parametric models to compare roof shapes and pass the geometry on to the people making the parts.',
    action: 'Find the rafter', sourceIds: [6] },
  { id: 'check', short: 'Check', title: 'That looks familiar.', accent: 'familiar.', era: 'Today', colour: '#f7a6cf',
    intro: 'Before we send the drawings out, I ask an AI assistant for the pull in the tie. “Twelve kilonewtons.” I’ve seen that number before. Can you spot which drawing it used?',
    note: 'This is a staged example. A generative AI system can give a confident answer even when it has picked up the wrong information.',
    action: 'Check the draft', sourceIds: [7] },
] as const;

export const sources = [
  { id: 1, name: 'ETH Zurich · Graphic statics', url: 'https://ethz.ch/en/the-eth-zurich/portrait/history/scientific-milestones.html', note: 'Culmann’s 1866 publication and the graphical derivation of forces.' },
  { id: 2, name: 'Sydney Opera House · The spherical solution', url: 'https://www.sydneyoperahouse.com/our-story/the-spherical-solution', note: 'How the geometry of the roof changed between 1958 and 1962.' },
  { id: 3, name: 'Arup · Engineering the Sydney Opera House', url: 'https://www.arup.com/en-us/campaigns/partnering-with-clients-celebrating-60-years-of-work-with-the-sydney-opera-house/', note: 'The role of early computers in developing the roof shells.' },
  { id: 4, name: 'Ivan Sutherland · Sketchpad', url: 'https://www.cl.cam.ac.uk/~pr10/iui/sutherland63.pdf', note: 'The light pen and geometric constraints in Sutherland’s 1963 paper.' },
  { id: 5, name: 'Computer History Museum · VisiCalc', url: 'https://www.computerhistory.org/timeline/software-languages/', note: 'Automatic spreadsheet recalculation on the Apple II in 1979.' },
  { id: 6, name: 'Arup · AAMI Park Stadium', url: 'https://www.arup.com/en-us/projects/aami-park-stadium/', note: 'Parametric roof models and the handover to fabrication.' },
  { id: 7, name: 'NIST · Generative AI Profile', url: 'https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf#page=10', note: 'Section 2.2 describes how generative AI can present errors confidently.' },
] as const;

export const oldAboutAnchors = [
  'manifesto', 'parametric', 'computation', 'software', 'ai', 'methods',
  'work', 'field-notes', 'village', 'contact',
] as const;
