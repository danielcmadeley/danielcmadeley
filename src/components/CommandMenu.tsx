import { Fragment, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { createRoot } from 'react-dom/client';
import { Command } from 'cmdk';
import * as Dialog from '@radix-ui/react-dialog';
import { mentions, prepare, queryTerms, score, snippet } from '../lib/command-search';

export type SearchEntry = {
  title: string;
  description: string;
  href: string;
  group: string;
  icon: keyof typeof icons;
  keywords: string[];
  badge?: string;
  place?: string;
  /** A short line under the title in the preview: a date and reading time, a category, a landmark. */
  meta?: string;
  /** Body text; places carry it inline, notes and case studies get it from the deep index. */
  text?: string;
  /** The page's second-level headings, for the preview's table of contents. */
  outline?: { slug: string; text: string }[];
  /** For a section of a page: the page's href. */
  parent?: string;
};

type DeepIndex = { docs: Record<string, string>; sections: { href: string; parent: string; title: string; text: string }[] };

// Filled shapes on a 16px grid keep the menu in the world's pixel language.
const icons = {
  world: 'M2 2h12v12H2zM4 4v8h8V4zM7 4h2v8H7zM4 7h8v2H4z',
  work: 'M5 2h6v3h3v9H2V5h3zM7 4v1h2V4zM4 7v5h8V7zM4 8h8v2H4z',
  book: 'M1 3h6v1h2V3h6v10H9v1H7v-1H1zM3 5v6h4V5zM9 5v6h4V5z',
  mail: 'M1 3h14v10H1zM3 5v6h10V5h-2v2H9v2H7V7H5V5z',
  home: 'M7 1h2v2h2v2h2v2h2v2h-2v6H3V9H1V7h2V5h2V3h2zM5 9v4h2V9h2v4h2V7H9V5H7v2H5z',
  pin: 'M5 1h6v2h2v6h-2v2H9v3H7v-3H5V9H3V3h2zM5 3v4h6V3zM7 4h2v2H7z',
  studio: 'M2 2h2v2h2v2h2v2h2v2h2v2h2v2H2zM4 8h2v2h2v2H4z',
  section: 'M5 2h2v3h2V2h2v3h3v2h-3v2h3v2h-3v3H9v-3H7v3H5v-3H2V9h3V7H2V5h3zM7 7v2h2V7z',
};
// Line versions in the Field Book hand (Icon.astro's 20px grid). The village shows the pixel set,
// every other page the line set; CSS picks one, so both ship and nothing re-renders.
const lines: Record<keyof typeof icons, string> = {
  world: 'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM3 10h14M10 3c2.2 2 3 4.4 3 7s-.8 5-3 7c-2.2-2-3-4.4-3-7s.8-5 3-7Z',
  work: 'M3 16V9l7-5 7 5v7M3 16h14M7 16v-5h6v5',
  book: 'M10 6c-1.8-1.3-4-1.8-6.5-1.5v10.5c2.5-.3 4.7.2 6.5 1.5 1.8-1.3 4-1.8 6.5-1.5V4.5C14 4.2 11.8 4.7 10 6Zm0 0v10',
  mail: 'M3 5h14v10H3zM3 5.5l7 5.5 7-5.5',
  home: 'M3.5 9 10 3.5 16.5 9M5 8v8.5h10V8M8.5 16.5v-4h3v4',
  pin: 'M10 17.5s-5.5-5-5.5-9a5.5 5.5 0 0 1 11 0c0 4-5.5 9-5.5 9ZM10 6.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  studio: 'M4 3.5v12.5h12.5ZM7 10v3h3ZM4 7h1.5M4 10.5h1.5',
  section: 'M8 3.5 6.5 16.5M13.5 3.5 12 16.5M4 7.5h12.5M3.5 12.5H16',
};
const filters = [
  ['All', 'All'], ['Destinations', 'Pages'], ['Writing', 'Writing'],
  ['Case studies', 'Work'], ['Places in my world', 'Places'],
] as const;
const label = (group: string) => filters.find(([key]) => key === group)?.[1] ?? group;
const shortcuts = ['Abacus', 'Load paths', 'Wind', 'Carbon', 'Portal frame'];
const suggestedPaths = ['/work/', '/writing/', '/writing/making-structures/', '/village/'];
const recentsKey = 'field-book:search-recent';
const sectionsPerPage = 3;
const apple = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform);

