import type { APIRoute } from "astro";
import { getCollection, render } from "astro:content";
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
  return new Response(JSON.stringify({ docs, sections }), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
