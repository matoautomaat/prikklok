// WOLKENTUIN: every grown-up can be picked up (echo/carry_folk.js, echo/carry_body.js): who may, that their land goes on without them, and that they end where it wants them. Real rules, figures without a graphics card.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const el = () => ({ classList: { add() {}, remove() {}, toggle() {} }, style: { setProperty() {} }, addEventListener() {}, append() {}, remove() {}, getBoundingClientRect: () => ({ width: 100 }), offsetWidth: 100, offsetHeight: 40 });
globalThis.document = { createElement: el, head: { append() {} }, querySelector: () => null }; globalThis.innerWidth = 844; globalThis.innerHeight = 390;
const { lend, createLifts, UP, OFF, FIGHT, HOME, LEASH } = await import('../../web/sky/echo/carry_folk.js'), { bodyOf, lifted, borne } = await import('../../web/sky/echo/carry_body.js');
const src = f => readFileSync(new URL('../../web/sky/' + f, import.meta.url), 'utf8');

const folk = (x, z, o = {}) => ({ kind: 'visitor', kindKey: 'visitor1', variant: 1, x, y: 0, z, yaw: 0, size: 1, height: 1.7, on: true, shown: 1, K: {}, move: 'talk', was: 'talk', end: 0, speed: 1, look_: 'open', stage: { visible: true }, set(x, y, z, yaw) { Object.assign(this, { x, y, z }); if (yaw !== undefined) this.yaw = yaw; return this; }, play(m) { this.move = m; return this; }, look() { return this; }, fade(k) { this.shown = k; return this; }, show(v = true) { this.on = v; return this; }, mood() { return this; }, stay(v) { this.seated = v; return this; }, talk() {}, again() { this.drawn = (this.drawn || 0) + 1; }, at: () => null, ...o });
const body = (B, o = {}) => { const P = { i: B.all.length, x: 2, y: 1, z: 3, yaw: 0.5, size: 1, hip0: 0.85, on: true, hidden: false, g: new Float64Array(46), c: new Float64Array(46), own: [], room: 0, r: { id: 'g1' }, knees: 0, toes: 0, snap() { this.snaps = (this.snaps || 0) + 1; }, goals() { this.g.fill(0); }, hand(s) { this.hands = (this.hands || '') + s; }, bare(t, v) { this.own.find(e => e.name === t).bare = v; }, ...o }; B.all.push(P); return P; };
const G = { hx: 0, hy: 1, hz: 2, lean: 6, twist: 7, yaw: 9, down: 10, joy: 39, sx: 40, sy: 41, tx: 42, ty: 43, brow: 44, sit: 45 };
const kit = () => { const B = { G, all: [], group: { parent: {}, visible: true }, seen: [], plant() {}, pose(P) { B.seen.push([P.x, P.z, !!P.cradle]); }, lose(P, v) { P.lost = v; }, now() {}, update(dt) { lifted(B, dt, () => { for (const P of B.all) B.seen.push([P.x, P.z, !!P.cradle]); }); } }; return B; };
const lifts = (parts, me = { x: 0, y: 0, z: 0 }) => createLifts({ parts, me, ui: { layer: () => el() }, t: { of: v => v[0] }, w: { camera: { position: { x: 0, y: 2, z: 0 } } } });

test('a figure of folk.js: its land goes on with a shadow, and gets it back where it wants it', () => {
  const M = lifts({}), a = folk(1, 1, { seated: true }), home = lend(a); assert.equal(a.seated, false, 'who sat stands up');
  a.set(5, 0, 5, 1).play('wave', { once: true }); a.look(0, 0, 0).fade(0.9); assert.equal(a.x, 1, 'what the land says does not move them'); assert.deepEqual([home.x, home.z, home.move], [5, 5, 'talk']); a.play('serve'); assert.equal(home.move, 'serve');
  M.mine(() => a.set(3, 0, 3, 0))(); assert.equal(a.x, 3, 'what carry.js says does'); assert.equal(home.x, 5); a.mx = 7; assert.equal(a.mx, undefined);
  a.show(false); assert.ok(home.gone); assert.ok(a.on); a.show(true); home.free(); assert.deepEqual([a.x, a.z, a.move, a.seated, a.on], [5, 5, 'serve', true, true]); a.set(6, 0, 6); assert.equal(a.x, 6); assert.equal(a.shadow, null);
});
test('a story that waits for the end of a gesture goes on', () => { const a = folk(0, 0); lend(a); let n = 0; a.play('wave', { once: true, then: () => n++ }); assert.equal(n, 1); });

