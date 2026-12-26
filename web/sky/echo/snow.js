// WOLKENTUIN: the girl in the cage, her snowman and the palace of ice. This small file only looks whether something of it is near; the conductor (snow/run.js)
// and its parts are fetched then. The rules: rules/snow.js, the words: snow/texts.js, the places: snow/places.js.
//   createSnow(X) (X.land, X.busy) -> { near (for the button), view (for the camera), run (nobody starts a fight), holds() (he stays away), fell(r), stop(), update(dt), dispose() }
import { fresh } from './rules/snow.js';
const HERE = { peak: [-68, -14, 75], isles: [-52, 6, 62], skerry: [-83, -222, 1e9] }; // where, and from how far
export function createSnow(X) {
  const { store, me, land = 'isles', busy = () => false } = X, state = () => fresh(store.state.tales?.snow, store.now()); let R = null, M = null, coming = false, wait = 0, gone = false, left = null;
  const wanted = () => { if (R) return true; const s = state(); if (s.e === 1 || s.b === 1) return true; const h = HERE[land]; if (!h || land === 'peak' && s.e || land === 'isles' && (s.b || s.until)) return false; return Math.hypot(me.x - h[0], me.z - h[1]) < h[2]; };
  async function fetchIt() { coming = true; try { const m = await import('./snow/run.js'); if (!gone) { R = m.createRun(X, { land, busy, state }); if (left) R.fell(left); } } catch (e) { console.warn('sky: without the snow quest', e?.message); wait = 20; } coming = false; }
  if (HERE[land]) import('./snow/marks.js').then(m => { if (!gone) M = m.createMarks(X, { land, state }); }).catch(() => {});
  return {
    get near() { return R?.near ?? null; }, get view() { return R?.view ?? null; }, get asks() { return !!R?.asks; }, /* a question with two answers: no other button beside it */ get run() { return !!R?.run; }, get her() { return !!R?.her; }, get level() { return R?.level ?? 0; }, get conductor() { return R; },
    holds: () => land === 'peak' && (state().key === 1 || !!R?.calm), /* and until you have left the yard with her */ fell(r) { left = r; R?.fell(r); }, stop() { R?.stop(); }, late(dt) { R?.late?.(dt); },
    update(dt) { if (!R && !coming && (wait -= dt) <= 0) { wait = .5; if (wanted()) fetchIt(); } R?.update(dt); },
    dispose() { gone = true; R?.dispose(); M?.dispose(); },
  };
}
