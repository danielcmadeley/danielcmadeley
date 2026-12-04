// Desktop reading tools for Writing articles, after makingsoftware.com:
//  - a section ruler down the right edge: tick marks, each heading placed at its real position in the
//    text, and a marker that reads how far through you are (0.00 to 1.00);
//  - plates that open full size when clicked, with their caption, and close with Exit or Escape;
//  - reading settings (text size and typeface), remembered between visits.
// Phones and tablets keep the reader as it was, so all of this waits for a 1024px window.
const desk = matchMedia('(min-width: 1024px)');
const STORE = 'fb-reader';

type Settings = { size: 's' | 'm' | 'l'; face: 'serif' | 'sans' };

function readSettings(): Settings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? '{}');
    return {
      size: ['s', 'm', 'l'].includes(saved.size) ? saved.size : 'm',
      face: ['serif', 'sans'].includes(saved.face) ? saved.face : 'serif',
    };
  } catch {
    return { size: 'm', face: 'serif' };
  }
}

function setupSettings() {
  const button = document.querySelector<HTMLButtonElement>('.reader-settings-btn');
  const panel = document.querySelector<HTMLElement>('#reader-settings');
  if (!button || !panel) return;
  const root = document.documentElement;
  let settings = readSettings();

  const apply = () => {
    const on = desk.matches;
    button.hidden = !on;
    if (on) {
      root.dataset.readerSize = settings.size;
      root.dataset.readerFace = settings.face;
    } else {
      delete root.dataset.readerSize;
      delete root.dataset.readerFace;
      if (panel.matches(':popover-open')) panel.hidePopover();
    }
    panel.querySelectorAll<HTMLButtonElement>('[data-reader-size]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.readerSize === settings.size)));
    panel.querySelectorAll<HTMLButtonElement>('[data-reader-face]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.readerFace === settings.face)));
  };

  panel.addEventListener('click', (event) => {
    const choice = (event.target as Element).closest<HTMLButtonElement>('button');
    if (!choice) return;
    if (choice.dataset.readerSize) settings = { ...settings, size: choice.dataset.readerSize as Settings['size'] };
    if (choice.dataset.readerFace) settings = { ...settings, face: choice.dataset.readerFace as Settings['face'] };
    try { localStorage.setItem(STORE, JSON.stringify(settings)); } catch { /* private mode: keep it for this page */ }
    apply();
    window.dispatchEvent(new Event('resize'));
  });
  panel.addEventListener('toggle', () => button.setAttribute('aria-expanded', String(panel.matches(':popover-open'))));
  desk.addEventListener('change', apply);
  apply();
}

function setupRuler() {
  const ruler = document.querySelector<HTMLElement>('[data-section-ruler]');
  const prose = document.querySelector<HTMLElement>('[data-writing-reader] .prose');
  if (!ruler || !prose) return;
  const headings = [...prose.querySelectorAll<HTMLElement>('h2[id]')];
  if (!headings.length) return;

  const list = document.createElement('ol');
  list.setAttribute('role', 'list');
  const items = headings.map((heading) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${heading.id}`;
    a.textContent = heading.textContent ?? '';
    li.append(a);
    list.append(li);
    return { heading, li, a };
  });
  const marker = document.createElement('p');
  marker.className = 'section-ruler-marker';
  marker.setAttribute('aria-hidden', 'true');
  ruler.append(list, marker);

  let frame = 0;
  const layout = () => {
    frame = 0;
    const show = desk.matches && innerWidth >= 1280;
    ruler.hidden = !show;
    if (!show) return;
    const top = prose.getBoundingClientRect().top + scrollY;
    const height = prose.offsetHeight;
    // Headings sit at their place in the text, but never closer than a line apart.
    let last = -Infinity;
    for (const { heading, li } of items) {
      const at = (heading.getBoundingClientRect().top + scrollY - top) / height;
      const y = Math.max(at * 100, last + 4.5);
      li.style.top = `${Math.min(y, 98)}%`;
      last = y;
    }
    const through = Math.min(1, Math.max(0, (scrollY + innerHeight * 0.3 - top) / height));
    marker.style.top = `${through * 100}%`;
    marker.textContent = through.toFixed(2);
    let current = -1;
    items.forEach(({ heading }, i) => { if (heading.getBoundingClientRect().top < innerHeight * 0.3) current = i; });
    items.forEach(({ a }, i) => (i === current ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  };
  const queue = () => { if (!frame) frame = requestAnimationFrame(layout); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  desk.addEventListener('change', queue);
  document.fonts?.ready.then(queue);
  new ResizeObserver(queue).observe(prose);
  layout();
}

function setupLightbox() {
  const prose = document.querySelector<HTMLElement>('[data-writing-reader] .prose');
  if (!prose) return;
  // Only still plates: a figure with its own controls is already an instrument on the page.
  const plates = [...prose.querySelectorAll<HTMLElement>('figure')].filter((figure) =>
    !figure.querySelector('button, input, select, a, [tabindex]') && figure.querySelector(':scope > img, :scope > svg, :scope > picture'),
  );
  if (!plates.length) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'plate-lightbox';
  dialog.setAttribute('aria-label', 'Figure');
  dialog.innerHTML = '<form method="dialog"><button class="plate-exit" type="submit">Exit</button></form><div class="plate-stage"></div><p class="plate-caption"></p>';
  document.body.append(dialog);
  const stage = dialog.querySelector<HTMLElement>('.plate-stage')!;
  const caption = dialog.querySelector<HTMLElement>('.plate-caption')!;
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { stage.replaceChildren(); document.body.classList.remove('plate-open'); });

  plates.forEach((figure, index) => {
    const art = figure.querySelector<HTMLElement>(':scope > picture, :scope > img, :scope > svg')!;
    const open = () => {
      if (!desk.matches) return;
      const copy = art.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      if (copy instanceof HTMLImageElement) copy.loading = 'eager';
      stage.replaceChildren(copy);
      const number = [...prose.querySelectorAll('figure:has(> figcaption)')].indexOf(figure) + 1;
      const text = figure.querySelector('figcaption')?.textContent?.trim() ?? '';
      caption.innerHTML = '';
      if (number > 0) { const em = document.createElement('em'); em.textContent = `fig. ${number} — `; caption.append(em); }
      caption.append(text);
      dialog.setAttribute('aria-label', number > 0 ? `Figure ${number}` : `Figure ${index + 1}`);
      document.body.classList.add('plate-open');
      dialog.showModal();
    };
    figure.classList.add('is-plate');
    const described = art.getAttribute('alt') || art.querySelector('img')?.getAttribute('alt') || figure.querySelector('figcaption')?.textContent?.trim() || '';
    art.addEventListener('click', open);
    art.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    });
    const hidden = art.getAttribute('aria-hidden');
    const sync = () => {
      if (desk.matches) {
        art.removeAttribute('aria-hidden');
        art.setAttribute('role', 'button');
        art.setAttribute('tabindex', '0');
        art.setAttribute('aria-label', `Enlarge figure: ${described}`);
      } else {
        art.removeAttribute('role');
        art.removeAttribute('tabindex');
        art.removeAttribute('aria-label');
        if (hidden) art.setAttribute('aria-hidden', hidden);
      }
    };
    desk.addEventListener('change', sync);
    sync();
  });
}

export function setupDeskReader() {
  setupSettings();
  setupRuler();
  setupLightbox();
}
