import { clamp, ease, lerp, matRoof, matStates, type MatState } from '../../lib/previews';
import { setupHistoryExercises } from '../history-exercises';
import { followCopy, chase } from './follow';
import { setupShell } from '../story-shell';

export function setupBench(root: HTMLElement) {
  const tour = root.querySelector<HTMLElement>('.tour')!;
  const stage = tour.querySelector<HTMLElement>('.set')!;
  const actors = [...stage.querySelectorAll<HTMLElement>('.actor')];
  const cover = tour.querySelector<HTMLElement>('.trial-cover')!;
  const eras = [...tour.querySelectorAll<HTMLElement>('.era')];
  const mat = stage.querySelector<SVGSVGElement>('.mat-roof')!;
  const cinematic = matchMedia('(min-width:900px) and (min-height:660px) and (prefers-reduced-motion:no-preference)');
  const colours = ['#f7c557', ...eras.map(era => era.dataset.colour!)].map(hex => [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16)));
  const camera = chase(900);
  const follow = followCopy(tour);
  let noted = -1, wobble = -Infinity;
  setupHistoryExercises();
  tour.querySelectorAll('.cast a').forEach((link, i) => {
    for (const event of ['mouseenter', 'focus']) link.addEventListener(event, () => actors[i].classList.add('lift'));
    for (const event of ['mouseleave', 'blur']) link.addEventListener(event, () => actors[i].classList.remove('lift'));
  });

  function paintMat(position: number, now: number) {
    const at = clamp(position - 1, 0, 5), from = Math.floor(at), to = Math.min(5, from + 1);
    const state = Object.fromEntries(Object.keys(matStates[0]).map(key =>
      [key, lerp(matStates[from][key as keyof MatState], matStates[to][key as keyof MatState], at - from)])) as MatState;
    // The red post stands until the pencil arrives, then the tie takes over.
    const post = 1 - ease((position - .55) / .4);
    state.post = post;
    // 1963: the wall wanders and the ridge keeps up.
    const age = (now - wobble) / 2600;
    if (age < 1 && Math.round(at) === 2) state.span += Math.sin(age * Math.PI * 2) * 4 * (1 - age * .35);
    const roof = matRoof(state);
    const set = (name: string, d: string, opacity = 1) => mat.querySelectorAll<SVGPathElement>(`[data-mat=${name}]`).forEach(path => {
      path.setAttribute('d', d);
      path.style.opacity = String(opacity);
    });
    set('left', roof.left); set('right', roof.right); set('tie', roof.tie, 1 - post); set('post', roof.post, post);
    set('rule', roof.rule, state.rule); set('ghost', roof.ghost, state.ghost);
    mat.querySelectorAll<SVGGElement>('[data-mat-node]').forEach((node, i) => {
      node.setAttribute('transform', `translate(${roof.nodes[i].join(' ')}) scale(${state.nodes})`);
    });
    const tag = mat.querySelector<SVGGElement>('[data-mat-tag]')!;
    tag.setAttribute('transform', `translate(${roof.tag.join(' ')})`);
    tag.style.opacity = String(state.lift);
    const note = Math.round(at);
    if (note !== noted) {
      noted = note;
      if (note === 2) wobble = now + 500;
      mat.querySelectorAll<SVGGElement>('[data-mat-note]').forEach((text, i) => { text.style.opacity = i === note ? '1' : '0'; });
    }
    mat.style.opacity = String(ease((position - .5) / .4));
    return note === 2 && age < 1;
  }

  setupShell(root, {
    frame(view, now) {
      // The stops are cover, problem, six eras, answer. The painting of the problem slides over the
      // cast, so the camera waits for it to clear before travelling to the first tool.
      const era = Math.max(0, view.position - 1);
      tour.classList.toggle('rolling', cinematic.matches);
      const { value: position, moving } = camera(Math.min(6, Math.round(era)), now, cinematic.matches);
      follow(cinematic.matches, view.position, Math.min(view.end - 1, view.nearest), position + 1, view.end - 1);
      if (!cinematic.matches) return moving;
      cover.style.setProperty('--fade', String(1 - ease(position * 4)));
      const w = stage.clientWidth, h = stage.clientHeight, size = actors[0].offsetWidth;
      const start = Math.min(5, Math.floor(position));
      const change = ease((position - start - .2) / .6);
      const zoom = ease((position - .15) / .65);
      const colour = colours[start].map((channel, i) => Math.round(lerp(channel, colours[start + 1][i], change)));
      stage.style.setProperty('--wall', `rgb(${colour.join(' ')})`);
      // Pull back to the entire cast on the cover, then travel between neighbouring tools.
      const travel = start === 0 ? 0 : start - 1 + change;
      const small = Math.min(.191 * w, .317 * h) / size;
      const bounce = Math.sin(change * Math.PI);
      actors.forEach((actor, i) => {
        const delta = i - travel;
        const x = lerp((.1 + i * .16) * w, (.74 + delta * .55) * w, zoom);
        const y = lerp(.075, -bounce * .046 * Math.cos((i - start) * Math.PI), zoom) * h;
        actor.style.opacity = String(1 - ease((-delta - .12) / .5));
        actor.classList.toggle('speaking', Math.abs(delta) < .15 && zoom > .92);
        actor.style.transform = `translate3d(${x - size / 2}px,${y}px,0) scale(${lerp(small, 1, zoom)}) rotate(${bounce * (i % 2 ? 3 : -3)}deg)`;
      });
      stage.style.setProperty('--mat', String(lerp(16, 24, zoom)));
      stage.querySelector<HTMLElement>('.ruler')!.style.backgroundPositionX = -travel * 190 + 'px';
      return paintMat(position, now) || moving;
    },
  });
}
