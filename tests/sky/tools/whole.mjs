// WHOLE: real ground of every land, no picture. meet(key): you stand at a home of a pack when it comes back, and strike the first one you can: who of it can fight, and why not the others?
// afar(key): you walk to a pack from far off, on the lightest setting: from how many metres is all of it there?
import { createWild } from '../../../web/sky/echo/wild.js';
import { createNav } from '../../../web/sky/echo/nav.js';
import { wildsAt } from '../../../web/sky/echo/rules/wilds.js';
import { moor } from '../../../web/sky/places/wharf.js';
import { combatGround } from '../../../web/sky/combat/profile_ground.js';
import { poseCourse } from '../../../web/sky/kit.js';

export const T0 = 1.8e12, KEYS = ['isles', 'haunt', 'peak', 'bellwater', 'skerry'];
const rig = (id, stage) => ({ id, stage, r: .32, h: .55, busy: false, veil: 0, size: 1, root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, visible: true }, place(x, y, z, yaw) { Object.assign(this.root.position, { x, y, z }); this.root.rotation.y = yaw; return this; }, walk() {}, do(n, o) { o?.then?.(); }, mood() {}, lookAt() {}, glow() {}, fade(k) { this.veil = k; }, scale(k) { this.size = k; } });
export async function land(key) { const C = (await import(`../../../web/sky/places/${key}.js`)).makeCourse({}); if (key !== 'isles') moor(C); C.late?.(); poseCourse(C, 0); return C; }
export function world(C, l, at, { tier = 'low', DT = 1 / 20 } = {}) {
  const e = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], me = { x: at.x, y: at.y, z: at.z, vx: 0, vz: 0 }, beasts = { ready: () => true, load: async () => {}, make: rig, free() {}, spare: false }, w = { tier, camera: { matrixWorld: { elements: e }, fov: 50, aspect: 2.16 }, fx: { burst() {} }, scene: { add() {}, remove() {} }, look: {} };
  const wild = createWild({ C, beasts, me, W: { ev: [], t: 0 }, w, nav: createNav(C), sky: () => ({ phase: 'morning', weather: 'clear' }) }); wild.set(l); let t = 0;
  return { wild, me, step(h) { const dx = h.x - me.x, dz = h.z - me.z, n = Math.hypot(dx, dz) || 1; e[8] = -dx / n; e[10] = -dz / n; e[0] = -dz / n; e[2] = dx / n; e[12] = me.x - dx / n * 7; e[13] = me.y + 4; e[14] = me.z - dz / n * 7; wild.update(DT, t += DT, me); return DT; } };
}
export const packsOf = (C, l) => [...Map.groupBy(l.filter(q => q.herd > 1), q => q.home)].map(([id, q]) => ({ h: C.homes.find(o => o.id === id), q }));
export async function meet(key, whole = null) {
  const C = await land(key), G = combatGround(C), nav = createNav(C), l = wildsAt(T0, C.homes), out = [];
  for (const { h, q } of packsOf(C, l)) for (let a = 0; a < 3; a++) {
    const x = h.x + Math.sin(a * 2.1) * 4, z = h.z + Math.cos(a * 2.1) * 4; if (!nav.free(x, h.y + .6, z, .4) || Math.abs(nav.F - h.y) > 1.5) continue; const X = world(C, l, { x, y: nav.F, z }), foot = o => o.b.base ?? o.b.y, eye = o => ({ x: o.b.x, y: foot(o), z: o.b.z }); let first = null, s = 0;
    while (s < 60 && !first) { s += X.step(h); first = q.map(w => X.wild.list.get(w.id)).filter(o => o?.B && o.fade >= .45).find(o => Math.hypot(o.b.x - x, o.b.z - z) < 4.6 && G.visible({ x, y: X.me.y, z }, eye(o))); } if (!first) continue;
    const mates = q.map(w => X.wild.list.get(w.id)).filter(o => o !== first), why = mates.map(o => !o ? 'none' : !o.B ? 'body' : o.fade < .45 ? 'fade' : Math.hypot(o.b.x - first.b.x, o.b.z - first.b.z) > 13 ? 'far' : Math.abs(foot(o) - foot(first)) > 1.5 ? 'high' : !G.visible(eye(first), eye(o)) ? 'sight' : 'ok');
    out.push({ home: h.id, n: q.length, old: 1 + why.filter(r => r === 'ok').length, why, ...(whole && whole({ C, G, X, first, q, h, l })) });
  }
  return out;
}
export async function afar(key, tier = 'low', drop = 0) { // drop: you are set down so far from it instead, and stand still
  const C = await land(key), l = wildsAt(T0, C.homes), packs = packsOf(C, l), out = [];
  for (const { h, q } of packs) for (let a = 0; a < 4; a++) {
    const v = a * Math.PI / 2 + .4, D = drop || 75, X = world(C, l, { x: h.x + Math.sin(v) * D, y: h.y, z: h.z + Math.cos(v) * D }, { tier }), me = X.me, there = () => q.every(w => { const o = X.wild.list.get(w.id); return o?.B && !o.out && o.fade > .6; }), off = o => Math.hypot(o.x - me.x, o.y - me.y, o.z - me.z); let d = D, s = 0, seen = 0, nearest = true;
    if (drop) { while (s < 30 && !there()) s += X.step(h); out.push({ home: h.id, n: q.length, s, nearest: !packs.some(p => p.h !== h && off(p.h) < off(h)), before: packs.some(p => { const u = p.h.x - me.x, w = p.h.z - me.z, i = h.x - me.x, j = h.z - me.z, m = Math.hypot(u, w), n = Math.hypot(i, j); return p.h !== h && m < n && (u * i + w * j) / m / n > .7; }) }); continue; } // before: another pack stands nearer in the same view, and that one comes first
    while (d > 8) { const k = X.step(h) * 6; d -= k; me.x = h.x + Math.sin(v) * d; me.z = h.z + Math.cos(v) * d; if (there()) { if (!seen) seen = d; } else seen = 0; if (d < 45 && packs.some(p => p.h !== h && off(p.h) < off(h))) nearest = false; }
    out.push({ home: h.id, n: q.length, seen, nearest, alive: [...X.wild.list.values()].filter(o => o.B).length });
  }
  return out;
}
// five minutes on foot from pack to pack, the nearest one first, and you stay eight seconds: is the whole pack there at 20 m, and how long do you stand in its home before it is? Only homes on your own height count: this walker goes in a straight line, no hills and no stairs
export async function stroll(key, secs = 300, pace = 4.5) {
  const C = await land(key), l = wildsAt(T0, C.homes), [first, ...left] = packsOf(C, l), out = []; if (!first) return out; const X = world(C, l, first.h), me = X.me, off = q => Math.hypot(q.h.x - me.x, q.h.z - me.z); let t = 0;
  while (t < secs && left.length) { left.sort((a, b) => off(a) - off(b)); const e = left.shift(), { h, q } = e, whole = () => q.every(w => { const o = X.wild.list.get(w.id); return o?.B && !o.out && o.fade > .6; }), r = { home: h.id, n: q.length, far: null, wait: 0 };
    for (let d; (d = off(e)) > 6;) { if (d <= 20) r.far ??= whole(); const DT = X.step(h), v = pace * DT / d; t += DT; me.vx = (h.x - me.x) / d * pace; me.vz = (h.z - me.z) / d * pace; me.x += (h.x - me.x) * v; me.z += (h.z - me.z) * v; me.y += (h.y - me.y) * v; }
    me.vx = me.vz = 0; while (!whole() && r.wait < 20) r.wait += X.step(h); for (let i = 0; i < 160; i++) t += X.step(h); t += r.wait; if (Math.abs(me.y - h.y) < 2.5) out.push(r); }
  return out;
}
// jam(key, home, whole, shut): the first one is there, the others wait outside, because you stand in the middle of their small room and no place is far enough from you. You strike.
// shut: and nowhere is any free floor beside it either
export async function jam(key, home, whole, shut = false) {
  const C = await land(key), G = combatGround(C), l = wildsAt(T0, C.homes), { h, q } = packsOf(C, l).find(p => p.h.id === home), X = world(C, l, { x: h.x, y: h.y, z: h.z }), nav = X.wild.nav; let s = 0;
  try {
    const L = q.map(w => X.wild.list.get(w.id)), first = L[0], rest = L.slice(1); while (s < 60 && !(first.B && first.fade >= .45)) { for (const o of rest) o.rest = 9; s += X.step(h); }
    for (const o of rest) { o.rest = 0; o.back = true; } X.me.x = first.b.x + 1; X.me.z = first.b.z; nav.find = () => null; if (shut) nav.free = () => false; return { n: q.length, late: rest.filter(o => !o.B).length, ...whole({ C, G, X, first, q, h, l }) };
  } finally { X.wild.dispose(); }
}
