/**
 * Who Daniel is, in one place. Pages, structured data, social cards and the feed read from here,
 * so the description stays the same everywhere it appears.
 */
export const profile = {
  name: "Daniel Madeley",
  role: "Computational engineer",
  /** One line, used for titles and social cards. */
  tagline: "Checkable software for structural engineering",
  /** Two sentences, used for meta descriptions and structured data. */
  summary:
     "Daniel Madeley designs and builds structural engineering software, from Eurocode calculation tools and geospatial workflows to interactive models engineers can check.",
  site: "https://danielcmadeley.com",
  email: "daniel@madeleydesignstudio.com",
  github: "https://github.com/danielcmadeley",
  /** Add the public profile URL to show LinkedIn links and include it in structured data. */
  linkedin: "https://www.linkedin.com/in/danielcmadeley/",
  /** X (Twitter) handle, without the @. */
  x: "danielcmadeley",
  studio: { name: "Madeley Design Studio", url: "https://madeleydesignstudio.com/" },
  location: "Cotswolds, England",
  knowsAbout: [
    "Structural engineering",
    "Computational design",
    "Engineering automation",
    "Eurocodes",
    "Embodied carbon",
    "Geospatial software",
    "British National Grid",
    "Web applications",
    "Software engineering",
    "Design engineering",
    "Interactive technical diagrams",
  ],
  /** The places on the homepage map, in order, with what happened there. */
  path: [
    { place: "derby", label: "Derby & Nottingham", text: "Born in Derby; school and college across Derby and Nottingham." },
    { place: "leeds", label: "Leeds", text: "University." },
    { place: "cardiff", label: "Cardiff", text: "First job — and where I met my wife." },
    { place: "london", label: "London & Reading", text: "Worked in London, lived in Reading." },
    { place: "oxford", label: "Oxford & the Cotswolds", text: "Work in Oxford, home in the Cotswolds." },
  ],
} as const;

export const xUrl = `https://x.com/${profile.x}`;
/** Profiles Daniel controls: they tell search engines and LLMs which Daniel Madeley this is. */
export const sameAs = [profile.linkedin, xUrl, profile.github].filter(Boolean);

// The schema.org Person and the rest of the structured data live in ./seo.ts.
