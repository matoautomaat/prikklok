// The ring race (echo/rules/skyrace.js): three ways to fly that are equally fast, a time that only the service decides, and a course that lies above its land.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COURSES, FLOOR } from '../../web/sky/echo/rules/skyrace_courses.js';
import { BOOST, DT, FINE, HOLD, KINDS, LONGEST, SELF, STYLES, atan2, courseOf, createLog, createRace, goSkyrace, lowAt, pilot, replay, sin } from '../../web/sky/echo/rules/skyrace.js';
import { gameWord, KEYS } from '../../web/sky/echo/games/word.js';
import { SEATS } from '../../web/sky/echo/games/room.js';

// a thumb that flies like the page does: one input for HOLD steps, written down
function flight({ course = 'bells', seed = 7, style = 'umbrella', rivals = 0, company = false, seat = 0, steer = q => q, hits = [] }) {
  const R = createRace({ course, seed, style, rivals, company, seat }), log = createLog(); let I = null, h = 0;
  while (!R.over) { if (R.n % HOLD === 0) { const f = R.flyers[0], q = pilot(R, f, 0, true); I = steer({ ...q, use: f.hold && R.n - f.at > 30 ? 1 : 0 }, R); log.put(I); } while (h < hits.length && hits[h][0] <= R.n) { log.hit(R.n, hits[h][1]); R.hit(hits[h++][1]); } R.step(I); }
  return { R, log, f: R.flyers[0] };
}
const all = Object.keys(COURSES), no = code => { throw Object.assign(new Error(code), { code }); };
const shop = () => { const x = { p: {}, now: 1e6, args: {}, roll: () => .37, part() {} }; return { x, do(args, later = 0) { x.now += later; x.args = args; return goSkyrace(x, no); } }; };

