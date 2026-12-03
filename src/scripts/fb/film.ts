import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { setupIndex } from '../field-index';
import { currentChapter, currentPlace, diveCover, DIVE } from '../field-book';
import { splitWords } from './split';
import { setupCursor, setupMagnets } from './pointer';

// The Field Book scroll film. Timings and the reasoning behind them: docs/field-book-motion/scroll-film.md.
// Lenis smooths the native scroll (so sticky scenes, focus and anchors keep working); GSAP's ticker drives
// Lenis, and ScrollTrigger maps scroll to timelines. Two tiers via gsap.matchMedia:
//   film — wide, tall-enough screens: sticky scenes, scrubbed timelines, the dive, draggable props.
//   lite — narrow or short screens: one-shot reveals, no pinning, no dragging.

gsap.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin);

const FILM = '(min-width: 900px) and (min-height: 640px)';
const LITE = '(max-width: 899px), (max-height: 639px)';
const FINE = '(pointer: fine)';
const expo = (t: number) => Math.min(1, 1.001 - 2 ** (-10 * t));
const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];

/** A staggered fromTo only renders the first target's start state up front; set every start state, then tween. */
function staggerIn(tl: gsap.core.Timeline, targets: gsap.TweenTarget, from: gsap.TweenVars, to: gsap.TweenVars, at: gsap.Position) {
  gsap.set(targets, from);
  return tl.to(targets, to, at);
}

export function startFilm() {
  const root = document.documentElement;

  // ---------------------------------------------------------------- Smooth scroll
  const lenis = new Lenis({ duration: 1.35, easing: expo, smoothWheel: true, touchMultiplier: 1.2, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // Pause smooth scrolling under modal UI: the search menu locks the body with data-scroll-locked.
  new MutationObserver(() => (document.body.hasAttribute('data-scroll-locked') ? lenis.stop() : lenis.start()))
    .observe(document.body, { attributes: true, attributeFilter: ['data-scroll-locked'] });

  const go = (target: HTMLElement | number, duration = 1.4) => lenis.scrollTo(target, { duration, easing: expo, force: true });
  // Same-page links glide; the URL still changes so Back works.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || a.closest('[data-fb-index]')) return;
    const target = document.getElementById(a.getAttribute('href')!.slice(1));
    if (!target) return;
    e.preventDefault();
    history.pushState(null, '', a.getAttribute('href'));
    go(target);
    (target.querySelector<HTMLElement>('h1, h2') ?? target).focus({ preventScroll: true });
  });

  // The cursor lives under the modal top layer. A manual popover lifts it above the Index for the "Go" label.
  const dot = $('[data-fb-dot]');
  const liftCursor = () => {
    if (!dot || !root.classList.contains('fb-cursor')) return;
    dot.setAttribute('popover', 'manual');
    if (!dot.matches(':popover-open')) dot.showPopover();
  };
  const parkCursor = () => {
    if (!dot) return;
    if (dot.matches(':popover-open')) dot.hidePopover();
    dot.removeAttribute('popover');
  };
  setupIndex({
    getCurrent: currentChapter,
    // The dialog's close event restarts Lenis, which would cancel a scroll begun before it; wait for the restart.
    jump: (t) => { const run = () => (lenis.isStopped ? requestAnimationFrame(run) : go(t, 1.8)); requestAnimationFrame(run); },
    onOpen: () => { lenis.stop(); liftCursor(); },
    onClose: () => { parkCursor(); lenis.start(); },
  });

  // ---------------------------------------------------------------- Split text once (spans are harmless if tiers change)
  const sayWords = splitWords($('.fb-say')!);
  const roomWords = new Map($$('[data-fb-room]').map((room) => [room, splitWords($('h2', room)!)]));

  // Each scene on the bench slides over the one before it, so later scenes stack higher.
  $$('[data-fb-room]').forEach((room, i) => room.style.setProperty('--z', String(i + 2)));
  setupHud(lenis);
  setupMarquee(lenis);
  setupWind(lenis);

  const mm = gsap.matchMedia();
  mm.add({ film: FILM, lite: LITE, fine: FINE }, (ctx) => {
    const { film, fine } = ctx.conditions as { film: boolean; lite: boolean; fine: boolean };
    root.classList.add(film ? 'fb-film' : 'fb-lite');
    ScrollTrigger.refresh();

    film ? heroFilm() : null;
    film ? manifestoFilm(sayWords) : manifestoLite(sayWords);
    $$('[data-fb-room]').forEach((room) => (film ? roomFilm(room, roomWords.get(room)!) : roomLite(room, roomWords.get(room)!)));
    const undo: (() => void)[] = [];
    if (film) undo.push(setupDrag(), setupFocusSettling(go));
    if (fine) undo.push(setupCursor(), setupMagnets());
    const watch = film ? setupWatch(lenis) : () => {};
    if (film) undo.push(setupIdleHint(lenis));
    else undo.push(setupLiteStamp());

    return () => {
      undo.forEach((f) => f());
      $$('[data-fb-room] > .fb-stick').forEach((s) => { s.style.visibility = ''; });
      watch();
      root.classList.remove('fb-film', 'fb-lite');
    };
  });

  // A late font or image can move everything: measure again once they are in.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  if (location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) requestAnimationFrame(() => lenis.scrollTo(target, { immediate: true, force: true }));
  }
}

