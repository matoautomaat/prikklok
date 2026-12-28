// The demon castle with friends: the yard a friend fights stays for you when the next ones are due, all of a group can be joined, a lord of his is drawn and told
// without a fault, and the sign at its road. No picture and nothing online here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFoes } from '../../web/sky/echo/keep/foes.js';
import { createAlongside } from '../../web/sky/combat/along.js';
import { createTeller } from '../../web/sky/echo/mates_say.js';
import { createEntry } from '../../web/sky/combat/view_entry.js';
import { createBands, lvText, tintOf } from '../../web/sky/echo/bands_show.js';
import { foesAt, YARDS } from '../../web/sky/echo/rules/keep.js';
import { LIFE, STILL } from '../../web/sky/echo/rules/wilds.js';
import { createCore, emptyState, applyAnswer } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { verifiedHunts } from '../../supabase/functions/echo/server.js';
import { makeCourse } from '../../web/sky/places/castle.js';

const C = makeCourse(), T0 = 1.8e12, yard = foesAt(T0, 'castle').filter(q => q.home === 'dc1'), end = yard[0].until;
const fight = ids => ({ foes: { all: new Map([['p', { kind: 'wild', over: null, L: ids.map(id => ({ id, seen: true, f: { id, species: 'wickimp' } })) }]]) } });

test('a yard that a friend still fights stays, the next ones of that yard wait; the other yards go on', async () => {
  let now = T0; const parts = {}, K = createFoes({ C: { key: 'castle', guards: [] }, w: { tier: 'low', scene: { add() {} }, hall: null }, me: { x: YARDS[0].x, y: 0, z: YARDS[0].z }, t: { lang: 'en' }, ui: {}, store: { now: () => now }, parts });
  K.update(1); for (let i = 0; i < 200 && !K.ready; i++) await new Promise(r => setTimeout(r, 10)); assert.ok(K.ready);
  const of = home => K.foes.filter(q => q.home === home).map(q => q.id), had = of('dc1'), left = had.slice(1), other = of('dc4'); assert.deepEqual(had, yard.map(q => q.id));
  now = end + 1000; assert.ok(!of('dc1').some(id => had.includes(id)), 'alone: the next ones are there'); parts.friends = fight(left); assert.deepEqual(of('dc1').sort(), left.slice().sort()); assert.ok(K.foes.every(q => q.place));
  now = end + LIFE; assert.notDeepEqual(of('dc4'), other); now = end + STILL - 1; assert.equal(of('dc1').length, left.length); now = end + STILL + 1; assert.ok(!of('dc1').some(id => left.includes(id)), 'not for ever');
  now = end + 1000; parts.friends = fight([]); assert.ok(!of('dc1').some(id => left.includes(id)), 'his fight is over'); K.dispose();
});

test('the service: whoever comes after the yard was taken again still gets a ticket for the ones of his friend, and is paid for himself', async () => {
  const db = memoryDb(), core = createCore(db, undefined, verifiedHunts); let n = 0; const ids = yard.map(q => q.id);
  const who = staff => ({ state: emptyState(), async do(action, args, now) { const out = await core.run({ staff, action, args: { rid: 'together-' + ++n, ...args }, now, roll: .1 }); this.state = applyAnswer(this.state, out); return out; } }), a = who('a'), b = who('b');
  for (const q of [a, b]) { await q.do('start', { species: 'porsela' }, T0); await q.do('hero', { enter: true }, T0); }
  const ask = { ready: true, land: 'castle', version: HUNT_VERSION, map: C.seed, ids }, late = end + 100000; await assert.rejects(b.do('hunt', ask, late), e => e.code === 'gone');
  const mine = await a.do('hunt', ask, end - 1000), his = await b.do('hunt', ask, late); assert.deepEqual(his.setup.animals.map(q => q.id), ids); assert.notEqual(his.hunt, mine.hunt); assert.ok(his.setup.animals.every(q => q.demon && q.yard));
});

