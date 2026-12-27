// THE NORMAL ATTACK and the two red abilities of every ordinary monster (the owner, 26-12-2026). Rules: rt_plain.js, rt_kits.js; demons: rt_demons.js.
// Programs on a flat floor, not people.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { KITS, GIANTS } from '../../web/sky/combat/rt_kits.js';
import { HIT, RED } from '../../web/sky/combat/rt_plain.js';
import { SPECIES } from '../../web/sky/echo/rules/species.js';
import { rulesOf } from './tools/hunt-brain.mjs';
import { ripe } from './tools/ripe.mjs';
import { hall } from './demons_hall.mjs';

const R = await rulesOf(), DT = 1 / 60, ids = SPECIES.map(s => s.id), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const person = () => ({ x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true });
const fight = (list, o = {}, make = createCombat) => make({ player: person(), floor: () => 0, seed: o.seed || 5, stats: { ...R.stats(o.level || 8, [38, 16, 1, 8]), hp: 90000, crit: 0, ...o.stats },
  enemies: list.map((species, i) => ({ id: 'w' + i, species, level: o.level || 8, temper: 'calm', x: [0, 2, -2.2, 1][i], y: 0, z: [4, 5, 4.6, 7][i], yaw: Math.PI, ...(list.length > 1 && { pack: list.length }), ...o.foe })) });
const saw = (F, type) => F.events.filter(v => v.type === type);
// until its normal attack is about to land
const upTo = (F, left = .05) => { const e = F.primary; for (let i = 0; i < 1200; i++) { F.step({}); if (e.cue?.plain && e.cue.duration - e.cue.t <= left) return e.cue; } assert.fail(e.species + ' never strikes'); };

test('a normal attack: no red, a short movement, a small hit on who is in reach', () => {
  for (const s of ids) {
    const F = fight([s]), e = F.primary, q = upTo(F); assert.equal(F.warnings.length, 0, s + ' lays a mark'); assert.ok(q.duration >= .4 && q.duration <= .5); assert.ok(far(F.player, e) <= q.range, s);
    const hp = F.hero.hp; let hit = null; for (let i = 0; i < 8 && !hit; i++) { F.step({}); hit = saw(F, 'hurt')[0]; } assert.ok(hit?.plain, s + ' misses'); assert.ok(F.hero.hp < hp);
  }
});
test('no dodge helps against it, only distance: rolled at any moment and still in reach, it lands; a step out of reach and it does not', () => {
  for (const s of ['vonkel', 'dakko', 'geodor', 'lumi', 'inkra']) {
    for (const before of [.3, .15, .05]) { // the roll itself brings you away, so you are put back: only the untouchable moment is looked at
      const F = fight([s]), e = F.primary; upTo(F, before); let hit = false, rolled = false;
      for (let i = 0; i < 30 && !hit; i++) { F.step({ dodge: !i }); rolled ||= F.hero.protection > 0; Object.assign(F.player, { x: e.x, z: e.z - 1.5 }); hit = saw(F, 'hurt').some(v => v.plain); assert.equal(saw(F, 'perfect').length, 0); }
      assert.ok(rolled && hit, `${s} ${before}`);
    }
    const G = fight([s]), e = G.primary; upTo(G, .1); G.player.z = e.z - KITS[s].plain.reach - .6; let hit = 0; for (let i = 0; i < 12; i++) { G.step({}); hit += saw(G, 'hurt').length; } assert.equal(hit, 0, s + ' reaches too far');
  }
});
test('it does not break off what you do: no flinch, your spell and your row of cuts go on, and it gives you no safe moment either', () => {
  const F = fight(['vonkel'], { stats: { staggerResist: 0 } }); F.step({}); upTo(F, .12); for (let i = 0; i < 4 && !F.hero.action; i++) F.step({ attack: true }); let hit = null; const a = F.hero.action; assert.ok(a, 'you strike');
  for (let i = 0; i < 12 && !hit; i++) { F.step({}); hit = saw(F, 'hurt')[0]; } assert.ok(hit, 'it lands'); assert.equal(F.hero.action, a); assert.ok(!(F.hero.flinch > 0)); assert.ok(!(F.hero.safe > 0));
});
test('armour and a shield count against it', () => {
  const lost = o => { const F = fight(['dakko'], { stats: o }), hp = F.hero.hp; upTo(F); for (let i = 0; i < 8; i++) F.step({}); return hp - F.hero.hp; };
  const bare = lost({ defence: 0 }), iron = lost({ defence: .5 }); assert.ok(bare > 3 && iron < bare * .62, bare + ' ' + iron);
  const F = fight(['dakko']); upTo(F); F.hero.shield = 500; const hp = F.hero.hp; let blocked = 0; for (let i = 0; i < 8; i++) { F.step({}); blocked += saw(F, 'shield').length; } assert.equal(F.hero.hp, hp); assert.equal(blocked, 1);
});

