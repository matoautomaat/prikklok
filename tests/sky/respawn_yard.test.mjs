// RESPAWN in the demon castle: a yard you cleared stays empty for six minutes after the last one fell, and never fills before your eyes (echo/respawn.js: createYards, wild.js).
// The real yards and foes on flat ground, without a picture.   node --test tests/sky/respawn_yard.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { createWild } from '../../web/sky/echo/wild.js';
import { createYards, unseen, YARD } from '../../web/sky/echo/respawn.js';
import { YARDS, foesAt } from '../../web/sky/echo/rules/keep.js';
import * as isles from '../../web/sky/places/isles.js'; import { poseCourse } from '../../web/sky/kit.js';

const T0 = 20000 * 86400000, C = isles.makeCourse({}); poseCourse(C, 0); const H = C.homes.find(h => h.kind !== 'air' && h.kind !== 'water'); // a flat place of the first land: the ground of the castle is a test of its own (keep_floor)
const body = () => ({ r: .4, h: .7, root: { position: {}, rotation: {}, visible: true }, place() { return this; }, walk() {}, do() {}, mood() {}, lookAt() { return this; }, glow() { return this; }, fade() { return this; }, scale() {} });
const shelf = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const Q = YARDS.find(y => y.id === 'dc1'), place = { id: 'dc1', area: 'keep', x: H.x, y: H.y, z: H.z, r: 2.4, kind: 'grass', busy: 1, fierce: true, half: Q.half };
const lens = { fov: 50, aspect: 2, matrixWorld: { elements: new Float32Array(16) } }, look = (x, z) => { const e = lens.matrixWorld.elements, n = Math.hypot(x, z) || 1; e.fill(0); e[0] = z / n; e[2] = -x / n; e[5] = 1; e[8] = -x / n; e[10] = -z / n; e[15] = 1; };
function page(start, o = {}) { // a page of its own, as main.js asks: every second who is there, without those you have beaten
  const P = { now: start, gone: new Set(), me: { x: H.x + 8, y: H.y, z: H.z, vx: 0, vz: 0 }, facing: true }; const same = { with: !!o.with, on: !!o.with, folk: [], now: () => P.now };
  P.W = createWild({ C, W: { ev: [] }, w: { tier: 'low', camera: lens, fx: { burst() {} }, scene: { add() {}, remove() {} } }, beasts: { ready: () => true, load: () => Promise.resolve(), free() {}, make: body }, me: P.me, sky: () => ({ phase: 'noon', weather: 'clear' }), same });
  P.set = () => P.W.set(foesAt(P.now, 'castle').filter(w => w.home === 'dc1' && !P.gone.has(w.id)).map(q => ({ ...q, stage: 1, place })));
  P.at = () => [...P.W.list.values()].filter(q => q.B && !q.bye); P.all = () => foesAt(P.now, 'castle').filter(w => w.home === 'dc1');
  P.run = (s, each) => { for (let i = 0; i < s * 20; i++) { P.now += 50; const s = P.facing ? 1 : -1, e = lens.matrixWorld.elements; look((H.x - P.me.x) * s, (H.z - P.me.z) * s); e[12] = P.me.x; e[13] = P.me.y + 2; e[14] = P.me.z; if (i % 20 === 0) P.set(); P.W.update(.05, P.now / 1000); if (each?.() === true) return true; } return false; };
  P.fell = l => { for (const q of l) { P.gone.add(q.wild.id); P.W.fell(q.wild.id); } }; P.go = d => { P.me.x = H.x + d; }; return P;
}
const start = left => { const f = foesAt(T0, 'castle').find(q => q.home === 'dc1'); return f.until + 90000 - left * 1000; }; // so that this life has `left` seconds to go
function clear(left, o) { const P = page(start(left) - 20000, o); P.run(20); assert.equal(P.at().length, P.all().length, 'the whole yard stands there'); P.fell(P.at()); P.t = P.now; return P; }
const since = P => (P.now - P.t) / 1000;

