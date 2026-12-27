// The girl in the cage, her snowman and the palace of ice: what the service decides (web/sky/echo/rules/snow.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { goSnow, fresh, isStanding, snowClue, keyFell, AT, FOLLOW, KEEP, DAY, SOON, SLACK, FIRST, LATER } from '../../web/sky/echo/rules/snow.js';
import { guestOf, helpTale, isDone, TALE } from '../../web/sky/echo/rules/tales.js';
import { REFUSALS, REFUSALS_2, REFUSALS_3, createCore } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { WORDS } from '../../web/sky/echo/snow/texts.js';
import { PLACES } from '../../web/sky/echo/snow/places.js';

const T0 = 86400000 * 20000, no = c => { throw Object.assign(new Error(c), { code: c }); };
function world(p = {}) { // one player at the service
  const W = { p, now: T0, gave: [], go(d, more = {}) { return goSnow({ p, now: W.now, args: { do: d, ...more }, part() {}, give: g => (W.gave.push(g), g) }, no); }, code(d, more) { try { W.go(d, more); return null; } catch (e) { return e.code; } }, win(out = {}) { const o = { won: true, giant: 'ashyoke', ...out }; keyFell({ p, now: W.now, part() {} }, o); return o.key; }, get s() { return fresh(p.tales?.snow, W.now); } }; return W;
}
const twice = (W, d, more) => { W.go(d, more); const a = JSON.stringify(W.s), g = W.gave.length, r = W.go(d, more); assert.equal(JSON.stringify(W.s), a, d + ' twice'); assert.equal(W.gave.length, g, d + ' pays once'); return r; };
const home = who => ({ who, at: AT.open });
const steps = { e(W) { assert.equal(W.win(), 1); twice(W, 'open', { at: AT.cage }); twice(W, 'home', home('e')); }, b(W) { twice(W, 'pal', { at: AT.hide }); twice(W, 'home', home('b')); } };

