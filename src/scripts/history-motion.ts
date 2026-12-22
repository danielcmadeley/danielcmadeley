import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import type { HistoryMotion } from './history';

gsap.registerPlugin(ScrollTrigger);

export function setupHistoryMotion(scenes: HTMLElement[], mast: HTMLElement): HistoryMotion {
  const body = document.body;
  const watch = mast.querySelector<HTMLButtonElement>('[data-history-watch]')!;
  const chapters = scenes.filter(scene => scene.matches('.history-scene'));
  const cover = scenes[0];
  const media = gsap.matchMedia();
  let wasWide: boolean | undefined;
  let resizeFrame = 0;
  const currentScene = () => document.getElementById(mast.dataset.scene ?? '');
  const actions = chapters.map(scene => scene.querySelector<HTMLAnchorElement>('.history-try')!);
  function showNext(index: number, ready: boolean) {
    const link = actions[index];
    if (link.hasAttribute('data-story-start') === ready) return;
    link.toggleAttribute('data-story-start', ready);
    link.href = '#' + (ready ? link.dataset.next : chapters[index].id + '-study');
    link.querySelector('span')!.textContent = (ready ? link.dataset.nextLabel : link.dataset.action)!;
  }
  const events = new AbortController();
  const { signal } = events;
  let lenis: Lenis | undefined;
  let playing = false;
  let timer = 0;

  const top = (scene: HTMLElement) => scrollY + scene.getBoundingClientRect().top - mast.offsetHeight;
  // The ::after spacer is the only part of a section spent pinned.
  const travel = (scene: HTMLElement) => scene.offsetHeight - (scene.firstElementChild as HTMLElement).offsetHeight;
  // The sheet lands at the first point. Everything after it is still, for reading and trying the exercise.
  const landed = .5;
  const settled = .7;
  const position = (target: HTMLElement) => {
    if (target.id === 'start') return 0;
    const scene = target.closest<HTMLElement>('.history-scene');
    if (lenis && scene) return top(scene) + travel(scene) * settled;
    return Math.max(0, top(target) - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0));
  };
  const scroll = (point: number, instant: boolean) => {
    if (!lenis) return window.scrollTo({ top: point, behavior: instant ? 'instant' : 'smooth' });
    // Skip distant chapters directly, keeping local moves on the same scroll timeline.
    lenis.scrollTo(point, { immediate: instant || Math.abs(point - scrollY) > innerHeight * 2.5,
      duration: Math.min(1.5, .6 + Math.abs(point - scrollY) / innerHeight * .45), easing: t => .5 - Math.cos(Math.PI * t) / 2, force: true });
    ScrollTrigger.update();
  };
  const setWatching = (enabled: boolean) => {
    playing = enabled;
    watch.textContent = enabled ? 'Stop' : 'Watch';
    watch.setAttribute('aria-pressed', String(enabled));
  };
  function stopWatch() {
    if (!playing) return;
    setWatching(false);
    clearTimeout(timer);
    lenis?.scrollTo(scrollY, { immediate: true, force: true });
  }
  function startWatch() {
    if (playing) return stopWatch();
    if (!lenis) return;
    const ending = document.getElementById('ending')!;
    if (scrollY >= top(ending) - 10) scroll(0, true);
    const stops = [
      { y: travel(cover) * .96, pause: 3800 },
      ...chapters.flatMap(scene => [
        { y: top(scene), pause: 8500 },
        { y: position(scene), pause: 9000 },
      ]),
      { y: top(document.getElementById('solution')!), pause: 11500 },
      { y: top(ending), pause: 0 },
    ].filter(stop => stop.y >= scrollY - 12);
    setWatching(true);
    function advance() {
      const next = stops.shift();
      if (!playing || !next || !lenis) return stopWatch();
      lenis.scrollTo(next.y, {
        duration: 2.6, easing: t => .5 - Math.cos(Math.PI * t) / 2,
        onComplete: () => {
          if (playing) timer = window.setTimeout(advance, next.pause);
        },
      });
    }
    advance();
  }
  function interrupt(event: Event) {
    if (event.target instanceof Node && watch.contains(event.target) &&
        (!(event instanceof KeyboardEvent) || event.key === ' ') && event.type !== 'wheel') return;
    if (event instanceof KeyboardEvent && !['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Tab', 'Escape'].includes(event.key)) return;
    stopWatch();
  }
  for (const name of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'focusin', 'resize']) {
    window.addEventListener(name, interrupt, { capture: true, passive: true, signal });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopWatch(); }, { signal });
  watch.addEventListener('click', startWatch, { signal });
  const lock = new MutationObserver(() => {
    if (body.hasAttribute('data-scroll-locked') || body.classList.contains('fb-index-open')) {
      stopWatch();
      lenis?.stop();
    } else lenis?.start();
  });
  lock.observe(body, { attributes: true, attributeFilter: ['data-scroll-locked', 'class'] });

  // Keep focus visible when tabbing into a worksheet before its entrance.
  document.addEventListener('focusin', event => {
    if (!lenis || !(event.target instanceof Element)) return;
    const sheet = event.target.closest<HTMLElement>('.history-bench');
    const chapter = event.target.closest<HTMLElement>('.history-scene');
    const end = chapter ? top(chapter) + travel(chapter) + 2 : 0;
    if (chapter && sheet && event.target !== sheet && (scrollY < top(chapter) + travel(chapter) * landed || scrollY > end)) scroll(position(sheet), true);
    if (chapter && !sheet && event.target.matches('a') && (scrollY < top(chapter) - 2 || scrollY > end)) {
      scroll(top(chapter), true);
    }
    if (event.target.closest('#start .history-cover-copy a') && scrollY > travel(cover) * .35) scroll(0, true);
  }, { signal });
  const refresh = () => { ScrollTrigger.refresh(); lenis?.resize(); };
  document.addEventListener('toggle', event => {
    if (event.target instanceof HTMLDetailsElement) refresh();
  }, { capture: true, signal });
  void document.fonts.ready.then(() => { if (!signal.aborted) refresh(); });

  media.add({ wide: '(min-width: 1024px) and (min-height: 640px)', all: 'all' }, context => {
    const wide = Boolean(context.conditions?.wide);
    const reading = currentScene();
    if (wasWide !== undefined && wasWide !== wide && reading) {
      // ScrollTrigger finishes restoring the old pixel position after media
      // callbacks. Restore the reading position in the new layout afterwards.
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        scroll(position(reading), true);
      });
    }
    wasWide = wide;
    if (!wide) {
      for (const prop of document.querySelectorAll('.history-prop')) {
        gsap.from(prop, { scale: .9, y: 22, rotation: -3, ease: 'power1.out',
          scrollTrigger: { trigger: prop, start: 'top bottom', end: 'center 65%', scrub: true } });
      }
      return;
    }
    const anchor = scenes.findLast(scene => top(scene) <= scrollY + 4);
    const offset = anchor ? top(anchor) - scrollY : 0;
    body.style.setProperty('--mast', mast.offsetHeight + 'px');
    body.classList.add('history-film');
    watch.hidden = false;
    lenis = new Lenis({ autoRaf: false, smoothWheel: true, lerp: .105 });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(raf);
    const mastLine = () => 'top ' + mast.offsetHeight + 'px';
    function pinned(scene: HTMLElement, index = -1) {
      const syncAction = (trigger: ScrollTrigger) => {
        if (index >= 0) showNext(index, trigger.progress >= landed);
      };
      return gsap.timeline({
        scrollTrigger: { trigger: scene, start: mastLine, end: () => '+=' + travel(scene),
          invalidateOnRefresh: true, scrub: true, onUpdate: syncAction, onRefresh: syncAction },
      });
    }
    pinned(cover)
      .fromTo('.hall-circle path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: .3 }, .03)
      .to('#start .history-cover-art', { scale: 1.085, duration: .56, ease: 'power1.inOut' }, .06)
      .to('.history-cue', { opacity: 0, duration: .04 }, 0)
      .to('#start .history-cover-copy', { opacity: 0, duration: .13 }, .33)
      // The words are already on the paper, so the opening ring never frames an empty sheet.
      .fromTo('.history-contents', { clipPath: 'circle(0% at 72% 65%)' },
        { clipPath: 'circle(105% at 72% 65%)', ease: 'power1.inOut', duration: .4 }, .3)
      .from('.history-contents p', { yPercent: 14, ease: 'power1.out', duration: .4 }, .3)
      .fromTo('.history-contents path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: .28 }, .56)
      .to({}, { duration: .16 });

    for (const [index, scene] of chapters.entries()) {
      const stage = scene.firstElementChild!;
      if (index > 0) {
        // Hold both rooms still while they share the viewport. The next one opens
        // as a ring around the robot, the way the pencil ring opened the story.
        const previous = chapters[index - 1].firstElementChild as HTMLElement;
        const robot = previous.querySelector<HTMLElement>('.history-prop')!;
        const ring = (open: boolean) => {
          const x = robot.offsetLeft + robot.offsetWidth / 2;
          const y = robot.offsetTop + robot.offsetHeight * .4;
          const reach = Math.hypot(Math.max(x, previous.offsetWidth - x), Math.max(y, previous.offsetHeight - y));
          return `circle(${open ? Math.ceil(reach) + 2 : 0}px at ${Math.round(x)}px ${Math.round(y)}px)`;
        };
        gsap.timeline({
          scrollTrigger: { trigger: scene, start: 'top bottom', end: mastLine, scrub: true, invalidateOnRefresh: true },
        })
          .fromTo(stage, { clipPath: () => ring(false) }, { clipPath: () => ring(true), ease: 'power1.in' }, 0)
          .fromTo(previous, { '--down': 0 }, { '--down': 1, ease: 'none' }, 0)
          .fromTo(stage, { '--up': 1 }, { '--up': 0, ease: 'none' }, 0);
      }
      const prop = scene.querySelector<HTMLElement>('.history-prop')!;
      const copy = scene.querySelector<HTMLElement>('.history-scene-copy')!;
      const sheet = scene.querySelector<HTMLElement>('.history-bench')!;
      const direction = sheet.offsetLeft > copy.offsetLeft ? 1 : -1;
      // Start over the desk, then land on the cutting mat beside the drawing.
      const centre = () => sheet.offsetLeft + (sheet.offsetWidth - prop.offsetWidth) / 2 - prop.offsetLeft;
      const scale = () => Math.min(sheet.offsetWidth, innerHeight * .77) / prop.offsetWidth;
      const timeline = pinned(scene, index);
      timeline.fromTo(prop,
        { x: centre, rotation: direction * 2 },
        { x: 0, rotation: 0, ease: 'power2.inOut', duration: .36 }, .03)
        .fromTo(prop, { scale }, { scale: 1, ease: 'power2.inOut', duration: .31 }, .02)
        .fromTo(copy, { y: () => prop.offsetWidth * .31 }, { y: 0, ease: 'power2.inOut', duration: .32 }, .05)
        .fromTo(sheet, { y: () => innerHeight * .95, rotation: direction * 5 },
          { y: 0, rotation: 0, ease: 'power3.out', duration: .31 }, landed - .31)
        .to({}, { duration: 1 - landed }, landed);
      const line = sheet.querySelector('.force-tie');
      if (line) timeline.from(line, { strokeDasharray: 210, strokeDashoffset: 210, duration: .14 }, .36);
      if (scene.id === 'check') {
        timeline.from(sheet.querySelectorAll('.history-paper')[1], { y: 56, rotation: 8, duration: .2 }, .3);
      }
      const rows = sheet.querySelectorAll('tbody tr');
      if (rows.length) timeline.from(rows, { opacity: 0, stagger: .02, duration: .06 }, .34);
      gsap.from(copy.children, { y: 46, stagger: .06, ease: 'power2.out',
        scrollTrigger: { trigger: scene, start: 'top 86%', end: mastLine, scrub: true } });
    }
    // Draw the old force, then let the new one run past it.
    gsap.timeline({ scrollTrigger: { trigger: '#solution', start: 'top 70%', end: 'center 58%', scrub: true } })
      .fromTo('.force-comparison .force-old', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: 1 })
      .fromTo('.force-comparison .force-new', { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: 1.2 })
      .from('.force-comparison .force-guide', { opacity: 0, duration: .3 });
    gsap.from('.history-ending .history-cover-art', { scale: 1.12, ease: 'power1.out',
      scrollTrigger: { trigger: '#ending', start: 'top bottom', end: mastLine, scrub: true } });
    refresh();
    if (!resizeFrame && anchor && scrollY > 0) scroll(top(anchor) - offset, true);
    return () => {
      stopWatch();
      gsap.ticker.remove(raf);
      lenis?.destroy();
      lenis = undefined;
      body.classList.remove('history-film');
      body.style.removeProperty('--mast');
      actions.forEach((_, index) => showNext(index, false));
      watch.hidden = true;
    };
  });
  return {
    position, scroll, stopWatch,
    dispose() {
      events.abort();
      lock.disconnect();
      cancelAnimationFrame(resizeFrame);
      const reading = currentScene();
      media.revert();
      if (reading && reading !== cover) scroll(top(reading), true);
    },
  };
}