// ================================================================== Opener
/** Where the robot's round screen face sits in the cover art, as fractions of the 2400 × 1350 image. */
const ROBOT_FACE = { x: 0.765, y: 0.577 };

/** The face's position in the opener's frame, in %, allowing for object-fit: cover at object-position 60% 50%. */
function robotFace() {
  const stick = $('.fb-hero > .fb-stick')!;
  const W = stick.clientWidth, H = stick.clientHeight;
  const s = Math.max(W / 2400, H / 1350);
  const w = 2400 * s, h = 1350 * s;
  const x = (W - w) * 0.6 + ROBOT_FACE.x * w;
  const y = (H - h) * 0.5 + ROBOT_FACE.y * h;
  return `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`;
}

/** Scroll the opener: the camera pushes in on the robot, and its screen face opens onto the manifesto's cutting mat. */
function heroFilm() {
  const art = '[data-fb-hero-bleed] img';
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.fb-hero', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true,
      onToggle: (st) => $(art)?.classList.toggle('is-live', st.isActive),
    },
  });
  tl.fromTo(art, { scale: 1, transformOrigin: robotFace }, { scale: 3.4, transformOrigin: robotFace, ease: 'power2.in', duration: 0.82 }, 0.04)
    .to('[data-fb-hero-copy]', { y: -22, opacity: 0, duration: 0.3 }, 0.08)
    .to('.fb-hint', { opacity: 0, duration: 0.2 }, 0.08)
    .fromTo('[data-fb-portal]', { clipPath: () => `circle(0% at ${robotFace()})` },
      { clipPath: () => `circle(150% at ${robotFace()})`, ease: 'power1.inOut', duration: 0.5 }, 0.5);
}

// ================================================================== Manifesto
/** Highlights draw in once the words inside them are lit. */
function highlightTweens(tl: gsap.core.Timeline, words: HTMLElement[], at: (index: number) => number) {
  $$('.fb-say .fb-hl').forEach((hl) => {
    const first = words.indexOf(hl.querySelector<HTMLElement>('.fb-wi')!);
    const t = at(Math.max(0, first)) + 4;
    if (hl.classList.contains('fb-hl--scribble')) {
      tl.fromTo($('path', hl)!, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 14, ease: 'power1.inOut' }, t);
    } else {
      tl.fromTo(hl, { backgroundSize: '0% 100%', color: '#f5efde' }, { backgroundSize: '100% 100%', color: '#12291f', duration: 10, ease: 'power2.out' }, t);
    }
  });
}

function manifestoFilm(words: HTMLElement[]) {
  const giant = $('[data-fb-giant]')!;
  const origin = () => diveCover()?.origin ?? '50% 50%';

  // Timeline units are vh of scroll: the section is 430vh, so 330 units of stuck scroll.
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.fb-manifesto', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true,
      onToggle: (st) => giant.classList.toggle('is-live', st.isActive),
    },
  });
  tl.set({}, {}, DIVE.stuck);
  const span = 130, each = 10;
  const at = (i: number) => 6 + (i * (span - each)) / Math.max(1, words.length - 1);
  words.forEach((w, i) => tl.fromTo(w, { opacity: 0.14 }, { opacity: 1, duration: each }, at(i)));
  highlightTweens(tl, words, at);
  tl.to('[data-fb-manifesto-copy]', { yPercent: -24, autoAlpha: 0, duration: 26, ease: 'power2.in' }, 160)
