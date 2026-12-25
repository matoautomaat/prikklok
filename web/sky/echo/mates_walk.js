// WOLKENTUIN, playing together: the companions of a friend walk along with him. Much lighter than your own (pack.js): they follow the way he went, stand by
// when he fights, help when his page says they helped, and sit down when he stays. Each page walks them by itself, so they are not on exactly the same spot
// for everybody; who they are and what they do in a fight is the same.
//   const L = createWalk({ C, w, beasts: () => parts.beasts })
//   L.update(list, dt, own)      list: [{ F, n }] friends and how many of theirs may be seen; own: you fight yourself, then they are thin      L.hide()      L.dispose()
import { floorAt } from '../sim.js';

export const STEP = 0.5, KEEP = 26, LOST = 14, SIDE = [0.75, -0.8, 0.3], BEHIND = [1.7, 2.3, 3.3], THIN = 0.45; // metres between two places of his way, how many of them, metres and one is lost; beside and behind him
const wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)), key = (P, i) => { const m = P.mates[i]; return `${P.id}|${i}|${m.species}|${m.stage}|${m.hue}`; };
export function createWalk({ C, w, beasts }) {
  const all = new Map(), used = new Set();
  function leave(o) { if (o.B) { w.scene.remove(o.B.root); o.from.free(o.B); o.B = null; } }
  function come(o, m, x, y, z) { const S = beasts(); if (!S) return; if (!S.ready(m.species)) { if (!o.asked) { o.asked = true; S.load(m.species).catch(() => {}); } return; } o.from = S; o.B = S.make(m.species, m.stage, { hue: m.hue }); w.scene.add(o.B.root); o.x = x; o.y = y; o.z = z; o.k = 0; o.say = ''; o.lazy = 0; }
  const say = (o, k) => { if (o.say === k) return; o.say = k; o.B.do(k || 'idle'); };
  function where(F, i) { // the place on his way, a little beside it
    const T = F.way, f = F.fight; if (f && !f.over && f.foes.length) { const q = f.foes[f.hero.target] || f.foes[0], a = Math.atan2(F.x - q.x, F.z - q.z) + SIDE[i] * 0.7, r = 1.5 + i * 0.5; return [F.x + Math.sin(a) * r, F.y, F.z + Math.cos(a) * r]; }
    let left = BEHIND[i], bx = F.x, by = F.y, bz = F.z, dx = Math.sin(F.o.yaw || 0), dz = Math.cos(F.o.yaw || 0); for (let j = T.length - 1; j >= 0 && left > 0; j--) { const q = T[j], l = Math.hypot(q[0] - bx, q[2] - bz) || 1e-6; dx = (bx - q[0]) / l; dz = (bz - q[2]) / l; const u = Math.min(1, left / l); left -= l; bx += (q[0] - bx) * u; by += (q[1] - by) * u; bz += (q[2] - bz) * u; }
    if (left > 0) { bx -= dx * left; bz -= dz * left; } return [bx + dz * SIDE[i], by, bz - dx * SIDE[i]];
  }
  function step(o, F, i, dt, own) {
    const [tx, ty, tz] = where(F, i), dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz), f = F.fight, foe = f && !f.over ? f.foes[f.hero.target] || f.foes[0] : null; if (d > LOST || Math.abs(ty - o.y) > 9) { o.x = tx; o.y = ty; o.z = tz; o.k = 0; } // lost: it comes in again beside him, softly
    else if (o.go ? d > 0.15 : d > 0.7) { o.go = true; const v = Math.min(9, 1.2 + d * 2.6), s = Math.min(d, v * dt); o.x += dx / d * s; o.z += dz / d * s; o.v = v; o.yaw = wrap((o.yaw ?? 0) + wrap(Math.atan2(dx, dz) - (o.yaw ?? 0)) * Math.min(1, dt * 9)); o.lazy = 0; if (o.say === 'sit') say(o, ''); }
    else { o.go = false; o.v = 0; const q = foe || F; o.yaw = wrap((o.yaw ?? 0) + wrap(Math.atan2(q.x - o.x, q.z - o.z) - (o.yaw ?? 0)) * Math.min(1, dt * 4)); o.lazy += dt; if (!foe && o.lazy > 2.5 + i) say(o, 'sit'); }
    const g = floorAt(C, o.x, o.z, Math.max(o.y, ty) + 0.7), y = g > -1e8 && Math.abs(g - ty) < 2.5 ? g : ty; o.y += (y - o.y) * Math.min(1, dt * 11);
    if (f) for (const e of f.events) if (e.type === 'help' && e.mate === i) { o.say = 'attack'; o.B.do('attack', { then: () => { o.say = ''; } }); if (e.foe) o.yaw = Math.atan2(e.foe.x - o.x, e.foe.z - o.z); } if (f?.over === 'win' && o.glad !== f.n) { o.glad = f.n; say(o, 'happy'); }
    const c = w.camera.position, near = Math.hypot(c.x - o.x, c.y - o.y - 0.4, c.z - o.z), to = !F.c.root.visible || near < 1.4 ? 0 : own ? THIN : 1; o.k += Math.max(-dt * 3, Math.min(dt * 2.2, to - o.k)); o.B.root.visible = o.k > 0.01; o.B.fade(o.k); o.B.place(o.x, o.y, o.z, o.yaw); o.B.walk(o.v); if (foe) o.B.lookAt(foe.x, foe.y + 0.5, foe.z); else o.B.lookAt(F.x, F.y + 1.3, F.z);
  }
  return {
    all,
    update(list, dt, own) {
      used.clear(); for (const { F, n } of list) {
        const T = F.way ||= [], l = T.at(-1), far = l ? Math.hypot(F.x - l[0], F.z - l[2]) : 1e9; if (far > LOST) T.length = 0; if (far > STEP) { T.push([F.x, F.y, F.z]); if (T.length > KEEP) T.shift(); }
        const L = F.P.mates || []; for (let i = 0; i < Math.min(n, L.length); i++) { const k = key(F.P, i); used.add(k); let o = all.get(k); if (!o) all.set(k, o = { B: null }); if (!o.B) { const [x, y, z] = where(F, i); come(o, L[i], x, y, z); if (!o.B) continue; } step(o, F, i, dt, own); }
      }
      for (const [k, o] of all) if (!used.has(k)) { if (o.B) leave(o); all.delete(k); }
    },
    hide() { for (const o of all.values()) if (o.B) o.B.root.visible = false; }, dispose() { for (const o of all.values()) leave(o); all.clear(); },
  };
}
