// RESPAWN: a beaten animal is back about two minutes after its own defeat, also when it fell at the very end of its life (echo/respawn.js, wild.js).
// The real animals and grounds, without a picture.   node --test tests/sky/respawn.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { createWild } from '../../web/sky/echo/wild.js';
import { createRespawn, AWAY, POLITE, KEEP_OFF } from '../../web/sky/echo/respawn.js';
import { createWhole } from '../../web/sky/combat/whole_pack.js';
import { createAggro } from '../../web/sky/combat/aggro.js';
import { wildsAt, WINDOW } from '../../web/sky/echo/rules/wilds.js';
import { isFoe } from '../../web/sky/echo/rules/species.js';
import * as isles from '../../web/sky/places/isles.js'; import * as peak from '../../web/sky/places/peak.js'; import * as haunt from '../../web/sky/places/haunt.js';
import { poseCourse } from '../../web/sky/kit.js';

const T0 = 20000 * 86400000, land = m => { const C = m.makeCourse({}); poseCourse(C, 0); return C; }, LANDS = { isles: land(isles), peak: land(peak), haunt: land(haunt) };
const body = () => ({ r: .4, h: .7, root: { position: {}, rotation: {}, visible: true }, place() { return this; }, walk() {}, do() {}, mood() {}, lookAt() { return this; }, glow() { return this; }, fade() { return this; }, scale() {} });
const shelf = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
// a page that asks who is there every second, as book.js does, without those you have beaten
function page(C, at, start) {
  const P = { now: start, gone: new Set(), me: { x: at.x, y: at.y, z: at.z, vx: 0, vz: 0 }, came: [] };
  P.W = createWild({ C, W: { ev: [] }, w: { tier: 'medium', camera: null, fx: { burst() {} }, scene: { add() {}, remove() {} } }, beasts: { ready: () => true, load: () => Promise.resolve(), free() {}, make: body }, me: P.me, sky: () => ({ phase: 'noon', weather: 'clear' }), same: { with: false, on: false, folk: [], now: () => P.now } });
  P.run = (s, each) => { for (let i = 0; i < s * 20; i++) { P.now += 50; if (i % 20 === 0) P.W.set(wildsAt(P.now, C.homes).filter(w => !P.gone.has(w.id))); P.W.update(.05, P.now / 1000); if (each?.() === true) return true; } return false; };
  P.at = h => [...P.W.list.values()].filter(o => o.home.id === h && o.B); P.beat = l => { for (const o of l) { P.gone.add(o.wild.id); P.W.fell(o.wild.id); } }; return P;
}
const near = (h, d) => ({ x: h.x + d, y: h.y, z: h.z });
// the first animal of a home that comes back after all of them there were beaten `before` seconds before the end of their life
function again(C, w, d, before) {
  const h = C.homes.find(q => q.id === w.home), P = page(C, near(h, d), w.until - before * 1000 - 25000); P.run(25); const l = P.at(h.id); if (!l.length) return null; const t = P.now; P.beat(l); const r = { n: l.length, first: null, d: 99, all: null };
  const fell = new Set(l.map(o => o.wild.slot)), was = l[0].wild.id.split('.').pop(), pack = l[0].wild.herd > 1; /* one of the same six minutes that lives beside it, and was not beaten, is no return */
  P.run(200, () => { const b = P.at(h.id).filter(o => pack || o.wild.herd > 1 || fell.has(o.wild.slot) || o.wild.id.split('.').pop() !== was); if (r.first == null && P.now - t > AWAY * 1000 && [...P.W.list.values()].filter(o => o.B && o.home !== h && o.near2 < 30).length + l.length > 8) r.full = true; if (b.length && r.first == null) { r.first = (P.now - t) / 1000; r.d = Math.min(...b.map(o => Math.hypot(o.b.x - P.me.x, o.b.z - P.me.z))); r.young = b[0].young; } if (b.length > 1 && r.all == null) r.all = (P.now - t) / 1000 - r.first; }); P.W.dispose(); return r;
}