;
  staggerIn(tl, '.fb-gl', { yPercent: 105 }, { yPercent: 0, duration: 34, stagger: 7, ease: 'back.out(1.5)' }, 186)
    // Negative letter-spacing lets H and W overlap the O. At dive scale that overlap fills a corner, so they leave first.
    .to('.fb-gl:not(.fb-o)', { autoAlpha: 0, duration: 22, ease: 'power1.in' }, DIVE.start)
    .fromTo(giant, { scale: 1, transformOrigin: origin }, { scale: () => diveCover()?.scale ?? 12, transformOrigin: origin, duration: DIVE.end - DIVE.start, ease: 'power3.in' }, DIVE.start);
}

function manifestoLite(words: HTMLElement[]) {
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '.fb-say', start: 'top 85%', end: 'bottom 45%', scrub: true },
  });
  const at = (i: number) => i * 2;
  words.forEach((w, i) => tl.fromTo(w, { opacity: 0.16 }, { opacity: 1, duration: 6 }, at(i)));
  highlightTweens(tl, words, at);
}

// ================================================================== Rooms
/** How each room's props arrive. Played (not scrubbed) when the room is mostly in, reversed if you scroll back. */
function piecesIn(room: HTMLElement): gsap.core.Timeline {
  const key = room.dataset.fbChapter;
  const img = (name: string) => $(`[data-piece="${name}"] .fb-piece-img`, room);
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out', duration: 1.1 } });
  if (room.dataset.fbAct) {
    // The engineer and the robot step onto the bench from the right and land with a little bounce.
    tl.from($('[data-fb-duo]', room), { xPercent: 26, yPercent: 6, rotate: 3, autoAlpha: 0, ease: 'back.out(1.6)', duration: 1.1 });
  } else if (key === 'studio') {
    tl.from(img('sheet'), { xPercent: 70, rotate: 14, autoAlpha: 0, duration: 1.4 });
  } else if (key === 'work') {
    tl.from(img('tag'), { yPercent: -60, rotate: -38, transformOrigin: '12% 8%', autoAlpha: 0, ease: 'elastic.out(1, 0.45)', duration: 1.8 }, 0)
      .from(img('stamp'), { yPercent: -160, autoAlpha: 0, ease: 'bounce.out', duration: 1.2 }, 0.15)
      .from(img('bolt'), { xPercent: 300, rotate: 540, autoAlpha: 0, ease: 'power3.out', duration: 1.4 }, 0.3)
      .from(img('nut'), { xPercent: 420, rotate: 720, autoAlpha: 0, ease: 'power3.out', duration: 1.5 }, 0.4)
      ;
    // Bench cards are scrubbed in roomFilm, so they deal in after the heading rather than all at once.
  } else if (key === 'writing') {
    tl.from(img('model'), { scale: 0.5, yPercent: 30, autoAlpha: 0, ease: 'back.out(1.8)', duration: 1.1 }, 0)
      .from(img('arrow'), { xPercent: -500, autoAlpha: 0, ease: 'expo.out', duration: 1.1 }, 0.25)
      .from(img('pencil'), { xPercent: 120, rotate: 200, autoAlpha: 0, ease: 'power3.out', duration: 1.2 }, 0.35);
  } else if (key === 'village') {
    tl.from(img('house'), { yPercent: 60, scaleY: 0.7, transformOrigin: '50% 100%', autoAlpha: 0, ease: 'elastic.out(1, 0.5)', duration: 1.6 });
  } else if (key === 'contact') {
    tl.fromTo(img('letter'),
      { autoAlpha: 0, xPercent: -150, yPercent: 60, rotate: -50 },
      { keyframes: [{ autoAlpha: 1, xPercent: -60, yPercent: -40, rotate: -18, duration: 0.55, ease: 'power2.out' }, { xPercent: 0, yPercent: 0, rotate: 0, duration: 0.5, ease: 'power3.in' }] })
      .to($('[data-fb-room-in]', room), { keyframes: { x: [0, -9, 8, -5, 3, 0] }, duration: 0.4, ease: 'none' });
  }
  return tl;
}

