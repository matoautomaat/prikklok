// WOLKENTUIN: the girl in the cage, her snowman and the palace of ice. This small file only looks whether something of it is near; the conductor (snow/run.js)
// and its parts are fetched then. The rules: rules/snow.js, the words: snow/texts.js, the places: snow/places.js.
//   createSnow(X) (X.land, X.busy) -> { near (for the button), view (for the camera), run (nobody starts a fight), holds() (he stays away), fell(r), stop(), update(dt), dispose() }
import { fresh, isStanding, AT } from './rules/snow.js';
const HERE = { peak: [...AT.cage, 75], isles: [-52, 6, 62], skerry: [-83, -222, 1e9] }; // where, and from how far
// your palace stands on this coast: then the game opens with it. standsHere: is that so; ahead: its files, asked for as soon as your save is known
export const standsHere = (land, s, now) => land === 'skerry' && isStanding(s, now);
export function ahead() { for (const f of ['run', 'land', 'far', 'castle', 'marks']) import(`./snow/${f}.js`).catch(() => {}); }
const nap = ms => new Promise(r => setTimeout(r, ms));
export function createSnow(X) {
  const { store, me, land = 'isles', busy = () => false } = X, state = () => fresh(store.state.tales?.snow, store.now()); let R = null, M = null, coming = false, wait = 0, gone = false, left = null;
  const wanted = () => { if (R) return true; const s = state(); if (s.e === 1 || s.b === 1 || X.parts?.crew?.lead('e') || X.parts?.crew?.lead('b')) return true; const h = HERE[land]; if (!h || land === 'peak' && s.e || land === 'isles' && (s.b || s.until)) return false; return Math.hypot(me.x - h[0], me.z - h[1]) < h[2]; };
  async function fetchIt() { coming = true; try { const m = await import('./snow/run.js'); if (!gone) { R = m.createRun(X, { land, busy, state }); if (left) R.fell(left); } } catch (e) { console.warn('sky: without the snow quest', e?.message); wait = 20; } coming = false; }
  if (HERE[land]) import('./snow/marks.js').then(m => { if (!gone) M = m.createMarks(X, { land, state }); }).catch(() => {});
  let H = null; if (land === 'skerry') import('./snow/haze.js').then(m => { if (!gone) H = m.createHaze({ own: () => isStanding(state(), store.now()), now: () => store.now() }); }).catch(() => {}); // friends in a palace that you do not have
  return {
    get haze() { return H; }, get near() { return R?.near ?? null; }, get view() { return R?.view ?? null; }, get asks() { return !!R?.asks; }, /* a question with two answers: no other button beside it */ get run() { return !!R?.run; }, get plays() { return !!R?.wood?.on; }, /* the song of the stones */ get still() { return !!R?.wood?.still; }, get hands() { return !!R?.hands; }, /* it needs your hands: a film, the tea, the yard of the cage. In the palace itself you may carry somebody (carry.js) */ get free() { return R?.free ?? null; }, /* the princess herself, for carry.js */ get her() { return !!R?.her; }, get level() { return R?.level ?? 0; }, get conductor() { return R; }, get tea() { return R?.tea ?? null; }, /* the tea table in the hall: called through skerry.js */
    holds: () => land === 'peak' && (state().key === 1 || !!R?.calm), /* and until you have left the yard with her */ fell(r) { left = r; R?.fell(r); }, stop() { R?.stop(); }, late(dt) { R?.late?.(dt); },
    update(dt) { if (!R && !coming && (wait -= dt) <= 0) { wait = .5; if (wanted()) fetchIt(); } R?.update(dt); },
    async first(until) { // under the loading screen: the bay and the palace from afar are there before the first picture. Never longer than until (performance.now)
      for (let t = performance.now(), n = t; !gone && !R?.stands && n < until; n = performance.now()) { this.update(Math.min(.1, (n - t) / 1000)); t = n; await nap(30); } return !!R?.stands;
    },
    dispose() { gone = true; R?.dispose(); M?.dispose(); },
  };
}
