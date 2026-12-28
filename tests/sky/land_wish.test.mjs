// The one small wish, asked of every land in turn: what the land itself tells goes first, then a place you chose on the map, then the wish every land has; never two at once.
// And in Ebbstone and Bellwater the light of that wish brings you to every region from where you come in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANDS, openPlace, placeOf } from '../../web/sky/courses.js';
import { createWay, wishIn, wishOf } from '../../web/sky/echo/guide.js';
import { createRoad } from '../../web/sky/echo/quest_road.js';
import { createRace, newRunner, DT } from '../../web/sky/sim.js';
import { poseCourse } from '../../web/sky/kit.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';

const GENERAL = ['skerry', 'bellwater'], live = LANDS.filter(k => k !== 'isles').concat('house'), course = async k => { const C = (await openPlace(placeOf(k))).makeCourse({ level: 0 }); C.late?.(); return C; };
const three = SPECIES.slice(0, 3).map((q, i) => ({ id: 'c' + i, species: q.id, stage: 0, level: 3, xp: 0, temper: 'brave', hue: 'plain', hearts: 0 }));
const state = (creatures = three) => ({ creatures, back: {}, book: {}, pages: {}, keepers: { a: 1 }, bag: { shards: {}, crystals: 0, stones: {}, lanterns: {} } });
const ask = (C, more = {}, s = state()) => wishOf(s, { at: C.start, now: 0, C, wilds: [], areas: [], told: () => true, area: a => a.key, zh: false, ...more });

for (const k of live) test(k + ': one wish, in the right order', async () => {
  const C = await course(k), own = { key: 'own', text: ['x'] }, far = C.areas[C.areas.length - 1], goal = ask(C, { goal: far.key }), any = ask(C);
  assert.equal(goal.key, 'goal.' + far.key); assert.ok(any, 'there is a place to discover');
  assert.equal(wishIn(C, own, goal), own); assert.equal(wishIn(C, own, any), own, 'its own story first');
  assert.equal(wishIn(C, null, goal), k === 'house' ? null : goal, 'then the place you chose');
  assert.equal(wishIn(C, null, any), GENERAL.includes(k) ? any : null); assert.equal(!!C.wishes, GENERAL.includes(k));
  assert.equal(wishIn(C, null, goal, true), null, 'not while the land keeps you busy'); assert.equal(wishIn(C, null, null), null);
  assert.equal(wishIn(C, null, ask(C, { first: C.start }, state([]))), null, 'your first friend you choose at the camp, not here');
});
test('main.js asks it this way, for every land with a living part', () => { const m = readFileSync(new URL('../../web/sky/main.js', import.meta.url), 'utf8'); assert.match(m, /n_ = C\.live \? wishIn\(C, guard\('resto', o => o\.wish\), q, !!R\?\.busy\)/); });

for (const k of GENERAL) test(k + ': who walks after the light comes to every region, with the real rules of moving', async () => {
  const C = await course(k), bad = []; poseCourse(C, 0); for (const to of C.areas) {
    const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }, R = C.wishes === 'ground' || C.big ? createRoad(C) : createWay(C), o = {}; Object.assign(p, { x: C.start.x, y: C.start.y + .05, z: C.start.z });
    let t = 0, slow = 0, x = p.x, z = p.z, falls = 0; const there = () => C.areaAt(p.x, p.z)?.key === to.key && Math.abs(p.y - to.y) < 9;
    for (; t < 150 && !there() && !falls; t += DT) { R.next(p, to, o, t); while (R.busy) R.work(20); const dx = o.x - p.x, dz = o.z - p.z, l = Math.hypot(dx, dz) || 1; I.x = dx / l; I.z = dz / l; slow = Math.hypot(p.x - x, p.z - z) < 1 * DT ? slow + DT : 0; I.jump = slow > .25 && slow < .5; if (slow > .8) slow = 0; x = p.x; z = p.z; W.step({ me: I }); W.ev.length = 0; if (p.dead > 0 || p.y < -20) falls = 1; }
    if (!there()) bad.push(`${to.key}: ${falls ? 'fell' : 'does not arrive'} at ${[p.x, p.y, p.z].map(Math.round)}`); }
  assert.deepEqual(bad, []);
});
