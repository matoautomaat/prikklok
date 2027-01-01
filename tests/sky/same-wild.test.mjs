// WOLKENTUIN: two phones in one land have the same wild animals in the same place, without a message (echo/same_wild.js, wild.js), and the list of who plays (mates_list.js).
// Two whole fields of animals on the real ground of the isles, without a picture. Two real phones are not tried here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCourse } from '../../web/sky/places/isles.js';
import { poseCourse } from '../../web/sky/kit.js';
import { createNav } from '../../web/sky/echo/nav.js';
import { createWild } from '../../web/sky/echo/wild.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { turnOf, napOf, nearest, TURN } from '../../web/sky/echo/same_wild.js';
import { createList, every } from '../../web/sky/echo/mates_list.js';
import { rng } from '../../web/sky/echo/rules/rand.js';

const NOW = 1.8e12, LONG = { hop: 0.62, call: 1.5, happy: 1.35, eat: 2.2, look: 1.7, play: 2.5, wake: 1.5 };
function beasts() { let T = 0; return { ready: () => true, load: () => Promise.resolve(), step(dt) { T += dt; }, free() {}, make() { return { r: 0.32, h: 0.55, until: 0, get busy() { return T < this.until; }, root: { position: {}, rotation: {}, visible: true }, place() { return this; }, walk() {}, do(n, o) { this.until = T + (LONG[n] || 0); o?.then?.(); }, mood() {}, lookAt() {}, glow() {}, fade() {}, scale() {} }; } }; }
function phone(x, z, { fps = 60, together = true, off = 0, tier = 'medium', camera = null, wilds = null } = {}) {
  const C = makeCourse({}); poseCourse(C, 0); const me = { x, y: 3, z, vx: 0, vz: 0 }, B = beasts(), P = { me, t: 0, same: { with: together, on: together, folk: [], now: () => NOW + P.t * 1000 + off } }, w = { tier, camera, fx: { burst() {} }, scene: { add() {}, remove() {} } };
  P.B = B; P.wild = createWild({ C, beasts: B, me, W: { ev: [], t: 0 }, w, nav: createNav(C), sky: () => ({ phase: 'noon', weather: 'clear' }), same: P.same }); P.wild.set(wilds || wildsAt(NOW, C.homes));
  P.run = until => { while (P.t < until - 1e-9) { const dt = 1 / fps; P.t += dt; B.step(dt); P.wild.update(dt, P.t); } }; return P;
}
const meet = (a, b) => { a.same.folk = [Object.assign(a.other ||= {}, b.me, { pace: 0, still: 9 })]; b.same.folk = [Object.assign(b.other ||= {}, a.me, { pace: 0, still: 9 })]; };
const gaps = (a, b, packs = false) => { const l = []; for (const [id, o] of a.wild.list) { if (!!o.wild.herd !== packs) continue; /* PACKS go by the shared clock, also when you play alone: measured by themselves below */ const q = b.wild.list.get(id); if (o.B && q?.B && !o.bye && o.b.lift < 0.3 && q.b.lift < 0.3) l.push(Math.hypot(o.b.x - q.b.x, o.b.z - q.b.z)); } return l; };
const mid = l => l.sort((x, y) => x - y)[l.length >> 1];
function watch(a, b, from, to) { const l = []; for (let t = 1; t <= to; t++) { a.run(t); b.run(t); meet(a, b); if (t >= from) l.push(...gaps(a, b)); } return l; }

