/** Rank direct title matches first; require whole search terms in the catalog. */
export function commandRank(value: string, search: string, keywords: string[] = []): number {
  const normalize = (text: string) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const title = normalize(value);
  const query = normalize(search).trim();
  if (!query) return 1;
  if (title === query) return 1;
  if (title.startsWith(query)) return .9;
  if (title.includes(query)) return .8;
  const catalog = normalize([value, ...keywords].join(' '));
  return query.split(/\s+/).every(term => catalog.includes(term)) ? .6 : 0;
}