test('a cleared yard stays empty for six minutes, however late in its life it fell, near it and away from it', () => {
  for (const left of [69, 45, 10, 1]) for (const d of [3, 20, 45, 100]) { const P = clear(left); P.go(d); P.facing = false; assert.equal(P.run(YARD.away - 2, () => P.at().length > 0), false, `${left} s left, ${d} m away: back after ${since(P)} s`); P.W.dispose(); }
});
test('the fight went on into the next life: those do not stand there when you have won', () => {
  const P = page(start(20) - 20000); P.run(20); const l = P.at(); for (const o of l) o.inCombat = o.held = true; P.now += 21000; P.set(); assert.ok(P.W.list.size > l.length); P.fell(l); P.t = P.now; assert.equal(P.run(YARD.away - 2, () => P.at().length > 0), false, `after ${since(P)} s`); P.W.dispose();
});
test('then it comes, all of them, but not within 25 metres and not while you look; you look on: a while later', () => {
  let P = clear(40); P.go(40); P.facing = false; assert.ok(P.run(YARD.away + 5, () => P.at().length > 0)); assert.ok(since(P) > YARD.away - 1 && since(P) < YARD.away + 4, String(since(P))); P.run(3); assert.equal(P.at().length, P.all().length); P.W.dispose();
  P = clear(40); P.go(40); assert.ok(P.run(YARD.away + YARD.polite + 5, () => P.at().length > 0)); assert.ok(since(P) > YARD.away + YARD.polite - 1, String(since(P))); P.W.dispose();
  P = clear(40); P.go(8); assert.equal(P.run(900, () => P.at().length > 0), false, 'you stand beside it'); P.go(40); P.facing = false; assert.ok(P.run(4, () => P.at().length > 0), 'and now you walked away'); P.W.dispose();
  P = clear(40); P.go(8); P.run(500); P.go(18); P.facing = false; assert.ok(P.run(4, () => P.at().length > 0), 'a long time, out of the picture'); P.W.dispose();
});
test('you ran away: who still stood stands there again, the places of the fallen stay empty', () => {
  const P = page(start(30) - 20000); P.run(20); const l = P.at(); P.fell(l.slice(0, 2)); P.t = P.now; const up = l.slice(2).map(o => o.wild.slot); let most = 0; P.run(YARD.away - 2, () => { for (const o of P.at()) assert.ok(up.includes(o.wild.slot), `${o.wild.id} after ${since(P)} s`); most = Math.max(most, P.at().length); }); assert.ok(most >= 1); P.W.dispose();
});
test('a friend beat them: the same six minutes; his win did not count: they stand there again', () => {
  let P = page(start(40) - 20000, { with: true }); P.run(20); for (const o of P.at()) { P.gone.add(o.wild.id); P.W.lend(o.wild.id, true, true); } P.t = P.now; P.run(3); P.go(45); P.facing = false; assert.equal(P.run(YARD.away - 6, () => P.at().length > 0), false, `after ${since(P)} s`); assert.ok(P.run(8, () => P.at().length > 0)); P.W.dispose();
  P = clear(60); const ids = [...P.gone]; P.gone.clear(); for (const id of ids) P.W.again(id); P.go(30); P.facing = false; assert.ok(P.run(8, () => P.at().length === ids.length)); P.W.dispose();
});
test('a whole yard comes, also when the places are few, and nobody of it turns up in the middle of the fight or just after it', () => {
  const f = foesAt(T0, 'castle').filter(q => q.home === 'dc1'), five = n => { const P = page(T0); P.set = () => P.W.set([...Array(n).keys()].map(k => ({ ...f[0], id: `keep.dc1.${k}.0.77`, slot: k, stage: 1, place })).filter(q => !P.gone.has(q.id))); return P; }; let P = five(8); P.run(12); assert.equal(P.at().length, 8); P.W.dispose();
  P = five(5); P.run(9, () => P.at().length === 3); const l = P.at(); assert.equal(l.length, 3); for (const o of l) o.inCombat = o.held = true; P.run(20); assert.equal(P.at().length, l.length, 'one came into the fight'); P.fell(l); P.run(60); assert.equal(P.at().length, 0, 'one came after the win'); P.W.dispose();
});
test('opening the page again brings nobody back sooner; rubbish and another clock do no harm', () => {
  const m = { t: 1e12 }, S = shelf(), w = (slot, home = 'dc1') => ({ home, slot }), Y = createYards({ now: () => m.t, memory: S }); Y.fell(w(0), [1, 2]); Y.fell(w(1), [2]); m.t += 60000; const Z = createYards({ now: () => m.t, memory: S }); assert.equal(Z.left(w(0)), YARD.away - 60); assert.equal(Z.left(w(2)), null); assert.equal(Z.left(w(3)), YARD.away - 60, 'one more than there were'); assert.equal(Z.left(w(0, 'dc2')), null);
  Z.fell(w(2)); assert.equal(Z.left(w(0)), YARD.away, 'counted from the last one'); Z.back(w(0)); assert.equal(Z.left(w(0)), null); Z.fell(w(0)); m.t += YARD.keep * 1000 + 1; assert.equal(Z.left(w(0)), null); m.t -= 9e6; assert.equal(Z.left(w(0)), null);
  for (const v of ['{', '7', '[[1]]', '[["dc1",{"at":"x"}]]', '[["dc1",null]]', 'null']) { const R = createYards({ now: () => 5, memory: { getItem: () => v, setItem() { throw new Error('full'); } } }); assert.equal(R.left(w(0)), null); assert.doesNotThrow(() => R.fell(w(0))); }
  assert.ok(!unseen(1, 99, false)); assert.ok(unseen(0, 26, false)); assert.ok(!unseen(0, 26, true)); assert.ok(!unseen(-999, 11, false));
});

