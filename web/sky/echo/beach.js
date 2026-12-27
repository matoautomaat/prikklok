// WOLKENTUIN: Coral Beach on Ebbstone Coast. The sand and the sea are there as soon as you are in this land; the things, the people, the music and the games come when you walk up to it.
//   const B = createBeach(X)     X: what every living part gets (main.js)     B.near B.busy B.view B.word as in echo/resto.js     B.update(dt, fighting) B.pose(at, X) B.hands(r) B.stop() B.mate(F, V, dt)
// The plan: places/skerry_beach.js. Files: echo/beach/ sea, build (things), people, rally (the game over the net), play (what you do), party (music, balls to kick, crabs).
import { createSea } from './beach/sea.js';
import { nameplate, wharfSign } from './beach/sign.js';
import { BOX } from '../places/skerry_beach.js';
const NEAR = 62, FAR = 74; // metres from the middle of the beach: from here everything comes, from there it is no longer drawn (the frost side has its own things to draw)

export function createBeach(X) {
  const { C, w, me } = X, S = createSea({ C, w }), cx = (BOX.x0 + BOX.x1) / 2, cz = 54, plate = nameplate(w.look), post = wharfSign({ C, w, plate }); S.land = C.solids.find(s => s.kind === 'land');
  let L = null, M = null, table = null, crowd = null, Y = null, Z = null, E = null, J = null, busy = false, dead = false, wait = 0;
  async function come() {
    busy = true; try {
      const [b, y, z, e] = await Promise.all([import('./beach/build.js'), import('./beach/play.js'), import('./beach/party.js'), import('./beach/pier.js')]); if (dead) return; L = b.createThings({ C, w, plate }); Y = y.createPlay({ X, L, S, crowd: () => crowd, dj: () => Z?.dj, match: () => M }); E = e.createEve(w); Z = z.createParty({ X, L, S, crowd: () => crowd });
      const q = await import('./beach/people.js'); if (dead) return; const n = await q.createPeople({ C, w, L, t: X.t, ui: X.root, quiet: () => !!(Y?.busy || X.sit), now: () => X.same?.now?.() ?? Date.now() }); if (dead) return n.dispose(); const v = await import('./beach/volley_play.js'); if (dead) return n.dispose(); crowd = n; Z.join(n); import('./beach/joy.js').then(j => { if (!dead) J = j.createJoy({ X, crowd: () => crowd, busy: () => Y?.busy }); }, e => console.warn('sky: nobody cheers', e?.message)); /* the princess is home */ M = v.createMatch({ X, L, crowd: () => crowd }); n.match = M; if (table) M.join(table); /* the match over the net */
    } catch (e) { console.warn('sky: the beach stays empty', e?.message); wait = 20; } busy = false;
  }
  return {
    S, get L() { return L; }, get crowd() { return crowd; }, get play() { return Y; }, get party() { return Z; }, get joy() { return J; },
    get near() { return Y?.near || null; }, get busy() { return Y?.busy || ''; }, get view() { return Y?.view || null; }, get word() { return Y?.word || ''; }, get pace() { return Y?.pace || 1; },
    update(dt, fighting = false) {
      S.rim(); S.update(dt); post.see(me); const d = Math.hypot(me.x - cx, me.z - cz); if (wait > 0) wait -= dt; if (!L && !busy && d < NEAR && !(wait > 0)) come(); if (!L) return;
      const on = d < FAR; L.root.visible = on; crowd?.show(on); if (!on) { J?.update(dt, { on: false }); M?.stop(); E.sun.visible = false; Y?.away(dt); return Z?.rest(dt); } const night = w.look.U.night.value; L.update(dt, S.t, night, S.level(), me); { const k = E.update(dt, X.sky?.(), me); S.eve(k, E.dir); } M?.update(dt); Y?.update(dt, S.level(), fighting); Z?.update(dt, night, fighting);
      crowd?.update(dt, S.t, { me, night, hour: X.sky?.()?.hour ?? .4, sea: S.level(), dance: X.dance?.()?.dance && Math.hypot(me.x + 78, me.z - 51) < 14 ? X.dance().dance : '', mates: [...(X.friends?.()?.figs?.values() || [])].filter(F => F.o?.x != null).map(F => ({ x: F.o.x, z: F.o.z, F })) }); J?.update(dt, { fighting });
    },
    games: { join(o) { table = o; M?.join(o); } }, get match() { return M; },
    pose(at, x) { Y?.pose(at, x); M?.pose(at, x); Y?.late(); }, hands(r) { Y?.hands(r); }, stop() { Y?.stop(); }, mate(F, V, dt) { if (!M?.mate(F, V)) Y?.mate(F, V, dt); },
    dispose() { dead = true; J?.dispose(); M?.dispose(); Z?.dispose(); E?.dispose(); Y?.dispose(); crowd?.dispose(); L?.dispose(); S.dispose(); post.dispose(); plate.dispose(); },
  };
}
