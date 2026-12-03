export function setupArticleContents() {
  const contents = document.querySelector<HTMLDetailsElement>('[data-article-contents]');
  if (!contents) return;

  const entries = [...contents.querySelectorAll<HTMLAnchorElement>('nav a')].flatMap((link) => {
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    return target ? [{ link, target }] : [];
  });
  const wide = window.matchMedia('(min-width: 960px)');
  const masthead = document.querySelector('.content-nav');
  const syncDisclosure = () => { contents.open = wide.matches; };
  syncDisclosure();
  wide.addEventListener('change', syncDisclosure);

  let active: HTMLAnchorElement | undefined;
  let frame = 0;
  const update = () => {
    frame = 0;
    const offset = Math.max(0, masthead?.getBoundingClientRect().bottom ?? 0) + 32;
    const scrollPadding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const current = entries.findLast(({ target }) => {
      const anchorOffset = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      return target.getBoundingClientRect().top <= Math.max(offset, scrollPadding + anchorOffset + 2);
    })?.link;
    if (current === active) return;
    active?.removeAttribute('aria-current');
    current?.setAttribute('aria-current', 'location');
    active = current;
  };
  const queueUpdate = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  for (const { link, target } of entries) {
    link.addEventListener('click', (event) => {
      if (wide.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      contents.open = false;
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  }
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate);
  window.addEventListener('pageshow', queueUpdate);
  document.fonts.ready.then(queueUpdate);
  queueUpdate();
}
