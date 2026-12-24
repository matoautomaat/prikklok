// ECHO ISLES: the rules of the game (web/sky/echo/rules), played with a db in memory.
//   node --test tests/echo/rules.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FROM, FILES, stale } from './copy.mjs';
import { SPECIES, BY_ID, FAMILIES, ROLES, RARITY, TEMPERS, ABILITIES, HUES, MAX_LEVEL } from '../../web/sky/echo/rules/species.js';
import { STATS, statsOf, xpFor, addXp, canGrow, grown, levelled } from '../../web/sky/echo/rules/grow.js';
import { MIN, DAY, skyAt, nextTime, starAt, tuneOf } from '../../web/sky/echo/rules/clock.js';
import { wildsAt, wildById, WINDOW, GRACE } from '../../web/sky/echo/rules/wilds.js';
import { createBattle, playBattle, synergiesOf, against, SWEET } from '../../web/sky/echo/rules/battle.js';
import { KEEPERS, STONE_AREAS, teamOf } from '../../web/sky/echo/rules/keepers.js';
import { createCore, applyAnswer, emptyState, chanceOf, tapQuality, REFUSALS, STARTERS, THINGS, WONDER_GIFTS, MAX_CREATURES, BACK, CAMP_BACK, EVEN } from '../../web/sky/echo/rules/core.js';
import { memoryDb } from '../../web/sky/echo/rules/memory.js';
import { rng, hash, shuffle } from '../../web/sky/echo/rules/rand.js';
import { HOMES, FINDS, SPOTS, STONES, WONDERS } from '../../web/sky/echo/rules/homes.js';

const T0 = 1.76e12, IDS = SPECIES.map(s => s.id), TEMPER = Object.keys(TEMPERS), mean = l => l.reduce((a, b) => a + b, 0) / l.length;
const both = (n, where) => { assert.ok(Array.isArray(n) && n.length === 2 && n.every(x => typeof x === 'string' && x), where); assert.match(n[1], /[\u4e00-\u9fff…]/, where); };

