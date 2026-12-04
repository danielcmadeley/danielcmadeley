// Desktop masthead on the content pages. At the top it sits on the head band in the band's colour;
// once the band scrolls away it turns to paper. Its hairline fills with how far down the page you are,
// like the homepage's. Phones and tablets keep their own masthead, so this only runs at 1024px and up.
export function setupDeskMast() {
  const mast = document.querySelector<HTMLElement>('.content-nav');
  if (!mast) return;
  const desk = window.matchMedia('(min-width: 1024px)');
  const root = document.documentElement;
  let queued = false;

  const update = () => {
    queued = false;
    if (!desk.matches) {
      delete root.dataset.mastAway;
      return;
    }
    const head = document.querySelector<HTMLElement>('main .page-head');
    const limit = head ? head.offsetTop + head.offsetHeight - mast.offsetHeight : 8;
    root.toggleAttribute('data-mast-away', window.scrollY > Math.max(8, limit));
    const room = document.documentElement.scrollHeight - window.innerHeight;
    mast.style.setProperty('--progress', room > 0 ? Math.min(1, window.scrollY / room).toFixed(4) : '0');
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  desk.addEventListener('change', queue);
  update();
}
