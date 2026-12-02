import landmarks from "./landmarks.json";
import { lightingAt, villageNow } from "./daylight";
import type { Minimap } from "./game";
import { collected, souvenirs, type SouvenirId } from "./souvenirs";

/** The hotbar: a slot per souvenir, a count, and a card that shows the chosen find. */
function hotbar(overlay: HTMLElement, announce: (message: string) => void) {
  const slots = [...overlay.querySelectorAll<HTMLButtonElement>("[data-slot]")];
  const card = overlay.querySelector<HTMLElement>("#village-souvenir-card");
  const count = overlay.querySelector<HTMLElement>("#village-souvenir-count");
  let selected: string | undefined;
  const render = () => {
    const found = collected();
    slots.forEach((slot, i) => {
      const souvenir = souvenirs[i];
      const has = found.includes(souvenir.id);
      slot.toggleAttribute("data-found", has);
      slot.setAttribute("aria-label", has
        ? `Slot ${i + 1}: ${souvenir.name}, from ${souvenir.place}`
        : `Slot ${i + 1}: not found yet, somewhere in ${souvenir.place}`);
      slot.setAttribute("aria-pressed", String(slot.dataset.slot === selected));
    });
    if (count) count.textContent = String(found.length);
  };
  const show = (id: string | undefined) => {
    selected = id;
    render();
    if (!card) return;
    const souvenir = souvenirs.find((s) => s.id === id);
    if (!souvenir) return void (card.hidden = true);
    const has = collected().includes(souvenir.id);
    card.replaceChildren(
      Object.assign(document.createElement("strong"), { textContent: has ? souvenir.name : "Not found yet" }),
      has ? souvenir.note : `It’s somewhere in ${souvenir.place}. Keep exploring.`,
    );
    card.hidden = false;
  };
  slots.forEach((slot) => slot.addEventListener("click", () => {
    show(selected === slot.dataset.slot ? undefined : slot.dataset.slot);
    // Keep the keys with the game, so walking carries on.
    overlay.focus();
  }));
  const onKey = (event: KeyboardEvent) => {
    if (!document.documentElement.classList.contains("village-mode") || document.documentElement.hasAttribute("data-search-open")) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
    const n = Number(event.key);
    if (n >= 1 && n <= slots.length && !event.metaKey && !event.ctrlKey && !event.altKey)
      show(selected === souvenirs[n - 1].id ? undefined : souvenirs[n - 1].id);
    else if (event.key === "Escape" && selected) show(undefined);
  };
  window.addEventListener("keydown", onKey);
  render();
  return {
    found(id: SouvenirId) {
      const i = souvenirs.findIndex((s) => s.id === id);
      const slot = slots[i];
      show(id);
      slot?.removeAttribute("data-new");
      void slot?.offsetWidth; // restart the pop animation
      slot?.setAttribute("data-new", "");
      announce(`You found the ${souvenirs[i].name}! ${souvenirs[i].note} ${collected().length} of ${souvenirs.length} souvenirs.`);
    },
  };
}

/** Draws the world map, the visible area and the engineer onto the minimap canvas. */
function minimapPainter(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  let base: HTMLCanvasElement | undefined;
  let map: Minimap | null = null;
  return {
    set(next: Minimap | null) {
      map = next;
      canvas.closest<HTMLElement>(".village-minimap")?.toggleAttribute("data-indoors", !next);
      if (!next || !context) return;
      canvas.width = next.width;
      canvas.height = next.height;
      base = document.createElement("canvas");
      base.width = next.width;
      base.height = next.height;
      base.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(next.pixels), next.width, next.height), 0, 0);
      context.drawImage(base, 0, 0);
    },
    view(x: number, y: number, [vx, vy, vw, vh]: [number, number, number, number]) {
      if (!map || !base || !context) return;
      const t = map.tile;
      context.drawImage(base, 0, 0);
      context.strokeStyle = "#263b32";
      context.lineWidth = 1;
      context.strokeRect(Math.round(vx / t) + 0.5, Math.round(vy / t) + 0.5, Math.round(vw / t), Math.round(vh / t));
      context.fillStyle = "#f6f4ed";
      context.fillRect(Math.round(x / t) - 3, Math.round(y / t) - 3, 6, 6);
      context.fillStyle = "#c3352b";
      context.fillRect(Math.round(x / t) - 2, Math.round(y / t) - 2, 4, 4);
    },
  };
}

