import { clamp, ease } from '../../lib/previews';

/** Finish each change of scene even if a wheel or trackpad stops halfway. Jumps across several scenes cut straight there. */
export function chase(duration: number) {
  let value = 0, destination = -1, departure = 0, started = 0;
  return (target: number, now: number, animate: boolean) => {
    if (target !== destination) {
      departure = value;
      started = destination < 0 || Math.abs(destination - target) > 1 ? -Infinity : now;
      destination = target;
    }
    const elapsed = animate ? clamp((now - started) / duration) : 1;
    value = departure + (target - departure) * elapsed;
    return { value, moving: elapsed < 1 };
  };
}

/** Hold each paragraph still for a moment before the camera changes scenes. */
export function followCopy(tour: HTMLElement) {
  const stops = [...tour.querySelectorAll<HTMLElement>('[data-stop]')];
  const copies = stops.map(stop => stop.dataset.free === undefined ? stop.querySelector<HTMLElement>('.copy') : null);
  return (cinematic: boolean, position: number, target: number, camera: number, last: number) => {
    copies.forEach((copy, index) => {
      if (!copy) return;
      if (!cinematic) {
        copy.style.opacity = copy.style.pointerEvents = copy.style.translate = '';
        return;
      }
      const distance = position - index;
      // The final era leaves with the page. Clear its words before they pass under the navigation.
      const exit = index === last && distance > 0;
      const opacity = exit ? 1 - ease((distance - .1) / .22) : index === target ? 1 - ease((Math.abs(camera - index) - .19) / .31) : 0;
      copy.style.opacity = String(opacity);
      copy.style.pointerEvents = opacity < .3 ? 'none' : '';
      copy.style.translate = exit ? '' : `0 ${clamp(distance, -.5, .5) * innerHeight * .91}px`;
    });
  };
}
