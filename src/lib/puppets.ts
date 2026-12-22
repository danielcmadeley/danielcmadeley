// The homepage robots. Each painting has its robot's head and working arm cut out as separate
// layers. `box` is where a layer sits in the 1500 px painting. `joint` is where it turns, in the
// room's 1000 by 1000 space. With no transform, the layers add up to the original painting.
export type Part = { name: string; box: [number, number, number, number]; joint: [number, number] };
export type Puppet = { eyes: [number, number][]; facing: 1 | -1; parts: Part[]; body?: Part };

export const puppets: Record<string, Puppet> = {
  roof: { facing: 1, eyes: [[496, 272], [516, 272]], parts: [
    { name: 'arm', box: [709, 195, 447, 396], joint: [520, 338] },
    { name: 'hand', box: [723, 525, 40, 37], joint: [494, 362] },
    { name: 'head', box: [667, 327, 124, 135], joint: [487, 306] } ] },
  forces: { facing: 1, eyes: [[174, 666], [199, 658]], parts: [
    { name: 'arm', box: [133, 1109, 74, 215], joint: [126, 751] },
    { name: 'head', box: [157, 900, 167, 183], joint: [169, 718] } ] },
  analysis: { facing: -1, eyes: [[827, 685], [848, 690]], parts: [
    { name: 'arm', box: [1124, 1117, 236, 110], joint: [894, 766] },
    { name: 'head', box: [1221, 947, 147, 162], joint: [860, 736] } ] },
  constraints: { facing: 1, eyes: [[210, 607], [240, 604]], parts: [
    { name: 'arm', box: [327, 937, 218, 136], joint: [228, 696] },
    { name: 'head', box: [193, 764, 196, 232], joint: [191, 662] } ] },
  spreadsheet: { facing: 1, eyes: [[157, 660], [177, 653]], parts: [
    { name: 'arm', box: [159, 1109, 188, 107], joint: [120, 753] },
    { name: 'head', box: [123, 900, 169, 181], joint: [148, 721] } ] },
  fabrication: { facing: -1, eyes: [[816, 670], [845, 674]], parts: [
    { name: 'arm', box: [1059, 1110, 293, 111], joint: [905, 787] },
    { name: 'head', box: [1200, 894, 167, 188], joint: [857, 717] } ] },
  check: { facing: -1, eyes: [[792, 663], [820, 664]], parts: [
    { name: 'arm', box: [1020, 907, 267, 339], joint: [848, 772] },
    { name: 'head', box: [1166, 841, 183, 227], joint: [848, 706] } ] },
  hall: { facing: -1, eyes: [[654, 624], [678, 630]],
    body: { name: 'body', box: [941, 1005, 144, 326], joint: [679, 882] },
    parts: [
      { name: 'leg', box: [839, 1165, 158, 95], joint: [652, 784] },
      { name: 'arm', box: [859, 941, 95, 115], joint: [634, 698] },
      { name: 'arm2', box: [1061, 959, 116, 122], joint: [711, 709] },
      { name: 'head', box: [951, 884, 154, 142], joint: [677, 679] } ] },
};
