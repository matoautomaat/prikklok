// WHOLE (a play test, 27-12-2026: "8 of 14 fights began with 2 to 4 of the 5"): a pack fights as a whole, also when you strike the first one that comes back, and the service lets every such fight begin.
// Real ground of every land, no picture. (combat/whole_pack.js, echo/wild.js: besides)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KEYS, jam, meet, T0 } from './tools/whole.mjs';
import { createWhole } from '../../web/sky/combat/whole_pack.js';
import { placeOpen } from '../../web/sky/combat/profile_open.js';

const floorOf = G => (x, z, y) => G.floor(x, z, y);
const begin = land => ({ C, G, X, first, q, h }) => {
  const W = createWhole({ p: X.me, wilds: () => X.wild, floor: floorOf(G), visible: G.visible }), l = W.ready(first), foot = o => o.b.base ?? o.b.y; let no = '';
  try { const r = placeOpen(C, { animals: q.map(w => ({ ...w, level: w.level || 5 })), stats: { level: 10 }, land }, { at: T0, startled: false, start: { x: X.me.x, y: X.me.y, z: X.me.z, yaw: 0, vx: 0, vz: 0 }, animals: l.map(o => ({ id: o.wild.id, x: o.b.x, y: foot(o), z: o.b.z, yaw: o.b.yaw })) }); assert.equal(r.enemies.length, l.length); } catch (e) { no = e.code || e.message; }
  const seen = l.map(o => W.veil(o.wild.id, 1, .1)); return { now: l.length, no, near: Math.min(...l.slice(1).map(o => Math.hypot(o.b.x - X.me.x, o.b.z - X.me.z))), soft: seen.filter(k => k < 1).length, all: new Set(l.map(o => o.wild.id)).size };
};
test('who strikes the first one that comes back has the whole pack, and the service agrees', async t => {
  const all = []; for (const k of KEYS) all.push(...await meet(k, begin(k))); const part = all.filter(q => q.now < q.n), no = all.filter(q => q.no);
  t.diagnostic(`${all.length} fights: the old way ${all.filter(q => q.old < q.n).length} with a part, now ${part.length}; refused ${no.length}; ${all.reduce((s, q) => s + q.soft, 0)} came in softly; nearest to you ${Math.min(...all.map(q => q.near)).toFixed(1)} m; ${part.slice(0, 6).map(q => JSON.stringify(q)).join(' ')} ${no.slice(0, 4).map(q => JSON.stringify(q)).join(' ')}`);
  assert.ok(all.length > 80); assert.deepEqual(no, []); assert.ok(all.every(q => q.all === q.now)); assert.deepEqual(part, []);
});
// Once in 27 the pack of the jars began with one of its two: you stood where the other one would come, so it waited outside for room, for 18 seconds and longer, and the fight began without it.
for (const shut of [false, true]) test(`you stand where the other one would come${shut ? ', and there is no free floor at all' : ''}: it comes in beside the one you struck, and the service lets that fight begin`, async () => {
  const q = await jam('haunt', 'hn_jars', begin('haunt'), shut); assert.equal(q.late, 1, 'the test no longer keeps it outside'); assert.equal(q.now, q.n); assert.equal(q.all, q.n); assert.equal(q.no, ''); assert.equal(q.soft, 1, 'it comes in softly');
});
test('one that fades in or has no body yet belongs to it; one that a friend fights, that is beaten or not in the ticket does not', () => {
  const home = { id: 'h', x: 0, y: 0, z: 0 }, make = (slot, o = {}) => ({ wild: { id: 'h.' + slot, slot, herd: 5 }, home, here: true, fade: 1, want: 1, B: {}, b: { x: slot * 1.5, y: 0, z: 0, r: .4 }, ...o }), first = make(0), fading = make(1, { fade: .1 }), none = make(2, { B: null, b: null }), away = make(3, { b: { x: 30, y: 0, z: 0, r: .4 } }), lent = make(4, { lent: true }), won = make(5, { won: true });
  const list = new Map([first, fading, none, away, lent, won].map(o => [o.wild.id, o])), wild = { list, bring(id) { const o = list.get(id); o.B = {}; o.b = { x: 2, y: 0, z: 2, r: .4 }; o.fade = 0; return o; }, nav: { F: 0, free: () => true, put(b, x, y, z) { Object.assign(b, { x, y, z }); } } };
  const W = createWhole({ p: { x: -3, y: 0, z: 0 }, wilds: () => wild, floor: () => 0, visible: () => true }); assert.deepEqual(W.ready(first).map(o => o.wild.slot), [0, 1, 2, 3]); assert.ok(Math.hypot(away.b.x, away.b.z) < 6);
  for (const id of ['h.1', 'h.2', 'h.3']) { let k = 0; for (let i = 0; i < 60; i++) { const v = W.veil(id, 1, 1 / 60); assert.ok(v >= k && v - (k || 0) < .11 || !k); k = v || k; } assert.equal(k, 1); } assert.equal(W.veil('h.0', 1, .1), 1); assert.deepEqual(W.ready(first, o => o.wild.slot !== 1).map(o => o.wild.slot), [0, 2, 3]);
  const alone = make(0); alone.wild.herd = 1; assert.deepEqual(W.ready(alone), [alone]);
});
test('the page asks the ticket for all of them, also when the blow comes before it', () => { const s = readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'); assert.match(s, /ids = \[o, \.\.\.whole\.mates\(o\)\]/); assert.match(s, /tickets\.want\(o\.home\.id, ids, /); assert.match(s, /whole\.ready\(first/); });