test('joining takes the whole group of a yard, where they stand', () => {
  const place = { id: 'dc1', x: 0, y: 0, z: 0 }, wild = Array.from({ length: 6 }, (_, i) => ({ id: 'keep.dc1.' + i + '.0.1', species: 'wickimp', demon: true, yard: { half: 5 } })), list = new Map(wild.map(w => [w.id, { wild: w, home: place, B: { place() {}, fade() {} }, b: {}, here: true, lent: true }]));
  const S = { L: wild.map((w, i) => ({ id: w.id, f: { id: w.id }, seen: true, lent: true, E: { x: i * 3 - 6, y: 0, z: 0, yaw: 0 } })) }, asked = [], W = { list, lend(id, on) { list.get(id).lent = on; }, nav: { put() {} }, bring: () => null };
  const L = createAlongside({ p: { x: 0, y: 0, z: 0 }, wilds: () => W, friends: () => ({ foes: { hit: () => ({ S, q: S.L[2], d: 1 }) }, beside: 5 }), tickets: { want: (...a) => asked.push(a) }, now: () => 1, floor: () => 0 });
  L.ask(); assert.equal(asked[0][1].length, 6); const r = L.ready(L.hit(2)); assert.equal(r.list.length, 6); assert.ok(r.spots.every(s => Math.hypot(s.x, s.z) <= 6.5 + 1e-9), 'inside its own yard');
});

test('a blow without a mark on the ground is told like any other', () => {
  const A = createTeller(), e = { id: 'knell', species: 'knell', boss: 'knell', level: 13, x: 1, y: 0, z: 2, yaw: 0, hp: 5, max: 9, cue: { id: 'toll', move: 'wave', element: 'physical', duration: 1, t: 0, yaw: 0, marks: [] } };
  const F = { t: 0, frame: 1, enemies: [e], companions: [], primary: e, target: e, events: [], player: { x: 0, y: 0, z: 0 }, hero: { hp: 5, max: 9, shield: 0 } }; A.start(() => 1000); A.watch({ F, kind: 'giant', on: true });
  const told = A.show().f.at(-1); assert.equal(told.b[1][0][1], 'knell'); assert.ok(told.v.some(v => v.includes('toll')), JSON.stringify(told.v));
});

test('at the road to the demon castle you read where it begins, not the lawn beside it', () => {
  const B = createBands(C, 'castle'), D = C.demon, at = (x, z) => B.at(x, 2.7, z); for (const x of [D.foot.x, D.gate.x + 10, D.gate.x, YARDS[0].x, -186]) assert.equal(at(x, D.gate.z)?.key, 'demon', String(x));
  const q = at(D.gate.x + 5, D.gate.z); assert.equal(lvText(q.band), 'Lv 9+'); assert.equal(tintOf(q.band, 10), 'right'); assert.equal(tintOf(q.band, 5), 'hard'); assert.notEqual(at(-38, 33)?.key, 'demon'); assert.notEqual(at(0, 40)?.key, 'demon');
  for (const h of C.homes) assert.notEqual(createBands(C, 'castle').at(h.x, h.y, h.z)?.key, 'demon', h.id);
});

test('a friend fights a demon: it has no place in your own list of wild ones, and its picture asks for none', () => {
  const none = () => {}, E = createEntry({ flats: { put: none }, sprites: { put: none }, FLAT: {}, SPRITE: {}, drop: none, shake: none, ground: () => 0, beast: () => null, voice: null, rings: [], hall: null });
  const B = { body: { mat: { eb: { ebSoak: { value: { set: none, w: 0 } } } } } }; assert.equal(E.stone({ id: 'x', species: 'wickimp', hp: 1, o: { f: { species: 'wickimp' } } }, B), false);
  assert.equal(E.stone({ id: 'y', hp: 1, o: { wild: { statue: true } } }, B), true); assert.equal(E.stone({ id: 'y', hp: 1, o: { wild: { statue: true }, anger: 1 } }, B), false); assert.equal(B.body.grey, false);
});
