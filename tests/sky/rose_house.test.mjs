// The Hundred-Year Night in the haunted house: the five candles, the chair, the waltz and the words (web/sky/echo/rose).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../../web/sky/echo/rose/house_plan.js';
import { FLAMES, ALL } from '../../web/sky/echo/rules/rose.js';
import { ROOMS, TABLE, SEATS, POND } from '../../web/sky/places/haunt.js';

const inside = (r, q, m = 0) => q.x > r.x0 + m && q.x < r.x1 - m && q.z > r.z0 + m && q.z < r.z1 - m;
const room = id => { const r = ROOMS[id] || Object.values(ROOMS).find(q => q.id === id); return r && { x0: r.x0 ?? r.x[0], x1: r.x1 ?? r.x[1], z0: r.z0 ?? r.z[0], z1: r.z1 ?? r.z[1] }; };
test('five candles, those of the house and of the rules in the same order, and they wake every guest once', () => {
  assert.deepEqual(P.CANDLES.map(c => [c.x, c.z]), FLAMES); assert.equal(P.ALL, ALL); assert.deepEqual(P.CANDLES.flatMap(c => c.who).sort(), [0, 1, 2, 3, 4, 5, 6]);
  for (const c of P.CANDLES) { assert.ok(P.WORDS[c.say], c.say); assert.ok(c.top > c.y && c.top < c.y + 1.6, c.id + ' in reach'); assert.ok(c.zone); }
  assert.equal(P.count(0b10101), 3); assert.equal(P.burns(0b100, 2), true); assert.equal(P.burns(0b100, 1), false);
});
test('the chair too many stands in the dining room, free of the table and of the eight real chairs', () => {
  assert.ok(inside(room('dining'), P.CHAIR, .4)); assert.ok(Math.abs(P.CHAIR.z - TABLE.z) > TABLE.hz + .5 || Math.abs(P.CHAIR.x - TABLE.x) > TABLE.hx + .5);
  for (const s of SEATS) assert.ok(Math.hypot(P.CHAIR.x - s.x, P.CHAIR.z - s.z) > 1);
});
test('the dance floor lies on the grass: not in the house, not in the pond, and nobody dances into another couple', () => {
  assert.ok(P.LAWN.z - P.LAWN.r - .5 > -8); assert.ok(Math.hypot(P.LAWN.x - POND.x, P.LAWN.z - POND.z) > P.LAWN.r + POND.r + 1);
  const a = {}, b = {}, c = {}; let least = 9; for (let t = 0; t < P.BAR * 48; t += .1) { P.couple(t, 0, a); P.couple(t, 1, b); P.couple(t + 80, 2, c); for (const [p, q] of [[a, b], [c, b], [a, c]]) for (const [px, pz] of [[p.ax, p.az], [p.bx, p.bz]]) for (const [qx, qz] of [[q.ax, q.az], [q.bx, q.bz]]) least = Math.min(least, Math.hypot(px - qx, pz - qz)); }
  assert.ok(least > .5, 'least distance ' + least.toFixed(2));
});
test('partners look at each other and the couple moves without a jump', () => {
  const o = {}, n = {}; for (let t = 0; t < P.BAR * 24; t += 1 / 30) for (const i of [0, 1, 2]) { P.couple(t, i, o); const x = o.ax, z = o.az, f = Math.atan2(o.bx - o.ax, o.bz - o.az); assert.ok(Math.cos(f - o.ay) > .999); P.couple(t + 1 / 30, i, n); assert.ok(Math.hypot(n.ax - x, n.az - z) < .15); }
});
test('the tune is whole bars of three, as long as its bass', () => { const beats = P.TUNE.reduce((n, q) => n + q[1], 0); assert.equal(beats % 3, 0); assert.equal(beats / 3, P.BASS.length); });
test('every word is there in English and Chinese, and short', () => {
  for (const [k, v] of Object.entries(P.WORDS)) { assert.equal(v.length, 2, k); assert.ok(v[0] && v[0].length <= 68, k + ' ' + v[0].length); assert.match(v[1], /[\u4e00-\u9fff]/, k); assert.doesNotMatch(v[0], /[\u4e00-\u9fff]/, k); }
  const code = ['house_scene.js', 'folk_scene.js'].map(f => readFileSync(new URL('../../web/sky/echo/rose/' + f, import.meta.url), 'utf8')).join('\n'); for (const m of code.matchAll(/WORDS\.([a-z]\w*)/g)) assert.ok(P.WORDS[m[1]], m[1]);
});
test('the scenes only show: they never write a save and never call the service', () => { for (const f of ['house_scene.js', 'folk_scene.js', 'choice_chair.js', 'choice_thread.js', 'house_story.js', 'house_part.js', 'house.js', 'choice.js', 'folk.js']) { const s = readFileSync(new URL('../../web/sky/echo/rose/' + f, import.meta.url), 'utf8'); assert.doesNotMatch(s, /localStorage|store\.(run|act|send)|fetch\(/, f); } });
test('who speaks outside your picture is still read', async () => { const s = readFileSync(new URL('../../web/sky/echo/rose/house_voice.js', import.meta.url), 'utf8'), outside = new Function('return ' + s.match(/outside = (.*);/)[1])(); assert.equal(outside(0, 0, .9), false); assert.equal(outside(1.3, 0, .9), true); assert.equal(outside(0, 0, 1.1), true); });

test('the fifth candle counts at once: the part asks the state itself, not the copy of the picture before', async () => {
  const { create } = await import('../../web/sky/echo/rose/house.js'), { STEP, ALL } = await import('../../web/sky/echo/rules/rose.js');
  let state = { s: STEP.candles, c: ALL & ~1 }, opts = null, ended = false; const story = { on: true };
  const resto = { house: {}, told: null, async story(o) { if (!o) { ended = true; return null; } opts = o; this.told = story; return story; } };
  const K = { X: { parts: { resto } }, me: { x: 0, z: 0 }, state: () => state, async call() { state = { s: STEP.dream, c: ALL }; return { ok: true }; }, offer: () => null };
  const H = create(K); H.set(state); H.update(); await new Promise(r => setTimeout(r, 0)); assert.equal(opts.step(), 3); assert.notEqual(opts.lit(), ALL);
  await opts.light(0); assert.equal(opts.lit(), ALL, 'no picture has passed yet');
  K.call = async () => ({ ok: false, why: 'slow' }); await assert.rejects(opts.light(0)); H.dispose(); assert.ok(ended, 'the house is given back');
});
