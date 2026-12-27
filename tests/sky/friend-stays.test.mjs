// TOGETHER: the visit of a pack ends in the very second that a friend begins to fight it. You hear of that fight a moment later: the ones that had just turned to go come back, else they were missing on your page as long as the fight lasted and you could not help.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWild } from '../../web/sky/echo/wild.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { makeCourse } from '../../web/sky/places/haunt.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { stillThere } from '../../web/sky/echo/same_fight.js';

const C = makeCourse(), T0 = 1760000000000;
// packs of which some have no next life in the same place
function ending() { const out = []; for (let t = T0; t < T0 + 864e5 && out.length < 3; t += 6e4) for (const [home, l] of Map.groupBy(wildsAt(t, C.homes), w => w.home)) { if (!(l[0].herd > 1) || out.some(q => q.home === home)) continue; const now = l[0].until + 500, next = wildsAt(now, C.homes), lost = l.filter(w => !next.some(q => q.home === home && q.slot === w.slot)); if (lost.length) out.push({ home, l, now, next, lost }); } return out; }
function page(h, clock) {
  const body = () => ({ r: .32, h: .55, busy: false, root: { position: {}, rotation: {}, visible: true }, place() { return this; }, walk() {}, do() {}, mood() {}, lookAt() {}, glow() {}, fade() {}, scale() {} }), beasts = { ready: () => true, load: () => Promise.resolve(), free() {}, make: body }, me = { x: h.x + 2, y: h.y, z: h.z, vx: 0, vz: 0 };
  return createWild({ C, beasts, me, W: { ev: [], t: 0 }, w: { tier: 'low', camera: null, fx: { burst() {} }, scene: { add() {}, remove() {} } }, nav: createNav(C), sky: () => ({ phase: 'noon', weather: 'clear' }), same: { with: true, on: true, folk: [], now: () => clock.now } });
}
test('who had turned to go when a friend began comes back, and stays while the fight goes on', () => {
  const cases = ending(); assert.ok(cases.length, 'there are such packs');
  for (const q of cases) {
    const h = C.homes.find(e => e.id === q.home), clock = { now: q.now - 9000 }, wild = page(h, clock); let T = 0; const run = s => { for (let i = 0; i < s * 20; i++) { T += .05; clock.now += 50; wild.update(.05, T); } }; wild.set(wildsAt(clock.now, C.homes)); run(8);
    const ids = q.l.map(w => w.id); assert.ok(ids.every(id => wild.list.get(id)?.B), q.home + ': they stand there');
    clock.now = q.now; wild.set(q.next); run(.6); const heard = stillThere(wildsAt(clock.now, C.homes), ids, clock.now, C.homes); wild.set(heard); run(12); // the page only calls set again when the list has changed
    for (const id of ids) { const o = wild.list.get(id); assert.ok(o?.B && !o.bye, `${q.home}: ${id} is ${o ? 'going' : 'gone'}`); }
    wild.set(wildsAt(clock.now, C.homes)); run(12); for (const w of q.lost) assert.ok(!wild.list.get(w.id) || wild.list.get(w.id).bye, 'after the fight they go');
  }
});
test('who was frightened away stays away', () => {
  const q = ending()[0], h = C.homes.find(e => e.id === q.home), clock = { now: q.now - 9000 }, wild = page(h, clock); let T = 0; const run = s => { for (let i = 0; i < s * 20; i++) { T += .05; clock.now += 50; wild.update(.05, T); } }, l = wildsAt(clock.now, C.homes); wild.set(l); run(3); const id = q.l[0].id; wild.scare(id); wild.set(l); assert.ok(wild.list.get(id).bye);
});