/** Full-screen village is the homepage. The studio welcome lives under the content pages. */
export function setupVillage() {
  const root = document.documentElement;
  const overlay = document.querySelector<HTMLElement>("#village-overlay");
  const host = document.querySelector<HTMLElement>("#village-canvas");
  const status = document.querySelector<HTMLElement>("#village-status");
  const main = document.querySelector<HTMLElement>("#main");
  const clock = document.querySelector<HTMLTimeElement>("#village-clock");
  const clockIcon = document.querySelector<HTMLElement>(".village-clock-icon");
  if (!overlay || !host || !status || !main) return;
  root.dataset.villageBoot = "true";
  const page = [...document.body.children].filter(
    (el): el is HTMLElement => el instanceof HTMLElement && el !== overlay && !el.hasAttribute("data-command-root"),
  );
  const controlsHint = window.matchMedia("(pointer: coarse)").matches
    ? "Tap the ground to walk, a building to go inside, or a villager to talk."
    : "Walk with WASD or the arrow keys. Press Enter at a door to go inside, or next to a villager to talk.";
  let instance: { destroy: () => void; visit: (id: string) => void } | undefined;
  const minimapCanvas = overlay.querySelector<HTMLCanvasElement>("#village-minimap");
  const minimap = minimapCanvas ? minimapPainter(minimapCanvas) : undefined;
  const items = hotbar(overlay, (message) => (status.textContent = message));
  const placeButtons = overlay.querySelectorAll<HTMLButtonElement>("[data-visit]");
  const travel = overlay.querySelector<HTMLSelectElement>(".village-travel")!;
  travel.addEventListener("change", () => {
    if (travel.value) instance?.visit(travel.value);
    travel.value = "";
    overlay.focus({ preventScroll: true });
  });
  placeButtons.forEach(button => {
    button.disabled = true;
    button.addEventListener("click", () => {
      instance?.visit(button.dataset.visit!);
      // Hand the keys back to the game so the visitor can walk straight away.
      overlay.focus();
    });
  });
  window.addEventListener("village:visit", (event) => {
    const id = (event as CustomEvent<string>).detail;
    if (landmarks.some(place => place.id === id)) instance?.visit(id);
  });
  const controls = overlay.querySelectorAll<HTMLElement>("[data-village-controls]");
  const setReady = (ready: boolean) => {
    overlay.toggleAttribute("data-ready", ready);
    overlay.setAttribute("aria-busy", String(!ready));
    host.classList.toggle("is-ready", ready);
    controls.forEach(control => { control.inert = !ready; });
    placeButtons.forEach(button => { button.disabled = !ready; });
    travel.disabled = !ready;
  };
  let opening = false;
  let ticking: number | undefined;
  const tick = () => {
    const now = villageNow();
    const { phase } = lightingAt(now);
    if (clock) {
      clock.textContent = now.toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
      clock.dateTime = now.toISOString();
    }
    if (clockIcon)
      clockIcon.textContent =
        phase === "night" || phase === "dusk" ? "☾" : "☀\uFE0E";
    overlay.dataset.phase = phase;
  };
  let generation = 0;

  const teardown = () => {
    generation++;
    opening = false;
    clearInterval(ticking);
    instance?.destroy();
    instance = undefined;
    host.replaceChildren();
    setReady(false);
  };

  const showFallback = () => {
    teardown();
    root.classList.remove("village-mode");
    page.forEach((el) => (el.inert = false));
    main.focus({ preventScroll: true });
  };

  const open = async () => {
    if (instance || opening) return;
    opening = true;
    const current = ++generation;
    root.classList.add("village-mode");
    page.forEach((el) => (el.inert = true));
    tick();
    ticking = window.setInterval(tick, 1000);
    overlay.focus();
    status.textContent = "Opening the village…";
    try {
      const { createVillage } = await import("./game");
      if (current !== generation) return;
      const village = await createVillage(
        host,
        (message) => (status.textContent = message || controlsHint),
        (area) => {
          const place = landmarks.find(place => place.area === area);
          const name = overlay.querySelector("#village-area-name");
          const story = overlay.querySelector("#village-area-story");
          const countryside = area === "countryside";
          if (name) name.textContent = place?.city ?? (countryside ? "Open country" : "Cotswolds · " + area.replaceAll("-", " "));
          if (story) story.textContent = place?.story ?? (countryside
            ? "Fields and lanes between the places I have lived. Follow a lane, or pick a place on the map."
            : "Visit the village square for work, writing and contact.");
          placeButtons.forEach(button => button.setAttribute("aria-current", String(button.dataset.visit === place?.id)));
        },
        (map) => minimap?.set(map),
        (x, y, view) => minimap?.view(x, y, view),
        (id) => items.found(id),
      );
      if (current !== generation) {
        village.destroy();
        return;
      }
      instance = village;
      setReady(true);
      const requestedPlace = new URLSearchParams(location.search).get("place");
      if (requestedPlace && landmarks.some(place => place.id === requestedPlace)) {
        instance.visit(requestedPlace);
        const url = new URL(location.href);
        url.searchParams.delete("place");
        history.replaceState(history.state, "", url);
      }
      if (status.textContent === "Opening the village…")
        status.textContent = controlsHint;
    } catch (error) {
      if (current !== generation) return;
      showFallback();
      console.warn("Village unavailable", error);
    } finally {
      if (current === generation) opening = false;
    }
  };

  window.addEventListener("pagehide", teardown);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) open();
  });

  // Yield once so the HTML loading screen can paint; begin loading immediately.
  const bootTimer = window.setTimeout(open, 0);
  window.addEventListener("pagehide", () => clearTimeout(bootTimer), { once: true });
}
