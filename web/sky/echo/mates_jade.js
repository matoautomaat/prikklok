// WOLKENTUIN, playing together: the glimpse of the green dragon round a friend who whirls (51 Whirl), as the others see it: the very one he has himself (combat/jade_whirl.js), fetched when the first friend casts it.
// At most MOST at a time (one on a small phone); whoever comes after that has the rings of mates_bright.js, which everybody keeps. Only a picture: nothing here touches a fight.
//   const D = createJades(w, floor)     D.event(F, e, foe, ramp)     D.draw(dt, shown, low)     D.drop(F)   D.hide()   D.dispose()
import { SPELLS } from './rules/spells.js';
const S = SPELLS[51], of = (l, rank) => l[Math.max(0, Math.min(l.length, rank || 1) - 1)]; export const MOST = 2;
export function createJades(w, floor = null) {
  const all = [], way = { x: 0, y: 0, z: 0, ground: (x, z, y) => { const g = floor ? floor(x, z, y) : y; return Number.isFinite(g) && Math.abs(g - y) < 1.6 ? g : y; }, ramp: null }; let make = null, asked = null, gone = false, few = false, late = null; // late: the first one of all, cast while its body was still on its way: it joins him halfway
  const load = () => asked ||= import('../combat/jade_whirl.js').then(m => { if (!gone) make = m.createWhirl; }).catch(() => { asked = null; }), his = F => all.find(q => q.F === F);
  function event(F, e, foe = null, ramp = null) {
    const q = his(F); if (e.stage === 'wind' || e.stage === 'start') {
      load(); if (e.stage === 'wind') return; if (!make) { late = { F, e, foe, ramp, t: 0 }; return; } const o = q || all.find(q => !q.F) || (all.length < (few ? 1 : MOST) ? all[all.push({ J: make(w.scene), F: null }) - 1] : null); if (!o) return;
      o.F = F; o.t = S.wind / 60; o.ramp = ramp; o.J.begin({ reach: of(S.reach, e.rank), rank: e.rank || 1, face: foe && Number.isFinite(foe.x) ? Math.atan2(foe.x - F.x, foe.z - F.z) : e.yaw || 0 });
    } else if (q && (e.stage === 'pulse' || e.stage === 'peak')) q.J.hit(); else if (e.stage === 'break' || e.stage === 'end') { if (late?.F === F) late = null; if (q) { q.t = null; q.J.off(); } }
  }
  function draw(dt, shown, low) {
    few = low; if (late) { late.t += dt; const l = late; if (l.t > 1.3) late = null; else if (make) { late = null; event(l.F, l.e, l.foe, l.ramp); const q = his(l.F); if (q) q.t += l.t; } }
    for (const q of all) { if (!q.F) continue; if (!shown(q.F)) { q.J.clear(); q.F = null; continue; } if (q.t !== null) { q.t += dt; if (!q.F.fight || q.F.fight.over) { q.t = null; q.J.off(); } else if (q.t > S.busy / 60) q.t = null; }
      way.x = q.F.x; way.y = q.F.y; way.z = q.F.z; way.ramp = q.ramp; way.narrow = w.camera?.aspect < 1; q.J.step(dt, q.t, way); if (!q.J.on) q.F = null; }
  }
  const hide = () => { late = null; for (const q of all) { q.J.clear(); q.F = null; } };
  return { event, draw, hide, get all() { return all; }, drop(F) { if (late?.F === F) late = null; const q = his(F); if (q) { q.J.clear(); q.F = null; } }, dispose() { gone = true; for (const q of all) q.J.dispose(); all.length = 0; } };
}
