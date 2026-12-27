// COOKING: which file draws which dish, and where the lens stands for it.
//   paintCook(dish, V, A)   V: game.js, A: what every painter of the small acts gets (../acts/paint.js)      FRAME[dish] = { from, to, high, wide, turn, at(V, upright), near(V), rise(V) }  as LENS there; near: how much closer it looks
import { paintNoodles } from './noodles.js';
import { TABLE } from './table.js';
import { paintWok } from './wok.js';
export const COOKS = { noodles: paintNoodles, ...TABLE, wok: paintWok };
const RISE = V => (V.tier === 0 && V.why === 'mess' ? 0.42 : 0); // up to your face
const MESS = V => (V.tier === 0 && V.why === 'mess' ? 1.7 : 1);
export const FRAME = { noodles: { from: [0.14, 1.80, 0.94], to: [0.0, 1.19, 0.36], high: 1.0, wide: 0.86, turn: true, at: (V, up) => (V.n === 'top' || V.n === 'shake' && V.phase === 'end' ? 0.25 : up ? -0.18 : -0.06), rise: RISE, near: V => (V.n === 'top' ? 0.72 : MESS(V)) },
  fold: { from: [0.24, 1.48, 1.08], to: [0.03, 0.99, 0.50], high: 0.52, wide: 0.44, turn: true, rise: RISE, near: MESS }, cut: { from: [-0.24, 1.52, 0.86], to: [-0.10, 0.98, 0.42], high: 0.60, wide: 0.56, rise: RISE, near: MESS },
  tea: { from: [0.18, 1.46, 0.82], to: [-0.05, 1.01, 0.38], high: 0.42, wide: 0.36, rise: RISE, near: MESS }, bubble: { from: [0.18, 1.46, 0.84], to: [-0.03, 1.05, 0.38], high: 0.52, wide: 0.38, rise: RISE, near: MESS }, juice: { from: [0.12, 1.46, 0.82], to: [-0.11, 1.02, 0.39], high: 0.50, wide: 0.40, rise: RISE, near: MESS },
  wok: { from: [1.02, 1.80, 0.02], to: [-0.02, 1.12, 0.50], high: 1.0, wide: 0.72, rise: V => (V.n === 'plate' ? -0.24 : RISE(V)), near: V => (V.n === 'plate' ? 0.95 : V.n === 'toss' ? 1.1 : V.tier === 0 && V.why === 'mess' ? 1.3 : 0.85) },
};
export const paintCook = (dish, V, A) => COOKS[dish](V, A);
