import { ASKS, beamCheck, bowstring, supports, toSvg, trussOptions } from '../../lib/act-toys';

// The toys in "The job, now" (src/components/JobAct.astro). Runs on every tier, including reduced motion:
// the toys are controls, not animation. Without JavaScript the first state is already drawn and the controls stay hidden.

const SVG = 'http://www.w3.org/2000/svg';
const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode) => [...root.querySelectorAll<T>(sel)];
const f1 = (n: number) => n.toFixed(1);

function lines(group: SVGGElement, coords: number[][]) {
  group.replaceChildren(...coords.map(([x1, y1, x2, y2]) => {
    const l = document.createElementNS(SVG, 'line');
    l.setAttribute('x1', f1(x1)); l.setAttribute('y1', f1(y1)); l.setAttribute('x2', f1(x2)); l.setAttribute('y2', f1(y2));
    return l;
  }));
}

function roofToy(root: HTMLElement) {
  const box = { width: 600, height: 250, scale: 15, ground: 206 };
  const span = $<HTMLInputElement>('[data-in="span"]', root)!;
  const rise = $<HTMLInputElement>('[data-in="rise"]', root)!;
  const draw = () => {
    const L = +span.value, r = +rise.value;
    const roof = bowstring(L, r);
    lines($<SVGGElement>('[data-roof-chord]', root)!, toSvg(roof.chord, L, box));
    lines($<SVGGElement>('[data-roof-members]', root)!, toSvg(roof.members, L, box));
    $('[data-roof-supports]', root)!.setAttribute('d', supports(L, box));
    $('[data-out="span"]', root)!.textContent = `${L} m`;
    $('[data-out="rise"]', root)!.textContent = `${r}%`;
    $('[data-out="roof"]', root)!.textContent = `${roof.bays} bays · ${roof.count} members · rise ${f1(roof.rise)} m`;
  };
  span.addEventListener('input', draw);
  rise.addEventListener('input', draw);
}

function optionsToy(root: HTMLElement) {
  const list = $('[data-options]', root)!;
  const out = $('[data-out="options"]', root)!;
  let seed = 7;
  $('[data-run]', root)!.addEventListener('click', () => {
    const options = trussOptions(++seed);
    const best = options.reduce((b, o, i) => (o.mass < options[b].mass ? i : b), 0);
    const avg = options.reduce((s, o) => s + o.mass, 0) / options.length;
    $$('li', list).forEach((li, i) => {
      const o = options[i];
      $('path', li)!.setAttribute('d', o.lines.map(([x1, y1, x2, y2]) => `M${x1 * 3.8 + 2.4} ${36 - y1 * 5.4}L${x2 * 3.8 + 2.4} ${36 - y2 * 5.4}`).join(''));
      $('.sr', li)!.textContent = `${o.kind} truss, ${o.panels} panels, ${o.depth} m deep, about ${Math.round(o.mass / 100) / 10} t`;
      li.classList.toggle('is-best', i === best);
      li.style.setProperty('--i', String(i));
      li.classList.remove('is-new'); void li.offsetWidth; li.classList.add('is-new');
    });
    const b = options[best];
    out.textContent = `Lightest: ${b.kind}, ${b.panels} panels, ${b.depth} m deep · ${Math.round((b.mass / avg) * 100)}% of the average`;
  });
}

function beamToy(root: HTMLElement) {
  const L = $<HTMLInputElement>('[data-in="L"]', root)!;
  const w = $<HTMLInputElement>('[data-in="w"]', root)!;
  const draw = () => {
    const { M, Mrd, util } = beamCheck(+L.value, +w.value);
    $('[data-out="L"]', root)!.textContent = `${f1(+L.value)} m`;
    $('[data-out="w"]', root)!.textContent = `${f1(+w.value)} kN/m`;
    $('[data-out="M"]', root)!.innerHTML = `M = wL²/8 = ${f1(+w.value)} × ${f1(+L.value)}² / 8 = <b>${f1(M)} kNm</b>`;
    $('[data-out="util"]', root)!.innerHTML = `<b>${(M / Mrd).toFixed(2)}</b> ${util <= 1 ? 'passes' : 'fails'}`;
    const bar = $('[data-util]', root)!;
    bar.style.setProperty('--u', String(Math.min(1.2, util)));
    root.classList.toggle('is-fail', util > 1);
  };
  L.addEventListener('input', draw);
  w.addEventListener('input', draw);
}

function chatToy(root: HTMLElement) {
  const answer = $('[data-out="answer"]', root)!;
  const sign = $<HTMLButtonElement>('[data-sign]', root)!;
  const stamp = $('[data-stamp]', root)!;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let typing = 0;
  const say = (text: string) => {
    window.clearInterval(typing);
    stamp.hidden = true;
    sign.hidden = true;
    root.classList.remove('is-signed');
    if (still.matches) { answer.textContent = text; sign.hidden = false; return; }
    // The live region announces once the whole answer is in, not letter by letter.
    answer.setAttribute('aria-busy', 'true');
    let n = 0;
    answer.textContent = '';
    root.classList.add('is-typing');
    typing = window.setInterval(() => {
      n = Math.min(text.length, n + 3);
      answer.textContent = text.slice(0, n);
      if (n >= text.length) {
        window.clearInterval(typing);
        answer.removeAttribute('aria-busy');
        root.classList.remove('is-typing');
        sign.hidden = false;
      }
    }, 18);
  };
  $$<HTMLButtonElement>('[data-ask]', root).forEach((chip, _, chips) => chip.addEventListener('click', () => {
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    say(ASKS[+chip.dataset.ask!].answer);
  }));
  sign.addEventListener('click', () => {
    sign.hidden = true;
    stamp.hidden = false;
    root.classList.add('is-signed');
  });
}

export function setupActToys() {
  const toys: Record<string, (root: HTMLElement) => void> = { roof: roofToy, options: optionsToy, beam: beamToy, chat: chatToy };
  for (const root of $$('[data-toy]', document)) {
    toys[root.dataset.toy!]?.(root);
    $$('[data-toy-controls]', root).forEach((c) => { c.hidden = false; });
  }
}
