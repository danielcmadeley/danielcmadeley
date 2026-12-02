/** "On the bench": the three live tools. Shown by Bench.astro and described to search engines and LLMs. */
type ProjectArtKind = 'grid' | 'frame' | 'network';

export const bench = [
  { specimen: '03.1', status: 'Beta · 3 workflows', name: 'Abacus', art: 'grid' as ProjectArtKind,
    what: 'A structural engineering toolkit. Set up a project once; frames, carbon and references all work against it.',
    check: 'Its British National Grid conversion agrees with PROJ to 0.011 mm.',
    href: '/writing/abacus-week-of-frames-and-grids/', link: 'Read the build log' },
  { specimen: '03.2', status: 'Plan · published', name: 'Wind load engine', art: 'frame' as ProjectArtKind,
    what: 'Wind loads traced from peak velocity pressure to the load on each frame, with the zones drawn.',
    check: 'Flip the wind in the figure and see which span meets it first.',
    href: '/writing/a-wind-engine-you-can-check/', link: 'Read the write-up' },
  { specimen: '03.3', status: 'Starting', name: 'Struxure', art: 'network' as ProjectArtKind,
    what: 'Checkable Eurocode calculations for small UK practices, with auditable reports.',
    check: 'Aim: every clause and input used is in the report.',
    href: '/contact/', link: 'Ask about Struxure' },
];

/** schema.org nodes for the tools, each pointing at the page that documents it. */
export const benchSchema = (site: string, person: string) =>
  bench.map((tool) => ({
    // CreativeWork, not SoftwareApplication: Google reads the latter as a rich result and
    // reports missing price and rating fields as errors. additionalType keeps the meaning.
    '@type': 'CreativeWork',
    additionalType: 'https://schema.org/SoftwareApplication',
    genre: 'Structural engineering software',
    '@id': `${site}/work/#${tool.name.toLowerCase().replace(/\W+/g, '-')}`,
    name: tool.name,
    description: tool.what,
    creativeWorkStatus: tool.status,
    creator: { '@id': person },
    ...(tool.href.startsWith('/writing/') && { subjectOf: { '@type': 'BlogPosting', '@id': `${site}${tool.href}#article`, url: `${site}${tool.href}` } }),
  }));
