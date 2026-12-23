// ECHO ISLES: the lucky cats, the treasure chests and the jumping pads in the world, tried with the real moves of sim.js.
// That every cat and chest outside the restaurant can be walked, jumped and flown to is in isles.test.mjs; here the pads and the restaurant.
//   node --test tests/sky/finds.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createRace, newRunner, floorAt, P } from '../../web/sky/sim.js';
import { CATS, TREASURES } from '../../web/sky/echo/rules/treasures.js';
import { C as SITE_C, AT, flood, W, S, stop } from './resto_ground.mjs';
import { HOUSE } from '../../web/sky/places/resto_plan.js';

const C = makeCourse(), PI = Math.PI, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), where = q => `${q.id} at ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`;
const course = q => (q.area === 'resto' ? SITE_C : C), padOf = (K, q) => K.solids.find(s => s.bounce && Math.hypot(s.x - q.x, s.z - q.z) < 0.01);
// drops on a pad and holds the stick that way. two: a second jump at the top; silk: and the umbrella
function bounce(q, dir, { two = false, silk = false, k = 1, to = null, max = 12 } = {}) {
  const K = course(q), me = newRunner('me'), w = createRace({ course: K, runners: [me], level: 2, countdown: 0 }); w.online = true; Object.assign(me, { x: q.x, y: q.y + 0.9, z: q.z, vy: -1, ground: null }); let top = -1e9, up = 0, pressed = 0, was = false;
  const at = () => { if (!to) return { x: Math.sin(dir) * k, z: Math.cos(dir) * k }; const dx = to[0] - me.x, dz = to[2] - me.z, l = Math.hypot(dx, dz), m = Math.min(1, l / 0.7); return l < 0.05 ? { x: 0, z: 0 } : { x: dx / l * m, z: dz / l * m }; };
  while (w.t < max) { if (up && me.ground) break; let jump = false; if (up && two && me.vy < 1.5 && !pressed) { jump = true; pressed = w.t; } else if (up && silk && pressed && w.t - pressed > 0.1 && me.vy < 0.5) jump = true; else if (was && pressed && w.t - pressed < 0.4) jump = true; was = jump;
    const v = up ? at() : { x: 0, z: 0 }; w.step({ me: { ...v, jump } }); for (const e of w.ev) if (e.type === 'bounce') { up++; if (up === 2 && !k) return { me, top, up, w }; } w.ev = []; if (up) top = Math.max(top, me.y); if (me.dead > 0) return { me, top, up, w, dead: true }; }
  return { me, top, up, w };
}

