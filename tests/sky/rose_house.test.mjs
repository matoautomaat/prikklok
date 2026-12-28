// The Hundred-Year Night in the haunted house: the five candles, the chair, the waltz and the words (web/sky/echo/rose).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as P from '../../web/sky/echo/rose/house_plan.js';
import { ROOMS, TABLE, SEATS, POND } from '../../web/sky/places/haunt.js';

const inside = (r, q, m = 0) => q.x > r.x0 + m && q.x < r.x1 - m && q.z > r.z0 + m && q.z < r.z1 - m;
const room = id => { const r = ROOMS[id] || Object.values(ROOMS).find(q => q.id === id); return r && { x0: r.x0 ?? r.x[0], x1: r.x1 ?? r.x[1], z0: r.z0 ?? r.z[0], z1: r.z1 ?? r.z[1] }; };
test('five candles, one in each room of the ground floor, and they wake every guest once', () => {
  assert.equal(P.CANDLES.length, 5); assert.deepEqual(P.CANDLES.flatMap(c => c.who).sort(), [0, 1, 2, 3, 4, 5, 6]); assert.equal(P.ALL, 31);
  for (const c of P.CANDLES) { const r = room(c.id); assert.ok(r, c.id); assert.ok(inside(r, c, .4), c.id + ' stands in its room'); assert.ok(P.WORDS[c.say], c.say); }
  for (const c of P.CANDLES) for (const s of SEATS) assert.ok(Math.hypot(c.x - s.x, c.z - s.z) > .8, c.id + ' is not on a chair');
  assert.equal(P.count(0b10101), 3); assert.equal(P.burns(0b100, 2), true); assert.equal(P.burns(0b100, 1), false);
});
test('the chair too many stands in the dining room, free of the table and of the eight real chairs', () => {
  assert.ok(inside(room('dining'), P.CHAIR, .4)); assert.ok(Math.abs(P.CHAIR.z - TABLE.z) > TABLE.hz + .5 || Math.abs(P.CHAIR.x - TABLE.x) > TABLE.hx + .5);
  for (const s of SEATS) assert.ok(Math.hypot(P.CHAIR.x - s.x, P.CHAIR.z - s.z) > 1);
});
test('the dance floor lies on the grass: not in the house, not in the pond, and nobody dances into another couple', () => {
  assert.ok(P.LAWN.z - P.LAWN.r - .5 > -8); assert.ok(Math.hypot(P.LAWN.x - POND.x, P.LAWN.z - POND.z) > P.LAWN.r + POND.r + 1);
  const a = {}, b = {}, c = {}, d = {}; let least = 9; for (let t = 0; t < P.BAR * 48; t += .1) { P.couple(t, 0, a); P.couple(t, 1, b); P.couple(t, 2, c); P.couple(t + P.BAR * 6, 2, d); /* a friend dances across the floor */ for (const [p, q] of [[a, b], [c, b], [a, c], [d, a], [d, b], [d, c]]) for (const [px, pz] of [[p.ax, p.az], [p.bx, p.bz]]) for (const [qx, qz] of [[q.ax, q.az], [q.bx, q.bz]]) least = Math.min(least, Math.hypot(px - qx, pz - qz)); }
  assert.ok(least > .5, 'least distance ' + least.toFixed(2));
});
test('partners look at each other and the couple moves without a jump', () => {
  const o = {}, n = {}; for (let t = 0; t < P.BAR * 24; t += 1 / 30) for (const i of [0, 1, 2]) { P.couple(t, i, o); const x = o.ax, z = o.az, f = Math.atan2(o.bx - o.ax, o.bz - o.az); assert.ok(Math.cos(f - o.ay) > .999); P.couple(t + 1 / 30, i, n); assert.ok(Math.hypot(n.ax - x, n.az - z) < .15); }
});
test('the tune is whole bars of three, as long as its bass', () => { const beats = P.TUNE.reduce((n, q) => n + q[1], 0); assert.equal(beats % 3, 0); assert.equal(beats / 3, P.BASS.length); });
test('every word is there in English and Chinese, and short', () => {
  for (const [k, v] of Object.entries(P.WORDS)) { assert.equal(v.length, 2, k); assert.ok(v[0] && v[0].length <= 68, k + ' ' + v[0].length); assert.match(v[1], /[\u4e00-\u9fff]/, k); assert.doesNotMatch(v[0], /[\u4e00-\u9fff]/, k); }
  const code = ['house.js', 'day.js'].map(f => readFileSync(new URL('../../web/sky/echo/rose/' + f, import.meta.url), 'utf8')).join('\n'); for (const m of code.matchAll(/WORDS\.([a-z]\w*)/g)) assert.ok(P.WORDS[m[1]], m[1]);
});
test('the scenes only show: they never write a save and never call the service', () => { for (const f of ['house.js', 'day.js', 'chair.js', 'thread.js', 'story.js']) { const s = readFileSync(new URL('../../web/sky/echo/rose/' + f, import.meta.url), 'utf8'); assert.doesNotMatch(s, /localStorage|store\.(run|act|send)|fetch\(/, f); } });
test('who speaks outside your picture is still read', async () => { const s = readFileSync(new URL('../../web/sky/echo/rose/voice.js', import.meta.url), 'utf8'), outside = new Function('return ' + s.match(/outside = (.*);/)[1])(); assert.equal(outside(0, 0, .9), false); assert.equal(outside(1.3, 0, .9), true); assert.equal(outside(0, 0, 1.1), true); });
const code = f => readFileSync(new URL('../../web/sky/echo/rose/' + f, import.meta.url), 'utf8');
test('small wrong things in the house: nobody ever says a word about the hats, the smiles or the thirteen there', () => {
  assert.ok(Math.hypot(P.THIRTEEN.x + 4.6, P.THIRTEEN.z + 9.6) < .5 && P.THIRTEEN.y > 2.3, 'the thirteen is on the tall clock'); assert.ok(P.NO >= 0 && P.NO < 7);
  for (const k of [...P.CANDLES.map(c => c.say), 'n', 'c_1', 'c_2', 'c_3', 'chair', 'goal', 'bring', 'u_0', 'u_1', 'u_2', 'u_3', 'u_4']) { assert.doesNotMatch(P.WORDS[k][0], /\bhat|thread|smil|thirteen|Magda/i, k); assert.doesNotMatch(P.WORDS[k][1], /帽|线|笑|十三|玛格达/, k); }
  const h = code('house.js'); assert.doesNotMatch(h, /mood\('(shy|open|sad)'\); a\.play\('float'\)/); assert.match(h, /createHats/);
});
test('she only asks, thanks and sits: what comes after that is the film; and on the awake day she is not there', () => {
  const h = code('house.js'), give = h.slice(h.indexOf('async function give()'), h.indexOf('async function give()') + 1500); assert.ok(give.indexOf('s.sit(') > 0 && give.indexOf('done(6)') > give.indexOf('s.sit(')); assert.doesNotMatch(give, /loose\(|calm|'free'/);
  assert.doesNotMatch(code('day.js'), /MAGDA|createChair|\.wear\(/); assert.match(code('day.js'), /hats\.lie/); assert.equal(P.MAGDA, undefined);
});
test('a hat is light, and its foot is as wide as a head', async () => {
  const { hatShape, FIT } = await import('../../web/sky/echo/rose/hats.js'), g = hatShape(); g.computeBoundingBox(); const b = g.boundingBox; assert.ok(g.index.count / 3 < 420); assert.ok(b.max.y > .24 && b.max.y < .32); assert.ok(b.max.x - b.min.x < .22); for (const k of ['lady', 'butler', 'lantern', 'imp']) assert.equal(FIT[k].length, 2);
});
test('no candle is lit through the wall from the garden', () => { assert.match(code('house.js'), /zone !== 'out'[^)]*\) put\('rose\.' \+ c\.id/); });
