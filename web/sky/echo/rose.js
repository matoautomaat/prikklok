// WOLKENTUIN: the Hundred-Year Night, Elowen's story in the land of the haunted house. This small file only fetches the conductor (rose/run.js) and passes on what the
// game asks of it. The rules: rules/rose.js, the words: rose/texts.js, the places: rose/places.js, one file for every part: rose/*.js. The story: docs/stories/hundred-year-night.md
//   createRose(X) (X.land, X.busy) -> { near (for the button), view (for the camera), run (nobody starts a fight), asks, hands, fell(), stop(), update(dt), late(dt), dispose() }
import { fresh } from './rules/rose.js';
export function createRose(X) {
  const { store, land = 'isles', busy = () => false } = X, state = () => fresh(store.state.tales?.rose, store.now()); let R = null, coming = false, wait = 0, gone = false;
  async function fetchIt() { coming = true; try { const m = await import('./rose/run.js'); if (!gone) R = m.createRun(X, { busy, state }); } catch (e) { console.warn('sky: without the rose quest', e?.message); wait = 20; } coming = false; }
  return {
    get near() { return R?.near ?? null; }, get view() { return R?.view ?? null; }, get asks() { return !!R?.asks; }, get run() { return !!R?.run; }, get hands() { return !!R?.hands; }, get conductor() { return R; }, stop() { R?.stop(); }, late(dt) { R?.late(dt); },
    update(dt) { if (land !== 'haunt') return; if (!R && !coming && store.state.started && (wait -= dt) <= 0) fetchIt(); R?.update(dt); },
    dispose() { gone = true; R?.dispose(); },
  };
}