// TOGETHER: on the page of who began the fight the fifth had no body yet, so nobody fought it; on the page of his friend it stood there, and went on standing there alone after the win.
const five = () => { for (let t = T0; ; t += 90000) { const l = foesAt(t, 'castle').filter(q => q.home === 'dc1'); if (l.length === 5) return l[0].since + 20000; } };
test('a group of five of which four were fought by a friend: the fifth goes too, and the yard is empty for you as well', () => {
  for (const how of ['his win', 'you fought along', 'he had won before you came']) {
    const P = page(five(), { with: true }); P.run(20); const l = P.at(); assert.equal(l.length, 5); const four = l.slice(0, 4), last = l[4];
    if (how !== 'he had won before you came') for (const o of four) P.W.lend(o.wild.id, true); if (how === 'you fought along') for (const o of four) { P.W.lend(o.wild.id, false); P.W.hold(o.wild.id); o.inCombat = true; } P.run(4); assert.ok(last.B && !last.bye, 'as long as they fight it stands there');
    if (how === 'you fought along') { for (const o of four) o.inCombat = o.held = false; P.fell(four); } else for (const o of four) { P.gone.add(o.wild.id); P.W.lend(o.wild.id, true, true); }
    P.t = P.now; assert.ok(last.bye || !last.B, how); P.run(8); assert.equal(P.at().length, 0, how); P.go(45); P.facing = false; assert.equal(P.run(YARD.away - 12, () => P.at().length > 0), false, `${how}: after ${since(P)} s`); assert.ok(P.run(12, () => P.at().length > 0), 'and then the whole yard comes'); P.W.dispose();
  }
});
test('but who was fought and still stands stays, and so do those that stood by while you alone beat one', () => {
  let P = page(five(), { with: true }); P.run(20); let l = P.at(); for (const o of l.slice(0, 4)) P.W.lend(o.wild.id, true); for (const o of l.slice(0, 3)) { P.gone.add(o.wild.id); P.W.lend(o.wild.id, true, true); } P.W.lend(l[3].wild.id, false); P.run(8); assert.equal(P.at().filter(o => !o.lent).length, 2, 'he ran away from the fourth'); P.W.dispose();
  P = page(five()); P.run(20); l = P.at(); P.W.hold(l[0].wild.id); P.fell(l.slice(0, 1)); P.run(8); assert.equal(P.at().length, 4); P.W.dispose();
  P = page(five()); P.run(20); l = P.at(); P.fell(l.slice(0, 4)); P.run(8); assert.equal(P.at().length, 1, 'alone: it is on your own page, so it can be fought'); P.W.dispose();
});
test('every 90 seconds another group: never two of them in one yard, the one you stand before stays a while, and the next one does come', () => {
  const life = o => o.wild.id.split('.').slice(-2).join();
  for (const d of [9, 20]) for (let k = 0; k < 6; k++) { const P = page(T0 + k * 977000), been = new Set(), up = () => [...P.W.list.values()].filter(o => o.B); P.go(d); P.run(20); let left = Infinity; const first = life(P.at()[0]), until = P.at()[0].wild.until;
    P.run(400, () => { const l = new Set(up().map(life)); assert.ok(l.size < 2, `${d} m: ${[...l]} stand there together`); for (const v of l) been.add(v); if (left === Infinity && !P.at().some(o => life(o) === first)) left = P.now; }); assert.ok(left - until > 50000 && left - until < 60000, `it left after ${(left - until) / 1000} s`); assert.ok(been.size >= 3, [...been].join(' ')); P.W.dispose(); }
});
test('with a friend: also never two groups in one yard, both of you get the next one, and one that he fights or won keeps nobody out for ever', () => {
  const life = o => o.wild.id.split('.').slice(-2).join(), up = P => [...P.W.list.values()].filter(o => o.B && o.fade > 0);
  for (const what of ['nothing', 'lost', 'fights', 'won']) for (let k = 0; k < 4; k++) { const P = page(T0 + k * 977000, { with: true }); P.go(9); P.run(20); const first = life(P.at()[0]), ids = P.at().map(o => o.wild.id), until = P.at()[0].wild.until; let next = null, freed = null;
    if (what !== 'nothing') P.run((until - P.now) / 1000 - 6); if (what !== 'nothing') for (const id of ids) P.W.lend(id, true, what === 'won'); const t = P.now, mark = { lost: 16000, fights: 60000 }[what]; // the mark goes after ten seconds without a fight (mates_foes.js: LOST), or when his fight is over
    if (what === 'won') { P.go(45); P.facing = false; } // a yard that was beaten never fills before your eyes
    P.run(what === 'won' ? 700 : 200, () => { if (mark && !freed && P.now - t > mark) { freed = P.now; for (const id of ids) if (P.W.list.has(id)) { P.W.lend(id, false); P.W.list.get(id).held = false; } } const l = new Set(up(P).map(life)); assert.ok(l.size < 2, `${what}: ${[...l]} stand there together`); if (!next && P.at().some(o => life(o) !== first && o.fade > .9)) next = P.now; });
    const wait = (next - Math.max(until, freed || 0)) / 1000; assert.ok(next && (what === 'won' ? next - t > YARD.away * 1000 - 5000 : wait < 20), `${what}: the next group after ${next ? wait : 'never'} s`); P.W.dispose(); }
});
