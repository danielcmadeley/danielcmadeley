/**
 * Ranking for the site search. Every query term has to land somewhere in the entry; where it lands
 * decides the score (title beats keywords beats description beats body text), and how it lands
 * (whole word, word prefix, inside a word, or one or two typos away) scales that.
 */

export const normalize = (text: string) => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

const wordsOf = (text: string) => new Set(text.split(/[^a-z0-9]+/).filter(Boolean));

export function queryTerms(query: string) {
  return [...new Set(normalize(query).split(/[^a-z0-9]+/).filter(Boolean))];
}

type Field = { text: string; words: Set<string>; weight: number };
export type Prepared = { title: string; fields: Field[] };

export type Searchable = { title: string; description?: string; keywords?: string[]; text?: string };

/** Fields are normalised once per entry, so each keystroke only compares. */
export function prepare({ title, description = '', keywords = [], text = '' }: Searchable, textWeight = 1): Prepared {
  const field = (value: string, weight: number): Field => {
    const normal = normalize(value);
    return { text: normal, words: wordsOf(normal), weight };
  };
  return {
    title: normalize(title),
    fields: [field(title, 10), field(keywords.join(' '), 5), field(description, 3), field(text, textWeight)].filter(({ text }) => text),
  };
}

/** Edit distance with swapped neighbours counting as one slip, giving up once it must pass `max`. */
function within(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let before: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
      best = Math.min(best, row[j]);
    }
    if (best > max) return false;
    before = previous;
    previous = row;
  }
  return previous[b.length] <= max;
}

function termScore(term: string, field: Field) {
  if (field.words.has(term)) return 1;
  for (const word of field.words) if (word.startsWith(term)) return .8;
  if (term.length >= 3 && field.text.includes(term)) return .5;
  // Typos only for words long enough that one slip still leaves the word recognisable, and never in
  // the first letter, which people rarely get wrong (so "leeds" doesn't find "needs").
  if (term.length >= 5) {
    const max = term.length >= 8 ? 2 : 1;
    for (const word of field.words) if (word[0] === term[0] && word.length >= 4 && within(term, word, max)) return .4;
  }
  return 0;
}

/** 0 when any term is missing; otherwise higher is better. */
export function score(entry: Prepared, query: string) {
  const terms = queryTerms(query);
  if (!terms.length) return 0;
  let total = 0;
  for (const term of terms) {
    let best = 0;
    for (const field of entry.fields) best = Math.max(best, field.weight * termScore(term, field));
    if (!best) return 0;
    total += best;
  }
  const phrase = normalize(query).trim();
  if (entry.title === phrase) total += 20;
  else if (entry.title.startsWith(phrase)) total += 10;
  else if (entry.title.includes(phrase)) total += 6;
  else if (terms.length > 1 && entry.fields.some(field => field.text.includes(phrase))) total += 3;
  return total;
}

/** Kept for simple callers: rank one title (plus keywords) against a query, 0 when it does not match. */
export function commandRank(value: string, search: string, keywords: string[] = []): number {
  if (!search.trim()) return 1;
  return score(prepare({ title: value, keywords }), search);
}

/** Whether any whole query term (or word prefix) appears in the text. */
export function mentions(text: string, query: string) {
  const words = wordsOf(normalize(text));
  return queryTerms(query).some(term => [...words].some(word => word.startsWith(term)));
}

/** A window of `text` around the first query term it contains, trimmed to whole words. */
export function snippet(text: string, query: string, length = 170) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= length) return clean;
  const haystack = normalize(clean);
  const hits = queryTerms(query).map(term => {
    const word = haystack.search(new RegExp(`\\b${term}`));
    return word >= 0 ? word : haystack.indexOf(term);
  }).filter(index => index >= 0);
  const hit = hits.length ? Math.min(...hits) : 0;
  let start = Math.max(0, hit - Math.round(length * .3));
  if (start > 0) start = clean.indexOf(' ', start) + 1 || start;
  let end = Math.min(clean.length, start + length);
  if (end < clean.length) end = clean.lastIndexOf(' ', end) > start ? clean.lastIndexOf(' ', end) : end;
  return `${start > 0 ? '…' : ''}${clean.slice(start, end).replace(/[,;:.]$/, '')}${end < clean.length ? '…' : ''}`;
}
