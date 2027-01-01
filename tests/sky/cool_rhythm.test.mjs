// A cooler phone, part 1: with the battery saver the pictures go by the clock. Screens of 30 to 120 beats a second, pictures that cost 6 to 26 ms, beats that come up to 3 ms early or late.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPace, frameMode, catchUp, FPS } from '../../web/sky/device.js';
import { createMeter, forget } from '../../web/sky/echo/meter.js';
import { speedOf } from '../../supabase/functions/echo/server.js';

function screen({ hz, work = 8, jitter = 3, from = 0, seed = 7, phone = true }) {
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, kept = [], sharp = [], pace = createPace({ sharp: v => sharp.push(v), keep: k => kept.push(k), lower: () => false, from, phone }), beat = 1000 / hz; let k = Math.ceil(1000 / beat), last = 1000, busy = 0;
  const P = { pace, kept, sharp, log: [], now: 1000, next() { do k++; while (k * beat < busy); P.now = k * beat + (rnd() - .5) * jitter; if (!pace.turn(P.now)) return false; const dt = (P.now - last) / 1000; last = P.now; pace.frame(dt); P.log.push(dt); busy = P.now + work; return true; }, run(s) { const a = P.now, n = P.log.length; while (P.now - a < s * 1000) P.next(); return (P.log.length - n) / ((P.now - a) / 1000); } }; return P;
}
test('the saver: an even 30 on every screen; standing still 20, never less; a phone that gives 30 by itself stays at 30', () => {
  for (const hz of [30, 60, 90, 120]) for (const work of [6, 14, 26]) { const name = `${hz} Hz, ${work} ms`, P = screen({ hz, work }); P.run(3); P.pace.calm(2); P.run(3);
    const two = P.run(60); assert.ok(Math.abs(two - 30) < .5, `${name}: ${two}`);
    P.pace.calm(4); P.run(2); const four = P.run(60); if (hz === 30) { assert.ok(Math.abs(four - 30) < .5, `${name}: ${four}`); assert.equal(P.pace.rate, 30); } else if (hz === 90) assert.ok(four > 17.5 && four < 23, `${name}: ${four}`); else assert.ok(four > 19.9 && four < 20.6, `${name}: ${four}`);
    P.pace.calm(3); P.run(1); assert.ok(Math.abs(P.run(60) - 15) < .5, name); P.pace.calm(5); P.run(1); const five = P.run(60); assert.ok(Math.abs(five - 10) < .5, `${name}: ${five}`); }
});
test('a finger on the glass: the very next beat of the screen is drawn, from every calm mode', () => {
  for (const hz of [60, 90, 120]) for (const was of [3, 4, 5]) { const P = screen({ hz }); P.run(2); P.pace.calm(was); P.run(5); while (!P.next()); P.pace.calm(2); assert.equal(P.next(), true, `${hz} Hz from ${was}`); P.pace.calm(0); assert.equal(P.next(), true); }
});
test('the saver is less sharp, and that is never written down as what this phone can do', () => {
  const P = screen({ hz: 60, from: 1 }), n = P.kept.length; P.run(2); P.pace.calm(2); assert.equal(P.sharp.at(-1), .77); P.run(200); for (const v of [4, 5, 3, 2]) { P.pace.calm(v); P.run(5); assert.equal(P.sharp.at(-1), .77); } assert.equal(P.kept.length, n); P.pace.calm(0); assert.equal(P.sharp.at(-1), .94); assert.equal(P.kept.at(-1), 1);
});
test('what calls for which rhythm', () => {
  const mode = (o = {}) => frameMode(o.saver ?? true, o.state ?? 'play', o.active ?? false, o.still ?? 9, o.push ?? 0, o.idle ?? 9, o.map ?? false, () => o.near ?? false);
  assert.equal(mode(), 4); for (const o of [{ active: true }, { still: 1 }, { push: .5 }, { idle: 4 }, { near: true }, { state: 'photo' }]) assert.equal(mode(o), 2, JSON.stringify(o));
  assert.equal(mode({ map: true, idle: 0 }), 5); assert.equal(mode({ map: true, active: true }), 2); assert.equal(mode({ state: 'book' }), 3);
  assert.equal(mode({ saver: false }), 1); assert.equal(mode({ saver: false, map: true, idle: 0 }), 0, 'without the saver nothing changes'); assert.equal(mode({ saver: false, near: true }), 1);
  let asked = 0; frameMode(true, 'play', false, 0, 0, 9, false, () => { asked++; }); assert.equal(asked, 0, 'nobody is looked for while you walk');
});
test('under the world map the clock of the world keeps going, one second a second', () => {
  const DT = 1 / 60; for (const mode of [2, 4, 5]) for (const hz of [60, 90, 120]) { const P = screen({ hz, jitter: 1 }); P.pace.calm(mode); P.run(1); const a = P.log.length; P.run(60); let acc = 0, world = 0, real = 0; for (const t of P.log.slice(a)) { real += t; const [room, most] = catchUp(mode); acc += Math.min(Math.min(.1, t), room); let n = 0; while (acc >= DT && n++ < most) { world += DT; acc -= DT; } if (acc > DT) acc = DT; } assert.ok(world / real > .985 && world / real < 1.01, `mode ${mode}, ${hz} Hz: ${world / real}`); }
});
test('the report: a picture is late against the rhythm that was asked for, and it tells how long you stood still and how many dots were drawn', () => {
  forget(); const m = createMeter({ about: () => ({ tier: 'medium', thrift: 1 }) }); for (const mode of [1, 2, 3, 4, 5]) for (let i = 0; i < FPS[mode] * 2; i++) { m.frame(1 / FPS[mode], 'play', mode); m.drew(1000, 1000); } let a = m.lap(); assert.equal(a.late, 0); assert.equal(a.idle, 8); assert.equal(a.thrift, 1); assert.equal(a.mps, 21);
  for (let i = 0; i < 60; i++) m.frame(.08, 'play', 4); a = m.lap(); assert.equal(a.late, 1); assert.equal(a.mps, 0); assert.deepEqual(JSON.parse(speedOf({ idle: 8, mps: 21, thrift: 1, name: 'Somebody' })), { idle: 8, mps: 21, thrift: 1 }); forget();
});

test('a computer that saves keeps its 0.88', () => {
  for (const [phone, v] of [[true, .77], [false, .88]]) { const P = screen({ hz: 60, phone }); P.pace.calm(2); P.run(10); assert.equal(P.sharp.at(-1), v); }
  assert.match(readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'), /input\.touch && !!parts\.travel\?\.menuOpen, \(\) => !input\.touch \|\| company\(\)\)/, 'nor does it get the slower rhythms');
});
