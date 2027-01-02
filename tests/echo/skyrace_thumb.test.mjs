// The ring race under a real thumb (web/sky/echo/skyrace/thumb.js): late, shaky first-time players find the rings, the pull never flies for you, and your own thumb always wins.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COURSES } from '../../web/sky/echo/rules/skyrace_courses.js';
import { HOLD, STYLES, createLog, createRace, gustAt, replay } from '../../web/sky/echo/rules/skyrace.js';
import { WIDE, steer, thumbOf } from '../../web/sky/echo/skyrace/thumb.js';

const { min, hypot, atan2, sin, cos, floor, round, abs } = Math, wrap = a => atan2(sin(a), cos(a)), dice = s => () => { s = s * 16807 % 2147483647; return s / 2147483647; };
// somebody new: sees the ring .27 to .5 s late, pushes too far or not far enough, trembles, lifts the thumb now and then
function person(seed, course, { help = true, hands = true, slow = false, rivals = 0 } = {}) {
  const r = dice(seed * 7919 + 13), late = (slow ? 24 : 8) + floor(r() * 8), gain = 80 + r() * 144, far = 35 + r() * 35, shake = 2 + r() * 5, R = createRace({ course, seed, style: STYLES[seed % 2], rivals }), log = createLog(), C = R.C, q = [], th = { x: 0, y: 0 }, o = {}; let I = { x: 0, y: 0, boost: 0, use: 0 }, rest = 0, nx = 0, ny = 0, stuck = 0, past = 0;
  while (!R.over) {
    const f = R.flyers[0], g = C.rings[f.next] || C.end; q.push([-wrap(atan2(g.x - f.x, g.z - f.z) - f.yaw), atan2(g.y - f.y, hypot(g.x - f.x, g.z - f.z))]); const see = q.length > late ? q.shift() : [0, 0]; if (R.n % 15 === 0) { nx = (r() - .5) * 2 * shake; ny = (r() - .5) * 2 * shake; }
    let x = see[0] * gain + nx, y = -see[1] * gain + ny; const l = hypot(x, y); if (l > far) { x *= far / l; y *= far / l; } if (rest > 0) { rest--; th.x = th.y = 0; } else if (abs(see[0]) < .12 && abs(see[1]) < .12 && r() < .06) rest = 3 + floor(r() * 14); else { const mx = x - th.x, my = y - th.y, m = hypot(mx, my) || 1, v = min(m, 11); th.x += mx / m * v; th.y += my / m * v; }
    if (R.n % HOLD === 0) { if (!hands) th.x = th.y = 0; thumbOf(th.x, th.y, o); if (help) steer(o, f, C, o); I = { x: round(o.x * 8) || 0, y: round(o.y * 8) || 0, boost: slow && r() < .1 ? 1 : 0, use: slow && r() < .1 ? 1 : 0 }; log.put(I); } R.step(I); if (slow) { for (const e of R.ev) if (e.type === 'miss' && !e.who && C.rings[e.i].s < f.s - 60) past++; const w = C.rings[f.next]; if (w && w.s < f.s - 60) stuck++; }
  }
  const f = R.flyers[0]; return { stuck, past, f, R, log: log.text, got: f.rings.filter(v => v === 1).length / C.rings.length, home: !!f.done };
}
const crowd = (course, o) => { const l = Array.from({ length: 40 }, (_, i) => person(i + 1, course, o)); return { got: l.reduce((a, q) => a + q.got, 0) / l.length, home: l.filter(q => q.home).length / l.length }; };

