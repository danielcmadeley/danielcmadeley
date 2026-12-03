export function setupWritingReader() {
  const reader = document.querySelector<HTMLElement>('[data-writing-reader]');
  const toolbar = document.querySelector<HTMLElement>('[data-writing-toolbar]');
  const drawer = reader?.querySelector<HTMLDialogElement>('.writing-drawer');
  const trigger = toolbar?.querySelector<HTMLButtonElement>('[data-writing-contents-open]');
  if (!reader || !toolbar || !drawer || !trigger) return;

  const wide = matchMedia('(min-width: 960px)');
  const sections = new Map<HTMLElement, HTMLAnchorElement[]>();
  for (const link of reader.querySelectorAll<HTMLAnchorElement>('.writing-sections a')) {
    const target = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!target) continue;
    const links = sections.get(target) ?? [];
    links.push(link);
    sections.set(target, links);
  }

  reader.setAttribute('data-drawer-ready', '');
  trigger.hidden = false;

  trigger.addEventListener('click', () => {
    drawer.showModal();
    document.body.classList.add('writing-drawer-open');
    trigger.setAttribute('aria-expanded', 'true');
  });
  drawer.addEventListener('close', () => {
    document.body.classList.remove('writing-drawer-open');
    trigger.setAttribute('aria-expanded', 'false');
  });
  drawer.addEventListener('click', (event) => {
    if (event.target === drawer) drawer.close();
    if (event.target instanceof Element && event.target.closest('[data-console-open]')) drawer.close();
  });
  wide.addEventListener('change', () => {
    if (wide.matches && drawer.open) drawer.close();
  });

  for (const [target, links] of sections) {
    for (const link of links) {
      if (!drawer.contains(link)) continue;
      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        drawer.close();
        if (location.hash !== link.hash) history.pushState(null, '', link.hash);
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        target.scrollIntoView();
      });
    }
  }

  const targets = [...sections.keys()];
  let active: HTMLElement | undefined;
  let frame = 0;
  function update() {
    frame = 0;
    const padding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const current = targets.findLast((target) => {
      const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      return target.getBoundingClientRect().top <= padding + margin + 3;
    });
    if (active === current) return;
    if (active) sections.get(active)?.forEach((link) => link.removeAttribute('aria-current'));
    if (current) sections.get(current)?.forEach((link) => link.setAttribute('aria-current', 'location'));
    active = current;
  }
  const queueUpdate = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate);
  window.addEventListener('pageshow', queueUpdate);
  document.fonts.ready.then(queueUpdate);
  queueUpdate();
}
