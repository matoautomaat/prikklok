// Who attacks first in the open world, and when nobody may (combat/aggro.js). The real map and paths; the animals and you are placed by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { actor, live } from '../../web/sky/echo/nav.js';
import { createAggro, BEGIN, REST, SIGN, noticeOf, paceOf, STRAY, strayed } from '../../web/sky/combat/aggro.js';
import { REACH } from '../../web/sky/combat/profile_open.js'; import { readFileSync } from 'node:fs';
import { moodOf, groupOf } from '../../web/sky/echo/rules/mood.js';
import { MARK, says } from '../../web/sky/combat/moods.js';

const DT = 1 / 60;
function field({ red = true, area = 'ember', temper = 'brave' } = {}) {
  const C = { start: { x: 0, y: 0, z: 0 } }, p = { x: 0, y: 0, z: 0, ground: {}, vx: 0, vz: 0 }, list = new Map(), said = [], hero = { level: 5, wins: 9 };
  const nav = { go(b, x, z, v) { Object.assign(b, { going: true, gx: x, gz: z, pace: v }); }, stop(b) { b.going = false; b.face = false; }, turn(b, x, z) { b.going = false; b.face = true; b.fx = x; b.fz = z; } };
  const add = (id, x, z, more = {}) => {
    const home = { id: 'h1', x, y: 0, z, r: 3, area }, b = { x, y: 0, z, yaw: Math.PI, run: 4.6, walk: 1, stuck: 0, going: false };
    const o = actor({ wild: { id, species: 'mosso', area, temper, level: red ? 9 : 1, stage: 0 }, home, B: { busy: false, do() {}, mood() {}, lookAt() {}, walk() {} }, b, held: false, here: true, q: [], temper: { bold: 0 }, ...more });
    list.set(id, o); return o;
  };
  const wild = { list, nav, hold(id, on = true) { const o = list.get(id); o.held = on; } };
  const aggro = createAggro({ C, p, wilds: () => wild, hero: () => hero, sees: () => true, say: (o, k) => said.push(k) });
  const run = (s, { may = true, armed = true, move = null } = {}) => {
    let ready = null;
    for (let i = 0; i < s * 60 && !ready; i++) {
      move?.(p, i * DT); ready = aggro.update(DT, may, () => armed);
      for (const o of list.values()) if (o.held) { live(nav, o, DT, p); if (o.b.going) { const b = o.b, d = Math.hypot(b.gx - b.x, b.gz - b.z), s = Math.min(d, b.pace * DT); if (d > .05) { b.x += (b.gx - b.x) / d * s; b.z += (b.gz - b.z) / d * s; } else b.going = false; } }
    }
    return ready;
  };
  return { C, p, add, run, aggro, said, hero, list };
}
const redHere = () => { // a place and a level where the rules say red, found and not guessed
  for (const area of ['ember', 'crags', 'moon', 'crown', 'grove', 'falls', 'meadow']) for (const temper of ['brave', 'proud', 'curious', 'calm', 'shy']) for (let i = 0; i < 12; i++) {
    const q = field({ area, temper }), o = q.add('w' + i, 0, 200); q.p.z = 195.8; q.aggro.calm(0); if (q.aggro.own(o) === 'red') return { area, temper, id: 'w' + i };
  }
};
const R = redHere();
const near = (d, more) => { const q = field(R), o = q.add(R.id, 0, 200, more); q.p.z = 200 - d; q.run(REST.enter + .1, { move: p => { p.z = 150; } }); q.p.z = 200 - d; return { ...q, o }; };

