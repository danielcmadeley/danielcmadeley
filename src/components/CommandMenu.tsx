import { useEffect, useRef, useState } from 'react';
import { Command } from 'cmdk';
import * as Dialog from '@radix-ui/react-dialog';
import { commandRank } from '../lib/command-search';
import { isSearchShortcut, searchShortcut } from '../lib/search-shortcut';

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
function PixelIcon({ name }: { name: keyof typeof icons }) {
  return <>
    <svg className="icon-pixel" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges"><path d={icons[name]} fill="currentColor" fillRule="evenodd" /></svg>
    <svg className="icon-line" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={lines[name]} /></svg>
  </>;
}

export default function CommandMenu({ entries }: { entries: SearchEntry[] }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const returnFocus = useRef<HTMLElement | null>(null);
  const groups = [...new Set(entries.map(entry => entry.group))];

  function changeOpen(next: boolean, trigger?: HTMLElement) {
    if (next) {
      returnFocus.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
      setSearch('');
    }
    document.documentElement.toggleAttribute('data-search-open', next);
    if (next) window.dispatchEvent(new Event('search:open'));
    setOpen(next);
  }

  useEffect(() => {
    const shortcut = searchShortcut(navigator.platform);
    document.querySelectorAll<HTMLButtonElement>('button[data-search-open]').forEach(button => {
      button.setAttribute('aria-keyshortcuts', shortcut.aria);
      button.setAttribute('aria-label', `Search the site (${shortcut.spoken})`);
      button.title = `Search (${shortcut.spoken})`;
      const hint = button.querySelector('[data-search-shortcut]');
      if (hint) hint.textContent = shortcut.label;
    });
    const keydown = (event: KeyboardEvent) => {
      if (!isSearchShortcut(event, navigator.platform)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      changeOpen(!document.documentElement.hasAttribute('data-search-open'));
    };
    const click = (event: MouseEvent) => {
      const trigger = event.target instanceof Element && event.target.closest<HTMLButtonElement>('button[data-search-open]');
      if (trigger) changeOpen(true, trigger);
    };
    document.addEventListener('keydown', keydown, true);
    document.addEventListener('click', click);
    return () => {
      document.removeEventListener('keydown', keydown, true);
      document.removeEventListener('click', click);
      document.documentElement.removeAttribute('data-search-open');
    };
  }, []);

  function select(entry: SearchEntry) {
    changeOpen(false);
    if (entry.place && document.querySelector('#village-overlay[data-ready]')) {
      window.dispatchEvent(new CustomEvent('village:visit', { detail: entry.place }));
    } else {
      window.location.assign(entry.href);
    }
  }

  const input = useRef<HTMLInputElement>(null);
  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Portal>
      <Dialog.Overlay className="command-overlay" />
      <Dialog.Content className="command-dialog" onOpenAutoFocus={event => {
        event.preventDefault();
        input.current?.focus();
      }} onCloseAutoFocus={event => {
        event.preventDefault();
        const target = returnFocus.current;
        if (target?.isConnected && !target.closest('[inert]')) target.focus({ preventScroll: true });
        else document.querySelector<HTMLElement>('#village-overlay[data-ready]')?.focus({ preventScroll: true });
      }}>
        <div className="command-bar">
          <span className="command-mark" aria-hidden="true">DM</span>
          <Dialog.Title>Find your way</Dialog.Title>
          <Dialog.Close className="command-close" aria-label="Close search"><svg className="command-close-icon" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9" /></svg><kbd>Esc</kbd></Dialog.Close>
        </div>
        <Dialog.Description className="sr-only">Search pages, projects, writing and places. Use the arrow keys to choose a result and Enter to open it.</Dialog.Description>
        <Command label="Search the world and site" filter={commandRank} loop>
          <div className="command-input-row">
            <svg className="icon-pixel" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges"><path d="M3 1h6v2h2v6H9v2H3V9H1V3h2zm0 2v6h6V3zm8 8h2v2h2v2h-2v-2h-2z" fill="currentColor" /></svg>
            <svg className="icon-line" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M8.75 3.5a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5ZM12.6 12.6 16.5 16.5" /></svg>
            <Command.Input ref={input} value={search} onValueChange={setSearch} placeholder="Search work, writing or places…" />
          </div>
          <Command.List>
            <Command.Empty><PixelIcon name="pin" /><strong>No paths found</strong><span>Try a place, project or topic.</span></Command.Empty>
            {groups.map(group => <Command.Group key={group} heading={group}>
              {entries.filter(entry => entry.group === group).map(entry => <Command.Item key={entry.href} value={entry.title} keywords={[entry.description, ...entry.keywords]} onSelect={() => select(entry)}>
                <span className="command-icon"><PixelIcon name={entry.icon} /></span>
                <span className="command-copy"><span className="command-item-title">{entry.title}</span><span className="command-item-description">{entry.description}</span></span>
                {entry.badge && <span className="command-badge">{entry.badge}</span>}
                <span className="command-go" aria-hidden="true">↵</span>
              </Command.Item>)}
            </Command.Group>)}
          </Command.List>
        </Command>
        <div className="command-footer"><span><kbd>↑</kbd><kbd>↓</kbd> to explore</span><span><kbd>↵</kbd> to travel</span><span className="command-footer-note">A world of places</span></div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
