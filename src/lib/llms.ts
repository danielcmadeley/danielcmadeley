/**
 * /llms.txt and /llms-full.txt (https://llmstxt.org): a plain-text guide for language models.
 * It states who Daniel is in a few checkable sentences, then links Markdown copies of the writing,
 * so an answer engine can quote the source rather than a summary of a summary.
 * Every fact here also appears in visible text on the site (mostly /studio/).
 */
import { getCollection } from "astro:content";
import { bench } from "./bench";
import { postMarkdown } from "./markdown";
import { profile, xUrl } from "./profile";
import { historyTitle } from './history';
import { floors } from './house';
import { defaultDescription } from "./seo";

const site = profile.site;
const iso = (date: Date) => date.toISOString().slice(0, 10);

export async function publishedPosts() {
  return (await getCollection("writing"))
    .filter((post) => post.data.status === "published")
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export async function llmsTxt() {
  const posts = await publishedPosts();
  return [
    `# ${profile.name}`,
    "",
    `> ${defaultDescription}`,
    "",
    `${profile.name} is a ${profile.role.toLowerCase()} based in ${profile.location}. Daniel designs and builds software for structural engineers: frame editors, tools for comparing embodied carbon at concept stage, Eurocode calculations and geospatial exports that place a model on the British National Grid. The working principle is that an engineer should be able to check every result, down to the inputs, the clause and the assumption behind it.`,
    "",
    `- Current work: Struxure, a structural engineering business with checkable Eurocode calculation software for small UK practices; and ${profile.studio.name} (${profile.studio.url}), Daniel's studio for software and custom tools in architecture, engineering and construction.`,
    "- Places: born in Derby, with school and college in Derby and Nottingham; university in Leeds; first job in Cardiff; worked in London and lived in Reading; now works in Oxford and lives in the Cotswolds.",
    `- Topics: ${profile.knowsAbout.join(", ")}.`,
    `- Contact: ${profile.email} or ${site}/contact/. Profiles: LinkedIn ${profile.linkedin}, X ${xUrl} (@${profile.x}), GitHub ${profile.github}.`,
    `- Citing: name the author as "${profile.name}, ${profile.role.toLowerCase()}" and link the page you quote. Dates on each note are its publication date.`,
    "",
    "## A history of computational design",
    "",
    `- [${historyTitle}](${site}/): drop a number down a chimney and follow one roof through six floors of design tools, from graphic statics to checking an AI answer.`,
    ...floors.map(floor => `- [${floor.title}](${site}/#${floor.id}): ${floor.era}, ${floor.tool}. ${floor.note}`),
    "",
    "## About",
    "",
    `- [About Daniel Madeley](${site}/about/): background, working methods, current work and recent writing`,
    `- [Studio](${site}/studio/): professional practice and working methods`,
    `- [Contact](${site}/contact/): what Daniel can help with and how to get in touch`,
    "",
    "## Writing",
    "",
    ...posts.map((post) => `- [${post.data.title}](${site}/writing/${post.id}.md): ${post.data.summary} (${iso(post.data.date)})`),
    "",
    "## Work",
    "",
    ...bench.map((tool) => `- [${tool.name}](${site}${tool.href}): ${tool.what} Status: ${tool.status}.`),
    `- [All work](${site}/work/): the tools above and draft case studies, which are marked as drafts and not yet approved for publication`,
    "",
    "## Optional",
    "",
    `- [Full text of every note](${site}/llms-full.txt): this file followed by each note in Markdown`,
    `- [The village](${site}/village/): a playable pixel map of the places Daniel has lived; every destination is also an ordinary page`,
    `- [Colophon](${site}/colophon/): how the site is built and the sites it learned from`,
    `- [RSS feed](${site}/rss.xml) and [sitemap](${site}/sitemap-index.xml)`,
    "",
  ].join("\n");
}

export async function llmsFullTxt() {
  const posts = await publishedPosts();
  return [await llmsTxt(), ...posts.map((post) => `\n---\n\n${postMarkdown(post)}`)].join("\n");
}