function bindPieces(room: HTMLElement, start: string) {
  const tl = piecesIn(room);
  ScrollTrigger.create({
    trigger: room, start,
    onEnter: () => tl.timeScale(1).play(),
    onLeaveBack: () => tl.timeScale(2.2).reverse(),
  });
}

/** The camera's move from one room to the next: slow out of one wall, slow into the next. */
const PAN = 'power2.inOut';

/**
 * One stop along the bench. Timeline units are vh of scroll: 0–100 is the room's section rising into view,
 * which the stick cancels out (it holds still) while the wipe pans the camera onto this wall. The room then
 * reads, and in its last 100 the next room pans in over it while this one drifts left. The first room has
 * no pan: the manifesto's dive has already painted the screen its colour.
 */
function roomFilm(room: HTMLElement, words: HTMLElement[]) {
  const rooms = $$('[data-fb-room]');
  const first = room === rooms[0];
  const last = room === rooms.at(-1);
  const H = last ? 240 : 300; // matches the CSS heights, in vh
  const stick = $('.fb-stick', room)!;
  const inner = $('[data-fb-room-in]', room)!;
  // Before its section arrives, the held frame is parked 100vh up, over the previous scene. Keep it hidden until then.
  const shown = (st: ScrollTrigger) => { stick.style.visibility = st.isActive || st.progress > 0 ? '' : 'hidden'; };
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: room, start: 'top bottom', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true,
      onToggle: (st) => { inner.classList.toggle('is-live', st.isActive); shown(st); },
      onRefresh: (st) => shown(st),
    },
  });
  tl.set({}, {}, H);
  // Hold the frame still while the section rises. Linear on purpose: it has to cancel the scroll exactly,
  // or the room would creep up during the move.
  tl.fromTo(stick, { y: () => -innerHeight }, { y: 0, duration: 100 }, 0);
  if (first) {
    // The dive has already filled the screen with this wall. The camera tilts down and the bench rises into frame.
    tl.fromTo($('.fb-floor', room), { yPercent: 100 }, { yPercent: 0, duration: 60, ease: 'power2.out' }, 14);
    // The dive's O is flat colour; bring the wall's light up after the hand-over so there is no jump.
    tl.fromTo(stick, { '--light': 0 }, { '--light': 1, duration: 50 }, 10);
  } else {
    const seam = $('[data-fb-seam]', room);
    tl.fromTo(stick, { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 84, ease: PAN }, 8)
      .fromTo(inner, { x: () => innerWidth * 0.34 }, { x: 0, duration: 92, ease: 'power3.out' }, 8);
    if (seam) {
      tl.fromTo(seam, { x: () => innerWidth, opacity: 1 }, { x: 0, duration: 84, ease: PAN }, 8)
        .to(seam, { opacity: 0, duration: 14 }, 86);
    }
  }
  // The heading rises as the camera comes to rest; the rest follows once it has.
  const rise = first ? 44 : 70;
  staggerIn(tl, words, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 26, stagger: 4, ease: 'power3.out' }, rise);
  // opacity, not autoAlpha: links must stay focusable so Tab can reach (and settle) a room before it is revealed.
  staggerIn(tl, $$('.fb-eyebrow, [data-fb-fade]', room), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 22, stagger: 6, ease: 'power2.out' }, rise + 18);
  const number = $('[data-fb-num]', room);
  if (number) tl.fromTo(number, { xPercent: 22 }, { xPercent: -8, duration: H }, 0);
  $$('.fb-piece-drift', room).forEach((d, k) => tl.fromTo(d, { y: `${8 + k * 3}vh` }, { y: `${-4 - k * 2}vh`, duration: H }, 0));

  const beat = rise + 56; // the room is settled and readable from here
  const checks = $$('[data-fb-checks] li', room);
  checks.forEach((li, i) => {
    tl.fromTo($('path', li)!, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 12, ease: 'power2.inOut' }, beat + i * 16)
      .fromTo(li, { opacity: 0.4 }, { opacity: 1, duration: 8 }, beat + i * 16);
  });
  if (!last) {
    // The next wall wipes in from the right; this room's things slide off to the left, a little behind it.
    tl.to(inner, { x: () => -innerWidth * 0.4, duration: 92, ease: PAN }, H - 92)
      .to($('[data-fb-dim]', room), { opacity: 0.28, duration: 92, ease: PAN }, H - 92);
  } else {
    // The marquee and footer rise over the last room (CSS overlaps them by 100vh); it sinks back a little.
    tl.to(inner, { yPercent: 8, scale: 0.96, duration: 100, ease: 'power1.in' }, H - 100)
      .to($('[data-fb-dim]', room), { opacity: 0.45, duration: 100, ease: 'power1.in' }, H - 100);
  }
  // Work's cards get their own beat: dealt one by one onto the bench once the heading is up.
  if (room.dataset.fbChapter === 'work') {
    const cards = $$('.fb-btag', room);
    gsap.set(cards, { y: 36, opacity: 0 });
    cards.forEach((card, i) => tl.to(card, { y: 0, opacity: 1, duration: 22, ease: 'power2.out' }, rise + 14 + i * 14));
    const note = $('.fb-footnote', room);
    if (note) { gsap.set(note, { opacity: 0 }); tl.to(note, { opacity: 1, duration: 16 }, rise + 60); }
  }
  if (room.id === 'lineage') {
    staggerIn(tl, $$('.lineage-specimens li', room), { x: 18, opacity: 0.28 },
      { x: 0, opacity: 1, duration: 12, stagger: 18, ease: 'power2.out' }, beat - 12);
    const notes = $$('.plate-notes span', room);
    gsap.set(notes, { opacity: (i: number) => i === 0 ? 1 : 0 });
    $$('[data-truss-layer]', room).forEach((layer, i) => {
      const beat = 130 + 18 * i;
      tl.fromTo(layer, { opacity: 0 }, { opacity: 1, duration: 9 }, beat)
        .set(notes[i], { opacity: 0 }, beat)
        .set(notes[i + 1], { opacity: 1 }, beat);
    });
  } else bindPieces(room, 'top 45%');
}

