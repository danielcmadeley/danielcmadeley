import { setupIndex } from './field-index';
import { setupActToys } from './fb/act';

// Field Book homepage entry. Every link and all copy work without this file.
// With reduced motion the page stays static and GSAP/Lenis are never downloaded;
// otherwise the scroll film (./fb/film.ts) is loaded as a separate same-origin chunk.

export function setupFieldBook() {
  // Old village bookmarks (/?place=… or /?time=…) now belong to /village/.
  const legacy = new URLSearchParams(location.search);
  if (legacy.has('place') || legacy.has('time')) {
    const forward = new URLSearchParams();
    for (const key of ['place', 'time']) { const v = legacy.get(key); if (v) forward.set(key, v); }
    location.replace(`/village/?${forward.toString().replace(/%3A/gi, ':')}`); // the village reads time=HH:MM literally
    return;
  }

  // The act's toys are controls, not motion: they work on every tier.
  setupActToys();

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Re-enter through the static or animated path if the visitor changes their preference.
  reduce.addEventListener('change', () => location.reload(), { once: true });
  if (reduce.matches) {
    setupIndex({ getCurrent: currentChapter });
    return;
  }
  import('./fb/film')
    .then(({ startFilm }) => startFilm())
    .catch(() => setupIndex({ getCurrent: currentChapter })); // the static page still works
}

/** Stuck-scroll units for the manifesto dive. film.ts builds the timeline from these, and the HUD reads them. */
export const DIVE = { start: 234, end: 330, stuck: 330 };

let diveCache: { key: string; scale: number; coverMast: number; origin: string } | null = null;

/**
 * Scale and origin for the dive. offset* misses the baseline shift, and a live GSAP scale moves the measured
 * centre, so this clears the giant's transform for one read and restores it. Cached until the viewport or the
 * O's size changes.
 */
export function diveCover() {
  const o = document.querySelector<HTMLElement>('[data-fb-o]');
  const giant = document.querySelector<HTMLElement>('[data-fb-giant]');
  const ink = o?.querySelector<HTMLElement>('i');
  const stick = giant?.closest<HTMLElement>('.fb-stick');
  if (!o || !giant || !ink || !stick) return null;
  const key = `${innerWidth}x${innerHeight}x${o.offsetWidth}x${stick.clientHeight}`;
  if (diveCache?.key === key) return diveCache;
  // The rise parks the letters at yPercent 105 until you scroll. The dive starts from their resting pose.
  const letters = [...giant.querySelectorAll<HTMLElement>('.fb-gl')];
  const saved = letters.map((el) => el.style.transform);
  const prev = giant.style.transform;
  letters.forEach((el) => { el.style.transform = 'none'; });
  giant.style.transform = 'none';
  const ir = ink.getBoundingClientRect();
  const sr = stick.getBoundingClientRect();
  const gr = giant.getBoundingClientRect();
  letters.forEach((el, i) => { el.style.transform = saved[i]; });
  giant.style.transform = prev;
  const cx = ir.left - sr.left + ir.width / 2;
  const cy = ir.top - sr.top + ir.height / 2;
  const radius = ir.width / 2;
  if (radius < 8) return null;
  const far = Math.max(
    Math.hypot(cx, cy),
    Math.hypot(innerWidth - cx, cy),
    Math.hypot(cx, innerHeight - cy),
    Math.hypot(innerWidth - cx, innerHeight - cy),
  );
  diveCache = {
    key,
    scale: (far / radius) * 1.08,
    coverMast: Math.max(1, (cy - 72) / radius),
    origin: `${cx - (gr.left - sr.left)}px ${cy - (gr.top - sr.top)}px`,
  };
  return diveCache;
}

/** power3.in progress of the dive at `p` (0–1 through the manifesto's stuck scroll). */
export function diveScaleAt(p: number) {
  const m = diveCover();
  if (!m) return 1;
  const u = Math.min(1, Math.max(0, (p * DIVE.stuck - DIVE.start) / (DIVE.end - DIVE.start)));
  return 1 + (m.scale - 1) * u * u * u;
}

/** The scene the masthead should be describing. One rule, so the crumb and "You are here" cannot disagree. */
export function currentPlace() {
  const film = document.documentElement.classList.contains('fb-film');
  // Flow layouts land 72px below the top (scroll-padding); allow 2px for rounding.
  const probe = film ? 40 : 74;
  const scenes = document.querySelectorAll<HTMLElement>('.fb-hero, .fb-manifesto, [data-fb-room], .fb-marquee, .fb-foot');
  let scene: HTMLElement | undefined = scenes[0];
  // In the film a room is held still while it pans in, so its top is still low when it fills the screen.
  // Hand over halfway through the pan instead of when the section reaches the top.
  // The first room has no pan (it rises behind the dive), so it keeps the usual probe.
  const half = innerHeight * 0.5;
  const firstRoom = document.querySelector('[data-fb-room]');
  for (const s of scenes) {
    const room = film && s.hasAttribute('data-fb-room') && s !== firstRoom;
    if (s.getBoundingClientRect().top <= (room ? half : probe)) scene = s;
  }

  let tone: 'light' | 'dark' = scene?.dataset.tone === 'light' ? 'light' : 'dark';
  let route = (scene && getComputedStyle(scene).getPropertyValue('--room').trim()) || '#f5efde';
  let label = scene?.dataset.crumb ?? '';
  let chapter = scene?.dataset.fbChapter ?? 'start';

  // The dive turns the screen the first act scene's mustard before that scene arrives. Flip with the colour, not at a fixed 90%.
  if (scene?.classList.contains('fb-manifesto') && film) {
    const r = scene.getBoundingClientRect();
    const p = -r.top / Math.max(1, r.height - innerHeight);
    const m = diveCover();
    if (m && diveScaleAt(p) >= Math.min(m.scale * 0.98, m.coverMast)) {
      tone = 'light';
      route = '#f4c542';
      label = '01 / Parametric';
      chapter = 'start';
    }
  }
  if (scene?.classList.contains('fb-marquee') || scene?.classList.contains('fb-foot')) {
    tone = 'dark';
    label = '';
    chapter = 'contact';
  }
  return { chapter, tone, route, label };
}

/** The chapter the Index should mark. Same probe as the breadcrumb. */
export function currentChapter(): string {
  return currentPlace().chapter;
}