test('the same animals in the same place on two phones, at other picture speeds and with a clock that is a little off', t => {
  const C = makeCourse({}), h = C.homes.find(q => q.area !== 'camp') || C.homes[0], at = [h.x + 16, h.z], a = phone(...at), b = phone(at[0] - 1, at[1] + 1, { fps: 31, off: 150 }), l = watch(a, b, 40, 160), n = l.length, m = mid(l), close = l.filter(d => d < 1.5).length / n;
  const c = phone(...at, { together: false }), d = phone(at[0] - 1, at[1] + 1, { fps: 31, together: false }); const o = watch(c, d, 40, 160), was = mid(o); t.diagnostic(`together: middle ${m.toFixed(2)} m apart, ${(close * 100).toFixed(0)}% within 1.5 m; before: ${was.toFixed(2)} m, ${(o.filter(q => q < 1.5).length / o.length * 100).toFixed(0)}% (${n} looks)`);
  assert.ok(n > 200); assert.ok(m < 0.6, `middle ${m}`); assert.ok(close > 0.8, `${close}`); assert.ok(m < was / 2, 'much nearer than each on its own');
});
test('who comes in later finds them where the other sees them', t => {
  const C = makeCourse({}), h = C.homes.find(q => q.area !== 'camp') || C.homes[0], late = together => { const a = phone(h.x + 16, h.z, { together }), b = phone(h.x + 15, h.z + 1, { together }), l = []; a.run(70); b.t = 70; for (let t = 71; t < 170; t++) { a.run(t); b.run(t); meet(a, b); if (t > 100) l.push(...gaps(a, b)); } return l; };
  const l = late(true), n = late(false), m = mid(l), was = mid(n); t.diagnostic(`together: the later one, middle ${m.toFixed(2)} m apart, ${(l.filter(d => d < 1.5).length / l.length * 100).toFixed(0)}% within 1.5 m; before: ${was.toFixed(2)} m, ${(n.filter(d => d < 1.5).length / n.length * 100).toFixed(0)}%`); assert.ok(l.length > 100); assert.ok(m < 1, `${m}`); assert.ok(m < was / 2);
});
test('one that a friend fights is out of your picture and comes back, and alone nothing of this happens', () => {
  const C = makeCourse({}), h = C.homes.find(q => q.area !== 'camp') || C.homes[0], a = phone(h.x + 16, h.z); a.run(20); const o = [...a.wild.list.values()].find(q => q.B); assert.ok(a.wild.lend(o.wild.id)); a.run(23); assert.ok(o.held && !(o.fade > 0.01)); a.wild.lend(o.wild.id, false); a.run(26); assert.ok(!o.held && o.fade > 0.9); assert.equal(a.wild.lend('nobody'), false);
  const c = phone(h.x + 16, h.z, { together: false }); c.run(60); assert.ok([...c.wild.list.values()].every(q => q.turn == null));
});
test('PACKS: a pack stands in the same place on two phones without a message, and stays together', t => {
  const C = makeCourse({}), now = wildsAt(NOW, C.homes), w = now.find(q => q.chief && q.herd >= 3 && q.area !== 'camp'), h = C.homes.find(q => q.id === w.home), a = phone(h.x + 16, h.z), b = phone(h.x + 15, h.z + 1, { fps: 31, off: 150 }), l = [], wide = []; a.me.y = b.me.y = h.y; /* some live high on a rock */
  for (let s = 1; s <= 80; s++) { a.run(s); b.run(s); meet(a, b); if (s < 30) continue; l.push(...gaps(a, b, true)); const m = [...a.wild.list.values()].filter(q => q.home.id === h.id && q.B && q.fade > .9); if (m.length === w.herd) { const c = m.find(q => q.wild.chief).b; wide.push(Math.max(...m.map(q => Math.hypot(q.b.x - c.x, q.b.z - c.z)))); } }
  t.diagnostic(`${w.herd} ${w.species}: middle ${mid(l).toFixed(2)} m apart on the two phones; the farthest one ${mid(wide).toFixed(1)} m from its leader`); assert.ok(l.length > 80); assert.ok(mid(l) < .6); assert.ok(wide.length > 25, 'all of them are there'); assert.ok(mid(wide) < 4.5);
});
test('PACKS: on the lightest setting a pack you come to is whole and has the picture to itself; that ends when you walk on', t => {
  const C = makeCourse({}), now = wildsAt(NOW, C.homes); let n = 0; for (const c of now.filter(q => q.chief && q.herd >= 3)) {
    if (n > 8) break; const h = C.homes.find(q => q.id === c.home), a = phone(h.x + 14, h.z, { tier: 'low', together: false }), b = phone(h.x + 14, h.z, { together: false }), here = p => [...p.wild.list.values()].filter(q => q.B && !q.out && !q.bye && q.fade > .5); a.me.y = b.me.y = h.y; a.run(60); b.run(60);
    const l = here(a), pack = l.filter(q => q.home.id === h.id); assert.equal(pack.length, c.herd, `${h.id}: a pack is never made smaller for it`); assert.ok(a.wild.lot && a.B.spare, h.id); assert.ok(!b.wild.lot && !b.B.spare); assert.ok(l.every(q => q.wild.herd || q.near2 < 19), 'who lives alone further off stays away');
    a.me.x += 400; a.run(75); assert.ok(!a.wild.lot && !a.B.spare, 'over when you are away'); n++; }
  t.diagnostic(`${n} packs`); assert.ok(n > 5);
});
test('PACKS: whoever stands at a home and looks at it, also at a pool: the whole pack comes back within a minute, and nobody appears on top of you', t => {
  const C = makeCourse({}), nav = createNav(C), now = wildsAt(NOW, C.homes), all = C.homes.filter(h => ['ember4', 'ember6', 'grove5', 'falls5', 'meadow10', 'crags2'].includes(h.id)), CAM = { fov: 178, aspect: 1, matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1e5, 1] } }, late = []; let n = 0, least = 99;
  for (const h of all) { const one = now.find(q => q.home === h.id), pack = [0, 1, 2].map(i => ({ ...one, id: `${h.id}.${i}.${one.id.slice(one.id.lastIndexOf('.') + 1)}`, slot: i, herd: 3, chief: !i, stage: i ? 0 : 1 }));
    for (const far of [1, 4, 7]) for (let a = 0; a < 6; a++) { const x = h.x + Math.sin(a * Math.PI / 3) * far, z = h.z + Math.cos(a * Math.PI / 3) * far; if (!nav.free(x, h.y + .6, z, .4) || Math.abs(nav.F - h.y) > 1.5) continue;
      const p = phone(x, z, { together: false, fps: 20, camera: CAM, wilds: pack }); p.me.y = nav.F; const L = [...p.wild.list.values()], seen = new Set(); for (const o of L) { o.back = true; o.rest = 15; }
      let s = 0; while (s < 60 && seen.size < 3) { p.run(s += .1); for (const o of L) if (o.B && !seen.has(o)) { seen.add(o); least = Math.min(least, Math.hypot(o.b.x - x, o.b.z - z)); } } n++; if (seen.size < 3) late.push(`${h.id} ${far} m, side ${a}: ${seen.size}`); } }
  t.diagnostic(`${n} places to stand, nearest ${least.toFixed(1)} m`); assert.ok(n > 50); assert.deepEqual(late, []); assert.ok(least > 3.5, least.toFixed(2)); });
