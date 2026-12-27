// WOLKENTUIN, the Hundred-Year Night, a part: THE HOUSE (step 3): five candles, the ghosts at the long table, one chair too many. The scene: house_scene.js, words and places: house_plan.js
//   create(K) -> { set(s), near, update(dt), dispose() }     set(s): in every picture while it is this step; s.c: the candles that burn, s.s: STEP.candles, or STEP.dream when all five burn
//   near: the way into the dream, once the chair without a name has been looked at. The candles have their buttons in the scene; is the house not there, then they come from here
import { STEP, ALL } from '../rules/rose.js';
import { PLACES } from './places.js';
import { hang } from './house_part.js';
const seen = new WeakSet(); // who saw the chair, and came back out of the dream half way
export function create(K) {
  let s = null; const H = hang(K, 3, {
    told: seen.has(K), lit: () => { const v = K.state(); return v.s >= STEP.dream ? ALL : v.c; } /* the state itself: `s` is one picture old right after a candle */, async done() { seen.add(K); },
    async light(i) { const r = await K.call('light', { i, at: [+K.me.x.toFixed(2), +K.me.z.toFixed(2)] }); if (!r.ok) throw Error(r.why); },
  });
  return {
    get story() { return H.story; }, set(v) { s = v; H.set(true); }, get near() {
      if (!s) return null; if (s.s === STEP.dream) return H.on && !seen.has(K) ? null : K.offer('dream', PLACES.bed, 3, 'hand', 'b_dream', 'name', () => K.dream()); if (H.on) return null;
      let best = null; PLACES.candles.forEach((q, i) => { const o = s.c & 1 << i ? null : K.offer('light' + i, q, 2.4, 'lantern', 'b_light', 'candle', () => K.send('light', { i })); if (o && !(best && best.d <= o.d)) best = o; }); return best;
    }, update() { H.update(); }, dispose() { s = null; H.dispose(); },
  };
}
