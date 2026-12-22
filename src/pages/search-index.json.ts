import type { APIRoute } from "astro";
import { getCollection, render } from "astro:content";
import { floors } from '../lib/house';
import { markdownSections } from "../lib/search-text";

export const prerender = true;

/**
 * The deep half of the site search: the full text of each note and case study, split at its headings.
 * The menu fetches it the first time it opens, so pages carry only the titles and summaries.
 */
export const GET: APIRoute = async () => {
  const writing = (await getCollection("writing")).filter((post) => post.data.status === "published");
  const work = await getCollection("work");
  const documents = [
    ...writing.map((post) => ({ entry: post, href: `/writing/${post.id}/` })),
    ...work.map((project) => ({ entry: project, href: `/work/${project.id}/` })),
  ];
  const docs: Record<string, string> = {};
  const sections: { href: string; parent: string; title: string; text: string }[] = [];
  for (const { entry, href } of documents) {
    const { headings } = await render(entry);
    const { intro, sections: parts } = markdownSections(entry.body ?? "", headings);
    docs[href] = [intro, ...parts.map((part) => `${part.heading}. ${part.text}`)].join(" ");
    for (const part of parts) {
      if (part.slug) sections.push({ href: `${href}#${part.slug}`, parent: href, title: part.heading, text: part.text });
    }
  }
  for (const floor of floors) {
    sections.push({ href: `/#${floor.id}`, parent: '/', title: floor.title, text: `${floor.era} · ${floor.tool} · ${floor.text} ${floor.note}${floor.id === 'fabrication' ? ' Building information modelling (BIM).' : ''}` });
  }
  docs['/'] = sections.filter(section => section.parent === '/').map(section => section.text).join(' ');
  return new Response(JSON.stringify({ docs, sections }), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