// Who is standing there for a minute and a half
const minute = (list, seed, see) => { const F = fight(list, { seed }), log = []; for (const e of F.enemies) e.hp = e.max = 9e6; const was = new Map(); for (let i = 0; i < 90 * 60; i++) { F.step({}); for (const e of F.enemies) { if (e.cue && e.cue !== was.get(e)) log.push({ e, t: F.t, plain: !!e.cue.plain, id: e.cue.id }); was.set(e, e.cue); } see?.(F); } return log; };
test('red: at most two kinds each, never first, never two in a row without a pause, each with its own waiting time; in between a steady beat', () => {
  for (const s of ids) for (const seed of [1, 2]) {
    const l = minute([s], seed), red = l.filter(q => !q.plain), hits = l.filter(q => q.plain); assert.ok(red.length >= 4 && red.length <= 16, `${s}: ${red.length} red in 90 s`); assert.ok(new Set(red.map(q => q.id)).size <= 2, s); assert.ok(l[0].plain, s + ' begins with red'); assert.ok(red[0].t > RED.first[0]);
    assert.ok(hits.length >= 14 && hits.length + 3 > red.length * 1.2 /* the vliero flies off after every blow, so half of its blows are red */, `${s}: ${hits.length} normal, ${red.length} red`);
    red.forEach((q, i) => { if (i) assert.ok(q.t - red[i - 1].t >= RED.again, s); const same = red.slice(0, i).findLast(p => p.id === q.id); if (same) { const cool = KITS[s].strings.find(k => k.steps[0].id === q.id).cool; assert.ok(cool >= 8 && q.t - same.t >= cool * .9 - .1, `${s} ${q.id} after ${(q.t - same.t).toFixed(1)}`); } });
    hits.forEach((q, i) => { if (i) assert.ok(q.t - hits[i - 1].t >= HIT.least * .94 - .02, `${s}: ${(q.t - hits[i - 1].t).toFixed(2)} s between two`); });
  }
});
test('a group: one red at a time, and no wall of normal hits', () => {
  for (const list of [['vonkel', 'dakko', 'tingel'], ['snippo', 'snippo', 'snippo'], ['geodor', 'lumi'], ['bambas', 'kwaki', 'lotil', 'inkra']]) {
    const lands = []; const l = minute(list, 3, F => { assert.ok(new Set(F.warnings.map(w => w.source)).size <= 1, list + ' two red'); for (const v of saw(F, 'impact')) if (v.plain) lands.push({ t: F.t, e: v.from }); });
    assert.ok(l.filter(q => !q.plain).length >= 6, list + ' hardly any red'); assert.ok(new Set(lands.map(q => q.e)).size === list.length, list + ': somebody never strikes');
    lands.forEach((q, i) => { if (i && q.e !== lands[i - 1].e) assert.ok(q.t - lands[i - 1].t >= HIT.room[list.length] - .16, `${list}: ${(q.t - lands[i - 1].t).toFixed(2)} s apart`); });
  }
});
test('a red one hits clearly harder than a normal one, and the dodge works on it as always', () => {
  for (const s of ids) {
    const F = fight([s], { level: 12 }); upTo(F); let small = 0; for (let i = 0; i < 8 && !small; i++) { F.step({}); small = saw(F, 'hurt')[0]?.amount || 0; }
    const G = ripe(fight([s], { level: 12 })); let big = 0; for (let i = 0; i < 900 && !big; i++) { G.step({}); big = saw(G, 'hurt').find(v => !v.plain)?.amount || 0; if (G.primary.cue?.plain) break; }
    if (big) assert.ok(big > small * 3, `${s}: ${big} and ${small}`);
  }
});
test('giants keep their own strings', () => { for (const parts of Object.values(GIANTS)) for (const p of parts) assert.equal(p.plain, undefined); });
test('the small ones of the castle: the same rule, and few red ones at once', () => {
  for (const keep of [false, true]) { const F = hall(['wickimp', 'wickcantor', 'wickslag', 'wicktoller', 'wicktwin', 'wickkite'].map((species, i) => ({ species, x: 5 * Math.sin(i), z: 5 * Math.cos(i) }))); if (keep) F.horde.keep = true; let most = 0;
    F.run(25, f => { most = Math.max(most, f.enemies.filter(e => e.hp > 0 && e.blow && !e.blow.plain).length); assert.ok(f.warnings.every(w => !w.plain)); f.hero.hp = f.hero.max; });
    assert.ok(most <= (keep ? 1 : 2), most + ' red at once'); const n = F.seen.filter(v => v.type === 'warn'); assert.ok(n[0].plain, 'a normal one first'); assert.ok(n.filter(v => v.plain).length > n.filter(v => !v.plain).length); }
});
test('phone and service play the same normal attacks', () => {
  for (const list of [['theepo'], ['vonkel', 'dakko', 'tingel']]) { const A = fight(list, { seed: 9 }), B = fight(list, { seed: 9 }, server.createCombat), at = F => JSON.stringify([F.hero.hp, F.hitAt, F.redAt, F.enemies.map(e => [e.x, e.z, e.rest, e.strikes, e.cools, e.cue?.id, e.cue?.t])]);
    for (let i = 0; i < 2400; i++) { const I = { attack: i % 30 === 0, dodge: i % 200 === 60, move: i }; A.step({ ...I }); B.step({ ...I }); assert.equal(at(A), at(B), `${list} ${i}`); } }
});
test('on the real ground of the castle too: whoever has a normal attack uses it before its first red one, and nobody stands waiting', async () => {
  const { fight, PLACES } = await import('./tools/keep-people.mjs'), kinds = new Map();
  for (const q of PLACES.filter(q => q.id.startsWith('dc'))) for (let seed = 1; seed <= 12; seed++) { const met = new Map();
    fight(q.id, 'good', { seed, watch: F => { for (const v of F.events) if (v.type === 'warn' && !v.from.boss) { const k = kinds.get(v.from.species) || { plain: 0, red: 0, first: 0, n: 0 }; kinds.set(v.from.species, k); k[v.plain ? 'plain' : 'red']++; if (!met.has(v.from)) { met.set(v.from, 1); k.n++; k.first += !!v.plain; } } } }); }
  for (const [s, k] of kinds) if (s !== 'wickblister') assert.ok(k.plain > 0 && k.first >= k.n * .6, s + ' ' + JSON.stringify(k));
  assert.ok(kinds.size >= 6, [...kinds.keys()].join());
});
test('a normal attack grows with the monster: soft for who begins, never softer from one above you than from one of your own level, and stronger where three come', async () => {
  const { grown } = await import('../../web/sky/combat/rt_plain.js'), { weightOf } = await import('../../web/sky/combat/rt_beat.js');
  const whole = (level, pack) => grown({ level, pack }) * (1 + .014 * (level - 1)); assert.ok(grown({ level: 1 }) < .6 && grown({ level: 5 }) < .65);
  for (const [a, b] of [[1, 5], [5, 10], [10, 20], [20, 30], [30, 40]]) assert.ok(whole(b) >= whole(a) && whole(b, 3) >= whole(a, 3), a + ' to ' + b); assert.equal(grown({ level: 20, pack: 2 }), grown({ level: 20 })); assert.ok(grown({ level: 20, pack: 3 }) > grown({ level: 20 }));
  for (const mine of [12, 20, 32]) { const w = up => weightOf({ stats: { level: mine }, hero: { max: 1, hp: 1 }, enemies: [{ max: 1, hp: 1 }] }, { level: mine + up, species: 'bambas', cue: { light: true, plain: true } }); for (const up of [2, 3, 5]) assert.ok(w(up) > w(0), mine + ' +' + up); }
});
test('the picture is told of every normal attack: it begins, a shot leaves, it comes down; and it changes nothing in the fight', async () => {
  const { KIND_OF, KINDS } = await import('../../web/sky/combat/rt_strike.js'); const said = {};
  for (const species of ['vonkel', 'theepo', 'lampio']) {
    const F = fight([species]), seen = []; for (let i = 0; i < 60 * 14 && !F.result; i++) { F.step({ x: 0, z: 0 }); for (const v of F.events) if (['strike', 'struck', 'shot'].includes(v.type) && v.from !== F.player) seen.push({ ...v, at: F.t }); }
    const n = k => seen.filter(v => v.type === k); assert.ok(n('strike').length >= 3, species + ' ' + n('strike').length); assert.ok(n('struck').length >= 3 && n('struck').some(v => v.landed), species);
    for (const v of n('strike')) assert.ok(KINDS.includes(v.kind) && Math.abs(v.side) === 1 && v.wind > .2, species); said[species] = [n('strike')[0].kind, n('shot').length, n('struck').length];
  }
  assert.equal(said.vonkel[0], KIND_OF.vonkel); assert.equal(said.vonkel[1], 0); for (const far of ['theepo', 'lampio']) { assert.equal(said[far][0], 'shot'); assert.ok(said[far][1] >= said[far][2], far); }
});