test('somebody of the village or the restaurant: the same handles, in metres of the world, also in a turned house', () => {
  const B = kit(), P = body(B), site = { at: { x: 10, y: 2, z: -5, yaw: 0.7 }, c: Math.cos(0.7), s: Math.sin(0.7) }, a = bodyOf(P, B, site); assert.equal(bodyOf(P, B, site), a); const x0 = a.x, z0 = a.z; assert.ok(Math.abs(a.y - 3) < 1e-9 && Math.abs(a.yaw - 1.2) < 1e-9);
  const home = a.lend(); a.set(x0 + 1, 3, z0 + 2, 0); assert.ok(Math.abs(a.x - x0 - 1) < 1e-9 && Math.abs(a.z - z0 - 2) < 1e-9); assert.deepEqual([P.x, P.z], [2, 3], 'the shadow stays at its work'); assert.ok(Math.abs(home.x - x0) < 1e-9);
  P.x = 4; assert.ok(Math.abs(home.x - x0) > 1, 'home walks on with the shadow'); P.snap(); assert.equal(P.snaps, undefined);
  B.update(0.016); const [sx, sz] = B.seen[0]; assert.ok(Math.hypot(sx - P.x, sz - P.z) > 0.5, 'drawn where you see them'); assert.equal(P.x, 4, 'and the shadow is back'); a.free(); B.seen.length = 0; B.update(0.016); assert.deepEqual(B.seen[0].slice(0, 2), [4, 3]); P.snap(); assert.equal(P.snaps, 1);
});
test('in your arms: posed once a picture, after you; what was in the hands is not drawn and comes back', () => {
  const B = kit(), P = body(B, { own: [{ name: 'basket', at: 'R' }, { name: 'pot', at: [1, 2, 3] }] }), a = bodyOf(P, B), I = [1, 0, 0, 0, 1, 0, 0, 0, 1]; a.lend(); a.cradle = { r: I, x: 9, y: 1, z: 9, leg: [0, -1, 0], swing: [0, 0], up: 1, head() {}, grab: [{ x: 9, y: 1.4, z: 9, k: 1 }, { x: 9, y: 1, z: 9.2, k: 1 }] }; a.again(0.016);
  assert.ok(B.seen.at(-1)[2]); assert.equal(P.own[0].bare, true); assert.ok(!P.own[1].bare, 'what stands on a table stays there'); assert.equal(P.hands, 'RL'); assert.equal(P.cradle, undefined, 'the land never sees it'); a.cradle = null; a.free(); assert.equal(P.own[0].bare, false);
});
test('a bone in your arms: the hips where the cradle is, size and room kept', () => { const M = new Float64Array(16); borne(M, 0, { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], x: 5, y: 6, z: 7 }, 2, [0, 1, 0], 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1.5, 0, 1.3); assert.deepEqual([...M], [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 5, 7, 7, 1.3]); });
test('their land is far away and draws nobody: then it is done here', () => { const B = kit(), P = body(B), a = bodyOf(P, B); B.turns = 0; a.lend(); B.group.visible = false; B.turns = 5; a.late(0.016, { x: 0, y: 0, z: 0 }, 0); assert.ok(B.group.visible); assert.equal(B.seen.length, 1); a.late(0.016, { x: 0, y: 0, z: 0 }, 0); assert.equal(B.seen.length, 2); B.update(0.016); a.late(0.016, { x: 0, y: 0, z: 0 }, 0); assert.equal(B.seen.length, 3, 'never twice'); });

test('who may: grown-ups near you; never a child, a performer, a swimmer, who lies down or who is already lifted', () => {
  const V = (x, o) => folk(x, 0, o), kid = V(1, { kindKey: 'visitor2' }), man = V(1.5), q = (key, a, o = {}) => ({ key, a, ...o }), parts = { resto: { locals: [q('kid', kid), q('man', man), q('show', V(1), { show: true }), q('far', V(9))], sands: { crowd: { list: [{ a: V(1), swim: true }, { a: V(1), tip: -1.4 }, { a: V(1), play: 1 }, { a: V(1.2) }] } } } }, M = lifts(parts);
  M.update(1); const l = M.list().map(r => r.id); assert.deepEqual(l.sort(), ['beach.3', 'man']); man.taken = true; M.update(1); assert.deepEqual(M.list().map(r => r.id), ['beach.3']);
});
test('no child anywhere in the world: every small body is known as one', () => { assert.match(src('echo/carry_folk.js'), /!q\.kid/); assert.match(src('echo/small/who.js'), /kindKey === 'visitor2'/); assert.match(src('echo/small/who.js'), /kid: Q\.kid \|\|/); assert.match(src('echo/small/who.js'), /kid: !!P\.r\.kid/); });
test('the words: short, in both languages, something for everybody', () => { const all = [...UP, ...OFF, ...FIGHT, ...HOME]; for (const r of all) { assert.equal(r.length, 3); assert.ok(r[1].length < 62, r[1]); assert.ok(/[一-鿿]/.test(r[2]) && r[2].length < 32, r[2]); assert.ok(!/[—–]/.test(r[1])); } for (const l of [UP, OFF, FIGHT, HOME]) assert.ok(l.some(r => !r[0])); assert.equal(new Set(all.map(r => r[1])).size, all.length); assert.ok(LEASH < 115); });
test('quest people: nobody offers their errand while they are in your arms', () => { assert.match(src('echo/castle.js'), /if \(A\.knight\.taken\)/); assert.match(src('echo/castle.js'), /!o\.a\.taken\) offer/); assert.match(src('echo/temples.js'), /q\.here && !q\.P\.taken/); });

