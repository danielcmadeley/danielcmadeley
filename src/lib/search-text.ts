/** Turns Markdown bodies into plain text, split at headings, for the site search's deep index. */

export type Heading = { depth: number; slug: string; text: string };
export type Section = { slug?: string; heading: string; depth: number; text: string };

export function plainText(markdown: string) {
  return markdown
    .replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}(?:>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/\*\*|__|[*`~|]/g, '')
    .replace(/(^|\s)_(\S[^_]*?)_(?=\s|[.,;:!?]|$)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

// The renderer curls quotes and dashes, so compare headings with them straightened.
const straight = (text: string) => plainText(text).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\.{3}|…/g, '...');
const same = (a: string, b: string) => straight(a) === straight(b);

/**
 * The text before the first heading, then one section per heading. Headings are paired, in order,
 * with the ones the Markdown renderer reported, so each section links to the id on the page.
 */
export function markdownSections(body: string, headings: Heading[]) {
  const sections: Section[] = [];
  let current: Section = { heading: '', depth: 0, text: '' };
  let lines: string[] = [];
  let fenced = false;
  let cursor = 0;
  const close = () => sections.push({ ...current, text: plainText(lines.join('\n')) });
  for (const line of body.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const match = fenced ? null : /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) {
      lines.push(line);
      continue;
    }
    close();
    lines = [];
    const index = headings.findIndex((heading, i) => i >= cursor && same(heading.text, match[2]));
    if (index >= 0) cursor = index + 1;
    current = { heading: index >= 0 ? headings[index].text : plainText(match[2]), depth: match[1].length, slug: index >= 0 ? headings[index].slug : undefined, text: '' };
  }
  close();
  const [intro, ...rest] = sections;
  return { intro: intro.text, sections: rest.filter(section => section.heading) };
}
