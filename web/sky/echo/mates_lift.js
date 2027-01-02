// WOLKENTUIN, playing together: a friend carries somebody of this land (carry.js, carry_folk.js). His page says only who: 'carry.village.v06'. The same person lives on your page too, so it is YOUR copy that goes
// into his arms: nobody new is drawn, and for as long as he carries them they are gone from your village as well. Afterwards they walk home here by the same way as the ones you put down yourself.
//   const M = createMatesLift({ w })   M.before(F, dt)  before he is drawn   M.after(F, dt)  after it   M.update(L)  who is not here any more   M.hide()  M.dispose()      w.carry: your own carry.js
import { createHold } from './carry_pose.js';
import { doingOf } from './mates_say.js';
export const MOST = 2, FAR = 34; // so many friends with somebody in their arms at once; metres: further off he walks with empty arms
const WHO = /^carry\.([a-z]+\.[a-z0-9][a-z0-9._-]*)$/i, { sin, cos, min, max, PI } = Math;
export const lifted = P => WHO.exec((P?.tale && P.track ? doingOf(P).what : P?.doing?.what) || '')?.[1] || ''; // the word of another page: a person of this land, or nobody (carry_folk.js: find)
export function createMatesLift({ w }) {
  const held = new Map(), tries = new Map(), spare = []; let T = 0; // F -> { id, a, s, hold, k, up, y }
  const beside = F => { const y = F.o?.yaw || 0; return { x: F.x + sin(y + 0.5) * 0.85, y: F.y, z: F.z + cos(y + 0.5) * 0.85, yaw: y + PI + 0.5 }; };
  const stand = (a, q) => { a.fresh = a.born = true; a.hy = undefined; a.set(q.x, q.y, q.z, q.yaw); a.play('idle'); };
  function let_(F) { const h = held.get(F); if (!h) return; held.delete(F); if (F.X?.body === h.hold.body) F.X.body = null; if (h.up) h.hold.off(); spare.push(h.hold); const Y = w.carry; if (!Y || h.Y !== Y) return; Y.lifts.mine(() => { if (h.up) stand(h.a, h.at || beside(F)); Y.giveBack(h.s); })(); }
  const M = {
    before(F, dt) {
      const Y = w.carry, id = lifted(F.P), h = held.get(F), can = Y && F.c && F.d < FAR + (h ? 4 : 0) && !(F.fight && !F.fight.over) && !F.riding && !F.film; if (h && (!can || h.Y !== Y || !h.a.on)) return let_(F);
      if (!h) { if (!id || !can || held.size >= MOST || (tries.get(F) ?? -1) > T) return; tries.set(F, T + 0.5); const s = Y.lendTo(id); if (s) held.set(F, { id, s, a: s.a, Y, hold: spare.pop() || createHold(), k: 0, up: false }); return; }
      const mine = id === h.id; Y.lifts.mine(() => {
        if (!h.up) { if (!mine) return let_(F); if (!h.hold.ready(h.a, 2.5)) return; h.up = true; h.hold.take(F.c, h.a); h.a.mood('happy'); } h.hold.glide += ((F.p?.glide ? 1 : 0) - h.hold.glide) * min(1, dt * 7);
        if (mine && !h.at) h.k = h.hold.k = min(1, h.k + dt / 0.8); else { if (!h.at) h.hold.down(h.at = beside(F)); h.k = h.hold.k = max(0, h.k - dt / 0.5); if (h.k <= 0) return let_(F); }
        F.X.body = h.hold.body; F.X.face = 'happy';
      })();
    },
    after(F, dt) { const h = held.get(F); if (!h?.up) return; h.Y.lifts.mine(() => { h.hold.place(dt); h.Y.lifts.again(h.a, dt); })(); },
    update(L, dt) { T += dt; for (const F of held.keys()) if (!L.includes(F)) let_(F); if (tries.size > 24) tries.clear(); },
    hide() { for (const F of [...held.keys()]) let_(F); }, get held() { return held; }, dispose() { M.hide(); },
  }; return M;
}
