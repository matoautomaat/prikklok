// WOLKENTUIN, the houses: the rules (web/sky/echo/rules/house.js). node --test tests/echo/house.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore, applyAnswer, emptyState, THINGS } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { GIANTS } from '../../web/sky/echo/rules/giants.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { createField } from '../../web/sky/echo/rules/field.js';
import * as HOMES from '../../web/sky/echo/rules/homes.js';
import * as H from '../../web/sky/echo/rules/house.js';

const T0 = 1.76e12;
function world(people = { me: 'An', you: 'Bo' }) {
  const db = memoryDb({ people }), core = createCore(db, undefined, null, { turns: true }); let now = T0, n = 0;
  const who = staff => { const P = { state: emptyState(), async do(action, args = {}, wait = 4000) { now += wait; const a = await core.run({ staff, action, args: { rid: 'house-' + n++, ...args }, now, roll: 0.4 }); P.state = applyAnswer(P.state, a); return a; } }; return P; };
  return { db, who, get now() { return now; } };
}
const begin = async (W, id) => { const P = W.who(id); await P.do('hello'); await P.do('start', { species: 'bambas' }); return P; };

test('the list: about thirty to buy, two names each, and one fixed thing for every rare animal and every giant', () => {
  assert.ok(H.SHOP.length >= 30); for (const g of Object.values(H.GOODS)) { assert.equal(g.name.length, 2); assert.match(g.name[1], /[\u4e00-\u9fff]/); assert.ok(g.size.every(v => v >= 1 && v <= 4)); }
  assert.equal(Object.keys(H.GOODS).length, H.SHOP.length + H.RARE.length + H.OLD.length); assert.ok(H.SHOP.every(g => g.price > 0) && [...H.RARE, ...H.OLD].every(g => g.price === 0));
  assert.deepEqual(H.RARE.map(g => g.of).sort(), [...SPECIES.filter(s => ['rare', 'mythic'].includes(s.rarity)).map(s => s.id), ...GIANTS.map(g => g.id)].sort());
  assert.deepEqual(H.OLD.filter(g => g.id.startsWith('t_')).map(g => g.id.slice(2)), THINGS);
});
test('a house begins homely, everything in it fits, and a save from before keeps what was made', async () => {
  const W = world(), P = await begin(W, 'me'); const p = W.db.S.players.me; p.things = ['swing', 'koi']; p.cats = ['k_a', 'k_b']; p.treasures = ['t_a']; p.meals = ['first']; /* what a first chest brings for the animals was had long ago */ p.bag.lanterns.gold = 3; const bag = JSON.stringify(p.bag);
  await P.do('hello'); const a = await P.do('house'); assert.equal(a.first, true); assert.equal(P.state.coins, H.FIRST); const h = P.state.house; h.put.forEach(q => assert.ok(H.fits(h.put, q), q.k));
  const l = H.lying(P.state); for (const [k, n] of [['t_swing', 1], ['t_koi', 1], ['luckycat', 2], ['trove', 1], ['l_gold', 3], ['l_paper', 5]]) assert.equal(l[k], n, k); assert.equal(JSON.stringify(W.db.S.players.me.bag), bag, 'nothing was taken');
  assert.equal((await P.do('house')).first, false); assert.equal(P.state.coins, H.FIRST, 'the first coins come once');
});
test('buying: the service says the price, never on credit, and the same call twice costs once', async () => {
  const W = world(), P = await begin(W, 'me'); await assert.rejects(P.do('buy', { thing: 'stool' }), { code: 'bad' }); await P.do('house');
  await P.do('buy', { thing: 'stool', price: 0, rid: 'same-rid' }); await P.do('buy', { thing: 'stool', rid: 'same-rid' }); assert.equal(P.state.coins, H.FIRST - 8); assert.equal(P.state.house.have.stool, 3);
  await assert.rejects(P.do('buy', { thing: 'bed' }), { code: 'no_coins' }); for (const thing of ['r_lumi', 't_swing', 'nothing', '__proto__', null, 7]) await assert.rejects(P.do('buy', { thing }), { code: 'bad' });
});
test('placing: on the grid, in its own part, never over another, never before the door', async () => {
  const W = world(), P = await begin(W, 'me'); await P.do('house'); const S = () => P.state.house.put;
  for (const [args, code] of [[{ k: 'stool', x: 0, z: -2, r: 0 }, 'no_room'], [{ k: 'stool', x: -2, z: 5, r: 0 }, 'no_room'], [{ k: 'stool', x: 40, z: 5, r: 0 }, 'no_room'], [{ k: 'stool', x: 1.5, z: 5, r: 0 }, 'no_room'], [{ k: 'stool', x: 3, z: 5, r: 4 }, 'no_room'], [{ k: 'bed', x: 3, z: -8, r: 0 }, 'not_yours'], [{ k: 'x', x: 3, z: 5, r: 0 }, 'bad'], [{ id: 99, x: 3, z: 5, r: 0 }, 'gone'], [{ away: 99 }, 'gone']]) await assert.rejects(P.do('deco', args), { code }, JSON.stringify(args));
  const n = S().length; await P.do('deco', { k: 'stool', x: 3, z: 5, r: 0 }); assert.equal(S().length, n + 1); const q = S().at(-1); await assert.rejects(P.do('deco', { k: 'stool', x: 4, z: 5, r: 0 }), { code: 'not_yours' });
  await P.do('deco', { id: q.id, x: 5, z: 6, r: 1 }); assert.deepEqual(S().at(-1), { ...q, x: 5, z: 6, r: 1 }); const bed = S().find(o => o.k === 'bed'); await assert.rejects(P.do('deco', { id: bed.id, x: 5, z: 6, r: 0 }), { code: 'no_room' });
  await P.do('deco', { id: bed.id, x: 3, z: -9, r: 1 }); await P.do('deco', { away: q.id }); assert.equal(S().length, n); assert.equal(H.lying(P.state).stool, 1);
});
test('the door and the way to it stay free, whatever is tried', () => { for (const g of Object.values(H.GOODS)) if (g.h > 0) for (let r = 0; r < 4; r++) for (let x = -14; x < 14; x++) for (let z = -12; z < 13; z++) { const q = { id: 1, k: g.id, x, z, r }; if (!H.fits([], q)) continue; const s = H.span(q); for (const a of [H.DOOR, H.PATH]) assert.ok(s.x >= a.x1 || s.x + s.w <= a.x0 || s.z >= a.z1 || s.z + s.d <= a.z0, `${g.id} ${x},${z},${r}`); } });
test('every thing has a place where it fits, and wall things hang on three walls', () => {
  const at = (k, f) => { for (let r = 0; r < 4; r++) for (let x = -14; x < 14; x++) for (let z = -12; z < 13; z++) if (H.fits([], { id: 1, k, x, z, r }) && (!f || f(r))) return true; return false; };
  for (const k in H.GOODS) assert.ok(at(k), k); for (const r of [0, 1, 3]) assert.ok(at('scroll', q => q === r)); assert.ok(!at('scroll', q => q === 2));
});
test('coins and the rare thing come from what is beaten: sure, once, and never from what the phone says', async () => {
  const was = H.tally({}), p = { spar: { bambas: 1, lumi: 2 }, giants: { nian: { n: 1 } }, guards: {} }, e = H.earned(p, was);
  assert.equal(e.coins, H.COINS.common + 2 * H.COINS.rare + H.COINS.giant); assert.deepEqual(e.rare, ['r_lumi', 'r_nian']); assert.deepEqual(H.earned({ ...p, spar: { ...p.spar, lumi: 3 } }, H.tally(p)), { coins: H.COINS.rare, rare: [] });
  const W = world(), P = await begin(W, 'me'); await P.do('house'); const c = Object.values(W.db.S.creatures)[0]; c.level = 30; await P.do('hello'); let won = 0; W.db.S.players.me.gone = [];
  for (let i = 0; i < 8 && !won; i++) { const w = wildsAt(W.now + 30000, HOMES.HOMES).find(q => !P.state.gone.includes(q.id)), a = await P.do('fight', { wild: w.id, coins: 999 }, 30000), F = createField({ seed: a.seed, mine: a.mine, theirs: a.theirs, kind: a.kind, skill: a.skill }); while (!F.done) F.act(F.advice()); const had = P.state.coins, r = await P.do('fightEnd', { fight: a.fight, choices: F.log, coins: 999 }, 60000); if (r.how === 'beaten') { won++; assert.ok(r.coinsWon > 0 && r.coinsWon <= 20); assert.equal(P.state.coins, had + r.coinsWon); const again = await P.do('fightEnd', { fight: a.fight, choices: F.log }); assert.equal(P.state.coins, had + r.coinsWon, 'not twice'); assert.ok(again.again); } }
  assert.ok(won, 'nobody was beaten');
});
test('visiting: a first name and what stands there, nothing else, and nothing changes', async () => {
  const W = world(), A = await begin(W, 'me'), B = await begin(W, 'you'); assert.deepEqual((await A.do('houses')).houses, [], 'who never went to his house is not in the list'); await B.do('house');
  assert.deepEqual((await A.do('houses')).houses, [{ id: 'you', name: 'Bo' }]); const before = JSON.stringify(W.db.S.players.you), a = await A.do('house', { visit: 'you' });
  assert.deepEqual(Object.keys(a.visit).sort(), ['name', 'put', 'room']); assert.deepEqual(a.visit.put, W.db.S.players.you.house.put); assert.equal(a.visit.room, (await B.do('house')).room); assert.match(a.visit.room, /^[a-z]{2,16}$/); assert.equal(A.state.house, null);
  await A.do('house'); await A.do('deco', { away: 1, visit: 'you', staff: 'you' }); assert.deepEqual(W.db.S.players.you.house, JSON.parse(before).house); await assert.rejects(A.do('house', { visit: 'nobody' }), { code: 'gone' });
});
