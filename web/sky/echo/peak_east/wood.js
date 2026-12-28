// The Daughter's Back: its pines. Tall ones at the snow line, dwarfs that the wind has bent where nothing else will stand (echo/pinery.js makes them).
import { trunkOf } from '../pinery.js';
export function layPines({ E, g, low, part, flat }, P) {
  part(flat, low ? 130 : 175, M => E.PINES.forEach(([x, z, s, snow, dwarf], i) => { const how = dwarf ? 'dwarf' : null, y = g(x, z) - .05; M.put(trunkOf(i, s, snow, low, how), 0xffffff, x, y, z, { own: true }); P.tree(x, y, z, { i, s, snow, how }); }));
}
