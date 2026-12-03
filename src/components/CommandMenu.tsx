import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { createRoot } from 'react-dom/client';
import { Command } from 'cmdk';
import * as Dialog from '@radix-ui/react-dialog';
import { commandRank } from '../lib/command-search';

export type SearchEntry = {
  title: string;
  description: string;
  href: string;
  group: string;
  icon: keyof typeof icons;
  keywords: string[];
  badge?: string;
  place?: string;
};

// Filled shapes on a 16px grid keep the menu in the world's pixel language.
const icons = {
  world: 'M2 2h12v12H2zM4 4v8h8V4zM7 4h2v8H7zM4 7h8v2H4z',
  work: 'M5 2h6v3h3v9H2V5h3zM7 4v1h2V4zM4 7v5h8V7zM4 8h8v2H4z',
  book: 'M1 3h6v1h2V3h6v10H9v1H7v-1H1zM3 5v6h4V5zM9 5v6h4V5z',
  mail: 'M1 3h14v10H1zM3 5v6h10V5h-2v2H9v2H7V7H5V5z',
  home: 'M7 1h2v2h2v2h2v2h2v2h-2v6H3V9H1V7h2V5h2V3h2zM5 9v4h2V9h2v4h2V7H9V5H7v2H5z',
  pin: 'M5 1h6v2h2v6h-2v2H9v3H7v-3H5V9H3V3h2zM5 3v4h6V3zM7 4h2v2H7z',
  studio: 'M2 2h2v2h2v2h2v2h2v2h2v2h2v2H2zM4 8h2v2h2v2H4z',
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
};
const filters = [
  ['All', 'All'], ['Destinations', 'Pages'], ['Writing', 'Writing'],
  ['Case studies', 'Work'], ['Places in my world', 'Places'],
] as const;
const shortcuts = ['Abacus', 'Load paths', 'Wind', 'Carbon'];
const suggestedPaths = ['/work/', '/writing/', '/writing/making-structures/', '/village/'];
const recentsKey = 'field-book:search-recent';
function PixelIcon({ name }: { name: keyof typeof icons }) {
  return <>
    <svg className="icon-pixel" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges"><path d={icons[name]} fill="currentColor" fillRule="evenodd" /></svg>
    <svg className="icon-line" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={lines[name]} /></svg>
  </>;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const terms = query.split(/\s+/).filter(term => term.length > 1);
  if (!terms.length) return text;
  const pattern = terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return text.split(new RegExp(`(${pattern})`, 'gi')).map((part, index) =>
    index % 2 ? <mark key={index}>{part}</mark> : part);
}

