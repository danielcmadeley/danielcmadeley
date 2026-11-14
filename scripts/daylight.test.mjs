import { test } from "node:test";
import assert from "node:assert/strict";
import { lightingFor, locationFromTimeZone, sunElevation, villageNow } from "../src/village/daylight.ts";

const london = [51.5, -0.13];
// 11 October 2026, British Summer Time (UTC+1). Real sunset in London is about 18:15.
const bst = (h, m = 0) => new Date(Date.UTC(2026, 9, 11, h - 1, m));
const at = (date, [lat, lon] = london) => lightingFor(sunElevation(date, lat, lon));

test("1pm is full daylight with the lamps off", () => {
  const light = at(bst(13));
  assert.equal(light.phase, "day");
  assert.equal(light.tint, 0xffffff);
  assert.equal(light.lamps, 0);
});

test("sunset in London falls at about quarter past six in October", () => {
  assert.ok(sunElevation(bst(18, 5), ...london) > 0);
  assert.ok(sunElevation(bst(18, 25), ...london) < 0);
  const light = at(bst(18, 30));
  assert.ok(["sunset", "dusk"].includes(light.phase), light.phase);
  assert.ok(light.lamps > 0, "lamps start coming on");
});

test("11pm is night with the lamps fully on", () => {
  const light = at(bst(23));
  assert.equal(light.phase, "night");
  assert.equal(light.lamps, 1);
  assert.ok((light.tint & 0xff) > ((light.tint >> 16) & 0xff), "night is cool blue");
});

test("seasons and places shift sunset: London in June is still light at 9pm, Sydney is not", () => {
  const june = new Date(Date.UTC(2026, 5, 21, 20, 0)); // 21:00 BST
  assert.ok(sunElevation(june, ...london) > 0);
  const sydneyNine = new Date(Date.UTC(2026, 5, 21, 11, 0)); // 21:00 AEST
  assert.equal(at(sydneyNine, [-33.87, 151.21]).phase, "night");
});

test("location comes from the time zone, with a fallback for unlisted zones", () => {
  assert.deepEqual(locationFromTimeZone("Europe/London", new Date()), [51.5, -0.13]);
  const [lat, lon] = locationFromTimeZone("Europe/Nowhere", new Date());
  assert.equal(lat, 50);
  assert.ok(Number.isFinite(lon));
});

test("?time=HH:MM previews a time of day", () => {
  const preview = villageNow("?time=23:05");
  assert.equal(preview.getHours(), 23);
  assert.equal(preview.getMinutes(), 5);
});