function roomLite(room: HTMLElement, words: HTMLElement[]) {
  const tl = gsap.timeline({ scrollTrigger: { trigger: room, start: 'top 72%', toggleActions: 'play none none reverse' } });
  staggerIn(tl, words, { yPercent: 115 }, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: 'expo.out' }, 0);
  staggerIn(tl, $$('.fb-eyebrow, [data-fb-fade]', room), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08, ease: 'expo.out' }, 0.2);
  $$('[data-fb-checks] li', room).forEach((li, i) => {
    gsap.fromTo($('path', li)!, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.5, delay: 0.5 + i * 0.25, ease: 'power2.inOut', scrollTrigger: { trigger: li, start: 'top 85%', toggleActions: 'play none none reverse' } });
  });
  if (room.dataset.fbChapter === 'work') {
    staggerIn(tl, $$('.fb-btag', room), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.1, ease: 'expo.out' }, 0.35);
  }
  if (room.id === 'lineage') {
    $$('.lineage-specimens li', room).forEach((row) => gsap.from(row, {
      y: 10, opacity: 0.55, duration: 0.4, scrollTrigger: { trigger: row, start: 'top 95%' },
    }));
  } else bindPieces(room, 'top 60%');
}

// ================================================================== Room toys
/** Every prop can be picked up and thrown; the rubber stamp stamps the wall when clicked. */
function setupDrag() {
  const drags = $$('[data-fb-drag]').map((el) => {
    const room = el.closest<HTMLElement>('[data-fb-room]')!;
    const stamp = el.closest('[data-piece="stamp"]') !== null;
    return Draggable.create(el, {
      type: 'x,y', inertia: true, bounds: $('[data-fb-room-in]', room)!, zIndexBoost: false, minimumMovement: 4,
      onPress() { gsap.to(el, { scale: 1.06, rotate: '+=3', duration: 0.25, ease: 'power2.out' }); },
      onRelease() { gsap.to(el, { scale: 1, rotate: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' }); },
      onClick() {
        if (stamp) stampWall(room, el);
        else gsap.fromTo(el, { rotate: -6 }, { rotate: 0, duration: 0.9, ease: 'elastic.out(1.2, 0.3)' });
      },
    })[0];
  });
  return () => drags.forEach((d) => { d.kill(); gsap.set(d.target, { clearProps: 'transform' }); });
}

const STAMPS = ['CHECKED ✓', 'VERIFIED', 'SHOW WORKINGS', 'OK TO BUILD', 'CHECKED ✓', 'TRACEABLE'];
let stampCount = 0;
function stampWall(room: HTMLElement, stampEl: HTMLElement) {
  const layer = $('[data-fb-stamps]', room);
  if (!layer) return;
  const img = $('.fb-piece-img', stampEl)!;
  const r = img.getBoundingClientRect();
  const box = layer.getBoundingClientRect();
  const mark = document.createElement('span');
  mark.className = 'fb-stampmark';
  mark.textContent = STAMPS[stampCount++ % STAMPS.length];
  // Stamp just below and left of the stamp itself, with a little human error.
  mark.style.left = `${Math.max(2, ((r.left - box.left) / box.width) * 100 - 6 + gsap.utils.random(-6, 4))}%`;
  mark.style.top = `${Math.min(86, ((r.bottom - box.top) / box.height) * 100 + gsap.utils.random(-2, 8))}%`;
  layer.append(mark);
  const marks = layer.children;
  if (marks.length > 9) marks[0].remove();
  gsap.timeline()
    .to(img, { yPercent: 14, scaleY: 0.9, transformOrigin: '50% 100%', duration: 0.12, ease: 'power3.in' })
    .fromTo(mark, { scale: 1.7, autoAlpha: 0, rotate: gsap.utils.random(-14, 10) }, { scale: 1, autoAlpha: 0.9, duration: 0.16, ease: 'power4.in' }, 0.06)
    .to($('[data-fb-room-in]', room), { keyframes: { y: [0, 5, -3, 1, 0] }, duration: 0.3, ease: 'none' }, 0.2)
    .to(img, { yPercent: 0, scaleY: 1, duration: 0.7, ease: 'elastic.out(1, 0.4)' }, 0.22);
}

/** Writing: streaks of wind cross the wall; the button reverses them and turns the model round. */
function setupWind(lenis: Lenis) {
  const layer = $('[data-fb-wind]');
  const button = $<HTMLButtonElement>('[data-fb-wind-turn]');
  if (!layer || !button) return;
  const room = layer.closest<HTMLElement>('[data-fb-room]')!;
  const streaks = $$('i', layer);
  const xs = streaks.map(() => Math.random() * innerWidth);
  let dir = 1, on = false;
  const tick = (_t: number, dt: number) => {
    const speed = (0.42 + Math.min(2.5, Math.abs(lenis.velocity) / 30)) * dt;
    const w = innerWidth;
    streaks.forEach((s, i) => {
      xs[i] += speed * dir * (0.7 + (i % 3) * 0.25);
      const len = s.offsetWidth;
      if (dir > 0 && xs[i] > w) xs[i] = -len;
      if (dir < 0 && xs[i] < -len) xs[i] = w;
      s.style.transform = `translate3d(${xs[i] - s.offsetLeft}px,0,0)`;
    });
  };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  ScrollTrigger.create({
    trigger: room, start: 'top bottom', end: 'bottom top',
    onToggle: (st) => { on = st.isActive && !still.matches; on ? gsap.ticker.add(tick) : gsap.ticker.remove(tick); },
  });
  button.addEventListener('click', () => {
    dir *= -1;
    const turned = dir < 0;
    button.setAttribute('aria-pressed', String(turned));
    $('[data-fb-wind-label]', button)!.textContent = turned ? 'Wind from the east' : 'Wind from the west';
    gsap.to($('[data-piece="model"] .fb-piece-img', room), { scaleX: turned ? -1 : 1, duration: 0.8, ease: 'expo.inOut' });
    gsap.to($('[data-piece="arrow"] .fb-piece-img', room), { rotate: turned ? 180 : 0, duration: 0.8, ease: 'back.inOut(1.6)' });
  });
}

/** A ticker of the four checks; it speeds up and leans with scroll velocity, and follows scroll direction. */
function setupMarquee(lenis: Lenis) {
  const band = $('[data-fb-marquee]');
  const track = $('[data-fb-marquee-track]');
  if (!band || !track) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let x = 0, dir = -1;
  const skew = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3' });
  const tick = (_t: number, dt: number) => {
    const v = lenis.velocity;
    if (Math.abs(v) > 0.5) dir = v > 0 ? -1 : 1;
    const half = track.scrollWidth / 2;
    x += dir * (0.06 + Math.min(1.6, Math.abs(v) / 40)) * dt;
    if (x <= -half) x += half;
    if (x > 0) x -= half;
    gsap.set(track, { x });
    skew(gsap.utils.clamp(-9, 9, -v * 0.35));
  };
  ScrollTrigger.create({
    trigger: band, start: 'top bottom', end: 'bottom top',
    onToggle: (st) => (st.isActive && !still.matches ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)),
  });
}

// ================================================================== HUD
/** Masthead tone (paper on dark scenes, ink on rooms), route colour, breadcrumb and progress. */
function setupHud(lenis: Lenis) {
  const root = document.documentElement;
  const crumb = $('[data-fb-crumb]')!;
  const crumbN = $('[data-fb-crumb-n]', crumb)!;
  const crumbT = $('[data-fb-crumb-t]', crumb)!;
  const progress = $('[data-fb-progress]')!;
  const rooms = $('.fb-rooms');
  let shown = '';
  let swap = 0;

  const paint = (label: string) => {
    crumb.classList.toggle('is-on', !!label);
    if (!label) return;
    const [n, t] = label.split(' / ');
    crumbN.textContent = `${n} /`;
    crumbT.textContent = t ?? '';
  };
  const update = () => {
    const place = currentPlace();
    root.dataset.tone = place.tone;
    root.style.setProperty('--route', place.route);
    if (place.label !== shown) {
      const prev = shown;
      shown = place.label;
      progress.classList.remove('is-tick');
      if (prev) { void progress.offsetWidth; progress.classList.add('is-tick'); }
      window.clearTimeout(swap);
      crumb.classList.remove('is-in');
      if (prev && place.label && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        crumb.classList.add('is-swap');
        swap = window.setTimeout(() => {
          paint(place.label);
          crumb.classList.remove('is-swap');
          crumb.classList.add('is-in');
        }, 140);
      } else {
        crumb.classList.remove('is-swap');
        paint(place.label);
      }
    }
    // The bench mat's grid moves with scroll, so every room's floor lines up across the wipe.
    rooms?.style.setProperty('--pan', `${(-scrollY * 0.45).toFixed(1)}px`);
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty('--progress', String(Math.min(1, Math.max(0, scrollY / Math.max(1, max)))));
  };
  lenis.on('scroll', update);
  addEventListener('resize', update);
  update();
}

/** "Watch": eases in, slows for the manifesto words, pauses on each settled room. Any wheel, key or touch takes over. */
function setupWatch(lenis: Lenis) {
  const btn = $<HTMLButtonElement>('[data-fb-watch]');
  const label = $('[data-fb-watch-t]', btn ?? document);
  if (!btn || !label) return () => {};
  btn.hidden = false;
  let playing = false;
  let speed = 0;
  let position = 0;
  let pauseUntil = 0;
  const seen = new Set<Element>();
  const rooms = $$('[data-fb-room]');
  const man = $('.fb-manifesto')!;
  const marquee = $('.fb-marquee')!;
  // The marquee overlaps the last room by 100vh; stop once it and the footer have covered it.
  const end = () => marquee.offsetTop;
  const set = (on: boolean) => { playing = on; btn.setAttribute('aria-pressed', String(on)); label.textContent = on ? 'Stop' : 'Watch'; };
  // Manual steps, not one scrollTo: Lenis easing can't slow for one scene and pause at another.
  const stop = () => { if (!playing) return; set(false); speed = 0; gsap.ticker.remove(tick); };
  const lineage = $('#lineage')!;
  const tick = (_t: number, dtMs: number) => {
    if (!playing) return;
    if (lenis.isStopped) return stop();
    const dt = Math.min(dtMs, 50) / 1000;
    const dist = end() - position;
    if (dist < 2) return stop();
    const now = performance.now();
    if (now < pauseUntil) return;
    for (const room of rooms) {
      if (seen.has(room)) continue;
      const top = room.getBoundingClientRect().top;
      if (top < 12 && top > -48) { seen.add(room); pauseUntil = now + 680; return; }
      if (top <= -48) seen.add(room);
    }
    let want = 220;
    const r = man.getBoundingClientRect();
    const p = -r.top / Math.max(1, r.height - innerHeight);
    if (p > 0.02 && p < 0.42) want = 72; // the words are meant to be read
    else if (p >= 0.42 && p < 0.72) want = 140;
    const insert = lineage.getBoundingClientRect();
    if (insert.top < innerHeight * 0.25 && insert.bottom > innerHeight * 2) want = 40;
    if (dist < innerHeight * 1.4) want = Math.min(want, 60 + 140 * (dist / (innerHeight * 1.4)));
    speed += (want - speed) * Math.min(1, dt * 1.8);
    // Keep subpixel travel across frames: the browser can round the actual scroll position.
    position += Math.min(dist, speed * dt);
    lenis.scrollTo(position, { immediate: true, force: true });
  };
  const click = () => {
    if (playing) return stop();
    set(true);
    seen.clear();
    speed = 0;
    pauseUntil = 0;
    if (end() - lenis.scroll < innerHeight) lenis.scrollTo(0, { immediate: true, force: true });
    position = lenis.scroll;
    for (const room of rooms) if (room.getBoundingClientRect().top < -48) seen.add(room);
    gsap.ticker.add(tick);
  };
  const interrupt = (e: Event) => {
    // Let the button's native click handle its own touch and Space activation once.
    if (e.target instanceof Node && btn.contains(e.target) &&
        (e.type === 'touchstart' || (e as KeyboardEvent).key === ' ')) return;
    if (e.type !== 'keydown' || ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', ' ', 'Home', 'End', 'Tab'].includes((e as KeyboardEvent).key)) stop();
  };
  btn.addEventListener('click', click);
  // Capture: Lenis stops the wheel from bubbling, and control must still come back.
  addEventListener('wheel', interrupt, { passive: true, capture: true });
  addEventListener('touchstart', interrupt, { passive: true, capture: true });
  addEventListener('keydown', interrupt, true);
  return () => {
    stop();
    btn.hidden = true;
    btn.removeEventListener('click', click);
    removeEventListener('wheel', interrupt, { capture: true });
    removeEventListener('touchstart', interrupt, { capture: true });
    removeEventListener('keydown', interrupt, true);
  };
}

/** If you sit on the opener, the scroll hint comes back. The scrub owns it again as soon as you move. */
function setupIdleHint(lenis: Lenis) {
  const hint = $('.fb-hint');
  if (!hint) return () => {};
  let timer = 0;
  const arm = () => {
    hint.classList.remove('is-idle');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const hero = $('.fb-hero');
      if (hero && hero.getBoundingClientRect().top > -innerHeight * 0.35) hint.classList.add('is-idle');
    }, 2600);
  };
  const off = lenis.on('scroll', arm);
  arm();
  return () => { window.clearTimeout(timer); off(); hint.classList.remove('is-idle'); };
}

/** Phones have no drag. A tap on the stamp still leaves a mark. */
function setupLiteStamp() {
  const stamp = $('[data-piece="stamp"] [data-fb-drag]');
  if (!stamp) return () => {};
  const room = stamp.closest<HTMLElement>('[data-fb-room]');
  if (!room) return () => {};
  const click = () => stampWall(room, stamp);
  stamp.addEventListener('click', click);
  return () => stamp.removeEventListener('click', click);
}

/** Tabbing into a room that is still sliding in brings it to rest first, so focus never lands on half-drawn text. */
function setupFocusSettling(go: (t: HTMLElement, d?: number) => void) {
  const onFocus = (e: FocusEvent) => {
    const room = (e.target as Element).closest<HTMLElement>('[data-fb-room]');
    if (!room || (e.target as Element).closest('[data-fb-index]')) return;
    const top = room.getBoundingClientRect().top;
    const entering = top > 2;
    // In a room's last 100vh the next room (or, after the last one, the marquee) covers it and hides its links.
    const covered = top < -(room.offsetHeight - 2 * innerHeight) - 2;
    if (entering || covered) go(room, 0.8);
  };
  document.addEventListener('focusin', onFocus);
  return () => document.removeEventListener('focusin', onFocus);
}