test('its own sine and arc are right, and the same everywhere', () => { for (let a = -9; a < 9; a += .037) { assert.ok(Math.abs(sin(a) - Math.sin(a)) < 1e-8); assert.ok(Math.abs(atan2(Math.sin(a), Math.cos(a)) - Math.atan2(Math.sin(a), Math.cos(a))) < 1e-7); } });
for (const course of all) {
  test(course + ': every ring, parcel and the road itself lie above the land', () => { const C = courseOf(course); assert.ok(FLOOR[C.D.land]); for (const q of C.rings) assert.ok(q.y - q.r > lowAt(C, q.x, q.z), `ring at ${q.x | 0},${q.y | 0},${q.z | 0}`); for (const q of C.parcels) assert.ok(q.y > lowAt(C, q.x, q.z) + .5, `parcel at ${q.x | 0},${q.y | 0},${q.z | 0}: ${lowAt(C, q.x, q.z)}`); for (const q of C.way) assert.ok(q.y > lowAt(C, q.x, q.z) + 1.6, `way at ${q.x | 0},${q.y | 0},${q.z | 0}`); });
  test(course + ': umbrella, wings and pet have the same chance', () => { const t = STYLES.map(style => { let s = 0; for (const seed of [3, 7, 12]) { const { f } = flight({ course, style, seed }); assert.equal(f.missed, 0, style + ' can catch every ring'); s += f.time / 3; } return s; }); console.log('  ', course, t.map(v => v.toFixed(2)).join(' ')); assert.ok(Math.max(...t) / Math.min(...t) < 1.02, t.join()); assert.ok(t[0] > 60 && t[0] < 110); });
  test(course + ': the service flies the log again and gets the very same time', () => { for (const [style, rivals] of [['umbrella', 0], ['wings', 3], ['pet', 3]]) { const { R, log, f } = flight({ course, style, rivals, seed: 99 }), r = replay({ course, seed: 99, style, rivals, log: log.text }); R.settle(); assert.equal(r.time, Math.round(f.time * 100) / 100); assert.equal(r.place, 1 + R.flyers.filter(g => g !== f && g.time < f.time).length); assert.ok(R.flyers.every(g => g.done), 'everybody comes in'); assert.ok(log.text.length < 7300); } });
  test(course + ': leaving out a ring never pays', () => { const C = courseOf(course), best = flight({ course }).f.time; let left = 0; for (let skip = 1; skip < C.rings.length - 1; skip += 3) { const { f } = flight({ course, steer: (q, R) => { const g = R.flyers[0]; return g.next === skip ? { ...q, ...pilot(R, { ...g, next: skip + 1 }, 0, true), use: q.use } : q; } }); if (f.missed) { left++; assert.ok(f.time > best + 1, `ring ${skip}: ${f.time} against ${best}`); } } console.log('  ', course, 'rings left out:', left); });
}
test('a missed ring costs ' + FINE + ' s, and is said one by one', () => { const { f } = flight({ steer: (q, R) => (R.t > 20 && R.t < 34 ? { ...q, y: 8 } : q) }); assert.ok(f.missed > 0); assert.equal(f.rings.filter(v => v === 2).length, f.missed); assert.ok(Math.abs(f.time - f.done - f.missed * FINE) < 1e-9); });
test('a boost rests, and only a new press begins one', () => { const R = createRace({ course: 'bells' }); let n = 0; for (let i = 0; i < 300; i++) { R.step({ x: 0, y: 0, boost: 1, use: 0 }); n += R.ev.filter(e => e.type === 'boost').length; } assert.equal(n, 1); assert.ok(BOOST.wait > BOOST.on); });
test('what a friend throws only slows you, a little, and is in the log', () => { const hits = KINDS.slice(SELF, 7).map((k, i) => [400 + i * 300, k]), a = flight({ company: true }), b = flight({ company: true, hits }); assert.ok(b.f.done > a.f.done && b.f.done < a.f.done + 8, `${a.f.done} ${b.f.done}`); const r = replay({ course: 'bells', seed: 7, style: 'umbrella', company: true, log: b.log.text, hits: b.log.hits }); assert.equal(r.flown, Math.round(b.f.done * 100) / 100); assert.equal(replay({ course: 'bells', seed: 7, style: 'umbrella', log: b.log.text, hits: b.log.hits }), null, 'alone nobody throws'); });
test('the service: a ticket, a flight, your best time; nothing from a cheat', () => {
  const S = shop(), { log, f } = flight({ seed: Math.floor(.37 * 2147483648) }), start = { do: 'start', course: 'bells', style: 'umbrella', rivals: 0 }, a = S.do(start).ticket, end = { do: 'end', ticket: a.id, log: log.text, time: 1 };
  assert.throws(() => S.do(end, 5000), { code: 'bad' }, 'faster than time goes'); const r = S.do(end, 90000); assert.equal(r.time, Math.round(f.time * 100) / 100); assert.ok(r.better && r.had === null); assert.equal(S.x.p.skyrace.best.bells.time, r.time);
  assert.throws(() => S.do(end, 90000), { code: 'gone' }, 'twice'); const b = S.do(start).ticket; assert.ok(b.id > a.id); for (const l of [undefined, '', 'AA', log.text.slice(0, -60), log.text + 'AA'.repeat(9), '!!', 'A'.repeat(20000)]) assert.throws(() => S.do({ ...end, ticket: b.id, log: l }, 90000), { code: 'bad' });
  assert.throws(() => S.do({ ...end, ticket: b.id }, 31 * 60000), { code: 'gone' }); for (const q of [{ course: '__proto__' }, { style: 'rocket' }, { rivals: 9 }]) assert.throws(() => S.do({ ...start, ...q }), { code: 'bad' });
  const q = S.do({ ...start, company: true, seat: 2 }).ticket, w = flight({ seed: q.seed, company: true, seat: 2 }); assert.equal(S.do({ do: 'end', ticket: q.id, log: w.log.text, hits: [] }, 90000).flown, Math.round(w.f.done * 100) / 100, 'the third of four friends begins to the side'); assert.throws(() => S.do({ ...start, seat: 1 }), { code: 'bad' });
  for (const old of [undefined, null, 5, { best: 3 }, { n: 'x' }]) { const O = shop(); O.x.p.skyrace = old; assert.ok(O.do(start).ticket.seed >= 0); }
});
test('the words between phones', () => { assert.ok(KEYS.includes('sky') && SEATS.sky === 4); const id = 'abcdefgh'; assert.deepEqual(gameWord({ k: 'z', id, e: 5, to: -1, more: 1 }), { k: 'z', id, e: 5, to: -1 }); for (const q of [{ e: 3, to: 0 }, { e: 7, to: 0 }, { e: 4, to: 4 }, { e: 4 }]) assert.equal(gameWord({ k: 'z', id, ...q }), null); });
test('the numbers of the ground are those of the land now', async () => { const { measure } = await import('../../art/sky/skyrace_floor.mjs'); for (const land of Object.keys(FLOOR)) assert.deepEqual(await measure(land), FLOOR[land], 'run node art/sky/skyrace_floor.mjs'); });
test('a race is never longer than ' + LONGEST + ' s', () => { const R = createRace({ course: 'bells' }); while (!R.over) R.step({ x: 8, y: 0, boost: 0, use: 0 }); assert.ok(Math.abs(R.t - LONGEST) < DT * 2); });
test('no clock, no chance, no browser in the rules', () => { const s = readFileSync(new URL('../../web/sky/echo/rules/skyrace.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.ok(!/Date\.now|Math\.(random|sin|cos|atan2|exp|pow|hypot)|document|window/.test(s)); });
test('a slow thumb that circles a ring is helped on: half a second late, and still home in time', () => {
  const R = createRace({ course: 'bells', seed: 3, style: 'umbrella' }), C = courseOf('bells'), late = [], c = v => Math.round(Math.max(-1, Math.min(1, v)) * 8); let at = 0, was = 0, long = 0;
  while (!R.over) { const f = R.flyers[0], q = C.rings[f.next] || C.end, d = Math.hypot(q.x - f.x, q.z - f.z), a = Math.atan2(q.x - f.x, q.z - f.z) - f.yaw; late.push({ x: c(-Math.atan2(Math.sin(a), Math.cos(a)) * 1.3), y: c(Math.atan2(q.y - f.y, d) / .7), boost: 0, use: 0 });
    R.step(late.length > 15 ? late.shift() : { x: 0, y: 0, boost: 0, use: 0 }); if (f.next !== was) { was = f.next; at = R.t; } long = Math.max(long, R.t - at); }
  assert.ok(R.flyers[0].done, 'not home'); assert.ok(long < 20, 'circled ' + long + ' s');
});
