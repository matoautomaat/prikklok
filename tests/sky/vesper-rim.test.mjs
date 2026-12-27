// While Vesper fights, the edge of his court holds you, whatever you do; before and after you fall as ever, and the service says the same.
import assert from 'node:assert/strict';
import test from 'node:test';
import '../../web/sky/combat/rt_keep.js';
import { rim } from '../../web/sky/combat/rt_rim.js';
import { statsOf, heroOf } from '../../web/sky/echo/rules/hero.js';
import { giantFor } from '../../web/sky/echo/rules/hunt.js';
import { COURTS } from '../../web/sky/echo/rules/keep_places.js';
const SIDES = { page: '../../web/sky/', service: '../../supabase/functions/echo/sky/' }, T0 = 1.8e12, court = id => COURTS.find(q => q.id === id), q = court('vesper');
const load = async root => { const [a, b, c, d, e] = await Promise.all(['combat/profile_open.js', 'combat/profile_path.js', 'combat/profile_version.js', 'places/castle.js', 'sim.js'].map(f => import(root + f))); const C = c && d.makeCourse(); C.late?.(); return { ...a, ...b, ...c, ...e, C }; };
await import(SIDES.service + 'combat/rt_keep.js'); const page = await load(SIDES.page), service = await load(SIDES.service);
const stats = { ...statsOf(Object.assign(heroOf({}), { level: 60 })), hp: 1e7 };
function begin(M, id = 'vesper', n = 0, start = court(id).stand) {
  const o = court(id), at = T0 + n * 90000 + 40000, foe = giantFor({ lair: { id, at }, giants: {} }, id, at, {}), me = M.newRunner('me');
  const setup = M.openSetup(M.C, { version: M.HUNT_VERSION, map: M.C.seed, seed: 5 + n, land: 'castle', animals: [foe], stats }, { at, start: { yaw: 0, ...start }, animals: [{ id: foe.id, x: o.x, y: o.y, z: o.z, yaw: o.yaw }] });
  const W = M.createRace({ course: M.C, runners: [me], countdown: 0 }); return { ...M.fightPath(M.C, setup, me, W), me, W };
}
// blind: a thumb in one direction, jumps (twice, and the umbrella) and dodges as they come
const WAYS = [i => ({}), i => ({ up: i % 70 < 40 }), i => ({ up: i % 90 < 8 || i % 90 > 20 && i % 90 < 80 }), i => ({ dodge: i % 50 === 0 }), i => ({ up: i % 64 < 12, dodge: i % 64 === 14, attack: i % 9 === 0 })];
const input = (n, k, i) => { const a = k * Math.PI / 6 + .13 + (i > 420 ? 2.1 : 0); return { x: Math.sin(a), z: Math.cos(a), aim: a, ...WAYS[n % WAYS.length](i) }; };
const out = p => Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z)) - q.half;

test('ten blind fights, twelve directions each: nobody falls, and along the edge you keep moving', { timeout: 280000 }, () => {
  let edge = 0, most = 0, way = 0, top = 0; const bad = [];
  for (let n = 0; n < 10; n++) for (let k = 0; k < 12; k++) {
    const { F, advance, me } = begin(page, 'vesper', n); let was = { x: me.x, z: me.z };
    for (let i = 0; i < 840 && !F.result; i++) { advance(input(n, k, i)); most = Math.max(most, out(me)); top = Math.max(top, me.y - q.y); if (me.y < q.y - .2) { bad.push([n, k, i, me.x, me.y, me.z]); break; } if (out(me) > -.01) { edge++; way += Math.hypot(me.x - was.x, me.z - was.z); } was = { x: me.x, z: me.z }; }
  }
  assert.deepEqual(bad, []); assert.ok(most <= 1e-9, 'never past the edge: ' + most); assert.ok(edge > 5000, 'and it was really at the edge: ' + edge); assert.ok(top > 2, 'and really jumped: ' + top); assert.ok(way / edge > .01, 'slides along it: ' + way / edge);
});
test('the same steps in the service: the same place to the last digit', () => {
  for (const [n, k] of [[1, 2], [3, 7], [4, 10]]) { const a = begin(page, 'vesper', n), b = begin(service, 'vesper', n); for (let i = 0; i < 700; i++) { a.advance(input(n, k, i)); b.advance(input(n, k, i)); } assert.deepEqual([b.me.x, b.me.y, b.me.z, b.F.hero.hp, b.F.primary.hp], [a.me.x, a.me.y, a.me.z, a.F.hero.hp, a.F.primary.hp]); }
});
test('decided: it lets you go, and you can walk off', () => {
  for (const won of [true, false]) {
    const { F, contact, advance, me, W } = begin(page); for (let i = 0; i < 200; i++) advance({ x: 1, z: 0 }); assert.ok(out(me) > -.01 && me.y > q.y - .1);
    if (won) { F.primary.hp = 1; for (let i = 0; i < 900 && !F.result; i++) { const e = F.primary, a = Math.atan2(e.x - me.x, e.z - me.z); e.hp = Math.min(e.hp, 1); advance({ x: Math.sin(a), z: Math.cos(a), aim: a, attack: i % 9 === 0 }); } } else { F.hero.hp = 1; stats.defense = 0; for (let i = 0; i < 6000 && !F.result; i++) { F.hero.hp = Math.min(F.hero.hp, 1); advance({}); } }
    assert.equal(F.result, won ? 'win' : 'lose'); me.stun = 0; let off = false; for (let i = 0; i < 420; i++) { W.step({ me: { x: 1, z: 0 } }); contact({}); off ||= me.y < q.y - 5 && out(me) > .5; } // the fight is over: only the land counts
    assert.ok(off, /* at some moment past the edge and well under it: the wind of the land brings you up again, so where you are at the end says nothing */ 'off it: ' + [won, me.x, me.y]);
  }
});
test('only Vesper, only on his own court, only who has been on it, and nothing else about you changes', () => {
  assert.equal(rim(page.C, [{ boss: 'knell' }])({ x: 0, y: 99, z: 0 }), false); assert.equal(rim({}, [{ boss: 'vesper' }])({ x: 0, y: 99, z: 0 }), false, 'in the Hundred Wicks there is no court');
  const hold = rim(page.C, [{ boss: 'vesper' }]), p = { x: q.x - 14, y: q.y, z: q.z, vx: -3, vz: 1 }; assert.equal(hold(p), false); assert.equal(p.x, q.x - 14, 'from outside you walk in'); p.x = q.x; hold(p); p.x = q.x - 12.2; assert.equal(hold(p), true); assert.deepEqual([p.x, p.vx, p.vz], [q.x - 12, 0, 1], 'held, and along it you go on');
  p.y = q.y - 6; p.x = q.x - 14; assert.equal(hold(p), false); assert.equal(p.x, q.x - 14, 'who is far under it is never pulled through a wall');
});
