// WOLKENTUIN, the Hundred-Year Night, a part: THE HOUSE (step 3): five candles, the ghosts at the long table, one chair too many. Owner: the hero session. This is a plain stand-in.
//   create(K) -> { set(s), near, update(dt), late(dt)?, view?, dispose(), ready? }
//   set(s): in every picture while it is this step; s.c: the candles that burn (bits, the order of PLACES.candles), s.s: STEP.candles, or STEP.dream when all five burn. She lies on PLACES.bed (the conductor puts her there)
//   near: the thing for the button, or null: K.offer(...). A candle: K.send('light', { i }). When all burn: K.dream() takes you into the dream
import { STEP } from '../rules/rose.js';
import { PLACES } from './places.js';
export function create(K) {
  let s = null; return { stub: true, set(v) { s = v; }, get near() {
    if (!s) return null; if (s.s === STEP.dream) return K.offer('dream', PLACES.bed, 3, 'hand', 'b_dream', 'name', () => K.dream());
    let best = null; PLACES.candles.forEach((q, i) => { const o = s.c & 1 << i ? null : K.offer('light' + i, q, 2.4, 'lantern', 'b_light', 'candle', () => K.send('light', { i })); if (o && !(best && best.d <= o.d)) best = o; }); return best;
  }, update() {}, dispose() { s = null; } };
}