let deepIndex: Promise<DeepIndex | null> | undefined;
/** Fetched once per page view, the first time the menu opens; a failure leaves titles-only search. */
function loadDeepIndex() {
  deepIndex ??= fetch('/search-index.json')
    .then(response => response.ok ? response.json() as Promise<DeepIndex> : null)
    .catch(() => null)
    .then(index => {
      if (!index) deepIndex = undefined;
      return index;
    });
  return deepIndex;
}

function PixelIcon({ name }: { name: keyof typeof icons }) {
  return <>
    <svg className="icon-pixel" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges"><path d={icons[name]} fill="currentColor" fillRule="evenodd" /></svg>
    <svg className="icon-line" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={lines[name]} /></svg>
  </>;
}

/** Marks words that start with a query term, the same way the ranking reads them. */
function Highlight({ text, query }: { text: string; query: string }): ReactNode {
  const terms = queryTerms(query).filter(term => term.length > 1);
  if (!terms.length) return text;
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(${terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'giu');
  return text.split(pattern).map((part, index) => index % 2 ? <mark key={index}>{part}</mark> : part);
}

type ChangeOpen = (open: boolean, trigger?: HTMLElement) => void;
type Hit = { entry: SearchEntry; score: number; sections: SearchEntry[] };
type Group = { key: string; heading: string; hits: Hit[] };

export function mountCommandMenu(host: HTMLElement, entries: SearchEntry[]) {
  return new Promise<ChangeOpen>(resolve => {
    createRoot(host).render(<CommandMenu entries={entries} ref={changeOpen => {
      if (changeOpen) resolve(changeOpen);
    }} />);
  });
}

function CommandMenu({ entries, ref }: { entries: SearchEntry[]; ref: Ref<ChangeOpen> }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [selection, setSelection] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [deep, setDeep] = useState<DeepIndex | null>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const query = search.trim();

  useEffect(() => {
    if (open && !deep) void loadDeepIndex().then(index => index && setDeep(index));
  }, [open, deep]);

  const docs = useMemo(() => entries.map(entry => {
    const full = deep?.docs[entry.href] ? { ...entry, text: deep.docs[entry.href] } : entry;
    // Body text counts for little on a whole page: a match there should surface the section instead.
    return { entry: full, prepared: prepare(full, full.parent || entry.place ? 1 : .6) };
  }), [entries, deep]);
  const sections = useMemo(() => (deep?.sections ?? []).flatMap(section => {
    const page = entries.find(entry => entry.href === section.parent);
    if (!page) return [];
    const entry: SearchEntry = { title: section.title, description: '', href: section.href, group: page.group, icon: 'section', keywords: [], text: section.text, parent: page.href };
    return [{ entry, prepared: prepare(entry, 1.2) }];
  }), [entries, deep]);
  const byHref = useMemo(() => new Map([...docs, ...sections].map(({ entry }) => [entry.href, entry])), [docs, sections]);

  const hits = useMemo<Hit[]>(() => {
    if (!query) return [];
    const found = new Map<string, { entry: SearchEntry; score: number }[]>();
    for (const { entry, prepared } of sections) {
      const value = score(prepared, query);
      if (value) found.set(entry.parent!, [...found.get(entry.parent!) ?? [], { entry, score: value }]);
    }
    return docs.flatMap(({ entry, prepared }) => {
      const children = (found.get(entry.href) ?? []).sort((a, b) => b.score - a.score).slice(0, sectionsPerPage);
      const value = Math.max(score(prepared, query), (children[0]?.score ?? 0) * .9);
      return value ? [{ entry, score: value, sections: children.map(({ entry }) => entry) }] : [];
    }).sort((a, b) => b.score - a.score);
  }, [docs, sections, query]);

  const counts = useMemo(() => {
    const tally = new Map<string, number>([['All', hits.length]]);
    for (const { entry } of hits) tally.set(entry.group, (tally.get(entry.group) ?? 0) + 1);
    return tally;
  }, [hits]);

  const groups = useMemo<Group[]>(() => {
    const plain = (entry: SearchEntry): Hit => ({ entry, score: 0, sections: [] });
    if (!query) {
      if (filter !== 'All') return [{ key: filter, heading: label(filter), hits: entries.filter(entry => entry.group === filter).map(plain) }];
      const recents = recent.flatMap(href => byHref.get(href) ?? []).filter(entry => !entry.parent);
      const suggested = suggestedPaths.filter(href => !recent.includes(href)).flatMap(href => byHref.get(href) ?? []);
      return [
        { key: 'recent', heading: 'Recently opened', hits: recents.map(plain) },
        { key: 'suggested', heading: recents.length ? 'Suggested' : 'Start here', hits: suggested.map(plain) },
      ].filter(group => group.hits.length);
    }
    const visible = filter === 'All' ? hits : hits.filter(({ entry }) => entry.group === filter);
    if (filter !== 'All') return visible.length ? [{ key: filter, heading: label(filter), hits: visible }] : [];
    // Groups follow their best hit, so the strongest match is always at the top of the list.
    const order = [...new Set(visible.map(({ entry }) => entry.group))];
    return order.map(group => ({ key: group, heading: label(group), hits: visible.filter(({ entry }) => entry.group === group) }));
  }, [query, filter, hits, entries, recent, byHref]);

  const order = useMemo(() => groups.flatMap(group => group.hits.flatMap(hit => [hit.entry.href, ...hit.sections.map(section => section.href)])), [groups]);
  const total = groups.reduce((sum, group) => sum + group.hits.length, 0);
  useEffect(() => {
    setSelection(current => order.includes(current) ? current : order[0] ?? '');
  }, [order]);
  const selected = byHref.get(selection);

  function changeOpen(next: boolean, trigger?: HTMLElement) {
    if (next) {
      returnFocus.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      setSearch('');
      setFilter('All');
      setSelection('');
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(recentsKey) ?? '[]');
        setRecent(Array.isArray(saved) ? saved.filter(href => typeof href === 'string').slice(0, 4) : []);
      } catch {
        setRecent([]);
      }
    }
    document.documentElement.toggleAttribute('data-search-open', next);
    if (next) window.dispatchEvent(new Event('search:open'));
    setOpen(next);
  }

  useImperativeHandle(ref, () => changeOpen, []);

  function go(entry: SearchEntry, newTab = false) {
    const page = entry.parent ?? entry.href;
    try {
      localStorage.setItem(recentsKey, JSON.stringify([page, ...recent.filter(href => href !== page)].slice(0, 4)));
    } catch { /* Searching also works when storage is unavailable. */ }
    if (newTab) {
      window.open(entry.href, '_blank', 'noopener');
      return;
    }
    changeOpen(false);
    if (entry.place && document.querySelector('#village-overlay[data-ready]')) {
      window.dispatchEvent(new CustomEvent('village:visit', { detail: entry.place }));
      return;
    }
    const url = new URL(entry.href, window.location.href);
    if (url.hash && url.pathname === window.location.pathname && url.search === window.location.search) {
      // Same page: wait for the dialog to release the scroll lock, then jump to the section.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const id = decodeURIComponent(url.hash.slice(1));
        const handled = !window.dispatchEvent(new CustomEvent('fieldbook:navigate', { detail: id, cancelable: true }));
        if (handled) return;
        if (location.hash !== url.hash) history.pushState(null, '', url.hash);
        document.getElementById(id)?.scrollIntoView({ block: 'start' });
      }));
      return;
    }
    window.location.assign(entry.href);
  }

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    const resize = () => {
      panel.current?.style.setProperty('--search-height', `${viewport.height}px`);
      panel.current?.style.setProperty('--search-top', `${viewport.offsetTop}px`);
    };
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, [open]);

  const updateSearch = (value: string) => {
    setSearch(value);
    setSelection('');
  };
  const choose = (key: string) => {
    setFilter(key);
    setSelection('');
    input.current?.focus();
  };
  const reset = () => {
    updateSearch('');
    setFilter('All');
    input.current?.focus();
  };
  const mod = apple ? '⌘' : 'Ctrl';
  // Announced to screen readers; the group headings already show the counts on screen.
  const status = !query ? (filter === 'All' ? '' : `${total} in ${label(filter)}`) : `${total} ${total === 1 ? 'result' : 'results'}`;
  const closeIcon = <svg className="command-close-icon" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9" /></svg>;

  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Portal>
      <Dialog.Overlay className="command-overlay search-overlay" />
      <Dialog.Content className="command-dialog search-panel" data-lenis-prevent="" ref={panel}
        onEscapeKeyDown={event => {
          // The first Escape clears the query; the second closes.
          if (search) {
            event.preventDefault();
            reset();
          }
        }}
        onOpenAutoFocus={event => {
          event.preventDefault();
          if (matchMedia('(pointer: coarse)').matches) panel.current?.focus({ preventScroll: true });
          else input.current?.focus();
        }} onCloseAutoFocus={event => {
          event.preventDefault();
          const target = returnFocus.current;
          if (target?.isConnected && target.getClientRects().length && !target.closest('[inert]')) target.focus({ preventScroll: true });
          else {
            const fallback = [...document.querySelectorAll<HTMLElement>('[data-fb-index-open], [data-writing-contents-open], #village-overlay[data-ready]')]
              .find(element => element.getClientRects().length);
            fallback?.focus({ preventScroll: true });
          }
        }}>
        <Dialog.Title className="sr-only">Search the site</Dialog.Title>
        <Dialog.Description className="sr-only">Search pages, notes, case studies, places and the sections inside them. Use the arrow keys to choose a result, Enter to open it and {mod}+Enter to open it in a new tab.</Dialog.Description>
        <Command label="Search the site" shouldFilter={false} loop value={selection} onValueChange={setSelection}
          onKeyDown={event => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && selected) {
              event.preventDefault();
              go(selected, true);
            } else if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) {
              event.preventDefault();
              event.target.click();
            }
          }}>
          <div className="search-head">
            <span className="search-folio" aria-hidden="true">Field Book / Index</span>
            <div className="command-input-row">
              <svg className="icon-pixel" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges"><path d="M3 1h6v2h2v6H9v2H3V9H1V3h2zm0 2v6h6V3zm8 8h2v2h2v2h-2v-2h-2z" fill="currentColor" /></svg>
              <svg className="icon-line" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M8.75 3.5a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5ZM12.6 12.6 16.5 16.5" /></svg>
              <Command.Input ref={input} value={search} onValueChange={updateSearch} placeholder="Search notes, projects, places…" inputMode="search" enterKeyHint="go" spellCheck={false} maxLength={120} />
              {search && <button className="search-clear" type="button" aria-label="Clear query" onClick={() => { updateSearch(''); input.current?.focus(); }}>{closeIcon}</button>}
              <Dialog.Close className="command-close" aria-label="Close search"><kbd>Esc</kbd>{closeIcon}</Dialog.Close>
            </div>
            <div className="search-filters" role="group" aria-label="Limit search to">
              {filters.map(([key, name]) => {
                const count = query ? counts.get(key) ?? 0 : undefined;
                return <button type="button" key={key} aria-pressed={filter === key} disabled={count === 0 && filter !== key} onClick={() => choose(key)}>
                  {name}{count !== undefined && <span className="search-count">{count}</span>}
                </button>;
              })}
            </div>
          </div>
          <div className="search-body">
            <div className="search-results">
              <div className="sr-only" role="status">{status}</div>
              {query && !deep && <div className="search-results-heading">Reading the full text…</div>}
              {!query && filter === 'All' && <div className="search-topics"><span>Try</span>{shortcuts.map(topic => <button type="button" key={topic} onClick={() => { updateSearch(topic); input.current?.focus(); }}>{topic}</button>)}</div>}
              <Command.List label="Search results">
                {total === 0 ? <div className="search-empty">
                  <PixelIcon name="pin" /><strong>Nothing found</strong>
                  <span>{query ? <>No page mentions “{query}”{filter !== 'All' && ` in ${label(filter)}`}.</> : 'Nothing in this category yet.'}</span>
                  <span className="search-empty-try">Try a broader word, or one of these:</span>
                  <div className="search-empty-actions">
                    {filter !== 'All' && <button type="button" onClick={() => choose('All')}>Search everything</button>}
                    {shortcuts.slice(0, 3).map(topic => <button type="button" key={topic} onClick={() => { setFilter('All'); updateSearch(topic); input.current?.focus(); }}>{topic}</button>)}
                  </div>
                </div> : groups.map(group => <Command.Group key={group.key} heading={<>{group.heading}{query && <span>{group.hits.length}</span>}</>}>
                  {group.hits.map(({ entry, sections }) => <Fragment key={entry.href}>
                    <Command.Item value={entry.href} onSelect={() => go(entry)}>
                      <span className="command-icon"><PixelIcon name={entry.icon} /></span>
                      <span className="command-copy">
                        <span className="search-result-type">{label(entry.group)}{entry.badge && ` / ${entry.badge}`}{entry.meta && <span className="search-result-meta"> · {entry.meta}</span>}</span>
                        <span className="command-item-title"><Highlight text={entry.title} query={query} /></span>
                        <span className="command-item-description"><Highlight text={
                          query && !sections.length && entry.text && !mentions(`${entry.title} ${entry.description}`, query) ? snippet(entry.text, query, 150) : entry.description
                        } query={query} /></span>
                      </span>
                      <span className="command-go" aria-hidden="true">↵</span>
                    </Command.Item>
                    {sections.map(section => <Command.Item key={section.href} value={section.href} className="search-section" onSelect={() => go(section)}>
                      <span className="search-section-mark" aria-hidden="true"><PixelIcon name="section" /></span>
                      <span className="command-copy">
                        <span className="command-item-title"><Highlight text={section.title} query={query} /></span>
                        <span className="command-item-description"><Highlight text={snippet(section.text ?? '', query, 140)} query={query} /></span>
                      </span>
                      <span className="command-go" aria-hidden="true">↵</span>
                    </Command.Item>)}
                  </Fragment>)}
                </Command.Group>)}
              </Command.List>
            </div>
            <Preview entry={selected} page={selected?.parent ? byHref.get(selected.parent) : undefined} query={query}
              matched={new Set(hits.find(hit => hit.entry.href === (selected?.parent ?? selected?.href))?.sections.map(section => section.href))}
              onOpen={go} mod={mod} />
          </div>
        </Command>
        <div className="command-footer">
          <span><kbd>↑</kbd><kbd>↓</kbd> Select</span>
          <span><kbd>↵</kbd> Open</span>
          <span><kbd>{mod}</kbd><kbd>↵</kbd> New tab</span>
          <span><kbd>Esc</kbd> {search ? 'Clear' : 'Close'}</span>
          <span className="command-footer-note">{deep ? `${entries.length} entries · ${deep.sections.length} sections indexed` : 'Titles indexed · full text loading'}</span>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

