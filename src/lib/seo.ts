/**
 * Search and answer-engine metadata, in one place.
 *
 * Every page publishes one schema.org @graph. The same three entities (the Person, the WebSite
 * and the Blog) carry stable @ids, so Google, Bing and the LLM crawlers that read structured
 * data see one Daniel Madeley across every page instead of a fresh, unconnected description
 * on each. Pages add their own node (an article, a profile, a contact page) and point back to
 * those @ids. See docs/seo.md.
 */
import { profile, sameAs } from "./profile";

export const site = profile.site;
export const ids = {
  person: `${site}/#person`,
  website: `${site}/#website`,
  blog: `${site}/writing/#blog`,
  studio: `${site}/#studio`,
  village: `${site}/village/#game`,
} as const;

/** Short enough for a search result (about 155 characters), but still a full sentence. */
export const defaultDescription =
  "Daniel Madeley, a computational engineer in the Cotswolds, builds structural engineering software: Eurocode calculations and models engineers can check.";

const SUFFIX = " — Daniel Madeley";
/** Page title with the name appended, unless that would push it past what a result shows. */
export function pageTitle(title?: string) {
  if (!title) return `${profile.name} — Computational engineer, structural software`;
  if (title.includes(profile.name)) return title;
  return title.length + SUFFIX.length <= 65 ? `${title}${SUFFIX}` : title;
}

const absolute = (path: string) => (path.startsWith("http") ? path : `${site}${path}`);

export const studioLd = {
  "@type": "Organization",
  "@id": ids.studio,
  name: profile.studio.name,
  url: profile.studio.url,
  founder: { "@id": ids.person },
};

/** Who Daniel is. The facts here also appear in visible text on /studio/. */
export const personNode = {
  "@type": "Person",
  "@id": ids.person,
  name: profile.name,
  givenName: "Daniel",
  familyName: "Madeley",
  url: `${site}/`,
  mainEntityOfPage: `${site}/studio/`,
  jobTitle: profile.role,
  description: profile.summary,
  email: `mailto:${profile.email}`,
  homeLocation: { "@type": "Place", name: profile.location, address: { "@type": "PostalAddress", addressRegion: "Cotswolds", addressCountry: "GB" } },
  knowsAbout: [...profile.knowsAbout],
  knowsLanguage: "en-GB",
  hasOccupation: {
    "@type": "Occupation",
    name: "Computational engineer",
    occupationLocation: { "@type": "Country", name: "United Kingdom" },
    skills: "Structural engineering software, Eurocode calculations, embodied carbon, geospatial workflows, interface design",
  },
  worksFor: { "@id": ids.studio },
  sameAs,
};

export const websiteNode = {
  "@type": "WebSite",
  "@id": ids.website,
  url: `${site}/`,
  name: profile.name,
  alternateName: "Field Book",
  description: defaultDescription,
  inLanguage: "en-GB",
  author: { "@id": ids.person },
  publisher: { "@id": ids.person },
  copyrightHolder: { "@id": ids.person },
};

export const blogNode = {
  "@type": "Blog",
  "@id": ids.blog,
  url: `${site}/writing/`,
  name: "Daniel Madeley — Writing",
  description: "Field notes from a computational engineer on structural engineering software, Eurocodes, embodied carbon and checkable tools.",
  inLanguage: "en-GB",
  author: { "@id": ids.person },
  publisher: { "@id": ids.person },
  isPartOf: { "@id": ids.website },
};

/** A WebPage node for any URL, tied to the site and, by default, about Daniel. */
export function webPage(path: string, type: string | string[], name: string, description: string, extra: Record<string, unknown> = {}) {
  const url = absolute(path);
  return {
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: "en-GB",
    isPartOf: { "@id": ids.website },
    author: { "@id": ids.person },
    ...extra,
  };
}

export function breadcrumbs(path: string, trail: [name: string, path: string][]) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${absolute(path)}#breadcrumb`,
    itemListElement: [["Home", "/"] as [string, string], ...trail].map(([name, item], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item: absolute(item),
    })),
  };
}

/** One script per page: the shared entities plus the page's own nodes. */
export function graph(...nodes: Record<string, unknown>[]) {
  return { "@context": "https://schema.org", "@graph": [personNode, studioLd, websiteNode, ...nodes] };
}
