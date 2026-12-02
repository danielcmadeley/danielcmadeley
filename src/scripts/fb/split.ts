// Text splitting for the scroll film. The original text stays as the element's accessible name
// (aria-label); the per-word and per-character spans are presentation only.

const wrap = (cls: string, inner: string, text: string) => {
  const outer = document.createElement('span');
  outer.className = cls;
  const i = document.createElement('span');
  i.className = inner;
  i.textContent = text;
  outer.append(i);
  return { outer, inner: i };
};

/** Wraps each word in `.fb-w > .fb-wi`, descending into inline elements (mark, em) but not SVG. */
export function splitWords(el: HTMLElement): HTMLElement[] {
  if (el.dataset.split === 'done') return [...el.querySelectorAll<HTMLElement>('.fb-wi')];
  const label = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', label);
  const words: HTMLElement[] = [];
  const walk = (node: Node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = (child.textContent ?? '').split(/(\s+)/);
        const frag = document.createDocumentFragment();
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); continue; }
          const { outer, inner } = wrap('fb-w', 'fb-wi', part);
          outer.setAttribute('aria-hidden', 'true');
          words.push(inner);
          frag.append(outer);
        }
        child.replaceWith(frag);
      } else if (child instanceof HTMLElement && !(child instanceof SVGElement)) {
        walk(child);
      }
    }
  };
  walk(el);
  el.dataset.split = 'done';
  return words;
}
