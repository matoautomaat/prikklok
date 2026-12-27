// WOLKENTUIN, the great Ebbstone Coast: three small climbs with a chest on top, each beside a stretch of the round where you walked for long with nothing to do.
// Steps for one jump each. The picture is echo/skerry/small.js (the same columns as everywhere). x east, z south
//   { id, look: basalt | ice, steps: [x, z, how wide, how high above the ground] }     the last one carries the chest
export const CLIMBS = [
  { id: 'sk_f13', look: 'basalt', steps: [[38, -7.6, .95, 1.3], [36.1, -5.2, .95, 2.6], [33.6, -6.8, 1.3, 3.8]] }, // Saltgrass, before the barred gate
  { id: 'sk_f14', look: 'ice', steps: [[27.2, -212.6, .95, 1.3], [28.6, -215.2, .95, 2.6], [31.3, -216.8, 1.3, 3.8]] }, // the Rime Flats, in the middle of the frozen floor
  { id: 'sk_f15', look: 'basalt', steps: [[216.8, -161, .95, 1.3], [219.2, -162.8, .95, 2.6], [221.8, -161.2, .95, 3.9], [223.4, -164, 1.3, 5.1]] }, // from up here you look down on the sleeping giant
];
export function layClimbs(C, post, at) {
  for (const { id, look, steps } of CLIMBS) { for (const [x, z, r, h] of steps) post(x, z, r, h, look); const [x, z, , h] = steps[steps.length - 1]; C.finds.push({ id, area: 'camp', kind: 'chest', x, y: at(x, z) + h + .05, z }); }
}
