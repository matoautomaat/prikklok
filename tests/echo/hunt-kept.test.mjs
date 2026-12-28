// A won fight is never lost when the last answer does not come: the real rules, the real store, a bad line.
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
import { HUNT_KEEP } from '../../web/sky/echo/rules/hunt.js';
import { HUNT_VERSION } from '../../web/sky/combat/profile_version.js';
import { createTape } from '../../web/sky/combat/profile_codec.js';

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
const troubles = {
  'no line': network,
  'busy, without a word': () => { throw new Error('Er ging iets mis (fout 503).'); },
  'a worker stopped halfway': () => { throw new Error('Function failed due to not having enough compute resources (please check logs)'); },
  'an unknown crash': () => { throw new Error('refused'); },
  'a request that hangs': () => new Promise(() => {}),
};
for (const [name, trouble] of Object.entries(troubles)) test('the last answer does not come: ' + name, async () => {
  for (const side of ['before', 'after']) { // the question is lost, or only the answer
    const G = await world(), s = G.phone(box(), { hang: { huntEnd: 40 } }); await s.do('hello');
    const d = await meet(G, s); fight(G, d);
    let bad = 3; s.line[side] = action => { if (action === 'huntEnd' && bad-- > 0) return trouble(); };
    const answer = d.finish(); await nap(1); assert.equal(s.unsettled, 1); assert.ok(s.storage.m.get('echo.hunt.me').includes(d.hunt), 'on the phone at once');
    const a = await answer;
    assert.ok(a.won && a.dust && !a.loot, side); assert.equal(a.hero.wins, 1); assert.equal(G.me().hero.wins, 1);
    assert.equal(s.state.hero.xp, G.me().hero.xp); assert.equal(s.unsettled, 0); assert.equal(s.storage.m.get('echo.hunt.me'), '[]'); assert.deepEqual(s.late(), []);
    assert.equal(s.line.sent.filter(k => k === 'huntEnd').length, 4); s.close();
  }
});

test('the page is closed in the lift: the win comes in when the game opens again, once', async () => {
  const G = await world(), s = G.phone(); await s.do('hello');
  const d = await meet(G, s); fight(G, d); s.line.before = network;
  d.finish().catch(() => {}); await until(() => s.offline); s.close(); assert.equal(G.me().hero.wins, 0);
  G.now += 2 * DAY; const again = G.phone(s.storage); assert.equal(again.unsettled, 1);
  await again.open(); await until(() => !again.unsettled);
  assert.equal(G.me().hero.wins, 1); assert.equal(again.state.hero.wins, 1);
  const [late, ...more] = again.late(); assert.ok(late.answer.won && late.answer.heroXP > 0 && !more.length); assert.deepEqual(again.late(), []);
  again.close(); const third = G.phone(s.storage); assert.equal(third.unsettled, 0); await third.open(); assert.equal(G.me().hero.wins, 1); third.close();
});

test('the answer was given but the page closed before it came: the same reward, not a second one', async () => {
  const G = await world(), s = G.phone(); await s.do('hello');
  const d = await meet(G, s); fight(G, d); s.line.after = network;
  d.finish().catch(() => {}); await until(() => s.offline); s.close();
  const was = structuredClone(G.me()); assert.equal(was.hero.wins, 1);
  const again = G.phone(s.storage); await again.open(); await until(() => !again.unsettled);
  const [{ answer }] = again.late(); assert.ok(answer.won && answer.got.stones); assert.equal(await G.creatures(), 1);
  for (const k of ['bag', 'hero', 'trust', 'spar', 'gone', 'pages']) assert.deepEqual(G.me()[k], was[k], k); assert.deepEqual(again.state.bag, was.bag); again.close();
});

