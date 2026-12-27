// "The game was renewed": the tap while a win or something you made is still being sent. The real rules and the real store; the page goes away and comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../../supabase/functions/echo/rules/core.js';
import { serverEngine } from '../../supabase/functions/echo/sky/combat/profile_server.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { createStore } from '../../web/sky/echo/store.js';
import { wildsAt } from '../../web/sky/echo/rules/wilds.js';
import { BY_ID } from '../../web/sky/echo/rules/species.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { newRunner } from '../../web/sky/sim.js';
import { beginCombat } from '../../web/sky/combat/profile_record.js';
import { settled } from '../../web/sky/echo/release.js';

const C = makeCourse(), DAY = 864e5, code = c => e => e.code === c;
const nap = ms => new Promise(r => setTimeout(r, ms)), until = async f => { for (let i = 0; i < 400; i++) { if (f()) return; await nap(5); } assert.fail('it never came: ' + f); };
const box = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };

// one player on a server; every phone() is a page of his with its own storage and line
async function world(engine = serverEngine) {
  const G = { now: 1760000000000, roll: .1, db: memoryDb(), core: null };
  G.core = createCore(G.db, undefined, async () => engine, { turns: true });
  G.run = (action, args = {}) => { G.now += 150; return G.core.run({ staff: 'me', action, args: JSON.parse(JSON.stringify(args)), now: G.now, roll: G.roll }); };
  G.me = () => G.db.dump().players.me;
  G.creatures = async () => (await G.run('hello')).creatures.length;
  G.phone = (storage = box(), extra = {}) => {
    const line = { sent: [], before: null, after: null };
    const call = async (action, args) => { line.sent.push(action); if (line.before) await line.before(action, args); const a = await G.run(action, args); if (line.after) await line.after(action, args); return a; };
    const s = createStore({ call, id: 'me', store: storage, C, clock: () => G.now, patience: [4, 8], ...extra });
    return Object.assign(s, { line, storage });
  };
  await G.run('start', { species: 'porsela' }); await G.run('hero', { enter: true });
  return G;
}
function animal(G) {
  const wild = wildsAt(G.now, C.homes).find(w => w.area === 'meadow' && BY_ID[w.species].rarity === 'common' && !G.me().gone.includes(w.id)), { x, y, z } = C.homes.find(h => h.id === wild.home);
  return { id: wild.id, x, y, z, yaw: 0 };
}
async function meet(G, s) {
  const e = animal(G), player = Object.assign(newRunner('me'), { x: e.x, y: e.y, z: e.z + 1.8, yaw: Math.PI, ground: true });
  return Object.assign(await beginCombat(s, { C, player, enemies: [e] }), { e });
}
function fight(G, d) {
  const { F } = d;
  for (let i = 0; i < 1500 && !F.result; i++) d.step({ attack: i % 14 === 0, skill: i % 306 === 68 ? 1 : 0, held: i % 306 >= 68 && i % 306 < 131 ? 1 : 0 });
  assert.ok(F.result === 'win', JSON.stringify([F.result, F.primary.hp]));
  G.now += F.frame / 60 * 1000;
}
const network = () => { throw Object.assign(new Error('Kan de server niet bereiken.'), { code: 'network' }); };

const slow = ms => () => nap(ms), quick = { soon: 60, long: 400 };
async function won(G, s) { const d = await meet(G, s); fight(G, d); const answer = d.finish(); answer.catch(() => {}); await nap(1); assert.equal(s.unsettled, 1); }

test('a win on its way when you tap: it comes in once, whether the answer was quick, slow or lost', async () => {
  for (const [name, side, ms, there] of [['quick', 'before', 15, 1], ['slow to go', 'before', 200, 0], ['only the answer is slow', 'after', 200, 1]]) {
    const G = await world(), s = G.phone(); await s.do('hello'); s.line[side] = action => (action === 'huntEnd' ? slow(ms)() : null);
    await won(G, s); const t = Date.now(); await settled(s, quick); assert.ok(Date.now() - t < 180, name + ': nobody waits long'); assert.equal(G.me().hero.wins, there, name); s.close(); // the page goes
    const again = G.phone(s.storage); await again.open(); await until(() => !again.waiting && !again.unsettled); await nap(ms + 40); assert.equal(G.me().hero.wins, 1, name + ': counted once'); assert.equal(s.storage.m.get('echo.hunt.me'), '[]'); await again.do('hello'); assert.equal(again.state.hero.wins, 1); again.close();
  }
});
test('something you made and found on its way when you tap: it is there afterwards, once', async () => {
  const G = await world(), s = G.phone(); await s.do('hello'); const find = C.finds[0].id, had = JSON.stringify(G.me().bag); s.line.before = slow(200);
  s.do('gather', { ids: [find] }).catch(() => {}); s.do('pet', { id: s.state.creatures[0].id }).catch(() => {}); assert.equal(s.waiting, 2); assert.equal(s.loose, false); await settled(s, quick); s.close();
  const again = G.phone(s.storage); await again.open(); await until(() => !again.waiting); const bag = JSON.stringify(G.me().bag); assert.notEqual(bag, had); await nap(250); assert.equal(JSON.stringify(G.me().bag), bag, 'not a second time'); assert.deepEqual(again.state.bag, G.me().bag); again.close();
});
test('what the phone does not write down holds the tap until it is there', async () => {
  const G = await world(), s = G.phone(); await s.do('hello'); s.line.before = slow(150); const h = s.do('hero', { enter: true }); h.catch(() => {}); assert.equal(s.loose, true); const t = Date.now(); await settled(s, quick); assert.ok(Date.now() - t >= 140); assert.equal(s.waiting, 0); await h; s.close();
});
test('a service that answers "old": the tap goes on, the rest still arrives, and the next game is not stuck', async () => {
  const G = await world(), s = G.phone(); await s.do('hello'); s.line.before = async action => { await nap(10); if (action === 'huntEnd') throw Object.assign(new Error('old'), { code: 'old' }); };
  await won(G, s); s.do('gather', { ids: [C.finds[0].id] }).catch(() => {}); await settled(s, { soon: 1000 }); assert.equal(s.waiting, 0); assert.equal(s.unsettled, 0); s.close();
  const again = G.phone(s.storage); await again.open(); await until(() => !again.waiting); assert.equal(again.unsettled, 0); assert.deepEqual(again.state.bag, G.me().bag); const d = await meet(G, again); fight(G, d); await d.finish(); assert.equal(G.me().hero.wins, 1, 'the next win counts'); again.close();
  const T = G.phone(box()); await T.do('hello'); T.line.before = () => { throw Object.assign(new Error('old'), { code: 'old' }); }; T.do('gather', { ids: [C.finds[1].id] }).catch(() => {}); const t = Date.now(); await settled(T, quick); assert.ok(Date.now() - t < 450, 'everything refused: still no endless wait'); T.close();
});