type ChangeOpen = (open: boolean, trigger?: HTMLElement) => void;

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
  const returnFocus = useRef<HTMLElement | null>(null);
  const query = search.trim();
  const browsing = query === '' && filter === 'All';
  const results = useMemo(() => {
    if (browsing) {
      const paths = [...new Set([...recent, ...suggestedPaths])].slice(0, 6);
      return paths.flatMap(href => entries.find(entry => entry.href === href) ?? []);
    }
    return entries.filter(entry => filter === 'All' || entry.group === filter)
      .map(entry => ({ entry, rank: commandRank(entry.title, query, [entry.description, ...entry.keywords]) }))
      .filter(({ rank }) => rank > 0)
      .sort((a, b) => b.rank - a.rank)
      .map(({ entry }) => entry);
  }, [entries, browsing, recent, filter, query]);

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

  function select(entry: SearchEntry) {
    try {
      localStorage.setItem(recentsKey, JSON.stringify([entry.href, ...recent.filter(href => href !== entry.href)].slice(0, 4)));
    } catch { /* Searching also works when storage is unavailable. */ }
    changeOpen(false);
    if (entry.place && document.querySelector('#village-overlay[data-ready]')) {
      window.dispatchEvent(new CustomEvent('village:visit', { detail: entry.place }));
    } else {
      window.location.assign(entry.href);
    }
  }

  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setSelection(current => results.some(entry => entry.href === current) ? current : results[0]?.href ?? '');
  }, [results]);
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
  const reset = () => {
    updateSearch('');
    setFilter('All');
    input.current?.focus();
  };
  const closeIcon = <svg className="command-close-icon" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9" /></svg>;
  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Portal>
      <Dialog.Overlay className="command-overlay" />
      <Dialog.Content className="command-dialog search-panel" data-lenis-prevent="" ref={panel} onOpenAutoFocus={event => {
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
        <div className="command-bar">
          <span className="search-folio" aria-hidden="true">Field Book / Index</span>
          <Dialog.Title>Search the site</Dialog.Title>
          <Dialog.Close className="command-close" aria-label="Close search">{closeIcon}<kbd>Esc</kbd></Dialog.Close>
        </div>
        <Dialog.Description className="sr-only">Search pages, projects, writing and places. Use the arrow keys to choose a result and Enter to open it.</Dialog.Description>
        <Command label="Search the site" shouldFilter={false} value={selection} onValueChange={setSelection}
          onKeyDown={event => {
            if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) {
              event.preventDefault();
              event.target.click();
            }
          }}>
          <div className="command-input-row">
            <svg className="icon-pixel" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges"><path d="M3 1h6v2h2v6H9v2H3V9H1V3h2zm0 2v6h6V3zm8 8h2v2h2v2h-2v-2h-2z" fill="currentColor" /></svg>
            <svg className="icon-line" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M8.75 3.5a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5ZM12.6 12.6 16.5 16.5" /></svg>
            <Command.Input ref={input} value={search} onValueChange={updateSearch} placeholder="Search topics, pages or places…" inputMode="search" enterKeyHint="go" spellCheck={false} maxLength={120} />
            {search && <button className="search-clear" type="button" aria-label="Clear query" onClick={() => { updateSearch(''); input.current?.focus(); }}>{closeIcon}</button>}
          </div>
          <div className="search-filters" role="group" aria-label="Limit search to">
            {filters.map(([key, label]) => <button type="button" key={key} aria-pressed={filter === key} onClick={() => { setFilter(key); setSelection(''); }}>{label}</button>)}
          </div>
          {browsing && <div className="search-topics"><span>Try a topic</span>{shortcuts.map(topic => <button type="button" key={topic} onClick={() => { updateSearch(topic); input.current?.focus(); }}>{topic}</button>)}</div>}
          <div className="search-results-heading" role="status">
            {browsing ? (recent.length ? 'Recent & suggested' : 'Start here') : `${results.length} ${results.length === 1 ? 'result' : 'results'}`}
          </div>
          <Command.List label="Search results">
            {results.length === 0 ? <div className="search-empty">
              <PixelIcon name="pin" /><strong>No results</strong>
              <span>{query ? <>Nothing matches “{query}”{filter !== 'All' && ' in this category'}.</> : 'Nothing in this category yet.'}</span>
              {filter !== 'All' && <button type="button" onClick={() => { setFilter('All'); setSelection(''); input.current?.focus(); }}>Search all categories</button>}
              <button type="button" onClick={reset}>Reset search</button>
            </div> : results.map(entry => <Command.Item key={entry.href} value={entry.href} onSelect={() => select(entry)}>
                <span className="command-icon"><PixelIcon name={entry.icon} /></span>
                <span className="command-copy">
                  <span className="search-result-type">{filters.find(([key]) => key === entry.group)?.[1]}{entry.badge && ` / ${entry.badge}`}</span>
                  <span className="command-item-title"><Highlight text={entry.title} query={query} /></span>
                  <span className="command-item-description"><Highlight text={entry.description} query={query} /></span>
                </span>
                <span className="command-go" aria-hidden="true">↗</span>
              </Command.Item>)}
          </Command.List>
        </Command>
        <div className="command-footer"><span><kbd>↑</kbd><kbd>↓</kbd> Select</span><span><kbd>↵</kbd> Open</span><span className="command-footer-note">Search across the Field Book</span></div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