test('two devices: a fight that was over before the other one began still counts, two at the same moment do not', async () => {
  const G = await world(), phone = G.phone(), pc = G.phone(); await phone.do('hello'); await pc.do('hello');
  const a = await meet(G, phone); fight(G, a); phone.line.before = network; const first = a.finish(); await until(() => phone.offline);
  const b = await meet(G, pc); // on the computer, the phone is still in the lift
  phone.line.before = null; assert.ok((await first).won); assert.equal(G.me().hero.wins, 1); assert.equal(G.me().fight, b.hunt, 'the fight of now goes on');
  if (b.e.id === a.e.id) { fight(G, b); await assert.rejects(b.finish(), code('gone')); } else { fight(G, b); assert.ok((await b.finish()).won); }
  const wins = G.me().hero.wins, c = await meet(G, phone); G.now += 200;
  const d = await meet(G, pc); fight(G, c); await assert.rejects(c.finish(), code('bad')); assert.equal(G.me().hero.wins, wins); // played after the other had begun
  fight(G, d); assert.ok((await d.finish()).won); assert.equal(G.me().hero.wins, wins + 1); assert.ok(!phone.unsettled && !pc.unsettled); phone.close(); pc.close();
});

test('a turn fight in between takes nothing away either, and after three days it is over', async () => {
  for (const [days, wins] of [[2, 1], [4, 0]]) {
    const G = await world(), s = G.phone(); await s.do('hello');
    const d = await meet(G, s); fight(G, d); s.line.before = network; d.finish().catch(() => {}); await until(() => s.offline); s.close();
    await G.run('fight', { wild: wildsAt(G.now, C.homes).find(w => w.id !== d.e.id).id }); assert.equal(G.me().hunts.length, 1);
    G.now += days * DAY; const again = G.phone(s.storage); await again.open(); await until(() => !again.unsettled);
    assert.equal(G.me().hero.wins, wins); assert.equal(again.late()[0].code, wins ? undefined : 'gone'); await again.do('hello'); assert.equal(G.me().hunts, undefined); again.close();
  }
  assert.ok(HUNT_KEEP >= 2 * DAY);
});

test('a service that keeps stumbling over one recording does not stop the rest of the game', async () => {
  const G = await world(), s = G.phone(); await s.do('hello');
  const d = await meet(G, s); fight(G, d); let broken = true; s.line.before = action => { if (action === 'huntEnd' && broken) throw new Error('Function failed'); };
  await assert.rejects(d.finish(), code('kept')); assert.equal(s.unsettled, 1); assert.equal(s.line.sent.filter(k => k === 'huntEnd').length, 5);
  assert.ok((await s.do('hello')).rev); assert.ok(s.storage.m.get('echo.hunt.me').includes(d.hunt));
  broken = false; const next = await meet(G, s).catch(e => e); // before the next one it is asked once more
  assert.equal(G.me().hero.wins, 1); assert.equal(s.unsettled, 0); assert.ok(s.late()[0].answer.won); if (next.hunt) await next.retreat(); s.close();
});

test('a refusal that is certain: the phone does not keep asking', async () => {
  const G = await world(), s = G.phone(); await s.do('hello'); const d = await meet(G, s); fight(G, d);
  s.line.before = action => { if (action === 'huntEnd') throw Object.assign(new Error('old'), { code: undefined }); }; // what the app makes of the refusal
  await assert.rejects(d.finish(), code('old')); assert.equal(s.unsettled, 0); assert.equal(s.storage.m.get('echo.hunt.me'), '[]'); s.close();
});

test('an update between the fight and its answer: it counts, also a song of before, and only once', async () => {
  for (const song of [{}, { attempt: 1, taps: [0, 0, 0], lantern: 'paper' }]) {
    const G = await world(), s = G.phone(); await s.do('hello'); const d = await meet(G, s); fight(G, d);
    s.line.before = network; d.finish().catch(() => {}); await until(() => s.offline); s.close();
    G.db.S.fights[d.hunt].setup.version = 'the one before'; if (song.taps) Object.assign(G.db.S.players.me.hunt, { failed: [400], prefix: 'x' });
    const kept = JSON.parse(s.storage.m.get('echo.hunt.me')); Object.assign(kept[0].args, song); s.storage.setItem('echo.hunt.me', JSON.stringify(kept));
    const before = structuredClone(G.me()), again = G.phone(s.storage); await again.open(); await until(() => !again.unsettled);
    const [{ answer }] = again.late(); assert.ok(answer.won && answer.unchecked && answer.heroXP > 0 && !answer.loot && answer.got.stones);
    assert.equal(G.me().hero.wins, 1); assert.equal(G.me().bag.crystals, before.bag.crystals); assert.deepEqual(G.me().bag.lanterns, before.bag.lanterns);
    assert.ok((await G.run('huntEnd', { hunt: d.hunt, tape: 'x' })).again); assert.equal(G.me().hero.wins, 1); again.close();
  }
});

