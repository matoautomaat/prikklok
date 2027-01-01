// The Daughter's Back: its pines. Tall ones at the snow line, dwarfs that the wind has bent where nothing else will stand (echo/pinery.js makes them).
import { trunkOf } from '../pinery.js';
export function layPines({ E, g, low, part, flat }, P) {
  const all = E.PINES.map(([x, z, s, snow, dwarf], i) => ({ x, y: g(x, z) - .05, z, i, s, snow, how: dwarf ? 'dwarf' : null })); for (const { x, y, z, i, s, snow, how } of all) P.tree(x, y, z, { i, s, snow, how });
  part(flat, low ? 130 : 175, (M, l) => { for (const { x, y, z, i, s, snow, how } of l) M.put(trunkOf(i, s, snow, low, how), 0xffffff, x, y, z, { own: true }); }, true, all);
}
