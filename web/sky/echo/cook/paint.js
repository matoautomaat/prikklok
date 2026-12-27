// COOKING: which file draws which dish, and where the lens stands for it.
//   paintCook(dish, V, A)   V: game.js, A: what every painter of the small acts gets (../acts/paint.js)      FRAME[dish] = { from, to, high, wide, turn, at(V), near(V) }  as LENS there; near: how much closer it looks
import { paintNoodles } from './noodles.js';
export const COOKS = { noodles: paintNoodles };
export const FRAME = { noodles: { from: [0.14, 1.80, 0.94], to: [0.0, 1.08, 0.42], high: 0.80, wide: 0.62, turn: true, at: V => (V.n === 'top' || V.n === 'shake' && V.phase === 'end' ? 0.20 : -0.06), near: V => (V.n === 'top' ? 0.72 : V.tier === 0 && V.why === 'mess' ? 1.25 : 1) } };
export const paintCook = (dish, V, A) => COOKS[dish](V, A);
