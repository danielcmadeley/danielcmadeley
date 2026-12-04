// Where each district's map is cut from, and the country around them. Shared by fetch.mjs and the
// map generators. `centre` is [longitude, latitude]; `mpt` is metres per 16px tile, chosen per city so
// the landmark, its square and the river all fit in the 64×36-tile district.
export const W = 64, H = 36;
const box = ([lon, lat], mpt) => {
  const dx = (W / 2) * mpt / (111320 * Math.cos((lat * Math.PI) / 180)), dy = (H / 2) * mpt / 110540;
  return [lon - dx, lat - dy, lon + dx, lat + dy].map(v => Math.round(v * 1e6) / 1e6);
};
// Each district is centred just above its landmark, at 12–13 m a tile: close enough that city blocks
// have room for terraces, yards and pavements, and a short walk covers the old centre.
const place = (id, landmark, mpt = 12, [ox, oy] = [0, 0]) => {
  const centre = [landmark[0] + (ox * mpt) / (111320 * Math.cos((landmark[1] * Math.PI) / 180)), landmark[1] + ((3 - oy) * mpt) / 110540];
  return { id, centre, mpt, landmark, bbox: box(centre, mpt) };
};

/** `landmark` is the real point the landmark stands on: the painted plate's base sits there. The optional
 * offset, in tiles, moves the view so the river or the station is in frame. */
export const districts = [
  place("derby", [-1.4776, 52.9253], 12, [6, 2]),        // the Derwent to the east
  place("nottingham", [-1.1496, 52.9534], 12, [0, 3]),   // down to the Lace Market
  place("leeds", [-1.5491, 53.7999], 13, [0, 4]),        // Briggate and the Aire to the south
  place("cardiff", [-3.1812, 51.4826], 12, [-4, 2]),     // Bute Park and the Taff to the west
  place("reading", [-0.9653, 51.4563], 12, [-3, 2]),     // the Kennet and the abbey quarter
  place("london", [-0.1246, 51.5006], 13, [6, 0]),       // the Thames to the east
  place("oxford", [-1.2540, 51.7534], 12, [0, 3]),       // Broad Street, the High and Christ Church
];

/** Local tile coordinates (fractional) of a [lon, lat] inside a district. */
export const toTile = (d, [lon, lat]) => [
  W / 2 + (lon - d.centre[0]) * 111320 * Math.cos((d.centre[1] * Math.PI) / 180) / d.mpt,
  H / 2 + (d.centre[1] - lat) * 110540 / d.mpt,
];

export const country = {
  bbox: [-3.8, 51.2, 0.5, 54.05],
  rivers: ["Severn", "Thames", "Trent", "Aire", "Derwent", "Dove", "Kennet", "Taff", "Cherwell", "Soar", "Wye",
    "Calder", "Don", "Ouse", "Windrush", "Evenlode", "Usk", "Wharfe", "Tame", "Colne", "Lea", "Thame", "Ock", "Rhymney", "Ely", "Avon"],
  coasts: [[-3.8, 51.2, -2.3, 51.78], [-1.0, 53.55, 0.5, 54.05], [0.1, 51.35, 0.5, 51.62]],
  // Real places with no OSM geometry worth fetching at this scale.
  airports: [
    { name: "Heathrow", at: [-0.4543, 51.4700], heading: 0 },
    { name: "East Midlands Airport", at: [-1.3283, 52.8311], heading: 0 },
    { name: "Birmingham Airport", at: [-1.7480, 52.4539], heading: 90 },
    { name: "Cardiff Airport", at: [-3.3433, 51.3967], heading: 0 },
    { name: "Leeds Bradford Airport", at: [-1.6606, 53.8659], heading: 90 },
  ],
  forests: [
    { name: "Sherwood Forest", at: [-1.07, 53.20], r: [9, 6] },
    { name: "Forest of Dean", at: [-2.55, 51.79], r: [6, 8] },
    { name: "Chiltern Hills", at: [-0.85, 51.68], r: [14, 7] },
    { name: "Wyre Forest", at: [-2.38, 52.38], r: [5, 4] },
    { name: "Cannock Chase", at: [-2.00, 52.75], r: [6, 4] },
    { name: "The National Forest", at: [-1.55, 52.76], r: [7, 4] },
    { name: "Wychwood", at: [-1.53, 51.86], r: [4, 3] },
    { name: "Savernake Forest", at: [-1.66, 51.40], r: [5, 3] },
  ],
  sights: [
    { name: "Didcot cooling towers", at: [-1.267, 51.62], kind: "towers" },
    { name: "Ratcliffe power station", at: [-1.255, 52.866], kind: "towers" },
    { name: "Drax", at: [-0.996, 53.737], kind: "towers" },
    { name: "Silverstone", at: [-1.017, 52.072], kind: "track" },
    { name: "Severn crossing", at: [-2.70, 51.575], kind: "bridge" },
  ],
};