function Preview({ entry, page, query, matched, onOpen, mod }: {
  entry?: SearchEntry; page?: SearchEntry; query: string; matched: Set<string>;
  onOpen: (entry: SearchEntry, newTab?: boolean) => void; mod: string;
}) {
  if (!entry) return <aside className="search-preview" aria-label="Preview" />;
  const owner = page ?? entry;
  const body = entry.text && (entry.parent || entry.place || (query && !mentions(`${entry.title} ${entry.description}`, query)));
  const outline = page ? [] : entry.outline ?? [];
  return <aside className="search-preview" aria-label="Preview">
    <div className="search-preview-scroll">
      <span className="search-result-type">{label(owner.group)}{entry.parent ? ' / Section' : entry.badge && ` / ${entry.badge}`}</span>
      {page && <button type="button" className="search-preview-parent" onClick={() => onOpen(page)}>In {page.title}</button>}
      <h3><Highlight text={entry.title} query={query} /></h3>
      {(entry.meta ?? page?.meta) && <p className="search-preview-meta">{entry.meta ?? page?.meta}</p>}
      {entry.description && <p className="search-preview-description"><Highlight text={entry.description} query={query} /></p>}
      {body && <blockquote className="search-preview-excerpt"><Highlight text={snippet(entry.text!, query, entry.parent ? 420 : 300)} query={query} /></blockquote>}
      {outline.length > 0 && <nav className="search-preview-outline" aria-label={`Inside ${entry.title}`}>
        <span className="search-result-type">Inside</span>
        <ol>{outline.map(heading => {
          const href = `${entry.href}#${heading.slug}`;
          return <li key={heading.slug} data-matched={matched.has(href) || undefined}>
            <a href={href} tabIndex={-1} onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              onOpen({ ...entry, href, parent: entry.href, title: heading.text });
            }}><Highlight text={heading.text} query={query} /></a>
          </li>;
        })}</ol>
      </nav>}
    </div>
    <div className="search-preview-actions">
      <button type="button" tabIndex={-1} onClick={() => onOpen(entry)}>Open <kbd>↵</kbd></button>
      <button type="button" tabIndex={-1} onClick={() => onOpen(entry, true)}>New tab <kbd>{mod}</kbd><kbd>↵</kbd></button>
    </div>
  </aside>;
}
