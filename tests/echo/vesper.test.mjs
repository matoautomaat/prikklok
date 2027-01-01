// The two skills that no level opens: one choice for every win over Pale Vesper that the service has seen, never the same one twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { heroOf, waiting, leftOf, PRIZES } from '../../web/sky/echo/rules/hero.js';
import { SPELLS, WON_BY, opensAt, ownsSpell } from '../../web/sky/echo/rules/spells.js';
import { COURTS } from '../../web/sky/echo/rules/keep_places.js';
import { makeCourse } from '../../web/sky/places/castle.js';
import '../../web/sky/combat/rt_keep.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginOpen } from '../../web/sky/combat/profile_record.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { createStore } from '../../web/sky/echo/store.js';
import { brings, nextUp } from '../../web/sky/echo/level_up.js';
import { between } from '../../web/sky/combat/grow.js';
import { WORDS } from '../../web/sky/echo/vesper/words.js';
import { FILMS } from '../../web/sky/echo/vesper/film.js';
import { FILES } from '../../web/sky/files.js';
import { verifiedHunts } from '../../supabase/functions/echo/server.js';

const C = makeCourse(), Q = COURTS.find(q => q.id === 'vesper'), KNELL = COURTS.find(q => q.id === 'knell'), copy = o => JSON.parse(JSON.stringify(o)), code = c => e => e?.code === c;
const gear = Object.fromEntries(['helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact', 'cloak', 'offhand'].map(k => [k, k + 5])); gear.weapon = 'sword5';
function world() { const G = { now: 1.76e12, db: memoryDb() }; G.core = createCore(G.db, undefined, verifiedHunts); return G; }
async function player(G, id, set = {}) {
  let n = 0; const P = { state: emptyState(), async do(action, args = {}) { G.now += 50; const out = await G.core.run({ staff: id, action, args: copy({ rid: `${id}-rid-${++n}`, ...args }), now: G.now, roll: () => .4 }); P.state = applyAnswer(P.state, out); return out; }, me: () => G.db.S.players[id] };
  await P.do('start', { species: 'porsela' }); await P.do('hero', { enter: true }); await G.db.tx(id, async t => { const p = await t.player(); Object.assign(p.hero, copy(set)); await t.savePlayer(p); }); await P.do('hello'); return P;
}
// a real fight on the ground of the castle, played again by the real service. way: 'win', 'leave' or 'cheat' (a life that fills up again)
// this robot only strikes and dodges: it beats her about every second time, before and after the rows of blows (48 fights each). So it may come back with another rhythm; a lost fight gives nothing
async function fight(G, P, q = Q, way = 'win') {
  if (way !== 'win') return once(G, P, q, way, 60);
  for (const roll of [60, 64, 68, 72, 76, 80, 84, 88, 92]) { const was = waiting(P.me().hero), r = await once(G, P, q, way, roll); if (r.out.won) return r; assert.equal(waiting(P.me().hero), was, 'a lost fight gave a choice'); }
  return assert.fail('not one win in nine fights');
}
async function once(G, P, q, way, roll) {
  const m = new Map(), store = createStore({ call: (action, args) => P.do(action, args), id: 'x', store: { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, C, clock: () => G.now, patience: [4, 8] });
  await store.do('hello'); await store.do('lair', { id: q.id }); const a = await store.do('hunt', { ready: true, land: 'castle', version: HUNT_VERSION, map: C.seed, ids: [q.id] });
  const d = beginOpen(store, { C, player: Object.assign(newRunner('me'), { ...q.stand, vx: 0, vz: 0, ground: true }), ticket: { hunt: a.hunt, setup: a.setup }, animals: [{ id: q.id, x: q.x, y: q.y, z: q.z, yaw: q.yaw }], at: G.now }), { F } = d;
  for (let i = 0; i < 60 * 235 /* a lord gives you four minutes */ && !F.result && !(way === 'leave' && i > 90); i++) { const p = F.player, e = F.enemies.filter(o => o.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], yaw = Math.atan2(e.x - p.x, e.z - p.z), far = Math.hypot(e.x - p.x, e.z - p.z) > 2; if (way === 'cheat') F.hero.hp = F.hero.max; d.step({ x: far ? Math.sin(yaw) : 0, z: far ? Math.cos(yaw) : 0, aim: yaw, attack: i % 9 === 0, dodge: i % roll === 0 }); }
  G.now += Math.ceil(F.frame / 60 * 1000) + 200; const out = way === 'leave' ? await P.do('huntEnd', { hunt: a.hunt, retreat: true }) : await d.finish().catch(e => ({ code: e.code })); store.close(); return { F, out };
}
const STRONG = { level: 60, wins: 99, gear, bag: Object.values(gear), found: Object.values(gear), plus: Object.fromEntries(Object.values(gear).map(id => [id, 3])) }; // fully improved: this robot only strikes, and nothing gives life back any more (27-12-2026)

test('no level opens them: not on the pages, not in the rules, only after your choice', () => {
  assert.deepEqual(PRIZES, [64, 65]); for (const id of PRIZES) { assert.equal(WON_BY[id], 'vesper'); assert.equal(opensAt(id), 61); assert.equal(SPELLS[id].class, 'ultimate'); }
  const h = heroOf({}); for (const level of [1, 15, 16, 47, 60]) { h.level = level; for (const id of PRIZES) assert.equal(ownsSpell(h, id), false, `${id} at level ${level}`); }
  assert.ok(ownsSpell({ ...h, sovereign: true }, 64) && ownsSpell({ ...h, open: true }, 65)); assert.ok(ownsSpell({ ...h, level: 1, won: [65] }, 65) && !ownsSpell({ ...h, won: [65] }, 64));
  for (let l = 1; l <= 60; l++) { assert.ok(!brings(l - 1, l).spells.some(id => PRIZES.includes(id))); assert.ok(!nextUp(l)?.spells.some(id => PRIZES.includes(id))); }
  assert.ok(!between({ ...h, level: 1, xp: 0 }, { ...h, level: 60, xp: 0 }).opened.some(id => PRIZES.includes(id)));
});
test('a real win over her gives one choice, to each player his own; leaving, cheating and another lord give none', async () => {
  const G = world(), A = await player(G, 'a', STRONG), B = await player(G, 'b', STRONG), D = await player(G, 'd', { ...STRONG, gear: { weapon: 'sword5' }, level: 52 });
  await assert.rejects(A.do('hero', { prize: 64 }), code('locked'));
  assert.ok(!(await fight(G, A, Q, 'leave')).out.won); assert.equal(waiting(A.state.hero), 0); await assert.rejects(A.do('hero', { prize: 64 }), code('locked'));
  const no = await fight(G, D, Q, 'cheat'); assert.equal(no.F.result, 'win'); assert.equal(no.out.code, 'bad'); assert.equal(waiting(D.me().hero), 0); await assert.rejects(D.do('hero', { prize: 64 }), code('locked'));
  const other = await fight(G, B, KNELL); assert.ok(other.out.won, JSON.stringify(other.out)); assert.equal(waiting(B.state.hero), 0); await assert.rejects(B.do('hero', { prize: 65 }), code('locked'));
  for (const [P, id] of [[A, 64], [B, 65]]) { const { out } = await fight(G, P); assert.ok(out.won, JSON.stringify(out)); assert.equal(waiting(P.state.hero), 1, 'the phone knows it from the answer'); await P.do('hero', { prize: id }); assert.deepEqual(P.state.hero.won, [id]); assert.equal(waiting(P.state.hero), 0); }
  assert.deepEqual(A.me().hero.won, [64]); assert.deepEqual(B.me().hero.won, [65]);
  await assert.rejects(A.do('hero', { prize: 65 }), code('locked')); const again = await fight(G, A); assert.ok(again.out.won); await A.do('hero', { prize: 65 }); assert.deepEqual(A.me().hero.won, [64, 65]);
});
test('one for one win, not twice, the other for a later win, and then nothing waits any more', async () => {
  const G = world(), P = await player(G, 'a', { level: 5, bosses: { vesper: 1 } }); assert.equal(waiting(P.state.hero), 1, 'who beat her before this has a choice waiting');
  for (const id of [63, 1, 8, 66, 0, -64, 64.5, '64', null, [64], { id: 64 }, 'constructor']) await assert.rejects(P.do('hero', { prize: id }), code('bad'), String(id)); assert.equal(P.me().hero.won, undefined);
  await assert.rejects(P.do('hero', { skills: [1, 16, 64] }), code('locked'));
  const one = await P.do('hero', { prize: 64, rid: 'the-same-tap' }), two = await P.do('hero', { prize: 64, rid: 'the-same-tap' }); assert.deepEqual(one.hero.won, [64]); assert.deepEqual(two.hero.won, [64]); // a tap that is sent twice
  for (const id of PRIZES) await assert.rejects(P.do('hero', { prize: id }), code('locked')); assert.deepEqual(P.me().hero.won, [64]);
  assert.deepEqual((await P.do('hero', { skills: [1, 16, 64] })).hero.skills.slice(0, 3), [1, 16, 64]); await assert.rejects(P.do('hero', { skills: [1, 16, 65] }), code('locked'));
  P.me().hero.bosses.vesper = 2; await P.do('hello'); assert.equal(waiting(P.state.hero), 1); await assert.rejects(P.do('hero', { prize: 64 }), code('locked')); await P.do('hero', { prize: 65 }); assert.deepEqual(P.state.hero.won, [64, 65]); assert.deepEqual(leftOf(P.state.hero), []);
  P.me().hero.bosses.vesper = 9; await P.do('hello'); assert.equal(waiting(P.state.hero), 0); for (const id of PRIZES) await assert.rejects(P.do('hero', { prize: id }), code('locked'));
});
test('two taps at the same moment on two phones: one skill', async () => {
  const G = world(), P = await player(G, 'a', { bosses: { vesper: 1 } }), l = await Promise.allSettled([P.do('hero', { prize: 64 }), P.do('hero', { prize: 65 })]);
  assert.equal(l.filter(q => q.status === 'fulfilled').length, 1); assert.equal(P.me().hero.won.length, 1);
});
test('it waits: the game closed and opened again, another service, a new day', async () => {
  const G = world(), P = await player(G, 'a', { bosses: { vesper: 2 } }), db = memoryDb({ data: copy(G.db.S) }), core = createCore(db, undefined, verifiedHunts), run = (action, args) => core.run({ staff: 'a', action, args: { rid: action + '-later-1', ...args }, now: G.now + 40 * 864e5, roll: () => .4 });
  assert.equal(waiting((await run('hello')).hero), 2); assert.deepEqual((await run('hero', { prize: 65 })).hero.won, [65]); assert.equal(waiting(db.S.players.a.hero), 1);
});
test('the switch for trying everything gives nothing for good, and taking it off leaves what you won', async () => {
  const G = world(), P = await player(G, 'a', { level: 5, won: [65], bosses: { vesper: 1 } }), h = P.me().hero; const run = args => G.core.run({ staff: 'a', tester: true, action: 'hero', args: { rid: 'try-it-' + JSON.stringify(args), ...args }, now: G.now += 50, roll: () => .4 });
  await run({ open: true }); await run({ skills: [1, 16, 64] }); let a = await run({ open: false }); assert.ok(!a.hero.skills.includes(64)); await run({ skills: [1, 16, 65] }); await run({ open: true }); a = await run({ open: false }); assert.ok(a.hero.skills.includes(65)); assert.deepEqual(a.hero.won, [65]); assert.equal(h.level, 5);
});
test('the words in both languages, and a film and a picture for each', () => {
  for (const [k, l] of Object.entries(WORDS)) { assert.equal(l.length, 2, k); assert.ok(/[\u4e00-\u9fff]/.test(l[1]) && !/[\u4e00-\u9fff]/.test(l[0]), k); assert.equal(l[0].includes('{w}'), l[1].includes('{w}'), k); }
  assert.equal(WORDS.lock[0], 'Defeat Pale Vesper at the top of the Demon Castle'); assert.deepEqual(Object.keys(FILMS).map(Number), PRIZES); for (const f of Object.values(FILMS)) for (const x of ['mp4', 'jpg']) assert.ok(FILES[`film/${f}.${x}`], f + '.' + x);
});
