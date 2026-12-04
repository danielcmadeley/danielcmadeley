/**
 * Real-world daylight for the village: the sun's elevation for the visitor's
 * time and approximate location, turned into a colour grade and lamp level.
 * Location comes from the device's time zone, so no permission prompt is needed.
 * Kept free of Phaser and the DOM so Node tests can load it directly.
 */

/** Representative coordinates for common time zones: [latitude, longitude]. */
const zones: Record<string, [number, number]> = {
  "Europe/London": [51.5, -0.13], "Europe/Dublin": [53.35, -6.26], "Europe/Lisbon": [38.7, -9.14],
  "Europe/Paris": [48.86, 2.35], "Europe/Madrid": [40.4, -3.7], "Europe/Berlin": [52.5, 13.4],
  "Europe/Amsterdam": [52.37, 4.9], "Europe/Brussels": [50.85, 4.35], "Europe/Zurich": [47.37, 8.54],
  "Europe/Rome": [41.9, 12.5], "Europe/Vienna": [48.21, 16.37], "Europe/Prague": [50.08, 14.44],
  "Europe/Stockholm": [59.33, 18.07], "Europe/Oslo": [59.91, 10.75], "Europe/Copenhagen": [55.68, 12.57],
  "Europe/Helsinki": [60.17, 24.94], "Europe/Warsaw": [52.23, 21.01], "Europe/Athens": [37.98, 23.73],
  "Europe/Istanbul": [41.01, 28.98], "Europe/Moscow": [55.76, 37.62],
  "America/New_York": [40.71, -74.0], "America/Toronto": [43.65, -79.38], "America/Chicago": [41.88, -87.63],
  "America/Denver": [39.74, -104.99], "America/Phoenix": [33.45, -112.07], "America/Los_Angeles": [34.05, -118.24],
  "America/Vancouver": [49.28, -123.12], "America/Anchorage": [61.22, -149.9], "Pacific/Honolulu": [21.31, -157.86],
  "America/Mexico_City": [19.43, -99.13], "America/Bogota": [4.71, -74.07], "America/Lima": [-12.05, -77.04],
  "America/Sao_Paulo": [-23.55, -46.63], "America/Argentina/Buenos_Aires": [-34.6, -58.38],
  "Africa/Lagos": [6.52, 3.38], "Africa/Cairo": [30.04, 31.24], "Africa/Nairobi": [-1.29, 36.82],
  "Africa/Johannesburg": [-26.2, 28.05], "Asia/Dubai": [25.2, 55.27], "Asia/Kolkata": [28.61, 77.21],
  "Asia/Calcutta": [28.61, 77.21], "Asia/Bangkok": [13.76, 100.5], "Asia/Singapore": [1.35, 103.82],
  "Asia/Jakarta": [-6.2, 106.85], "Asia/Hong_Kong": [22.32, 114.17], "Asia/Shanghai": [31.23, 121.47],
  "Asia/Seoul": [37.57, 126.98], "Asia/Tokyo": [35.68, 139.69], "Australia/Perth": [-31.95, 115.86],
  "Australia/Brisbane": [-27.47, 153.03], "Australia/Sydney": [-33.87, 151.21],
  "Australia/Melbourne": [-37.81, 144.96], "Pacific/Auckland": [-36.85, 174.76],
};
const regionLatitude: Record<string, number> = {
  Europe: 50, America: 38, Africa: 5, Asia: 30, Australia: -30, Pacific: -15, Atlantic: 40, Indian: -10, Antarctica: -75,
};

/**
 * Approximate [latitude, longitude] from an IANA time zone. Unknown zones fall back
 * to the region's typical latitude and a longitude from the standard UTC offset.
 */
export function locationFromTimeZone(timeZone: string, date: Date): [number, number] {
  if (zones[timeZone]) return zones[timeZone];
  const year = date.getFullYear();
  // getTimezoneOffset is larger outside daylight saving, so the max is the standard offset.
  const standard = Math.max(
    new Date(year, 0, 1).getTimezoneOffset(),
    new Date(year, 6, 1).getTimezoneOffset(),
  );
  return [regionLatitude[timeZone.split("/")[0]] ?? 40, -standard / 4];
}

/** Sun elevation in degrees (NOAA solar position approximation). */
export function sunElevation(date: Date, latitude: number, longitude: number) {
  const rad = Math.PI / 180;
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86400000);
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const g = ((2 * Math.PI) / 365) * (dayOfYear + (utcMinutes / 60 - 12) / 24);
  const equationOfTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const declination = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
    - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const solarMinutes = utcMinutes + equationOfTime + 4 * longitude;
  const hourAngle = (solarMinutes / 4 - 180) * rad;
  const lat = latitude * rad;
  const cosZenith = Math.sin(lat) * Math.sin(declination)
    + Math.cos(lat) * Math.cos(declination) * Math.cos(hourAngle);
  return 90 - Math.acos(Math.max(-1, Math.min(1, cosZenith))) / rad;
}

/** Colour grade by sun elevation: multiplied over the world. */
const grades: [elevation: number, rgb: [number, number, number]][] = [
  [12, [255, 255, 255]], // day
  [5, [255, 244, 226]], // golden hour
  [0, [255, 214, 182]], // sunset: warm but light, so grass stays green
  [-4, [200, 186, 204]], // afterglow: a hint of lilac, not enough to turn paths mauve
  [-8, [108, 126, 160]], // blue hour
  [-14, [52, 78, 98]], // night, toward the book's deep green
];

export type Phase = "day" | "golden" | "sunset" | "dusk" | "night";
export interface Lighting {
  elevation: number;
  /** 0xRRGGBB colour to multiply over the scene. */
  tint: number;
  /** 0 (off) to 1 (fully on) for lamps and lit windows. */
  lamps: number;
  phase: Phase;
}

export function lightingFor(elevation: number): Lighting {
  let rgb = grades[grades.length - 1][1];
  if (elevation >= grades[0][0]) rgb = grades[0][1];
  else
    for (let i = 0; i < grades.length - 1; i++) {
      const [e0, c0] = grades[i], [e1, c1] = grades[i + 1];
      if (elevation <= e0 && elevation >= e1) {
        const t = (e0 - elevation) / (e0 - e1);
        rgb = c0.map((c, k) => Math.round(c + (c1[k] - c) * t)) as [number, number, number];
        break;
      }
    }
  const lamps = Math.max(0, Math.min(1, (3 - elevation) / 7));
  const phase: Phase = elevation >= 12 ? "day" : elevation >= 3 ? "golden"
    : elevation >= -3 ? "sunset" : elevation >= -10 ? "dusk" : "night";
  return { elevation, tint: (rgb[0] << 16) | (rgb[1] << 8) | rgb[2], lamps, phase };
}

/**
 * The current time, honouring a `?time=HH:MM` preview override (today's date,
 * device time zone) so any time of day can be checked.
 */
export function villageNow(search = typeof location === "undefined" ? "" : location.search) {
  const now = new Date();
  // URLSearchParams writes the colon as %3A when the village tidies ?place= out of the address.
  const match = /(?:^|[?&])time=(\d{1,2})(?::|%3A)?(\d{2})/i.exec(search);
  if (match) now.setHours(Number(match[1]) % 24, Number(match[2]) % 60, 0, 0);
  return now;
}

/** Lighting for a moment at the device's location. */
export function lightingAt(date: Date, timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const [latitude, longitude] = locationFromTimeZone(timeZone, date);
  return lightingFor(sunElevation(date, latitude, longitude));
}
