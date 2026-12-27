// AFAR (a play test, 27-12-2026: "in 11 of 16 rounds the pack was missing at 40, 28 and 20 metres and came up right before me"): on the lightest setting only a few animals are there at once.
// The pack you look at gets its places before who lives alone and before what is behind you. Real ground of every land, no picture. (echo/wild.js: rank)
import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYS, T0, afar, land, packsOf, world } from './tools/whole.mjs';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { LIST } from '../../web/sky/echo/rules/tale_foes.js';
import { createNav } from '../../web/sky/echo/nav.js';

test('the pack before you is there, whole, from forty metres', async t => {
  const set = [], walk = []; for (const k of KEYS) { set.push(...await afar(k, 'low', 40)); walk.push(...await afar(k)); } const first = set.filter(q => !q.before), slow = first.filter(q => q.s > 5), mid = l => l.map(q => q.seen).sort((a, b) => a - b), w = mid(walk), n = mid(walk.filter(q => q.nearest));
  t.diagnostic(`set down at 40 m, ${first.length} views without a nearer pack in it: ${first.length - slow.length} whole within 5 s; all ${set.length} views: ${set.filter(q => q.s <= 5).length}. Walking up: middle ${w[w.length >> 1].toFixed(0)} m, as the nearest pack ${n[n.length >> 1].toFixed(0)} m`);
  assert.ok(first.length > 80); assert.ok(slow.length <= first.length * .03, JSON.stringify(slow.slice(0, 5))); assert.ok(set.filter(q => q.s <= 5).length >= set.length * .6); assert.ok(w[w.length >> 1] >= 34); assert.ok(n[Math.floor(n.length * .1)] >= 45);
});
test('while you fight on the lightest setting who lives further off is away, and it is back soon after', async t => {
  const C = await land('isles'), l = wildsAt(T0, C.homes), P = packsOf(C, l); let n = 0, slowest = 0; for (const { h, q } of P.slice(0, 8)) {
    const X = world(C, l, { x: h.x + 2, y: h.y, z: h.z + 2 }), run = s => { for (let i = 0; i < s * 20; i++) X.step(h); }, mine = q.map(w => w.id), far = () => [...X.wild.list.values()].filter(o => o.B && o.home !== mineHome && o.near2 > 18), mineHome = h; run(30); const others = () => [...X.wild.list.values()].filter(o => o.B && o.home !== h).length, before = far().length, all = others(), own = mine.map(id => X.wild.list.get(id)).filter(o => o?.B); if (!before || own.length < q.length) continue;
    for (const o of own) { o.inCombat = true; o.held = true; } run(3); assert.equal(far().length, 0, h.id); assert.ok(own.every(o => o.B), 'the fight itself stays'); for (const o of own) { o.inCombat = false; o.held = false; } let s = 0; while (s < 40 && others() < all) { run(.5); s += .5; } slowest = Math.max(slowest, s); n++; }
  t.diagnostic(`${n} fights, others back within ${slowest} s`); assert.ok(n >= 3); assert.ok(slowest <= 15);
});
test('STORY: who stands before a hidden princess counts as a pack, also with a real pack near on the lightest setting', async t => {
  let near = 0; for (const [id, w] of Object.entries(LIST)) { if (w.slot) continue; const { land: key } = w.place, C = await land(key), G = createNav(C), l = wildsAt(T0, C.homes), P = packsOf(C, l), h = w.place, who = Object.values(LIST).filter(q => q.home === w.home), by = P.map(p => ({ p, d: Math.hypot(p.h.x - h.x, p.h.z - h.z) })).sort((a, b) => a.d - b.d)[0];
    // between them and the nearest pack, some twenty metres from them: there the pack has the picture to itself
    let at = null; const v = Math.atan2(by.p.h.x - h.x, by.p.h.z - h.z); for (let i = 0; i < 24 && !at; i++) { const a = v + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .25, x = h.x + Math.sin(a) * 20, z = h.z + Math.cos(a) * 20; for (const up of [0, 2, 5, -3]) if (!at && G.free(x, h.y + up + .6, z, .4)) at = { x, y: G.F, z }; } if (!at) continue;
    // on a great land no pack lives that near any more (63 m and further): the nearest one is put eight metres from you, so that they still have to share the places
    if (C.big && by.d > 40) { const u = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [at.x + Math.sin(v + i * Math.PI / 4) * 8, at.z + Math.cos(v + i * Math.PI / 4) * 8]).find(([x, z]) => G.free(x, at.y + .6, z, .4)); assert.ok(u, id); C.homes.push({ ...by.p.h, id: 'beside_you', x: u[0], y: G.F, z: u[1] }); l.push(...by.p.q.map(q => ({ ...q, id: q.id.replace(by.p.h.id, 'beside_you'), home: 'beside_you' }))); assert.ok(!l.some((q, i) => l.findIndex(o => o.id === q.id) !== i), 'ids of their own'); }
    const X = world(C, [...l, ...who], at); let s = 0, lot = false, went = 0; const there = new Set(); while (s < 60) { s += X.step(h); lot ||= X.wild.lot; for (const q of who) { const b = !!X.wild.list.get(q.id)?.B; if (b) there.add(q.id); else if (there.delete(q.id)) went++; } } near += lot; const o = who.map(q => X.wild.list.get(q.id)); assert.ok(o.every(o => o?.B && !o.out && o.fade > .6), `${id} ${lot} ${o.map(o => !!o?.B)}`); assert.equal(went, 0, `${id} goes away and comes back`); }
  t.diagnostic(`${near} of them with a pack near`); assert.ok(near >= 4);
});
test('who stands still and looks round on the lightest setting sees nobody come and go: places are given by where you walk', async t => {
  let late = 0, close = 0, places = 0; for (const k of KEYS) { const C = await land(k), l = wildsAt(T0, C.homes); for (const { h } of packsOf(C, l).filter((_, i) => i % 2 === 0)) {
    const X = world(C, l, { x: h.x + 9, y: h.y, z: h.z + 9 }), was = new Map(); let s = 0; places++; while (s < 100) { const q = Math.floor(s / 6) * Math.PI / 2; s += X.step({ x: X.me.x + Math.sin(q), z: X.me.z + Math.cos(q) }); for (const o of X.wild.list.values()) { const b = !!o.B; if (b && was.get(o.wild.id) === false && s > 26) { late++; if (o.near2 < 30 && Math.cos(Math.atan2(o.b.x - X.me.x, o.b.z - X.me.z) - q) > .68) close++; } was.set(o.wild.id, b); } } } }
  t.diagnostic(`${places} places, 74 s each: ${late} came, ${close} of them in the picture within 30 m (before this work 14 and 4; by where you look over 200)`); assert.ok(places > 50); assert.ok(late <= 14); assert.ok(close <= 4);
});
test('put down somewhere else, the lens still turns: a moment later what you look at counts, not what it showed before', async t => {
  let n = 0, right = 0; for (const k of KEYS) { const C = await land(k), l = wildsAt(T0, C.homes), P = packsOf(C, l); for (const { h, q } of P) for (let a = 0; a < 16; a++) {
    const v = a * Math.PI / 8, x = h.x + Math.sin(v) * 40, z = h.z + Math.cos(v) * 40, side = p => { const u = p.h.x - x, w = p.h.z - z, m = Math.hypot(u, w); return [m, (u * (h.x - x) + w * (h.z - z)) / 40 / m]; }, l2 = P.filter(p => p.h !== h).map(p => [...side(p), p.q.length]);
    if (l2.some(([m, c]) => m < 40 && c > .4 || m < 17) || l2.reduce((t, [m, c, k]) => t + (m < 38 && c < -.2 ? k : 0), 0) < 6) continue; // nobody nearer before you, and enough behind you to fill every place
    const X = world(C, l, { x: x + 60, y: h.y, z: z + 60 }), back = { x: x - (h.x - x), z: z - (h.z - z) }; for (let i = 0; i < 40; i++) X.step({ x: X.me.x - (h.x - x), z: X.me.z - (h.z - z) }); Object.assign(X.me, { x, y: h.y, z }); let s = 0; for (let i = 0; i < 4; i++) s += X.step(back); while (s < 15) s += X.step(h); n++; right += q.every(w => X.wild.list.get(w.id)?.B); } }
  t.diagnostic(`${right} of ${n} whole after 15 s`); assert.ok(n >= 5, String(n)); assert.equal(right, n);
});
test('one that came back only looks round for two seconds, and then it is itself again', async () => {
  const C = await land('isles'), l = wildsAt(T0, C.homes), { h, q } = packsOf(C, l)[0], X = world(C, l, { x: h.x + 25, y: h.y, z: h.z }), o = X.wild.list.get(q[0].id); o.slow = true; o.back = true; o.rest = 0; let s = 0; while (s < 40 && !o.B) s += X.step(h); assert.ok(o.B); assert.ok(o.young > 1); for (let i = 0; i < 50; i++) X.step(h); assert.ok(o.young <= 0, String(o.young));
});
test('ON FOOT: from pack to pack for five minutes: whoever you stand with is there, also when the pack next door is in the picture', async () => {
  const { stroll } = await import('./tools/whole.mjs'), all = []; for (const k of ['isles', 'haunt', 'bellwater']) all.push(...(await stroll(k)).map(r => ({ ...r, home: k + '/' + r.home }))); const late = all.filter(r => r.wait > 3); assert.ok(all.length > 30, String(all.length));
  assert.ok(late.length <= 2, `${late.length} of ${all.length} homes stay empty for more than three seconds: ${late.map(r => r.home + ' ' + r.wait.toFixed(0)).join(', ')}`);
});