test('turns: everybody counts the same, not all animals at once, and some sleep', () => { assert.equal(turnOf(5, TURN * 9), 9); assert.notEqual(turnOf(0, TURN * 9 - 1), turnOf(TURN - 1, TURN * 9 - 1)); let n = 0; for (let i = 0; i < 4000; i++) { n += napOf(i, i * 7, 0.3); assert.equal(napOf(i, 8, 0.5), napOf(i, 11, 0.5)); } assert.ok(Math.abs(n / 4000 - 0.3) < 0.04); const me = { x: 0, y: 0, z: 0 }, f = { x: 4, y: 0, z: 0 }; assert.equal(nearest(me, [f, { x: NaN }], { x: 3, y: 0, z: 0 }), f); assert.equal(nearest(me, [f], { x: 1, y: 0, z: 0 }), me); });

function clock(seed) { let now = 1000, n = 0; const L = new Map(), T = { now: () => now, random: rng(seed), setTimeout(f, ms) { L.set(++n, { f, at: now + ms }); return n; }, clearTimeout(h) { L.delete(h); } }; T.go = async ms => { const end = now + ms; for (;;) { await null; await null; await null; const q = [...L].filter(([, o]) => o.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0]; if (!q) break; L.delete(q[0]); now = Math.max(now, q[1].at); q[1].f(); } now = end; }; return T; }
test('the list: who plays, in which land; who leaves or falls silent goes; rubbish is dropped; few messages', async t => {
  const T = clock(4), all = new Set(), log = []; const line = ({ topic, msg, up }) => { const q = { topic, msg, on: false }; all.add(q); T.setTimeout(() => { q.on = true; up(true); }, 30); return { get up() { return q.on; }, send(k, o) { if (!q.on) return false; log.push(k); for (const r of all) if (r !== q && r.topic === topic) T.setTimeout(() => all.has(r) && r.msg(k, JSON.parse(JSON.stringify(o))), 50); return true; }, close() { all.delete(q); q.on = false; } }; };
  const make = (name, here) => createList({ ask: async () => ({ room: 'sky-0123456789abcdef0123456789abcdef', name, now: 0, until: 864e5 }), line, me: () => ({ look: { who: 'xin' }, doing: 'dance.wave' }), here, T });
  const a = make('An Secret', 'isles'), b = make('Bo', 'fair'); await T.go(6000); assert.deepEqual(a.list.map(q => [q.name, q.here, q.who, q.doing]), [['Bo', 'fair', 'xin', 'dance.wave']]); assert.deepEqual(b.list.map(q => q.name), ['An']);
  const c = make('Cy', 'peak'); await T.go(6000); assert.equal(a.list.length, 2); assert.equal(c.list.length, 2); c.close(); await T.go(6000); assert.equal(a.list.length, 1); for (const r of all) for (const m of [null, 7, {}, { i: 'x' }, { i: 'abcdefgh12', h: '<b>' }, { i: 'abcdefgh12', h: 5 }]) assert.doesNotThrow(() => r.msg('p', m)); assert.equal(a.list.length, 1);
  await T.go(200000); assert.equal(a.list.length, 1, 'still there after minutes'); for (const q of all) if (q !== [...all][0]) { all.delete(q); q.on = false; } await T.go(150000); assert.equal(a.list.length, 0, 'silent: gone');
  a.close(); b.close(); const L = Array.from({ length: 12 }, (_, i) => make('P' + i, 'isles')); await T.go(20000); log.length = 0; await T.go(300000); const n = log.length / 300 * 12; t.diagnostic(`12 people: ${n.toFixed(1)} messages a second counted with everybody who hears them`); assert.ok(L.every(q => q.list.length === 11)); assert.ok(n <= 5); assert.ok(every(12) >= 30000);
});