test('the world holds just what the rules know, each in its own area and never two at one place', () => {
  assert.deepEqual(C.cats.map(c => [c.id, c.area]), CATS.filter(c => C.areas.some(a => a.key === c.area)).map(c => [c.id, c.area])); assert.deepEqual(C.treasures.map(c => [c.id, c.area]), TREASURES.filter(c => C.areas.some(a => a.key === c.area)).map(c => [c.id, c.area]));
  for (const q of [...C.cats, ...C.treasures, ...C.pads]) if (!/^k_|^t_/.test(q.id + '') === false) assert.equal(C.areaAt(q.x, q.z).key, q.area, where(q));
  const all = [...C.cats, ...C.treasures]; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) assert.ok(flat(all[i], all[j]) > 1.1 || Math.abs(all[i].y - all[j].y) > 2, where(all[i]));
  for (const q of all) for (const f of C.finds) assert.ok(flat(q, f) > 1.2 || Math.abs(q.y - f.y) > 2, `${where(q)} on top of ${f.id}`);
  for (const q of all) { const y = floorAt(course(q), q.x, q.z, q.y + 0.2); assert.ok(Math.abs(y - q.y) < 0.13 || q.id[0] === 't', `${where(q)}: ${q.y.toFixed(2)} on ${y.toFixed(2)}`); }
});
test('the pads: enough of them, in every area, high but not too high, and never at an animal\'s home', () => {
  assert.ok(C.pads.length >= 10); for (const a of ['camp', 'meadow', 'grove', 'falls', 'ember', 'crags', 'moon', 'resto']) assert.ok(C.pads.some(p => p.area === a), a);
  for (const q of C.pads) { assert.ok(q.v >= 12 && q.v <= 15, where(q)); assert.ok(padOf(C, q), where(q)); for (const h of C.homes) assert.ok(flat(q, h) > h.r + 1.3 || Math.abs(q.y - h.y) > 3, `${where(q)} in ${h.id}`); const r = bounce(q, 0, { k: 0 }); assert.ok(!r.dead && r.top - q.y > 2.4 && r.top - q.y < 4.4, `${where(q)}: ${(r.top - q.y).toFixed(1)} m`); }
});
test('every pad brings you where it points, with a second jump and the umbrella', () => {
  for (const q of C.pads) { const r = bounce(q, 0, { two: true, silk: true, to: q.to }); assert.ok(!r.dead && r.me.ground, where(q)); assert.ok(Math.abs(r.me.y - q.to[1]) < 1.3 && Math.hypot(r.me.x - q.to[0], r.me.z - q.to[2]) < 3.4, `${where(q)} to ${q.to}: ended ${r.me.x.toFixed(1)}, ${r.me.y.toFixed(1)}, ${r.me.z.toFixed(1)}`); }
});
test('a pad is safe: up and down again without a hand on it, and with the stick held any way you land on something', () => {
  const bad = []; for (const q of C.pads) { const r = bounce(q, 0, { k: 0 }); assert.equal(r.up, 2, `${where(q)}: straight up is not straight down`); let gone = 0; for (let i = 0; i < 16; i++) { const e = bounce(q, i / 16 * 2 * PI); if (e.dead || !e.me.ground) gone++; } if (gone) bad.push(`${where(q)}: ${gone} of 16 ways over the edge`); }
  assert.deepEqual(bad, []);
});
test('from a pad nobody gets into the house, through a roof or out of the world', () => {
  const inside = p => { const s = S(p.x, p.z); return p.y < AT.y + 3 && Object.values(HOUSE).some(([a, b, c, d]) => s.x > a + 0.5 && s.x < c - 0.5 && s.z > b + 0.5 && s.z < d - 0.5); };
  for (const q of C.pads) for (let i = 0; i < 16; i++) for (const o of [{}, { two: true }, { two: true, silk: true }]) { const { me } = bounce(q, i / 16 * 2 * PI, o); assert.ok(Math.hypot(me.x, me.z) < 190 && me.y < 60 && (q.area !== 'resto' || !inside(me)), `${where(q)} way ${i} ${JSON.stringify(o)}: ${me.x.toFixed(1)}, ${me.y.toFixed(1)}, ${me.z.toFixed(1)}`); }
});
test('the restaurant: the cats on the ground can be walked to, those on the roof by the awning', () => {
  const f = flood(P.R), low = C.cats.filter(c => c.area === 'resto' && c.y < AT.y + 1), high = [...C.cats.filter(c => c.area === 'resto' && c.y > AT.y + 1), ...C.treasures.filter(c => c.area === 'resto')]; assert.equal(low.length + high.length, 6);
  for (const c of low) { const s = S(c.x, c.z); assert.ok(f.has(s.x, s.z, 1.3), where(c)); }
  const q = C.pads.find(p => p.area === 'resto'), { me, w } = bounce(q, 0, { two: true, silk: true, to: q.to }); assert.ok(me.ground && me.y > AT.y + 3.5, 'on the roof');
  const walk = (x, z, r) => { const t = w.t; let stuck = 0; while (Math.hypot(me.x - x, me.z - z) > r) { const dx = x - me.x, dz = z - me.z, l = Math.hypot(dx, dz), sp = Math.hypot(me.vx, me.vz); stuck = sp < 1 ? stuck + 1 : 0; w.step({ me: { x: dx / l, z: dz / l, jump: stuck > 12 && stuck % 30 < 12 } }); assert.ok(me.y > AT.y + 3 && w.t - t < 20, `to ${x}, ${z}: at ${me.x.toFixed(1)}, ${me.y.toFixed(1)}, ${me.z.toFixed(1)}`); } };
  const chest = high.find(c => c.id[0] === 't'), cat = high.find(c => c.id[0] === 'k'), front = AT.x - 1.4; walk(front, chest.z + 2, 0.8); walk(chest.x + Math.sin(chest.yaw) * 1.2, chest.z + Math.cos(chest.yaw) * 1.2, 1.2); walk(front, cat.z, 0.8); walk(cat.x, cat.z, 1);
  void W; void stop;
});
