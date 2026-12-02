import { gsap } from 'gsap';

// Pointer details for fine pointers only: the orange dot that trails the cursor (it rings links,
// and labels things you can drag or stamp) and magnetic buttons that lean toward the pointer.

export function setupCursor(): () => void {
  const dot = document.querySelector<HTMLElement>('[data-fb-dot]');
  const label = dot?.querySelector<HTMLElement>('[data-fb-dot-label]');
  if (!dot || !label) return () => {};
  document.documentElement.classList.add('fb-cursor');
  const toX = gsap.quickTo(dot, 'x', { duration: 0.35, ease: 'power3' });
  const toY = gsap.quickTo(dot, 'y', { duration: 0.35, ease: 'power3' });
  let seen = false;

  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (!seen) { gsap.set(dot, { x: e.clientX, y: e.clientY }); seen = true; dot.classList.remove('is-hidden'); }
    toX(e.clientX); toY(e.clientY);
  };
  const over = (e: PointerEvent) => {
    const t = e.target as Element;
    const labelled = t.closest<HTMLElement>('[data-cursor]');
    const link = t.closest('a, button, [role="button"], summary');
    dot.classList.toggle('is-label', !!labelled);
    dot.classList.toggle('is-link', !labelled && !!link);
    label.textContent = labelled?.dataset.cursor ?? '';
  };
  const down = () => dot.classList.add('is-down');
  const up = () => dot.classList.remove('is-down');
  const leave = () => { dot.classList.add('is-hidden'); seen = false; };

  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerover', over, { passive: true });
  addEventListener('pointerdown', down, { passive: true });
  addEventListener('pointerup', up, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  dot.classList.add('is-hidden');

  return () => {
    removeEventListener('pointermove', move);
    removeEventListener('pointerover', over);
    removeEventListener('pointerdown', down);
    removeEventListener('pointerup', up);
    document.documentElement.removeEventListener('pointerleave', leave);
    document.documentElement.classList.remove('fb-cursor');
  };
}

/** Buttons and links marked data-magnetic lean toward the pointer and spring back when it leaves. */
export function setupMagnets(): () => void {
  const off: (() => void)[] = [];
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    const toX = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const toY = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      toX((e.clientX - (r.left + r.width / 2)) * 0.28);
      toY((e.clientY - (r.top + r.height / 2)) * 0.38);
    };
    const leave = () => gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)', overwrite: true });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    off.push(() => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); gsap.set(el, { clearProps: 'transform' }); });
  });
  return () => off.forEach((f) => f());
}
