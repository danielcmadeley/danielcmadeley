import { clamp } from '../lib/house';

export type View = { y: number; position: number; nearest: number; end: number; offsets: number[] };
type Options = {
  /** Called on scroll and layout frames. Return true to be called again on the next frame. */
  frame?: (view: View, now: number) => boolean | void;
  /** A new stop became the nearest one. */
  arrive?: (index: number, stop: HTMLElement) => void;
  /** Runs when Watch lands on a stop, and says how long to stay there. */
  dwell?: (index: number, stop: HTMLElement) => number;
  theme?: (view: View) => string;
  /** Extra elements whose size moves the stops. */
  observe?: Element[];
};

/** Navigation, Watch, Index and dialogs for the homepage and the local previews. Each supplies its own motion. */
export function setupShell(root: HTMLElement, options: Options) {
  const nav = document.querySelector<HTMLElement>('.trial-nav')!;
  const stops = [...root.querySelectorAll<HTMLElement>('[data-stop]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const watch = nav.querySelector<HTMLButtonElement>('[data-watch]')!;
  const dialog = root.querySelector<HTMLDialogElement>('dialog.trial-modal')!;
  const extras = root.querySelector<HTMLElement>('.extras')!;
  let offsets: number[] = [], active = -1, frame = 0, timer = 0;
  nav.querySelector<HTMLButtonElement>('[data-search-open]')!.hidden = false;

  // Measure only at layout changes. Section anchors remain ordinary browser destinations.
  function measure() {
    offsets = stops.map(stop => scrollY + stop.getBoundingClientRect().top - parseFloat(getComputedStyle(stop).scrollMarginTop));
    update(performance.now());
  }
  function update(now: number) {
    frame = 0;
    const y = scrollY, end = stops.length - 1;
    const i = Math.max(0, offsets.findLastIndex(top => y >= top - 1));
    const position = i + (i === end ? 0 : clamp((y - offsets[i]) / (offsets[i + 1] - offsets[i])));
    const nearest = Math.round(position);
    const view = { y, position, nearest, end, offsets };
    if (nearest !== active) {
      if (active >= 0) stops[active].classList.remove('arrive');
      active = nearest;
      stops[active].classList.add('arrive');
      nav.querySelectorAll<HTMLAnchorElement>('.variants a').forEach(link => {
        link.hash = stops[active].dataset.equivalent ?? stops[active].id;
      });
      options.arrive?.(active, stops[active]);
    }
    const under = y + 44 >= offsets[end] + stops[end].offsetHeight;
    nav.dataset.theme = under ? 'solid' : options.theme?.(view) ?? 'light';
    if (options.frame?.(view, now)) queue();
  }
  function queue() { if (!frame) frame = requestAnimationFrame(update); }

  function pause() {
    clearTimeout(timer);
    timer = 0;
    watch.textContent = 'Watch';
    watch.setAttribute('aria-pressed', 'false');
  }
  function play() {
    watch.textContent = 'Pause';
    watch.setAttribute('aria-pressed', 'true');
    const next = active === stops.length - 1 ? 0 : active + 1;
    window.scrollTo({ top: offsets[next], behavior: 'smooth' });
    // Let the page settle before the scene performs.
    const stay = options.dwell?.(next, stops[next]) ?? (next === 0 ? 5400 : 11200);
    if (next === stops.length - 1) pause();
    else timer = window.setTimeout(play, stay);
  }
  watch.onclick = () => timer ? pause() : play();
  const playback = () => { pause(); watch.hidden = motion.matches; queue(); };
  playback();
  motion.addEventListener('change', playback);
  for (const event of ['wheel', 'pointerdown', 'keydown', 'touchstart']) {
    window.addEventListener(event, e => {
      // Clicks, Enter and Space on the button toggle it themselves. Any other key hands control back.
      const own = watch.contains(e.target as Node) && (!(e instanceof KeyboardEvent) || ['Enter', ' ', 'Tab', 'Shift'].includes(e.key));
      if (timer && !own) pause();
    }, { passive: true });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', measure);
  const observer = new ResizeObserver(measure);
  [...stops, ...(options.observe ?? [])].forEach(element => observer.observe(element));

  if (typeof dialog.showModal === 'function') {
    extras.hidden = true;
    document.querySelectorAll<HTMLAnchorElement>('a[data-open]').forEach(link => {
      const content = document.getElementById(link.hash.slice(1))!;
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', e => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        pause();
        dialog.append(content);
        content.querySelector('h2')!.id = 'panel-heading';
        dialog.showModal();
        dialog.scrollTop = 0;
      });
    });
    dialog.addEventListener('click', e => {
      if ((e.target as Element).closest('a')) dialog.close();
      if (e.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
      }
    });
    dialog.addEventListener('close', () => {
      const content = dialog.querySelector<HTMLElement>(':scope > article,:scope > nav');
      if (content) {
        content.querySelector('h2')!.removeAttribute('id');
        extras.append(content);
      }
    });
  }
  measure();
  return { stops, motion, queue, pause };
}