// ------------------------------------------------------------------------------------------------ the files
test('the rules know no clock, no chance of their own and no screen, and use only sums that are the same everywhere', () => {
  for (const f of readdirSync(FROM)) {
    let s = readFileSync(new URL(f, FROM), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
    if (f === 'core.js') s = s.replace('roll = Math.random', ''); // only for play.html; the server brings its own dice
    assert.doesNotMatch(s, /Date\.now|new Date|Math\.random|performance\.|\bdocument\b|\bwindow\.|localStorage|setTimeout|from 'three/, f);
    assert.doesNotMatch(s, /Math\.(sin|cos|tan|atan2?|asin|acos|pow|exp|log\w*|hypot|cbrt|sinh|cosh|tanh)\b|\*\*/, `${f}: may differ in the last digit from phone to server`);
    for (const m of s.matchAll(/from '([^']+)'/g)) assert.match(m[1], /^\.\/\w+\.js$/, f);
  }
});
test('the copies next to the Edge Function are the same (node tests/echo/copy.mjs)', () => {
  assert.deepEqual(stale(), []);
  assert.deepEqual(readdirSync(new URL('../../supabase/functions/echo/rules/', import.meta.url)).sort(), FILES);
});

// ------------------------------------------------------------------------------------------------ the data
test('all kinds: complete, in both languages, two or more of every family, and nothing points to nowhere', () => {
  assert.ok(SPECIES.length >= 12); assert.equal(new Set(IDS).size, IDS.length); assert.equal(new Set(SPECIES.flatMap(s => s.stages.flatMap(x => x.name))).size, SPECIES.length * 4, 'every name once');
  const areas = new Set(HOMES.map(h => h.area));
  for (const s of SPECIES) {
    assert.ok(FAMILIES[s.family] && ROLES[s.role] && RARITY[s.rarity] && ABILITIES[s.ability], s.id); both(s.note, s.id);
    assert.equal(s.stages.length, 2); s.stages.forEach(x => both(x.name, s.id));
    for (const k of STATS) assert.ok(s.stages[1].base[k] > s.stages[0].base[k], `${s.id} ${k}`);
    assert.ok(s.stages[1].size > s.stages[0].size); assert.ok(s.grows.level <= 14);
    for (const a in s.homes) assert.ok(areas.has(a), `${s.id} lives in ${a}`);
  }
  for (const f in FAMILIES) { assert.ok(SPECIES.filter(s => s.family === f).length >= 2, f); both(FAMILIES[f].name, f); }
  for (const r in ROLES) assert.ok(SPECIES.filter(s => s.role === r).length >= 3);
  for (const l of [ROLES, RARITY, TEMPERS, ABILITIES]) for (const k in l) both(l[k].name, k);
  let f = 'ember'; const round = []; do { round.push(f); assert.equal(against(f, FAMILIES[f].beats), 1); assert.equal(against(FAMILIES[f].beats, f), -1); f = FAMILIES[f].beats; } while (f !== 'ember'); assert.equal(round.length, 5);
  for (const a in FAMILIES) assert.equal(against('dusk', a), 0);
  assert.ok(STARTERS.every(id => BY_ID[id].rarity === 'common')); assert.equal(new Set(STARTERS.map(id => BY_ID[id].family)).size, 3);
});
test('the keepers: three at every stone, each stronger than the one before, all in both languages', () => {
  assert.equal(KEEPERS.length, 18);
  for (const a of STONE_AREAS) {
    const l = KEEPERS.filter(k => k.area === a), level = k => mean(k.team.map(c => c[2] + c[1] * 2)); assert.deepEqual(l.map(k => k.n), [1, 2, 3]);
    assert.ok(level(l[0]) < level(l[1]) && level(l[1]) < level(l[2]), a);
  }
  for (const k of KEEPERS) { both(k.name, k.id); both(k.line, k.id); both(k.won, k.id); if (k.gift) assert.ok(THINGS.includes(k.gift)); for (const [s, , , t] of k.team) assert.ok(BY_ID[s] && TEMPERS[t], k.id); assert.equal(new Set(k.team.map(c => c[0])).size, 3); }
  const reach = new Set([...KEEPERS.map(k => k.gift), ...Object.values(WONDER_GIFTS)].filter(Boolean)); for (const t of THINGS) assert.ok(reach.has(t), `${t} can never be had`);
  for (const l of [HOMES, FINDS, SPOTS, STONES, WONDERS]) assert.equal(new Set(l.map(x => x.id)).size, l.length);
  for (const w of WONDERS) assert.ok(WONDER_GIFTS[w.kind], w.kind);
});

// ------------------------------------------------------------------------------------------------ growing
test('growing: levels go up, nothing is lost on the way, and what you give is not changed', () => {
  const c = Object.freeze({ id: 'x', species: 'mosso', stage: 0, level: 1, xp: 0, temper: 'calm', hue: 'plain' });
  let sum = 0; for (let l = 1; l < MAX_LEVEL; l++) { assert.ok(xpFor(l) > 0 && xpFor(l + 1) !== xpFor(l)); sum += xpFor(l); }
  assert.equal(xpFor(MAX_LEVEL), 0);
  const top = addXp(c, sum); assert.equal(top.creature.level, MAX_LEVEL); assert.equal(top.ups, MAX_LEVEL - 1); assert.equal(addXp(c, sum - 1).creature.level, MAX_LEVEL - 1);
  let step = c; for (let i = 0; i < 50; i++) step = addXp(step, 7).creature; assert.deepEqual(step, addXp(c, 350).creature); // in small bits or at once: the same
  for (const bad of [-50, NaN, undefined]) assert.deepEqual(addXp(c, bad).creature, c);
  for (const id of IDS) for (const temper of TEMPER) for (let l = 2; l <= MAX_LEVEL; l++) for (const k of STATS) assert.ok(statsOf({ species: id, stage: 0, temper, level: l })[k] >= statsOf({ species: id, stage: 0, temper, level: l - 1 })[k]);
  const ten = { ...c, level: 10 }; assert.ok(!canGrow({ ...c, level: 9 }, 99)); assert.ok(!canGrow(ten, 11)); assert.ok(canGrow(ten, { bloom: 12 })); assert.ok(!canGrow(ten, { ember: 50 })); assert.ok(!canGrow(grown(ten), 99));
  assert.deepEqual(statsOf(levelled(ten, EVEN)), statsOf(levelled(grown({ ...ten, level: 28 }), EVEN))); // a friendly battle: everybody equal
});

// ------------------------------------------------------------------------------------------------ the clock
test('the clock: a day of 24 minutes, and every light and every weather comes back within hours', () => {
  const seen = { morning: 0, noon: 0, dusk: 0, night: 0 }; for (let m = 0; m < 24; m++) seen[skyAt(T0 - (T0 % DAY) + m * MIN + 5).phase]++;
  assert.deepEqual(seen, { morning: 7, noon: 6, dusk: 5, night: 6 });
  for (let n = 0; n < 300; n++) {
    const t = T0 + n * 7.3 * MIN, s = skyAt(t); assert.deepEqual(skyAt(t), s); assert.ok(s.k >= 0 && s.k < 1 && s.w >= 0 && s.w < 1 && s.until > t);
    for (const want of [{ phase: 'night', weather: 'mist' }, { weather: 'rain' }, { weather: 'breeze' }, { weather: 'clear', phase: 'morning' }]) assert.ok(nextTime(t, want) - t < 4.1 * 60 * MIN, JSON.stringify(want));
    assert.ok(nextTime(t, { weather: 'storm' }) - t < 24 * 60 * MIN);
  }
  let on = 0; for (let m = 0; m < 240; m++) if (starAt(T0 + m * MIN).on) on++; assert.equal(on, 100);
  for (let d = 0; d < 60; d++) for (const [kind, n] of [['sleeper', 3], ['choir', 5]]) { const t = tuneOf(kind, kind, T0 + d * DAY); assert.equal(t.length, n); assert.ok(t.every(v => Number.isInteger(v) && v >= 0 && v < 5)); assert.ok(!t.some((v, i) => i > 1 && v === t[i - 1] && v === t[i - 2])); }
  assert.deepEqual(tuneOf('sleeper', 'a', T0), tuneOf('sleeper', 'a', T0 + 9 * DAY));
});

// ------------------------------------------------------------------------------------------------ who lives where
test('the wild ones: the same for everybody, never too many of a kind, always a friend near the camp', () => {
  const count = {}, sum = [], close = HOMES.filter(h => h.area === 'meadow' && (h.kind === 'grass' || h.kind === 'wood')).sort((a, b) => a.x * a.x + a.z * a.z - b.x * b.x - b.z * b.z).slice(0, 4);
  for (let n = 0; n < 480; n++) { // a day and a night of real time
    const t = T0 + n * 3 * MIN + 17000, l = wildsAt(t, HOMES), by = {}; sum.push(l.length); assert.deepEqual(wildsAt(t, HOMES.map(h => ({ ...h }))), l);
    assert.equal(new Set(l.map(w => w.id)).size, l.length);
    for (const w of l) {
      const s = BY_ID[w.species], k = w.area + w.species; by[k] = (by[k] || 0) + 1; count[w.species] = (count[w.species] || 0) + 1;
      assert.ok(w.since <= t && w.until > t && w.until - w.since === WINDOW && w.stage === 0 && TEMPERS[w.temper] && HUES[w.hue]); assert.ok(w.area === 'moon' || s.homes[w.area], k);
      assert.ok(by[k] <= (s.rarity === 'rare' || s.rarity === 'mythic' ? 1 : s.rarity === 'common' && w.area === 'meadow' ? 3 : 2), `${by[k]} x ${k}`);
    }
    for (const h of close) assert.ok(l.some(w => w.home === h.id && BY_ID[w.species].rarity === 'common' && w.level <= 3), `nobody at ${h.id}`); // never an empty start
    if (skyAt(t).phase === 'night' && skyAt(t).k > 0.4 && skyAt(t).k < 0.9) assert.ok(l.some(w => w.species === 'lumi' && w.area === 'grove'), 'Lumi is in the grove at night');
  }
  for (const id of IDS) assert.ok(count[id] > 0, `${id} never came`); const m = mean(IDS.filter(i => BY_ID[i].rarity === 'common').map(i => count[i]));
  assert.ok(count.inkra < count.lumi && count.lumi < m && count.inkra < m / 4, JSON.stringify(count)); assert.ok(mean(sum) > 25 && mean(sum) < 90, String(mean(sum)));
  const w = wildsAt(T0, HOMES)[0]; assert.deepEqual(wildById(w.id, w.until - 1, HOMES), w); assert.deepEqual(wildById(w.id, w.until + GRACE - 1000, HOMES), w); assert.equal(wildById(w.id, w.until + GRACE + 1000, HOMES), null);
  for (const bad of ['', 'x', null, 5, 'a'.repeat(99), w.id + '0']) assert.equal(wildById(bad, T0, HOMES), null);
});

// ------------------------------------------------------------------------------------------------ battles
const mk = (R, species, stage, level) => ({ id: species, species, stage, level, temper: TEMPER[Math.floor(R() * 5)], hue: 'plain' });
const some = (R, stage, level) => shuffle(R, IDS).slice(0, 3).map(s => mk(R, s, stage, level));
function tapped(o, late = 0) { const B = createBattle(o); while (!B.over) { for (let i = 0; i < 3; i++) { const u = B.unit(0, i); if (u && u.full >= 0 && !u.tap && B.t - u.full >= SWEET[0] + late) B.act(0, i); } B.step(); } return B; }

test('a battle: the same seed and the same taps give the same battle, step by step', () => {
  const R = rng(1); let other = 0, taps = 0;
  for (let n = 0; n < 60; n++) {
    const o = { seed: Math.floor(R() * 4e9), a: some(R, n % 2, 12), b: some(R, n % 2, 12) }, one = createBattle(o), two = createBattle(structuredClone(o)), was = JSON.stringify(o); let end = 0;
    while (!one.over) {
      if (n % 3) for (const i of [0, 1, 2]) if (one.t % 7 === i) assert.equal(one.act(0, i), two.act(0, i));
      const e = structuredClone(one.step()); assert.deepEqual(two.step(), e);
      for (const v of e) { if (v.k === 'hit' || v.k === 'heal') assert.ok(v.left >= 0 && v.left <= 1 && Number.isInteger(v.n)); if (v.k === 'end') end++; }
    }
    assert.equal(end, 1); assert.equal(JSON.stringify(o), was); assert.ok([0, 1].includes(one.winner)); assert.equal(one.step().length, 0); assert.equal(one.act(0, 0), false);
    const r = playBattle({ ...o, acts: one.acts }); assert.equal(r.winner, one.winner); assert.equal(r.t, one.t); taps += one.acts.length; // what the server does
    if (playBattle({ ...o, seed: o.seed + 1 }).t !== one.t) other++;
  }
  assert.ok(other > 40 && taps > 60);
  const o = { seed: 5, a: some(R, 0, 5), b: some(R, 0, 5) }, plain = playBattle(o); // nonsense taps change nothing
  assert.deepEqual(playBattle({ ...o, acts: [[0, 0], [1, 1], [1, 2], [2, 0]] }), plain);
});
test('a battle takes about half a minute, and tapping at the right moment helps without deciding everything', () => {
  const R = rng(2), sec = []; let none = 0, good = 0; const N = 1200;
  for (let n = 0; n < N; n++) { const o = { seed: Math.floor(R() * 4e9), a: some(R, n % 2, 10), b: some(R, n % 2, 10) }, r = playBattle(o); sec.push(r.seconds); none += r.winner === 0; good += tapped(o, 1).winner === 0; }
  sec.sort((a, b) => a - b); assert.ok(sec[N >> 1] > 28 && sec[N >> 1] < 38, `half of them within ${sec[N >> 1]} s`); assert.ok(sec[N * 0.02 | 0] > 20 && sec.at(-1) <= 47);
  assert.ok(Math.abs(none / N - 0.5) < 0.05, `side 0 wins ${none / N}`); assert.ok((good - none) / N > 0.06 && (good - none) / N < 0.28, `tapping: ${(good - none) / N}`);
});
test('no kind is too strong or too weak: with every team against every team all of them win about half', () => {
  for (const [stage, level] of [[1, 15], [0, 6]]) {
    const R = rng(40 + stage), many = IDS.length, times = Math.max(8, Math.round(9680 / (many * (many - 1) * (many - 2) / 6))), won = Object.fromEntries(IDS.map(i => [i, [0, 0]])), team = new Map();
    for (let i = 0; i < many; i++) for (let j = i + 1; j < many; j++) for (let k = j + 1; k < many; k++) for (let n = 0; n < times; n++) {
      const a = shuffle(R, [IDS[i], IDS[j], IDS[k]]), b = shuffle(R, IDS).slice(0, 3), w = playBattle({ seed: Math.floor(R() * 4e9), a: a.map(s => mk(R, s, stage, level)), b: b.map(s => mk(R, s, stage, level)) }).winner;
      for (const s of a) { won[s][0] += w === 0; won[s][1]++; } for (const s of b) { won[s][0] += w === 1; won[s][1]++; }
      const key = [i, j, k].join(); team.set(key, (team.get(key) ?? 0) + (w === 0) / times);
    }
    const pc = Object.fromEntries(IDS.map(i => [i, Math.round(won[i][0] / won[i][1] * 1000) / 10]));
    for (const i of IDS) assert.ok(pc[i] > 45.5 && pc[i] < 54.5, `stage ${stage}: ${JSON.stringify(pc)}`);
    // with so many teams each plays only a few times, so somebody is always lucky: the best twelve play 200 more, and those count
    for (const [key] of [...team].sort((x, y) => y[1] - x[1]).slice(0, 12)) { const T = key.split(',').map(i => IDS[i]); let w = 0; for (let n = 0; n < 200; n++) w += playBattle({ seed: Math.floor(R() * 4e9), a: shuffle(R, T).map(s => mk(R, s, stage, level)), b: shuffle(R, IDS).slice(0, 3).map(s => mk(R, s, stage, level)) }).winner === 0; assert.ok(w / 200 < 0.78, `one team beats everybody: ${T.join(' ')} ${w / 200}`); }
     const mixed = [...team].filter(([k]) => synergiesOf(k.split(',').map(i => ({ species: IDS[i] }))).includes('circle')); assert.ok(mean(mixed.map(m => m[1])) > 0.5, 'one of each role is a good idea');
  }
});
test('levels count, but not too much; and the keepers are a stair, not a wall', () => {
  const rate = (f, N = 260) => { const R = rng(9); let w = 0; for (let n = 0; n < N; n++) w += playBattle({ seed: Math.floor(R() * 4e9), ...f(R) }).winner === 0; return w / N; };
  for (const l of [6, 14, 22]) { const by = [0, 1, 2, 4].map(d => rate(R => ({ a: some(R, 1, l + d), b: some(R, 1, l) }))); assert.ok(by[0] < by[1] + 0.05 && by[1] < by[2] && by[2] <= by[3], `${l}: ${by}`); assert.ok(by[2] > 0.6 && by[2] < 0.97, `two levels more at ${l}: ${by}`); }
  const pool = IDS.filter(i => !['lumi', 'inkra'].includes(i)), three = (R, stage, level) => shuffle(R, pool).slice(0, 3).map(s => mk(R, s, stage, level));
  assert.ok(rate(R => ({ a: three(R, 0, 3), b: teamOf(KEEPERS[0]) })) > 0.6, 'the very first battle is a kind one');
  for (const k of KEEPERS) {
    const l = Math.round(mean(k.team.map(c => c[2]))), st = l >= 10 ? 1 : 0;
    assert.ok(rate(R => ({ a: three(R, st, Math.min(MAX_LEVEL, l + 3)), b: teamOf(k) })) > 0.65, `${k.id}: three levels more must do`); assert.ok(rate(R => ({ a: three(R, st, l), b: teamOf(k, 3) })) > 0.65, `${k.id}: gentler after you lost`);
    if (k.n > 1) assert.ok(rate(R => ({ a: three(R, 0, Math.max(1, l - 5)), b: teamOf(k) })) < 0.35, `${k.id}: not for beginners`);
  }
});

// ------------------------------------------------------------------------------------------------ the actions
const codes = new Set(); // every refusal the tests have met
function player({ staff = 'me', db = memoryDb({ demo: true }), seed = 3, at = T0, roll = null } = {}) {
  const core = createCore(db), R = rng(seed); let n = 0;
  const P = { db, now: at, state: emptyState(), roll,
    async do(action, args = {}, wait = 4000) { P.now += wait; const a = await core.run({ staff, action, args: { rid: `${staff}-${seed}-${n++}`, ...args }, now: P.now, roll: () => (P.roll ?? R()) }); P.state = applyAnswer(P.state, a); return a; },
    async no(code, action, args, wait) { const was = JSON.stringify([db.S.players[staff], Object.values(db.S.creatures), Object.keys(db.S.duels)]); await assert.rejects(P.do(action, args, wait), e => { assert.equal(e.code, code, `${action} ${JSON.stringify(args)}: ${e.stack}`); return true; }); codes.add(code); assert.equal(JSON.stringify([db.S.players[staff], Object.values(db.S.creatures), Object.keys(db.S.duels)]), was, `${action} was refused and changed something`); },
    wild: (f = w => ['common', 'uncommon'].includes(BY_ID[w.species].rarity)) => wildsAt(P.now + 4000, HOMES).find(w => !P.state.gone.includes(w.id) && f(w)),
    set(f) { f(db.S.players[staff], Object.values(db.S.creatures).filter(c => c.staff === staff)); }, // look into the drawer, for a test
    async begin(friends = 3) { await P.do('hello'); await P.do('start', { species: 'bambas' }); while (P.state.creatures.length < friends) { P.set(p => { p.bag.crystals = 9; }); await P.do('befriend', { wild: P.wild().id, taps: [0, 0, 0] }); } return P; },
    async win(vs, how = 1) { P.set((p, l) => { for (const c of l) if (p.team.fight.includes(c.id)) c.level = how ? 30 : 1; }); const d = await P.do('duel', { vs }, 30000); return { d, e: await P.do('duelEnd', { duel: d.duel, acts: [] }, 30000) }; },
  };
  return P;
}
const area = a => FINDS.filter(f => f.area === a), crystal = FINDS.find(f => f.kind === 'crystal' && f.area !== 'camp'), chest = FINDS.find(f => f.kind === 'chest');

test('the first visit: one of three, two easy friends, and the state on the phone is the state on the server', async () => {
  const P = player(); const h = await P.do('hello'); assert.equal(h.started, false); assert.deepEqual(h.creatures, []);
  for (const [a, x] of [['befriend', { wild: P.wild().id }], ['gather', { ids: [crystal.id] }], ['rivals', {}]]) await P.no('not_started', a, x);
  for (const species of ['inkra', 'nobody', undefined, ['bambas']]) await P.no('bad', 'start', { species });
  const s = await P.do('start', { species: 'vonkel' }); assert.equal(s.creature.level, 3); assert.equal(s.creature.species, 'vonkel'); await P.no('started', 'start', { species: 'bambas' });
  P.roll = 0.999; for (let n = 0; n < 2; n++) { const a = await P.do('befriend', { wild: P.wild().id, taps: [null, null, null] }); assert.equal(a.ok, true); assert.equal(a.turns, 3); } // even with no tap at all
  assert.equal(P.state.creatures.length, 3); assert.equal(P.state.bag.crystals, 3); assert.equal(P.state.team.fight.length, 3); assert.equal(P.state.team.walk.length, 3);
  const again = await P.do('hello'); const { all, now, creatures, ...rest } = again; for (const k in rest) assert.deepEqual(P.state[k], rest[k], k); assert.deepEqual(P.state.creatures, creatures);
  assert.ok(!JSON.stringify(again).includes('petAt')); assert.equal(applyAnswer(P.state, { rev: 1, bag: null }), P.state); // an old answer that came late
});
test('befriending: one crystal, the same one only once, and trust only grows until it is certain', async () => {
  assert.equal(tapQuality(0), 1); assert.ok(tapQuality(-150) < 1 && tapQuality(150) > tapQuality(250) && tapQuality(1e9) > 0 && tapQuality(NaN) > 0);
  for (const rarity in RARITY) { assert.ok(chanceOf({ rarity }) < chanceOf({ rarity, taps: [0, 0, 0] })); assert.ok(chanceOf({ rarity, taps: [0, 0, 0] }) < 1 || rarity === 'common'); assert.equal(chanceOf({ rarity, trust: 1 }), 1); }
  const P = await player({ seed: 8 }).begin(); P.set(p => { p.bag.crystals = 40; p.trust = {}; }); P.roll = 0.99999;
  let hops = 0, trust = 0; const id = 'mosso';
  for (let n = 0; ; n++) { // the worst luck there is
    let w; for (let k = 0; !(w = P.wild(x => x.species === id)); k++) { assert.ok(k < 200); P.now += MIN; }
    const before = P.state.bag.crystals || 40, a = await P.do('befriend', { wild: w.id, taps: [null] }); assert.equal(a.bag.crystals, P.state.bag.crystals); if (n) assert.equal(before - a.bag.crystals, 1);
    await P.no('gone', 'befriend', { wild: w.id, taps: [] });
    if (a.ok) break; hops++; assert.ok(a.trust[id] > trust && a.turns < 3); trust = a.trust[id];
  }
  assert.ok(hops >= 1 && hops <= 3, `${hops} times`);
  const w = P.wild(); for (const taps of ['x', [1, 2, 3, 4], ['0'], [Infinity], [{}]]) await P.no('bad', 'befriend', { wild: w.id, taps }); for (const wild of ['home.0.1', 'constructor', '__proto__']) await P.no('gone', 'befriend', { wild }); for (const wild of [null, 7, '']) await P.no('bad', 'befriend', { wild });
  P.set(p => { p.bag.crystals = 0; }); await P.no('no_crystals', 'befriend', { wild: P.wild().id });
  P.set(p => { p.bag.crystals = 5; for (let i = 0; Object.values(P.db.S.creatures).length < MAX_CREATURES; i++) P.db.S.creatures['x' + i] = { ...Object.values(P.db.S.creatures)[0], id: 'x' + i }; }); await P.no('full', 'befriend', { wild: P.wild().id });
});
test('rare ones never ask for a fight first; a friendly sparring match is only another way to be known', async () => {
  const P = await player({ seed: 9 }).begin(); const find = f => { for (let k = 0; k < 900; k++) { const w = P.wild(f); if (w) return w; P.now += MIN; } assert.fail('not found'); };
  for (const id of ['lumi', 'inkra']) {
    P.set(p => { p.bag.crystals = 9; }); let w = find(x => x.species === id);
    P.now = Math.max(P.now, w.until - 20000); P.set((p, l) => { for (const c of l) c.level = 30; });
    const d = await P.do('spar', { wild: w.id }); assert.equal(d.b[0].species, id); assert.equal(d.b.length, 3); assert.equal(new Set(d.b.map(c => c.species)).size, 3); assert.equal(d.hold.id, w.id);
    const e = await P.do('duelEnd', { duel: d.duel, acts: [] }, 60000); assert.equal(e.won, true); assert.ok(e.trust[id] >= 0.5); assert.equal(e.spar[id], 1); assert.equal(e.species, id);
    P.roll = 0.5; const a = await P.do('befriend', { wild: w.id, taps: [0, 0, 0] }, 2 * MIN); assert.equal(a.ok, true, 'it waited, and its trust is high'); assert.equal(a.creature.species, id);
    P.set(p => { p.bag.crystals = 9; p.trust = {}; p.spar = {}; }); const o = find(x => x.species === id && x.id !== w.id), b = await P.do('befriend', { wild: o.id, taps: [0, 0, 0] }, 2 * MIN); assert.ok(b.ok !== undefined, 'without one match: asked, not refused'); P.roll = null;
    await P.no('gone', 'spar', { wild: w.id });
  }
  await P.no('bad', 'spar', {}); await P.no('gone', 'spar', { wild: 'meadow1.0.5' });
});
test('gathering: what is there once is there once, and the camp never leaves you with empty hands', async () => {
  const P = await player().begin(1), b = () => P.state.bag, was = b().crystals;
  let g = await P.do('gather', { ids: [crystal.id, crystal.id, 'nothing', 'constructor'] }); assert.equal(g.found.length, 1); assert.equal(b().crystals, was + 1); assert.equal(P.state.back[crystal.id], P.now + BACK.crystal);
  g = await P.do('gather', { ids: [crystal.id] }, BACK.crystal - 1000); assert.deepEqual(g.found, []); g = await P.do('gather', { ids: [crystal.id] }, 2000); assert.equal(g.found.length, 1); assert.equal(b().crystals, was + 2);
  if (chest) { g = await P.do('gather', { ids: [chest.id] }); assert.equal(g.found[0].kind, 'chest'); assert.equal(g.found[0].shards[BY_ID[P.state.creatures[0].species].family], 4); assert.deepEqual((await P.do('gather', { ids: [chest.id] }, 4.9 * 60 * MIN)).found, []); }
  const near = area('camp').find(f => f.kind !== 'chest'); if (near) { await P.do('gather', { ids: [near.id] }); assert.equal((await P.do('gather', { ids: [near.id] }, CAMP_BACK + 1000)).found.length, 1); }
  for (const ids of [undefined, [], 'x', [5], [''], Array(31).fill(crystal.id)]) await P.no('bad', 'gather', { ids });
  P.set(p => { p.bag.crystals = 0; p.helped = 0; }); let h = await P.do('hello'); assert.equal(h.gift.crystals, 4); assert.equal(h.bag.crystals, 4); P.set(p => { p.bag.crystals = 0; }); h = await P.do('hello'); assert.equal(h.gift, undefined, 'not at every knock on the door');
  P.set(p => { p.bag.crystals = 99; p.bag.shards.bloom = 199; p.got = {}; }); await P.do('gather', { ids: [crystal.id, ...FINDS.filter(f => f.kind === 'shard').map(f => f.id).slice(0, 3)] }); assert.equal(b().crystals, 99); assert.ok(Object.values(b().shards).every(n => n <= 199));
  const all = FINDS.map(f => f.id), Q = await player({ seed: 4 }).begin(1); let n = 0; for (let i = 0; i < 4; i++) n += (await Q.do('gather', { ids: all.slice(i * 15, i * 15 + 30) }, 100)).found.length; assert.ok(n <= 32, `${n} in half a second`); // nobody is everywhere at once
});
test('shards go to who still needs them, so nobody of your team is left behind', async () => {
  const P = await player({ seed: 12 }).begin(), [a, b] = P.state.creatures, fam = c => BY_ID[c.species].family, shard = FINDS.filter(f => f.kind === 'shard');
  P.set((p, l) => { p.team.walk = [a.id, b.id]; for (const f in p.bag.shards) p.bag.shards[f] = 0; p.got = {}; l[0].stage = 1; });
  const g = await P.do('gather', { ids: [shard[0].id] }); assert.equal(g.found[0].shards[fam(b)], 2);
  P.set((p, l) => { for (const c of l) c.stage = 1; }); assert.equal((await P.do('gather', { ids: [shard[1].id] })).found[0].shards[fam(a)], 2); // all grown: the one in front
});
test('team, dumplings, growing up, petting and letting go', async () => {
  const P = await player({ seed: 5 }).begin(4), ids = P.state.creatures.map(c => c.id), [a, b, c, d] = ids;
  await P.do('team', { fight: [c, b, d], walk: [] }); assert.deepEqual(P.state.team, { fight: [c, b, d], walk: [] }); await P.do('team', { walk: [d] }); assert.deepEqual(P.state.team, { fight: [c, b, d], walk: [d] });
  for (const x of [{ fight: [a, a, b] }, { fight: ids }, { fight: 'abc' }, { walk: ['c999'] }, { walk: [null] }]) await P.no('bad', 'team', x); await P.no('need_three', 'team', { fight: [a, b] });
  P.set(p => { p.bag.dumplings = 20; }); const f = await P.do('feed', { id: a, n: 3 }); assert.equal(f.bag.dumplings, 17); assert.equal(f.xp[0].n, 78); assert.deepEqual(f.creatures.map(q => q.id), [a]);
  for (const n of [0, -5, 1.5, 51, '2', null, NaN]) if (n !== null) await P.no('bad', 'feed', { id: a, n }); await P.no('no_dumplings', 'feed', { id: a, n: 18 }); await P.no('not_yours', 'feed', { id: 'c999' }); await P.no('not_yours', 'feed', {});
  const fam = BY_ID[P.state.creatures[0].species].family; P.set((p, l) => { p.bag.shards[fam] = 11; l[0].level = 9; }); await P.no('not_ready', 'grow', { id: a }); P.set((p, l) => { l[0].level = 10; }); await P.no('not_ready', 'grow', { id: a }); P.set(p => { p.bag.shards[fam] = 13; });
  const g = await P.do('grow', { id: a }); assert.equal(g.creature.stage, 1); assert.equal(g.bag.shards[fam], 1); assert.equal(g.book[g.creature.species] & 3, 3); P.set(p => { p.bag.shards[fam] = 50; }); await P.no('not_ready', 'grow', { id: a });
  P.set((p, l) => { l[0].level = MAX_LEVEL; }); await P.no('not_ready', 'feed', { id: a, n: 1 }); // nothing eaten for nothing
  let hearts = P.state.creatures.find(q => q.id === b).hearts; for (let n = 0; n < 9; n++) await P.do('pet', { id: b }, 1000); assert.equal(P.state.creatures.find(q => q.id === b).hearts, hearts + 1); // a heart now and then, not by tapping fast
  for (let n = 0; n < 9; n++) await P.do('pet', { id: b }, 4 * MIN); assert.equal(P.state.creatures.find(q => q.id === b).hearts, 5);
  await P.no('not_yours', 'release', { id: 'c999' }); const r = await P.do('release', { id: c }); assert.deepEqual(r.left, [c]); assert.equal(P.state.creatures.length, 3); assert.ok(!P.state.team.fight.includes(c)); assert.equal(P.state.team.fight.length, 3); await P.no('last_three', 'release', { id: d }); await P.no('not_yours', 'pet', { id: c });
});
test('keepers: one after the other, the first time counts most, and a battle is decided only once', async () => {
  const P = await player({ seed: 6 }).begin(2); await P.no('need_three', 'duel', { vs: 'meadow1' }); P.set(p => { p.bag.crystals = 5; }); await P.do('befriend', { wild: P.wild().id });
  for (const vs of ['nobody', 'constructor', undefined, 5]) await P.no('bad', 'duel', { vs }); await P.no('locked', 'duel', { vs: 'meadow2' });
  const d0 = await P.do('duel', { vs: 'meadow1' }, 30000); // what the phone sees is what the server decides
  const B = tapped({ seed: d0.seed, a: d0.a, b: d0.b }, 1), e0 = await P.do('duelEnd', { duel: d0.duel, acts: B.acts }, 40000); assert.equal(e0.won, B.winner === 0); assert.equal(e0.perfect, B.acts.length); assert.equal(e0.xp.length, 3); assert.ok(e0.xp.every(x => x.n > 0), 'also when you lose');
  const lost = (await P.win('grove1', 0)).e; assert.equal(lost.won, false); assert.equal(lost.got, undefined); assert.ok(lost.xp[0].n > 0); assert.equal(P.state.keepers.grove1, undefined);
  const ease = await P.do('duel', { vs: 'grove1' }, 30000); assert.ok(ease.b[0].level < teamOf(KEEPERS.find(k => k.id === 'grove1'))[0].level); // he takes it easier now
  const first = (await P.win('falls1')).e; assert.equal(first.first, true); assert.equal(first.got.thing, 'koi'); assert.ok(P.state.things.includes('koi'));
  const { d, e } = await P.win('falls1'); assert.equal(e.won, true); assert.equal(e.first, false); assert.equal(e.got, undefined, 'not twice on one day of the isles'); P.now += DAY; assert.ok((await P.win('falls1')).e.got.crystals === 1);
  const was = JSON.stringify(P.state.creatures), twice = await P.do('duelEnd', { duel: d.duel, acts: [] }); assert.equal(twice.again, true); assert.equal(twice.xp, undefined); assert.equal(JSON.stringify(P.state.creatures), was);
  const open = await P.do('duel', { vs: 'meadow1' }, 30000); for (const acts of ['x', [[1]], [[1, 5]], [[-1, 0]], [[9, 0], [3, 0]], [[1.5, 0]], Array(81).fill([1, 0]), [null]]) await P.no('bad', 'duelEnd', { duel: open.duel, acts });
  await P.no('bad', 'duelEnd', {}); await P.no('gone', 'duelEnd', { duel: 'd999', acts: [] }); await P.no('old', 'duelEnd', { duel: open.duel, acts: [] }, 61 * MIN);
});
test('colleagues: everybody at the same level, only with a yes, and who was played with hears how often', async () => {
  const db = memoryDb({ people: { a: 'An', b: 'Bo' } }), A = await player({ staff: 'a', db, seed: 31 }).begin(), B = await player({ staff: 'b', db, seed: 32, at: T0 + 9000 }).begin();
  assert.deepEqual((await A.do('rivals')).rivals, []); await A.no('gone', 'duel', { vs: 'r:b' }); await A.no('gone', 'duel', { vs: 'r:a' }); await B.no('bad', 'share', { on: 'yes' }); await B.do('share', { on: true }); assert.equal(B.state.share, true);
  const [r] = (await A.do('rivals')).rivals; assert.deepEqual([r.id, r.name, r.done], ['r:b', 'Bo', false]); assert.ok(!('id' in r.team[0]) && !('xp' in r.team[0]) && !('at' in r.team[0]));
  A.set((p, l) => { l[0].level = 30; }); const d = await A.do('duel', { vs: 'r:b' }, 30000); assert.ok([...d.a, ...d.b].every(c => c.level === EVEN && c.even)); assert.equal(d.name, 'Bo');
  await B.no('gone', 'duelEnd', { duel: d.duel, acts: [] }); const e = await A.do('duelEnd', { duel: d.duel, acts: [] }, 40000); assert.ok(e.got.dumplings >= 1); const d2 = await A.do('duel', { vs: 'r:b' }, 30000), e2 = await A.do('duelEnd', { duel: d2.duel, acts: [] }, 40000); assert.equal(e2.got, undefined); assert.ok(e2.xp[0].n < e.xp[0].n || e2.won !== e.won);
  assert.equal((await A.do('rivals')).rivals[0].done, true); B.now = A.now; const h = await B.do('hello'); assert.deepEqual(h.visits, { n: 2, got: { dumplings: 2 } }); assert.equal((await B.do('hello')).visits, undefined);
});
test('the sanctuary and the wonders', async () => {
  const P = await player({ seed: 7 }).begin(1), [s1, s2] = SPOTS; await P.no('not_yours', 'place', { spot: s1.id, item: 'swing' }); await P.no('bad', 'place', { spot: 'nowhere', item: null });
  await P.do('wonder', { id: 'giant' }); assert.deepEqual(P.state.things, ['pinwheels']); await P.do('place', { spot: s1.id, item: 'pinwheels' }); await P.do('place', { spot: s2.id, item: 'pinwheels' }); assert.deepEqual(P.state.spots, { [s2.id]: 'pinwheels' }); await P.do('place', { spot: s2.id, item: null }); assert.deepEqual(P.state.spots, {});
  const c = P.state.bag.crystals; assert.equal((await P.do('wonder', { id: 'giant' })).again, true); assert.equal(P.state.bag.crystals, c); const w = await P.do('wonder', { id: 'giant' }, DAY); assert.equal(w.first, false); assert.equal(P.state.bag.crystals, c + 1); await P.no('bad', 'wonder', { id: 'constructor' });
  for (const kind of ['sleeper', 'choir']) { const o = WONDERS.find(x => x.kind === kind), right = tuneOf(kind, o.id, P.now + 4000); for (const tune of [undefined, [], right.slice(1), right.map(v => (v + 1) % 5), 'x']) await P.no('tune', 'wonder', { id: o.id, tune }, 0); assert.ok((await P.do('wonder', { id: o.id, tune: tuneOf(kind, o.id, P.now + 4000) })).got.thing); }
  const star = WONDERS.find(x => x.kind === 'star'); while (starAt(P.now + 4000).on || starAt(P.now + 4000 - GRACE).on) P.now += MIN; await P.no('not_now', 'wonder', { id: star.id }); while (!starAt(P.now + 4000).on) P.now += MIN; assert.equal((await P.do('wonder', { id: star.id })).got.thing, 'moonlamp');
  assert.equal(new Set(P.state.things).size, P.state.things.length);
});
test('the same call again gives the same answer and nothing twice; too many calls are slowed down, not lost', async () => {
  const P = await player({ seed: 13 }).begin(), id = P.state.creatures[0].id, one = await P.do('feed', { id, n: 1, rid: 'same-one' }), two = await P.do('feed', { id, n: 1, rid: 'same-one' }); assert.deepEqual(two.xp, one.xp); assert.equal(two.bag.dumplings, one.bag.dumplings); assert.equal(two.rev, one.rev); assert.equal(two.all, true);
  for (const rid of ['abc', 'x'.repeat(41), 5, {}]) await P.no('bad', 'pet', { id, rid }); for (const a of ['nope', 'constructor', '__proto__', '', 5, undefined]) await P.no('bad', a, {}); for (const args of ['x', [1], 7]) await assert.rejects(createCore(P.db).run({ staff: 'me', action: 'hello', args, now: P.now }), e => e.code === 'bad');
  let slow = 0; P.now += 10 * MIN; for (let n = 0; n < 100; n++) await P.do('pet', { id }, 10).catch(e => { assert.equal(e.code, 'slow'); slow++; }); codes.add('slow'); assert.ok(slow > 30 && slow < 45, `${slow} of 100 in a second`); await P.do('pet', { id }, 2000);
  let duels = 0; P.now += 10 * MIN; for (let n = 0; n < 20; n++) await P.do('duel', { vs: 'meadow1' }, 700).then(() => duels++, e => assert.equal(e.code, 'slow')); assert.ok(duels >= 12 && duels <= 13, `${duels} battles in 14 seconds`);
  assert.ok(JSON.stringify(P.db.S.players.me).length < 20000);
});
test('two calls of one person at the same moment do not run through each other', async () => {
  const P = await player({ seed: 14 }).begin(), core = createCore(P.db), g = await Promise.all(Array.from({ length: 9 }, () => core.run({ staff: 'me', action: 'gather', args: { ids: [crystal.id] }, now: P.now + 1000 }))); assert.equal(g.reduce((n, a) => n + a.found.length, 0), 1);
});

// A made-up player who never stops: about the fastest anybody can go.
test('fifteen minutes a day: friends and somebody grown on the first day, all keepers within a week, and still something ahead', async () => {
  const first = []; for (const seed of [1, 2, 3, 4, 5, 6]) { // somebody grown on the first day is luck for one player: most of them must have it
    const P = player({ seed, at: T0 + seed * 3e8 }), R = rng(seed + 50), st = () => P.state, after = []; await P.do('hello'); await P.do('start', { species: STARTERS[seed % STARTERS.length] });
    for (let v = 0; v < 7; v++) {
      const end = P.now + 15 * MIN; await P.do('hello');
      while (P.now < end) {
        const ids = shuffle(R, FINDS.filter(f => !(st().back[f.id] > P.now))).slice(0, 4).map(f => f.id); if (ids.length) await P.do('gather', { ids }, 45000);
        const w = P.wild(); if (w && st().bag.crystals && st().creatures.length < 40) await P.do('befriend', { wild: w.id, taps: [R() * 250, R() * 250, R() * 250] }, 40000);
        const best = st().creatures.slice().sort((a, b) => b.level + b.stage * 3 - a.level - a.stage * 3).slice(0, 3).map(c => c.id); await P.do('team', { fight: best, walk: best }, 0);
        for (const c of st().creatures) if (canGrow(c, st().bag.shards)) await P.do('grow', { id: c.id });
        if (st().bag.dumplings > 1) { const id = best[Math.floor(R() * best.length)], c = st().creatures.find(x => x.id === id); if (c.level < MAX_LEVEL) await P.do('feed', { id: c.id, n: Math.min(4, st().bag.dumplings) }); }
        const k = KEEPERS.filter(q => !st().keepers[q.id] && (q.n === 1 || st().keepers[q.area + (q.n - 1)])).sort((a, b) => a.team[0][2] - b.team[0][2])[0] ?? KEEPERS[17];
        if (best.length === 3) { const d = await P.do('duel', { vs: k.id }, 30000), B = tapped(d, Math.floor(R() * 8)), e = await P.do('duelEnd', { duel: d.duel, acts: B.acts }, B.t * 100 + 4000); assert.equal(e.won, B.winner === 0); }
      }
      after.push({ friends: st().creatures.length, grown: st().creatures.filter(c => c.stage).length, top: Math.max(...st().creatures.map(c => c.level)), keepers: Object.keys(st().keepers).length }); P.now += 20 * 60 * MIN;
    }
    const say = JSON.stringify(after); first.push(after[0].grown); assert.ok(after[0].friends >= 4 && after[0].top <= 14, say); assert.ok(after[2].grown >= 3, say); assert.ok(after[2].keepers < 18 && after[6].keepers >= 16, say); assert.ok(after[4].top < MAX_LEVEL, say);
  }
  assert.ok(first.filter(n => n >= 1).length >= 4, `grown on the first day: ${first}`);
});
test('every refusal there is has been met by these tests', () => { assert.deepEqual(REFUSALS.filter(c => !codes.has(c)), []); });
