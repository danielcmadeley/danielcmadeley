/**
 * Plain-Markdown copies of the writing, for language models and other tools (the llms.txt
 * convention). Each copy names its author, dates and canonical URL, so a quote stays attributable.
 */
import type { CollectionEntry } from "astro:content";
import { profile } from "./profile";

const iso = (date: Date) => date.toISOString().slice(0, 10);

export function readingStats(body = "") {
  const words = body.split(/\s+/).filter(Boolean).length;
  return { words, minutes: Math.max(1, Math.round(words / 220)) };
}

/** Site-relative links and images become absolute, so the text still works out of context. */
export const absoluteLinks = (text: string) =>
  text
    .replace(/\]\(\//g, `](${profile.site}/`)
    .replace(/(src|href)="\//g, `$1="${profile.site}/`);

export function postMarkdown(post: CollectionEntry<"writing">) {
  const url = `${profile.site}/writing/${post.id}/`;
  const lines = [
    `# ${post.data.title}`,
    "",
    `> ${post.data.summary}`,
    "",
    `- Author: ${profile.name}, ${profile.role.toLowerCase()} (${profile.site}/studio/)`,
    `- Published: ${iso(post.data.date)}`,
    ...(post.data.updated ? [`- Updated: ${iso(post.data.updated)}`] : []),
    `- Topics: ${post.data.tags.join(", ")}`,
    `- Canonical URL: ${url}`,
    "",
    absoluteLinks((post.body ?? "").trim()),
    "",
    "---",
    "",
    `${profile.name} is a computational engineer building software for structural engineering and construction. More at ${profile.site}/studio/ or get in touch at ${profile.site}/contact/.`,
    "",
  ];
  return lines.join("\n");
}

export const markdownResponse = (body: string) =>
  new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
