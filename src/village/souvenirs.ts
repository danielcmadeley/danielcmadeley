/**
 * Keepsakes hidden around the world, one per place. `frame` is the icon in
 * public/village/souvenirs.png; `at` is where it lies, in tiles within that place's map
 * (scripts/art/compose-world.mjs nudges it onto open ground and writes it into world.tmj).
 */
export const souvenirs = [
  { id: "derby", name: "Ram badge", place: "Derby", at: [51, 31],
    note: "A Derby ram badge. Where it all started: born here, and at school here right through to college." },
  { id: "nottingham", name: "Archer’s arrow", place: "Nottingham", at: [3, 33],
    note: "An arrow from Sherwood. Nottingham was part of my school and college years too." },
  { id: "leeds", name: "Graduation cap", place: "Leeds", at: [58, 28],
    note: "A graduation cap. I went to university in Leeds." },
  { id: "cardiff", name: "Love spoon", place: "Cardiff", at: [20, 6],
    note: "A carved Welsh love spoon. My first job brought me to Cardiff, and it’s where I met my wife." },
  { id: "reading", name: "Return ticket", place: "Reading", at: [57, 5],
    note: "A return ticket between Reading and London: home in one, work in the other." },
  { id: "london", name: "Red bus", place: "London", at: [60, 32],
    note: "A little red bus. I worked in London while living in Reading." },
  { id: "oxford", name: "Bicycle bell", place: "Oxford", at: [60, 20],
    note: "A bicycle bell. Bikes everywhere in Oxford, where a new job brought me." },
  { id: "cotswolds", name: "House key", place: "Cotswolds", at: [25, 30],
    note: "A house key. The Cotswolds is home." },
  { id: "peak-district", name: "Walking boot", place: "Peak District", at: [49, 8],
    note: "A little walking boot. A reminder of the time I spent in the Peak District." },
] as const;
export type SouvenirId = (typeof souvenirs)[number]["id"];

const storageKey = "village-souvenirs";
/** Finds are kept between visits; if storage is unavailable they last for this page only. */
let memory: SouvenirId[] = [];
export function collected(): SouvenirId[] {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(saved)) memory = saved.filter((id) => souvenirs.some((s) => s.id === id));
  } catch {
    // Keep what we have in memory.
  }
  return memory;
}
export function collect(id: SouvenirId) {
  const found = collected();
  if (found.includes(id)) return;
  memory = [...found, id];
  try {
    localStorage.setItem(storageKey, JSON.stringify(memory));
  } catch {
    // Private mode: the find still counts until the page closes.
  }
}