test('the rules know red ones, and a red one notices, waits its sign and comes', () => {
  assert.ok(R, 'no red animal anywhere');
  const q = near(4.5); q.run(.6); assert.equal(q.said.length, 0); assert.ok(q.o.eye > .5, 'its sign fills');
  q.run(.4); assert.deepEqual(q.said, ['notice']); const z = q.o.b.z;
  q.run(SIGN - .25); assert.equal(q.o.b.z, z, 'it moved during its sign');
  assert.equal(q.run(3), q.o); assert.ok(Math.hypot(q.o.b.x - q.p.x, q.o.b.z - q.p.z) <= BEGIN + .01); assert.deepEqual(q.said, ['notice', 'call']);
});
test('walking away during the sign costs nothing', () => {
  const q = near(4.5); q.run(1); assert.ok(q.o.anger); q.p.z -= 6; q.run(.3); assert.equal(q.o.anger, null); assert.equal(q.o.held, false); assert.equal(q.run(4), null);
});
test('it is slower than you, gives up and goes home', () => {
  assert.ok(paceOf({ run: 9 }) <= 4.6);
  const q = near(4.5); q.run(1.7); const ready = q.run(8, { move: p => { p.z -= 7 * DT; } }); assert.equal(ready, null); q.run(8, { move: p => { p.z = 100; } });
  assert.equal(q.o.anger, null); assert.equal(q.o.held, false); assert.ok(Math.hypot(q.o.b.x - q.o.home.x, q.o.b.z - q.o.home.z) < 5);
});
test('a yellow one never comes, however long you stand there', () => {
  const q = field({ red: false, area: 'camp', temper: 'calm' }), o = q.add('soft', 0, 6); assert.equal(q.aggro.own(o), 'yellow'); assert.equal(q.run(40), null); assert.equal(q.said.length, 0);
});
test('nobody attacks while you may not be attacked', () => { const q = near(4); assert.equal(q.run(30, { may: false }), null); assert.equal(q.said.length, 0); });
test('a menu that opens halfway sends it home', () => { const q = near(4.5); q.run(1); assert.ok(q.o.anger); assert.equal(q.run(5, { may: false }), null); assert.equal(q.o.anger, null); });
test('calm times: after a defeat a minute, for the home you ran from twenty seconds', () => {
  const q = near(4.3); q.aggro.calm(REST.lost); assert.equal(q.aggro.mood(q.o), 'yellow'); assert.equal(q.run(59), null); assert.ok(q.run(6));
  const z = near(4.3); z.aggro.calm(REST.fled, 'h1'); assert.equal(z.run(19), null); assert.ok(z.run(6));
});
test('without a ticket it looks but does not come', () => { const q = near(4.5); assert.equal(q.run(7, { armed: false }), null); assert.deepEqual(q.said, ['notice']); assert.ok(Math.abs(q.o.b.z - 200) < .01); });
test('only who comes close is attacked: past it at six metres nothing happens, and in a jump over it nobody notices you', () => {
  const far = near(6); assert.equal(far.run(20), null); assert.deepEqual(far.said, []);
  const air = near(2); air.p.ground = null; assert.equal(air.run(6), null); assert.deepEqual(air.said, []); air.p.ground = {}; assert.ok(air.run(4));
});
test('asleep it hears you only from very near', () => { assert.equal(noticeOf({ pose: 'sleep', wild: { area: 'crown' } }), 2.2); assert.equal(noticeOf({ pose: '', wild: { area: 'crown' } }), 5.4); });
test('the two signs differ in shape and in words', () => {
  assert.match(MARK.red, /M10 1\.8/); assert.match(MARK.yellow, /<circle/); assert.doesNotMatch(MARK.yellow, /<path/);
  const nl = (a) => a, cn = (a, b) => b; assert.notEqual(says('red', nl), says('yellow', nl)); assert.notEqual(says('red', cn), says('yellow', cn));
});
test('a new player meets no red one, and no group', () => {
  let red = 0; for (const area of ['meadow', 'grove', 'ember', 'moon']) for (const level of [1, 2]) assert.equal(groupOf(level, area, 'isles') <= 2, true);
  for (let i = 0; i < 400; i++) red += moodOf({ id: 'a' + i, species: 'mosso', temper: 'brave', level: 1, area: 'meadow' }, { id: 'h', x: 5, z: 5, r: 3, area: 'meadow' }, { level: 1, wins: 0 }, { x: 0, y: 0, z: 0 }) === 'red'; assert.equal(red, 0);
});
test('no fight can stand where you are (the deck of the boat is not there for the service): it goes home and leaves you in peace, it does not stay and stare', async () => {
  const { sameGround } = await import('../../web/sky/combat/same_ground.js'), { beginOpen } = await import('../../web/sky/combat/profile_record.js'), { makeCourse } = await import('../../web/sky/places/isles.js'), { HOMES } = await import('../../web/sky/echo/rules/homes.js'), { HUNT_VERSION } = await import('../../web/sky/combat/profile_version.js'), { newRunner } = await import('../../web/sky/sim.js');
  const C = sameGround(makeCourse()), h = HOMES.find(q => q.id === 'crags1'), wild = { id: 'a', home: h.id, area: h.area, species: 'geodor', level: 16, temper: 'brave' }, at = 1766500100000;
  const ticket = { hunt: 'h', at, setup: { version: HUNT_VERSION, map: C.seed, seed: 1, land: 'isles', stats: { level: 8 }, companions: [], animals: [wild] } }, x = h.x - 3, z = h.z, y = h.y + .8;
  C.more({ kind: 'box', x, y, z, hx: 2, hz: 2, h: .3 });
  const p = Object.assign(newRunner('me'), { x, y, z, yaw: 0, vx: 0, vz: 0 }), begin = () => beginOpen({ do: async () => ({}) }, { C, W: null, player: p, ticket, at, animals: [{ id: 'a', x: h.x, y: h.y, z: h.z, yaw: 0 }] });
  p.y += .4; assert.throws(begin, e => e.code === 'far'); // the floor under you is only on this phone
  const q = near(4.5); assert.equal(q.run(4), q.o); q.aggro.home(q.o); q.aggro.calm(REST.fled, 'h1'); // what integration.js does then
  assert.equal(q.run(19), null); assert.equal(q.o.anger, null); assert.equal(q.o.held, false);
});
test('after you got away the next pack lets you breathe for a few seconds too, not only the one you ran from', () => {
  const q = near(4.5); q.aggro.calm(REST.fled, 'another home'); q.aggro.calm(REST.away); assert.equal(q.run(REST.away - 1), null); assert.ok(q.run(6)); // what integration.js does when you get away
});
test('who came along too far for a fight runs on until it is back where one can begin, and till then your weapon does not point at it', () => {
  assert.ok(STRAY < REACH.home, 'the rules refuse a fight further from its home than this');
  const q = field(R), o = q.add(R.id, 0, 200); q.p.z = 100; o.b.run = 3; o.b.z = 170; q.aggro.home(o); assert.ok(strayed(o)); q.run(6.1); assert.ok(strayed(o)); assert.equal(o.anger?.k, 'home', 'it stood still halfway');
  q.run(8); assert.ok(!strayed(o)); assert.equal(o.anger, null); assert.equal(o.held, false); assert.equal(strayed({ B: {} }), false); assert.ok(!o.out);
  const z = field(R), s = z.add(R.id, 0, 200); z.p.z = 100; s.b.z = 175; z.aggro.home(s); s.b.stuck = 2; z.run(.1); assert.equal(s.out, true, 'a wall in its way: it fades and comes back at home'); assert.equal(s.held, false);
  assert.match(readFileSync(new URL('../../web/sky/combat/integration.js', import.meta.url), 'utf8'), /const free = o => [^\n]*!strayed\(o\)/);
});
test('what a friend drew away goes home on your phone too, though you never fought it', () => {
  const q = field(R), o = q.add(R.id, 0, 200); q.p.z = 100; o.b.run = 3; o.b.z = 170; assert.ok(strayed(o)); assert.ok(!o.anger); q.run(.1); assert.equal(o.anger?.k, 'home', 'it stays standing there'); q.run(14); assert.ok(!strayed(o)); assert.equal(o.anger, null); assert.equal(o.held, false);
});