const { createMatesLift, lifted: who_, MOST } = await import('../../web/sky/echo/mates_lift.js');
test('what the page of a friend says: a person of this land or nobody; the princesses have their own file; every key fits in the word that is sent', () => {
  const P = what => ({ doing: { what } }); assert.equal(who_(P('carry.village.v06')), 'village.v06'); assert.equal(who_(P('carry.temple.meadow.easy')), 'temple.meadow.easy'); for (const v of ['carry.apple', 'carry.', 'carry.__proto__', 'carry.a.<b>', 'ride.c1', '', undefined]) assert.equal(who_(P(v)), ''); assert.equal(who_({}), '');
  for (const k of ['village.v21', 'house.g19', 'castle.19', 'fair.28', 'stall.lanterns', 'beach.22', 'park.17', 'crew.1', 'folk.5', 'temple.meadow.easy']) assert.ok(('carry.' + k).length <= 24, k);
});
const friend = (id, o = {}) => ({ P: { id: 'f' + id, doing: { what: '' } }, c: {}, X: {}, o: { yaw: 0 }, x: 3, y: 0, z: 0, d: 5, ...o });
function pair(rows) { // my page with my own carry.js cut down to what a friend needs
  const calls = [], w = {}, Y = { lifts: { mine: f => f, again: a => calls.push('again ' + a.id) }, lendTo: id => { const a = rows[id]; if (!a || a.taken) return null; a.taken = true; calls.push('lend ' + id); return { id, a }; }, giveBack: s => { s.a.taken = false; calls.push('back ' + s.id); } }; w.carry = Y; return { w, Y, calls, M: createMatesLift({ w }) };
}
test('a friend lifts somebody: your own copy goes along, once, and walks home when he sets them down or is gone', () => {
  const a = Object.assign(folk(2, 0), { id: 'a' }), g = pair({ 'village.v06': a }), F = friend(1), L = [F], go = n => { for (let i = 0; i < n; i++) { g.M.before(F, 1 / 30); const h = g.M.held.get(F); if (h) h.hold.place = () => {}; g.M.after(F, 1 / 30); g.M.update(L, 1 / 30); } };
  go(5); assert.equal(g.M.held.size, 0); F.P.doing.what = 'carry.village.v06'; go(1); assert.ok(g.M.held.get(F)); const H = g.M.held.get(F); H.hold.ready = () => true; H.hold.take = () => {}; H.hold.down = H.hold.off = () => {}; go(40); assert.equal(H.k, 1); assert.equal(F.X.body, H.hold.body); assert.ok(g.calls.includes('again a')); assert.equal(g.calls.filter(c => c.startsWith('lend')).length, 1);
  F.P.doing.what = ''; go(30); assert.equal(g.M.held.size, 0); assert.equal(F.X.body, null); assert.equal(g.calls.at(-1), 'back village.v06'); assert.ok(Math.abs(a.x - 3) < 1 && a.move === 'idle', 'beside him');
  F.P.doing.what = 'carry.village.v06'; go(20); const K = g.M.held.get(F); assert.ok(K); K.hold.ready = () => true; K.hold.take = K.hold.off = () => {}; go(3); L.length = 0; g.M.update(L, .1); assert.equal(g.M.held.size, 0, 'he left'); assert.equal(g.calls.at(-1), 'back village.v06');
});
test('nobody is lent for a word that fits nobody, far off, in a fight, or to a third friend', () => {
  const g = pair({ 'castle.0': folk(0, 0), 'castle.1': folk(0, 0), 'castle.6': folk(0, 0) }), all = [0, 1, 6].map(i => friend(i, { P: { id: 'f' + i, doing: { what: 'carry.castle.' + i } } })); for (const o of [{ d: 60 }, { riding: true }, { fight: {} }, { c: null }]) { const F = friend(9, { ...o, P: { id: 'x', doing: { what: 'carry.castle.0' } } }); g.M.before(F, .1); assert.equal(g.M.held.size, 0); } const no = friend(8, { P: { id: 'n', doing: { what: 'carry.castle.99' } } }); g.M.before(no, .1); assert.equal(g.M.held.size, 0);
  for (const F of all) g.M.before(F, .1); assert.equal(g.M.held.size, MOST); all[0].fight = {}; g.M.before(all[0], .1); assert.equal(g.M.held.size, MOST - 1, 'a fight: down at once'); g.w.carry = null; g.M.hide(); assert.equal(g.M.held.size, 0);
});