for (const order of ['eb', 'be']) test('the whole quest, ' + order + ', and again the day after', () => {
  const W = world(); for (let round = 1; round <= 3; round++) {
    for (const k of order) { assert.equal(W.code('rise', { at: AT.open }), 'not_ready'); steps[k](W); }
    assert.equal(W.code('rise', { at: AT.open }), 'not_ready', 'not within a minute'); W.now += SOON; assert.equal(W.code('rise', { at: [0, 0] }), 'far');
    const r = W.go('rise', { at: AT.open }); assert.equal(r.first, round === 1); assert.deepEqual(r.got, round === 1 ? FIRST : LATER); assert.equal(r.page, round === 1 ? 'ice' : undefined); assert.equal(W.s.n, round); assert.equal(W.gave.length, round);
    assert.equal(W.go('rise', { at: AT.open }).again, true); assert.equal(W.gave.length, round); assert.ok(isDone(W.p.tales, 'ice'));
    assert.equal(W.win(), undefined, 'no key while it stands'); assert.equal(W.code('walk', { who: 'e' }), 'not_ready'); const base = W.now;
    W.now = base + DAY - 60000; assert.ok(isStanding(W.p.tales.snow, W.now)); assert.equal(W.s.e, 2); W.now = base + DAY; assert.ok(!isStanding(W.p.tales.snow, W.now)); assert.deepEqual(W.s, { ...fresh(null, 0), n: round });
  }
});
test('the key only from a true win against him', () => {
  for (const out of [{ won: false }, { again: true }, { giant: 'nian' }, { giant: undefined }]) { const W = world(); assert.equal(W.win(out), undefined); assert.equal(W.s.key, 0); assert.equal(W.code('open', { at: AT.cage }), 'not_ready'); }
  const W = world(); assert.equal(W.win(), 1); assert.equal(W.win(), undefined, 'one key is enough'); assert.equal(W.code('open', { at: [-78, -40] }), 'far'); W.go('open', { at: AT.cage }); assert.equal(W.win(), undefined, 'she is free already'); assert.equal(W.s.key, 0);
});
test('from a wrong place, or without a place, nothing happens', () => {
  const W = world(); W.win(); for (const at of [undefined, null, 'x', [], [NaN, 0], ['-78', '-14'], [-78], [-78, -14, 0], { 0: -78, 1: -14 }]) { assert.equal(W.code('open', { at }), 'far'); assert.equal(W.code('pal', { at }), 'far'); }
  W.go('open', { at: AT.cage }); assert.equal(W.code('home', { who: 'e', at: AT.cage }), 'far'); for (const who of [undefined, 'x', '__proto__', 'constructor', 0]) for (const d of ['spent', 'home', 'walk']) assert.equal(W.code(d, { who, s: 1, at: AT.open }), 'bad'); for (const d of [undefined, 'toString', 'key', 7]) assert.equal(W.code(d), 'bad');
});
test('the walk has no end: how long you walked is counted for her hint only, and she goes home only when you say so', () => {
  const W = world(); W.win(); W.go('open', { at: AT.cage }); assert.equal(W.s.el, FOLLOW); for (const s of [NaN, -1, Infinity, '30', undefined, null, [30]]) assert.equal(W.code('spent', { who: 'e', s }), 'bad'); assert.equal(W.s.el, FOLLOW);
  W.go('spent', { who: 'e', s: 1e9 }); assert.equal(W.s.el, FOLLOW - SLACK, 'no more than the clock did'); assert.equal(W.code('spent', { who: 'b', s: 1 }), 'bad'); W.now -= 9e6; W.go('spent', { who: 'e', s: 0 }); assert.equal(W.s.el, FOLLOW - SLACK); W.now += 9e6;
  let last = W.s.el; for (let i = 0; i < 240; i++) { W.now += 30000; W.go('spent', { who: 'e', s: 30 }); assert.ok(W.s.el <= last); last = W.s.el; } assert.equal(W.s.e, 1, 'two hours, and she is still with you'); assert.equal(W.s.el, KEEP, 'a page of before the change never sees her last half minute');
  assert.equal(W.code('back', { who: 'b' }), 'not_ready'); assert.equal(W.code('back', { who: 'x' }), 'bad'); twice(W, 'back', { who: 'e' }); assert.equal(W.s.e, 2); assert.equal(W.go('spent', { who: 'e', s: 30 }).again, true); twice(W, 'walk', { who: 'e' }); assert.equal(W.s.e, 1); assert.equal(W.s.el, FOLLOW);
});
test('hints: first the cage, then the snowman, nothing while the palace stands', () => {
  const W = world(); assert.equal(snowClue(undefined, T0), 'cage'); W.win(); W.go('open', { at: AT.cage }); assert.equal(snowClue(W.p.tales.snow, W.now), 'pal'); steps.b(W); assert.equal(snowClue(W.p.tales.snow, W.now), null); W.go('home', home('e')); W.now += SOON; W.go('rise', { at: AT.open }); assert.equal(snowClue(W.p.tales.snow, W.now), null); assert.equal(snowClue(W.p.tales.snow, W.now + DAY), 'cage');
});
test('old saves: every one opens, old steps stay, no new one can be done, and the other tales are as they were', () => {
  for (const ice of [undefined, 0, 1, 2, 3, 4, 5]) { const p = { tales: ice === undefined ? {} : { ice, apple: 2 } }, W = world(p); assert.deepEqual(W.s, fresh(null, 0)); const step = ice ?? 0; if (step < 5) assert.throws(() => helpTale({ p, now: T0, args: { id: 'ice', step, at: [0, 0], answer: null }, part() {} }, no), e => e.code === 'not_now');
    if (ice) assert.equal(helpTale({ p, now: T0, args: { id: 'ice', step: 0, at: [0, 0] }, part() {} }, no).again, true); steps.e(W); steps.b(W); W.now += SOON; const r = W.go('rise', { at: AT.open }); assert.equal(r.page, ice === 5 ? undefined : 'ice'); assert.equal(p.tales.ice, 5); if (ice !== undefined) assert.equal(p.tales.apple, 2); }
  for (const bad of ['x', 7, [], { e: 'x', b: -2, el: NaN, key: 9, until: 'soon', n: Infinity }, { e: 99, el: 1e9 }]) { const q = fresh(bad, T0); for (const k in q) assert.ok(Number.isInteger(q[k]) && q[k] >= 0, k); assert.ok(q.e <= 2 && q.key <= 1 && q.el <= FOLLOW); }
});
test('she walks along as before only while her palace stands, and never twice', () => {
  const walk = W => { try { return helpTale({ p: W.p, now: W.now, args: { walk: 'ice' }, part() {} }, no); } catch (e) { return e.code; } };
  const W = world({ tales: { ice: 5, guest: { id: 'ice', left: 300, at: T0 } } }); W.win(); W.go('open', { at: AT.cage }); assert.equal(W.p.tales.guest, null); assert.equal(walk(W), 'not_ready'); W.go('home', home('e')); steps.b(W); W.now += SOON; W.go('rise', { at: AT.open }); assert.equal(walk(W).walk, 'ice');
  const V = world({ tales: { apple: 9, guest: { id: 'apple', left: 300, at: T0 } } }); V.win(); V.go('open', { at: AT.cage }); assert.equal(V.p.tales.guest.id, 'apple');
});
test('the palace melts while she walks with you: she is in her cage again, and never in two places', () => {
  const W = world({ tales: { ice: 5 } }), walk = args => { try { return helpTale({ p: W.p, now: W.now, args, part() {} }, no); } catch (e) { return e.code; } }; steps.e(W); steps.b(W); W.now += SOON; W.go('rise', { at: AT.open }); assert.equal(walk({ walk: 'ice' }).walk, 'ice'); assert.equal(guestOf(W.p.tales, W.now).id, 'ice');
  W.now += DAY - 1; assert.ok(guestOf(W.p.tales, W.now)); W.now += 1; assert.equal(guestOf(W.p.tales, W.now), null); assert.equal(W.s.e, 0); assert.equal(W.s.b, 0); assert.equal(snowClue(W.p.tales.snow, W.now), 'cage'); assert.equal(walk({ walk: 'ice' }), 'not_ready'); assert.equal(W.p.tales.guest, null);
  for (const go of [() => walk({ spent: 30 }), () => walk({ home: true }), () => W.go('pal', { at: AT.hide })]) { W.p.tales.guest = { id: 'ice', left: 600, at: W.now }; go(); assert.equal(W.p.tales.guest, null); }
  W.p.tales.guest = { id: 'ice', left: 600, at: W.now }; steps.e(W); assert.equal(W.p.tales.guest, null, 'the next round'); W.p.tales.guest = { id: 'apple', left: 1, at: 0 }; assert.equal(guestOf(W.p.tales, W.now).id, 'apple', 'the others do not melt');
});
test('through the real service: refused in known words, sent along, kept, and paid into the bag', async () => {
  const all = [...REFUSALS, ...REFUSALS_2, ...REFUSALS_3]; for (const c of ['bad', 'not_ready', 'far', 'not_now']) assert.ok(all.includes(c)); const box = { data: null }, core = createCore(memoryDb(box)); let n = 0; const go = (action, args = {}, plus = 0) => core.run({ staff: 'xin', action, args, now: T0 + plus + 900 * ++n });
  await go('hello'); await go('start', { species: 'bambas' }); await assert.rejects(go('snow', { do: 'open', at: AT.cage }), e => e.code === 'not_ready'); const a = await go('snow', { do: 'pal', at: AT.hide }); assert.equal(a.tales.snow.b, 1); assert.equal(a.snow.b, 1); const h = await go('hello'); assert.equal(h.tales.snow.b, 1);
});
test('a true win goes through the end of a hunt; both copies of the rules are equal; the service takes them along', () => {
  const core = fs.readFileSync(new URL('../../web/sky/echo/rules/core.js', import.meta.url), 'utf8'); assert.match(core, /if \(out\.giant === 'ashyoke'\) \(await import\('\.\/snow\.js'\)\)\.keyFell\(x, out\); return out;/); assert.match(fs.readFileSync(new URL('../../supabase/functions/echo/server.js', import.meta.url), 'utf8'), /import '\.\/rules\/snow\.js'/);
  for (const f of ['snow.js', 'core.js', 'tales.js', 'tale_foes.js']) assert.equal(fs.readFileSync(new URL('../../supabase/functions/echo/rules/' + f, import.meta.url), 'utf8'), fs.readFileSync(new URL('../../web/sky/echo/rules/' + f, import.meta.url), 'utf8'), f);
});
test('the words: English and Chinese, short, and her name only where it may be heard', () => {
  for (const [k, l] of Object.entries(WORDS)) { assert.equal(l.length, 2, k); assert.doesNotMatch(l[0], /[\u4e00-\u9fff]/, k); assert.match(l[1], /[\u4e00-\u9fff]/, k); assert.ok(l[0].length <= 130, k); if (k !== 'name') assert.doesNotMatch(l.join(' '), /Eira|霜澜/, k); }
  assert.doesNotMatch(TALE.ice.clue.join(' '), /Eira|霜澜/); assert.deepEqual([PLACES.open.x, PLACES.open.z], AT.open); assert.deepEqual([PLACES.hide.x, PLACES.hide.z], AT.hide);
});