test('a page with older rules cannot begin a fight, so the way above gives nothing to who tries', async () => {
  const G = await world(), s = G.phone(); await s.do('hello'); const e = animal(G), player = { x: e.x, y: e.y, z: e.z + 1.8, yaw: 0 };
  await assert.rejects(s.do('hunt', { land: 'isles', version: 'the one before', map: C.seed, player, enemies: [e] }), code('old')); assert.equal(G.me().fight, null); s.close();
});

test('another tab that saves its own things does not throw the recording away; a full phone keeps it in memory', async () => {
  const G = await world(), s = G.phone(); await s.do('hello'); const other = G.phone(s.storage); await other.open();
  const d = await meet(G, s); fight(G, d); s.line.before = network; const p = d.finish(); await until(() => s.offline);
  await other.do('team', { walk: other.state.team.walk }); other.close(); assert.ok(s.storage.m.get('echo.hunt.me').includes(d.hunt));
  s.storage.setItem = () => { throw new Error('QuotaExceeded'); }; s.line.before = null; assert.ok((await p).won); s.close();
});

test('a half-sent recording is cleaned up, and sending starts again from the first part', async () => {
  const G = await world(), s = G.phone(); await s.do('hello'); const d = await meet(G, s), tape = createTape();
  for (let i = 0; i < 7190; i++) tape.push({ x: Math.sin(i ** 2), z: Math.cos(i * 5), aim: Math.cos(i / 16) * 3, attack: !!(i & 1), dodge: !!(i & 2), up: !!(i & 16), assist: (i % 101) / 100 });
  G.now += 120000; const text = tape.encode(), part = text.slice(0, 21000); assert.ok(text.length > 42000);
  await G.run('huntEnd', { hunt: d.hunt, part: 0, more: true, tape: part }); await G.run('huntEnd', { hunt: d.hunt, part: 1, more: true, tape: text.slice(21000, 42000) });
  assert.equal(G.me().hunt.parts.length, 2); await s.do('hello'); assert.equal(G.me().hunt.parts.length, 2, 'it may still come');
  await G.run('huntEnd', { hunt: d.hunt, part: 0, more: true, tape: part }); assert.equal(G.me().hunt.parts.length, 1);
  G.now += 31 * 6e4; await s.do('hello'); assert.equal(G.me().hunt.parts, undefined); assert.equal(G.me().hunt.sent, undefined); assert.equal(G.me().hunt.id, d.hunt);
  const old = G.db.dump(); assert.ok(JSON.stringify(old.players.me).length < 6000);
  G.now += 4 * DAY; await s.do('hello'); assert.equal(G.me().hunt, null); await assert.rejects(d.retreat(), code('gone')); s.close();
});

test('a long recording of yesterday, in parts, with another device in between', async () => {
  const G = await world({ ...serverEngine, replay: async (f, tape) => { G.tape = tape; return { result: 'win', tick: 7000, casts: [], reactions: [], left: 0 }; } });
  const s = G.phone(); await s.do('hello'); const d = await meet(G, s), tape = createTape(); G.now += 120000;
  for (let i = 0; i < 7190; i++) tape.push({ x: Math.sin(i ** 2), z: Math.cos(i * 5), aim: Math.cos(i / 16) * 3, attack: !!(i & 1), dodge: !!(i & 2), up: !!(i & 16), assist: (i % 101) / 100 });
  const text = tape.encode(); s.line.before = network; s.do('huntEnd', { hunt: d.hunt, tape: text }).catch(() => {}); await until(() => s.offline); s.close();
  G.now += DAY; const again = G.phone(s.storage); let stole = false;
  again.line.after = async (action, args) => { if (args.part === 1 && !stole) { stole = true; await G.run('huntEnd', { hunt: d.hunt, part: 0, more: true, tape: text.slice(0, 21000) }); } };
  await again.open(); await until(() => !again.unsettled); assert.ok(stole); assert.ok(G.tape === text); assert.ok(again.late()[0].answer.won); assert.equal(G.me().hero.wins, 1); again.close();
});