test('the thumb: still in the middle, full at ' + WIDE + ' px, up is up', () => { assert.deepEqual(thumbOf(3, 2), { x: 0, y: -0 }); assert.ok(thumbOf(WIDE, 0).x === 1 && thumbOf(200, 0).x === 1); assert.ok(thumbOf(0, -30).y > .4 && thumbOf(0, 30).y < -.4); });
for (const course of Object.keys(COURSES)) test(course + ': first-time players catch most rings and everybody comes home; without the pull it is less', () => { const a = crowd(course), b = crowd(course, { help: false }); console.log('  ', course, (a.got * 100).toFixed(0) + ' % of the rings, without the pull', (b.got * 100).toFixed(0) + ' %'); assert.ok(a.got > .9, a.got + ' of the rings'); assert.equal(a.home, 1); assert.ok(a.got > b.got + .08); });
for (const course of Object.keys(COURSES)) test(course + ': it does not fly for you: no thumb, no race', () => { const q = person(3, course, { hands: false }); assert.ok(!q.home && q.got < .25, JSON.stringify(q)); });
test('your own thumb wins: pushed the other way, you turn the other way', () => { for (const x of [-1, 1]) { const R = createRace({ course: 'bells' }), f = R.flyers[0], yaw = f.yaw, o = {}; for (let i = 0; i < 20; i++) { steer({ x, y: 0 }, f, R.C, o); R.step({ x: round(o.x * 8), y: round(o.y * 8), boost: 0, use: 0 }); } assert.ok((wrap(f.yaw - yaw) < 0) === (x > 0) && abs(wrap(f.yaw - yaw)) > .2); } });
test('few sounds: a ring, speed, the end and the music; and the rules of walking never think you glide', async () => { const { SOUNDS } = await import('../../web/sky/echo/skyrace/song.js'); assert.deepEqual(Object.keys(SOUNDS).sort(), ['*song_skyrace', 'sr_boost', 'sr_end', 'sr_ring']); for (const [, v] of Object.values(SOUNDS)) assert.ok(v <= .2); const s = readFileSync(new URL('../../web/sky/echo/skyrace/live.js', import.meta.url), 'utf8'); assert.deepEqual([...new Set([...s.matchAll(/play\('(sr_\w+)'/g)].map(m => m[1]))].sort(), ['sr_boost', 'sr_end', 'sr_ring']); assert.match(s, /function hands\(h\).*p\.glide = false/, 'else the wings fold, with their sound, in every picture'); });
test('a very wide turn: a ring the rules passed by never stays the gold one, and the service still comes to the same time', () => {
  for (const course of Object.keys(COURSES)) { let past = 0, home = 0; for (let i = 1; i <= 60; i++) { const rivals = i % 2 ? 0 : 3, q = person(i, course, { slow: true, rivals }); past += q.past; assert.equal(q.stuck, 0, course + ' ' + i); if (!q.home) continue; home++; const r = replay({ course, seed: i, style: STYLES[i % 2], rivals, log: q.log }); assert.deepEqual([r.time, r.missed], [Math.round(q.f.time * 100) / 100, q.f.missed], course + ' ' + i); } console.log('  ', course, 'rings passed by in a wide turn:', past, '| home', home, 'of 60'); assert.ok(past > 0 && home > (course === 'skerry' ? 51 : 54) /* the clumsiest flyers there are; the last course is the hardest: 53 */); }
});
for (const course of Object.keys(COURSES)) test(course + ': a gust may be felt, but a thumb pushed against it goes its own way from the first half second', () => {
  const n = createRace({ course }).C.gusts.length; for (let i = 0; i < n; i++) {
    const R = createRace({ course, seed: 1 }), f = R.flyers[0], g = R.C.gusts[i], o = {}, yaw = atan2(g.dz, -g.dx), W = R.C.way, calm = () => R.step({ x: 0, y: 0, boost: 0, use: 0 }); let k = 0; while (gustAt(g, R.t) > 0 && k++ < 400) calm(); while (gustAt(g, R.t) <= 0 && k++ < 800) calm(); assert.ok(gustAt(g, R.t) > 0);
    Object.assign(f, { x: g.x - sin(yaw) * 8, y: g.y, z: g.z - cos(yaw) * 8, yaw, roll: 0, pitch: 0, wx: 0, wy: 0, wz: 0, astray: 0 }); // set down just before it, and the race has to know how far along that is
    let best = 1e9; W.forEach((q, j) => { const d = hypot(q.x - f.x, q.y - f.y, q.z - f.z); if (d < best) { best = d; f.i = j; } }); f.s = W[f.i].s; R.C.rings.forEach((q, j) => { f.rings[j] = q.s < f.s ? 1 : 0; }); f.next = R.C.rings.findIndex(q => q.s >= f.s);
    const x = f.x, z = f.z; let was = 0; for (let t = 1; t <= 45; t++) { steer({ x: -1, y: 0 }, f, R.C, o); R.step({ x: round(o.x * 8), y: 0, boost: 0, use: 0 }); if (t % 15 === 0) { const v = (f.x - x) * g.dx + (f.z - z) * g.dz; assert.ok(!f.astray && v < was - .3, `gust ${i} after ${t / 30} s: ${v.toFixed(1)} m with the wind`); was = v; } }
  }
});
