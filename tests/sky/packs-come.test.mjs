// PLACE (a play test, 27-12-2026: "next to another pack a home stays empty for 25 to 45 seconds"): on a slow phone only a few animals are there at once. You come from the
// next pack, walk to this one and look at it all the way: it has to be there, whole, soon after you arrive. Real ground of every land, no picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWild } from '../../web/sky/echo/wild.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { moor } from '../../web/sky/places/wharf.js';

const T0 = 1.8e12, KEYS = ['isles', 'haunt', 'peak', 'bellwater', 'skerry'], DT = 1 / 30;
const rig = (id, stage) => ({ id, stage, r: .32, h: .55, busy: false, veil: 0, size: 1, root: { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, visible: true }, place(x, y, z, yaw) { Object.assign(this.root.position, { x, y, z }); this.root.rotation.y = yaw; return this; }, walk() {}, do(n, o) { o?.then?.(); }, mood() {}, lookAt() {}, glow() {}, fade(k) { this.veil = k; }, scale(k) { this.size = k; } }); // a body without a picture
export async function arrive(key, tier = 'low') {
  const C = (await import(`../../web/sky/places/${key}.js`)).makeCourse({}); if (key !== 'isles') moor(C); C.late?.(); const l = wildsAt(T0, C.homes), packs = [...Map.groupBy(l.filter(q => q.herd), q => q.home)].map(([id, q]) => ({ h: C.homes.find(o => o.id === id), q })), out = [];
  for (const { h, q } of packs) {
    const from = packs.filter(p => p.h !== h).sort((a, b) => Math.hypot(a.h.x - h.x, a.h.z - h.z) - Math.hypot(b.h.x - h.x, b.h.z - h.z))[0]?.h; if (!from || Math.hypot(from.x - h.x, from.z - h.z) > 55) continue; // no other pack near: nothing takes its places
    const e = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], me = { x: from.x, y: from.y, z: from.z + 8, vx: 0, vz: 0 }, beasts = { ready: () => true, load: async () => {}, make: rig, free() {}, spare: false }, w = { tier, camera: { matrixWorld: { elements: e }, fov: 50, aspect: 2.16 }, fx: { burst() {} }, scene: { add() {}, remove() {} }, look: {} };
    const wild = createWild({ C, beasts, me, W: { ev: [], t: 0 }, w, nav: createNav(C), sky: () => ({ phase: 'morning', weather: 'clear' }) }); wild.set(l);
    const look = () => { const dx = h.x - me.x, dz = h.z - me.z, n = Math.hypot(dx, dz) || 1; e[8] = -dx / n; e[10] = -dz / n; e[0] = -dz / n; e[2] = dx / n; e[12] = me.x - dx / n * 7; e[13] = me.y + 4; e[14] = me.z - dz / n * 7; }, there = () => q.every(o => wild.list.get(o.id)?.B);
    let t = 0; const step = () => { look(); wild.update(DT, t += DT, me); }; for (let i = 0; i < 20 / DT; i++) step();
    for (let i = 0; i < 60 / DT; i++) { const dx = h.x - me.x, dz = h.z - me.z, d = Math.hypot(dx, dz); if (d <= 11) break; me.vx = dx / d * 7; me.vz = dz / d * 7; me.x += me.vx * DT; me.z += me.vz * DT; me.y += (h.y - me.y) * .05; step(); }
    me.vx = me.vz = 0; me.y = h.y; const off = o => Math.hypot(o.x - me.x, o.y - me.y, o.z - me.z); if (packs.some(p => p.h !== h && off(p.h) < off(h))) continue; let wait = 0; /* another one is as near: that one comes first */ while (!there() && wait < 60) { step(); wait += DT; } out.push({ home: h.id, n: q.length, wait: +wait.toFixed(1), ...(wait > 59 && process.env.WHY && { here: [...wild.list.values()].filter(o => o.B).map(o => [o.wild.id, +o.near2.toFixed(0)].join('@')).join(' ') }) });
  }
  return out;
}
test('a pack is there soon after you come from the next one, also on a slow phone', async t => {
  const all = []; for (const k of KEYS) all.push(...await arrive(k)); const slow = all.filter(q => q.wait > 6).map(q => JSON.stringify(q)); t.diagnostic(`${all.length} homes beside another pack, longest ${Math.max(...all.map(q => q.wait))} s; over 6 s: ${slow.join(' ') || 'none'}`);
  assert.ok(all.length >= 40); assert.deepEqual(all.filter(q => q.wait > 14), []);
});
