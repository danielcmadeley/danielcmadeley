import { forwardLegacyLink } from './legacy-links';
import { setupIndex } from './field-index';
import { setupHistoryExercises } from './history-exercises';

export interface HistoryMotion {
  position(target: HTMLElement): number;
  scroll(position: number, instant: boolean): void;
  stopWatch(): void;
  dispose(): void;
}

export function setupHistory() {
  if (forwardLegacyLink()) return;
  setupHistoryExercises();
  const scenes = [...document.querySelectorAll<HTMLElement>('[data-history-scene]')];
  const mast = document.querySelector<HTMLElement>('[data-history-mast]')!;
  const crumb = mast.querySelector<HTMLElement>('[data-history-crumb]')!;
  const search = mast.querySelector<HTMLButtonElement>('[data-search-open]')!;
  search.hidden = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let motion: HistoryMotion | undefined;
  let frame = 0;
  let active = scenes[0];
  const update = () => {
    frame = 0;
    const probe = document.body.classList.contains('history-film')
      ? (innerHeight + mast.offsetHeight) / 2
      : mast.offsetHeight + Math.min(innerHeight * .23, 180);
    active = scenes.findLast(scene => scene.getBoundingClientRect().top <= probe) ?? scenes[0];
    if (mast.dataset.scene !== active.id || !mast.dataset.scene) {
      mast.dataset.scene = active.id;
      crumb.querySelector('b')!.textContent = active.dataset.era ?? '';
      crumb.querySelector('span')!.textContent = active.dataset.label ?? '';
      mast.style.setProperty('--history-hud', getComputedStyle(active).getPropertyValue('--history-wall').trim() || '#f5efde');
    }
  };
  function scrollTarget(target: HTMLElement, instant = false) {
    if (motion) motion.scroll(motion.position(target), instant);
    else target.scrollIntoView({ block: 'start', behavior: instant || reduced.matches ? 'instant' : 'smooth' });
  }
  function navigate(target: HTMLElement, showIntro = false) {
    motion?.stopWatch();
    const url = `#${target.id}`;
    if (location.hash !== url) history.pushState(null, '', url);
    if (showIntro && motion) motion.scroll(scrollY + target.getBoundingClientRect().top - mast.offsetHeight, false);
    else scrollTarget(target);
    const heading = target.matches('#main, .history-bench') ? target : target.querySelector<HTMLElement>('h1, h2, summary') ?? target;
    heading.focus({ preventScroll: true });
  }
  function getHashTarget() {
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); }
    catch { return null; }
  }
  function restoreHash(nearbyOnly = false) {
    const target = getHashTarget();
    if (!target) return;
    // The worksheet itself may still be below the stage while motion loads.
    // Use its chapter to avoid pulling a reader back after they scroll away.
    const scene = target.closest('.history-scene') ?? target;
    if (!nearbyOnly || Math.abs(scene.getBoundingClientRect().top) < innerHeight) scrollTarget(target, true);
  }
  setupIndex({ getCurrent: () => active.id, navigate, onOpen: () => motion?.stopWatch() });
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || link.closest('dialog')) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    navigate(target, link.hasAttribute('data-story-start'));
  });
  window.addEventListener('fieldbook:navigate', (event) => {
    const target = document.getElementById((event as CustomEvent<string>).detail);
    if (target) { event.preventDefault(); navigate(target); }
  });
  window.addEventListener('popstate', () => requestAnimationFrame(() => restoreHash()));
  window.addEventListener('hashchange', () => {
    if (!forwardLegacyLink()) restoreHash();
  });
  const scheduleUpdate = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  update();
  let motionRequest = 0;
  async function syncMotion() {
    const request = ++motionRequest;
    motion?.dispose();
    motion = undefined;
    if (reduced.matches) return;
    try {
      const { setupHistoryMotion } = await import('./history-motion');
      if (request !== motionRequest || reduced.matches) return;
      motion = setupHistoryMotion(scenes, mast);
      update();
      restoreHash(true);
    } catch (error) {
      document.body.classList.remove('history-film');
      console.error('Could not initialise Field Book motion', error);
    }
  }
  reduced.addEventListener('change', () => { void syncMotion(); });
  void document.fonts.ready.then(() => restoreHash(true));
  void syncMotion();
}
