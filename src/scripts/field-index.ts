// The Index dialog: tags swing in on their strings, "You are here", Escape and focus return.
// Motion is CSS, including on content pages, so those pages do not download GSAP for a menu.

export interface IndexHooks {
  /** Names the tag that gets "You are here"; by default the dialog's data-current. */
  getCurrent?: () => string;
  /** Scrolls to a same-page target. The homepage passes Lenis; by default the browser scrolls. */
  jump?: (target: HTMLElement) => void;
  navigate?: (target: HTMLElement) => void;
  onOpen?: () => void;
  onClose?: () => void;
}

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const DEPART = 240;
const CLOSE = 280;

/** Wires the Index dialog. Accepts hooks, or (as before) just a getCurrent function. */
export function setupIndex(hooks: IndexHooks | (() => string) = {}) {
  const { getCurrent, jump, navigate, onOpen, onClose } = typeof hooks === 'function' ? { getCurrent: hooks } as IndexHooks : hooks;
  const dialog = document.querySelector<HTMLDialogElement>('[data-fb-index]');
  const openers = [...document.querySelectorAll<HTMLElement>('[data-fb-index-open]')];
  if (!dialog || !openers.length || !dialog.showModal) return;
  let opener = openers[0];

  lean(dialog);
  let timer = 0;
  let jumped = false;
  const later = (fn: () => void, ms: number) => { window.clearTimeout(timer); timer = window.setTimeout(fn, ms); };

  const open = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = event.currentTarget as HTMLElement;
    window.clearTimeout(timer);
    const here = getCurrent?.() ?? dialog.dataset.current ?? 'start';
    dialog.querySelectorAll<HTMLElement>('.fb-tag').forEach((t) => {
      const on = t.dataset.tag === here;
      const link = t.querySelector('a');
      t.toggleAttribute('data-current', on);
      t.classList.remove('is-chosen');
      if (on) link?.setAttribute('aria-current', 'location'); else link?.removeAttribute('aria-current');
    });
    dialog.classList.remove('is-entering', 'is-closing', 'is-departing');
    dialog.showModal();
    void dialog.offsetWidth; // restart the one-shot entrance
    dialog.classList.add('is-entering');
    document.body.classList.add('fb-index-open');
    opener.setAttribute('aria-expanded', 'true');
    onOpen?.();
    const mobile = dialog.querySelector<HTMLElement>('.mobile-site-links');
    if (mobile?.getClientRects().length) {
      dialog.querySelector<HTMLElement>('[data-fb-index-close]')?.focus({ preventScroll: true });
    } else {
      const current = dialog.querySelector<HTMLElement>('.fb-tag[data-current] a');
      (current ?? dialog.querySelector<HTMLElement>('.fb-tag a'))?.focus();
    }
  };

  const close = () => {
    if (!dialog.open || dialog.classList.contains('is-closing') || dialog.classList.contains('is-departing')) return;
    if (reduce()) { dialog.close(); return; }
    dialog.classList.add('is-closing');
    later(() => { if (dialog.open) dialog.close(); }, CLOSE);
  };

  for (const control of openers) {
    control.addEventListener('click', open as EventListener);
    control.setAttribute('aria-haspopup', 'dialog');
    control.setAttribute('aria-controls', dialog.id);
    control.setAttribute('aria-expanded', 'false');
  }
  dialog.querySelector('[data-fb-index-close]')?.addEventListener('click', close);
  // Escape would close instantly. Keep the short reverse, then close.
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.addEventListener('close', () => {
    window.clearTimeout(timer);
    dialog.classList.remove('is-closing', 'is-entering', 'is-departing');
    dialog.querySelectorAll('.is-chosen').forEach((t) => t.classList.remove('is-chosen'));
    document.body.classList.remove('fb-index-open');
    opener.setAttribute('aria-expanded', 'false');
    onClose?.();
    if (!jumped && !document.querySelector('dialog[open]') && !document.documentElement.hasAttribute('data-search-open')) opener.focus();
    jumped = false;
  });
  // A click on the dimmed page (the dialog's own box, outside the content) closes it.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
    if (event.target instanceof Element && event.target.closest('.mobile-site-utilities button')) dialog.close();
  });

  // Same-page jumps: the chosen tag lifts off, the others drop, then the page travels.
  dialog.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (dialog.classList.contains('is-departing')) return;
      const id = a.getAttribute('href')!.slice(1);
      jumped = true;
      a.closest('.fb-tag')?.classList.add('is-chosen');
      const go = () => {
        if (dialog.open) dialog.close();
        const target = document.getElementById(id);
        if (target && navigate) { navigate(target); return; }
        if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
        if (target && jump) jump(target);
        else target?.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' });
        (target?.querySelector<HTMLElement>('h1, h2') ?? target)?.focus({ preventScroll: true });
      };
      if (reduce()) go();
      else { dialog.classList.add('is-departing'); later(go, DEPART); }
    });
  });
}

/** Tags lean toward the pointer from the string point. CSS eases --lean, so content pages stay free of GSAP. */
function lean(dialog: HTMLElement) {
  if (!matchMedia('(pointer: fine)').matches) return;
  const tags = [...dialog.querySelectorAll<HTMLElement>('.fb-tag')];
  let frame = 0;
  let x = 0;
  const apply = () => {
    frame = 0;
    if (reduce() || dialog.classList.contains('is-closing') || dialog.classList.contains('is-departing')) return;
    const angles = tags.map((tag) => {
      const r = tag.getBoundingClientRect();
      const dx = (x - (r.left + r.width / 2)) / Math.max(1, r.width);
      return Math.max(-4.5, Math.min(4.5, dx * 5));
    });
    tags.forEach((tag, index) => tag.style.setProperty('--lean', `${angles[index].toFixed(2)}deg`));
  };
  dialog.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX;
    if (!frame) frame = requestAnimationFrame(apply);
  });
  const reset = () => tags.forEach((t) => t.style.removeProperty('--lean'));
  dialog.addEventListener('pointerleave', reset);
  dialog.addEventListener('close', reset);
}