test('beaten at the very end of its life it is not back after a few seconds: two minutes, in every land, alone or in a pack, also over the next six minutes', t => {
  for (const [k, C] of Object.entries(LANDS)) { let n = 0, packs = 0, full = 0, least = 999, most = 0; const l = [0, 1, 2, 3].flatMap(i => wildsAt(T0 + i * 100000, C.homes)).filter(w => w.life != null && !w.demon && !(w.slot > 0) && !C.homes.find(h => h.id === w.home).closed);
    for (const w of l.filter((_, i) => i % 7 === 0).slice(0, 22)) for (const before of [2, 45]) { const r = again(C, w, 18, before); if (!r) continue; n++; if (w.herd > 1) packs++; assert.ok(r.first == null || r.first >= 90, `${k} ${w.id}: back after ${r.first} s`); if (r.first == null || r.first > 185) { assert.ok(r.full, `${k} ${w.id}: ${r.first} s, and there was room`); full++; } else { least = Math.min(least, r.first); most = Math.max(most, r.first); } }
    t.diagnostic(`${k}: ${n} homes, ${packs} packs, back after ${least.toFixed(0)} to ${most.toFixed(0)} s; ${full} later, for eight others stood close by already`); assert.ok(n > 15, k); assert.ok(full <= n / 3, `${k} ${full}`); /* the haunted land is the fullest */ assert.ok(least < 135, `${k} ${least}`); }
});
test('you stay on its place: it waits a little longer, comes from a few steps off and does nothing for two seconds', () => {
  const C = LANDS.isles, l = wildsAt(T0, C.homes).filter(w => w.life != null && !w.herd && !w.slot); let n = 0; for (const w of l.slice(0, 12)) { const r = again(C, w, 1, 30); if (r?.first == null) continue; n++; assert.ok(r.first >= AWAY + POLITE - 1, `${w.id} ${r.first}`); assert.ok(r.first <= 185, `${w.id} ${r.first}`); assert.ok(r.d > 3.5, `${w.id} ${r.d}`); assert.ok(r.young > 1.8); } assert.ok(n > 4, String(n)); assert.ok(KEEP_OFF === 12);
  const o = { wild: { id: 'a', area: 'crags', level: 16, temper: 'brave', species: 'bambas' }, home: { id: 'h', x: 0, y: 0, z: 0, r: 2, area: 'crags' }, B: { mood() {}, do() {}, what: '' }, b: { x: 2, y: 0, z: 0 }, here: true, fade: 1, young: 1, held: false, q: [] }, p = { x: 0, y: 0, z: 0, ground: true }, A = createAggro({ C: { start: { x: 400, z: 400 } }, p, wilds: () => ({ list: new Map([['a', o]]), hold() {}, nav: { stop() {}, go() {} } }), hero: () => ({ level: 16 }), sees: () => true });
  for (let i = 0; i < 700; i++) A.update(1 / 60, true); assert.ok(!o.anger && !o.eye, 'it noticed you while it was only just back');
});
test('a pack is counted from the last one that fell; one that fell does not come into a fight with the others', () => {
  const m = { t: 1e12 }, R = createRespawn({ now: () => m.t }), w = (slot, life, n = 7, o = {}) => ({ id: `h.${slot}.${life}.${n}`, home: 'h', slot, herd: 3, species: 'bambas', ...o });
  R.fell(w(0, 0)); m.t += 40000; R.fell(w(1, 0)); m.t += 10000; for (const k of [0, 1, 2]) assert.equal(R.left(w(k, 1)), AWAY - 10); m.t += (AWAY + POLITE) * 1000; assert.equal(R.left(w(0, 2)), null);
  const one = (slot, n = 7) => w(slot, 1, n, { herd: undefined }); R.fell(one(0)); m.t += 5000; assert.equal(R.left(one(0)), AWAY - 5); assert.equal(R.left(one(1)), null, 'who lives beside it does not wait'); assert.equal(R.left(one(1, 8)), AWAY - 5, 'dealt anew: beside it is the same place'); assert.equal(R.left({ ...one(0), home: 'x' }), null);
  const first = { home: 1, wild: { herd: 3, slot: 0 } }, o = (slot, q) => [slot, { home: 1, wild: { herd: 3, slot }, here: true, B: null, ...q }], list = new Map([o(1, { slow: true, rest: 80 }), o(2, { rest: 0 })]); assert.deepEqual(createWhole({ p: {}, wilds: () => ({ list }), floor: () => 0, visible: () => true }).mates(first).map(q => q.wild.slot), [2]);
});
test('opening the page again brings nobody back sooner; rubbish and another clock do no harm', () => {
  const m = { t: 1e12 }, S = shelf(), w = { id: 'h.0.1.7', home: 'h', slot: 0, species: 'mosso' }; createRespawn({ now: () => m.t, memory: S }).fell(w); m.t += 30000; assert.equal(createRespawn({ now: () => m.t, memory: S }).left({ ...w, id: 'h.0.2.7' }), AWAY - 30);
  m.t -= 3600000; assert.equal(createRespawn({ now: () => m.t, memory: S }).left(w), null, 'a time that is still to come'); for (const v of ['{', '7', '[[1]]', '[["h",{"0":["x"]}]]', 'null']) { const R = createRespawn({ now: () => 5, memory: { getItem: () => v, setItem() { throw new Error('full'); } } }); assert.equal(R.left(w), null); assert.doesNotThrow(() => R.fell(w)); }
});
test('it goes by the shared clock: a page that stood still, or runs slowly, does not wait longer', () => {
  const C = LANDS.isles, w = wildsAt(T0, C.homes).find(q => q.life != null && !q.herd && !q.slot), h = C.homes.find(q => q.id === w.home), P = page(C, near(h, 18), w.until - 70000); P.run(25); const l = P.at(h.id); assert.ok(l.length); P.beat(l); P.run(5); assert.ok([...P.W.list.values()].filter(o => o.home === h && l.some(q => q.wild.slot === o.wild.slot)).every(o => !o.B && o.rest > 100));
  P.now += 100000; P.run(1); for (const o of P.W.list.values()) if (o.home === h && !o.B && o.slow) assert.ok(o.rest < 20, String(o.rest)); let s = 0; const slots = l.map(o => o.wild.slot); while (s++ < 60 && !P.at(h.id).some(o => slots.includes(o.wild.slot))) P.run(1); assert.ok(s >= 5 && s < 45, `${s} s after the pause`); P.W.dispose();
});
test('the lands do not feel empty: from every home that you cleared, others stand within twenty seconds of walking', t => {
  for (const [k, C] of Object.entries(LANDS)) { let bad = 0, n = 0; const by = new Map(C.homes.map(h => [h.id, h])); for (let i = 0; i < 6; i++) { const l = wildsAt(T0 + i * WINDOW * .7, C.homes).filter(w => !w.demon), here = [...new Set(l.map(w => w.home))]; for (const a of here) { const p = by.get(a), d = here.filter(b => b !== a).map(b => Math.hypot(by.get(b).x - p.x, by.get(b).z - p.z)).sort((x, y) => x - y); n++; if (!(d[1] < 100)) bad++; } } t.diagnostic(`${k}: ${n - bad} of ${n} homes have two others within 100 m`); assert.ok(bad / n < .03, `${k} ${bad} of ${n}`); }
});
test('the gate, the demon castle and tales keep their own rules', () => { const s = readFileSync(new URL('../../web/sky/echo/wild.js', import.meta.url), 'utf8'); assert.match(s, /ours = \(q, home\) => !!home && !home\.closed && !q\.place && !q\.demon/); assert.ok(isFoe('mooguard')); });
test('INDOORS: you stand on its place in a room: it comes back in the house, never in the grass behind the wall', t => {
  const C = LANDS.haunt, homes = C.homes.filter(h => h.kind === 'wood'), out = []; let n = 0, room = 0, least = 99; assert.ok(homes.length >= 9);
  for (const h of homes) for (let i = 0; i < 6; i++) for (const d of [0, 1]) { const P = page(C, near(h, d), T0 + i * 400000 + 1000);
    P.run(40, () => { const o = P.at(h.id)[0], b = o?.b; if (!o) return false; n++; if (o.back) least = Math.min(least, Math.hypot(b.x - P.me.x, b.z - P.me.z));
      if (P.W.nav.straight(b, h.x, h.z, 20)) room++; else if (Math.abs(b.y - h.y) > .4) out.push(`${h.id} ${b.x.toFixed(1)} ${b.y.toFixed(1)} ${b.z.toFixed(1)}`); return true; }); }
  t.diagnostic(`${n} came, ${room} with a straight way to the middle of the room, never nearer than ${least.toFixed(1)} m; outside: ${out.join(' | ') || 'none'}`); assert.ok(n > 50, `${n}`); assert.deepEqual(out, []); assert.ok(least > 2.2);
});
