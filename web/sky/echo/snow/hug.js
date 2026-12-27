// WOLKENTUIN, the snow quest: she kneels down in the snow and puts her arms round her snowman. One gesture for her own body, at the singing stones (wood.js).
import { MOVES, LONG, G } from '../folk_moves.js';
import { keys } from './moves.js';
export function hug(P, g, t, { hand }) {
  const k = keys(t, [0, 0], [.75, 1], [3.1, 1], [3.8, 0]), a = keys(t, [.25, 0], [.95, 1], [2.9, 1], [3.5, 0]), rock = Math.sin(t * 2.6) * a;
  for (const i of [0, 1]) hand(g, i, -.27 + .13 * a, .98 + .10 * a, .20 + .26 * a, 'open', .15);
  g[G.up] -= .56 * k; g[G.fz] -= .02 * k; if (k > .02) g[G.free] = 0; g[G.lean] = .30 * k; g[G.hp] = .20 * a; g[G.hr] = .12 * a + .03 * rock; g[G.roll] = .03 * rock; P.face = a > .6 && t < 2.6 ? 'shut' : 'happy';
}
export const teachHug = () => { (MOVES.eira ||= { ...MOVES.any }).hug = hug; LONG.hug = 3.8; };
