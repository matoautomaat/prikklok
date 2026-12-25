// The eighteen spells: price, ranks, walls, edges, one blow per body, breaking off, and never an animal that cannot act.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat, SKILLS } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, BREATH, BECOMES, LAST, RANKS, opensAt, ownsSpell, playSet, priceOf, rankOf, usesOf } from '../../web/sky/combat/rt_spells.js';
import { hold, hurt } from '../../web/sky/combat/rt_hits.js';
import { changeHero, heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';
import { createTape, decodeTape } from '../../web/sky/combat/profile_codec.js';

const encodeTape = l => { const t = createTape(); l.forEach(t.push); return t.encode(); };
const freshHero = () => heroOf({});
const EIGHTEEN = [1, 38, 39, 37, 8, 15, 21, 16, 40, 41, 25, 42, 23, 43, 29, 44, 45, 46];
const BLOWS = [1, 38, 39, 37, 8, 21, 43, 29]; // these touch somebody by themselves
const STAGES = ['wind', 'start', 'pulse', 'peak', 'land', 'break', 'end'];
const count = l => l.length, of = (l, type, id) => l.filter(e => e.type === type && (id === undefined || e.skill === id));

function world(skills, { rank = 1, at = [[0, 2.4]], calm = true, life = 5000, make = createCombat, stats, foe, ...q } = {}) {
  const ids = [skills].flat();
  const F = make({
    player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor: () => 0,
    enemies: at.map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI, ...foe })), ...q,
    stats: { hp: 1000, crit: 0, skills: ids, ranks: Object.fromEntries(ids.map(id => [id, rank])), ...stats },
  });
  for (const e of F.enemies) { if (life) e.hp = e.max = life; if (calm) e.rest = 999; }
  F.hero.breath = 100;
  return F;
}
function run(F, n, input = {}) {
  const all = [];
  for (let i = 0; i < n; i++) { F.step(typeof input === 'function' ? input(i) : input); all.push(...F.events.map(e => ({ ...e, tick: i }))); }
  return all;
}
const press = (id, held = 400) => i => ({ skill: i ? 0 : id, held: i < held ? id : 0 });
const lost = F => F.enemies.map(e => e.max - e.hp);

test('the list is whole: eighteen with four ranks, two languages and a price, and every old number has a follower', () => {
  assert.equal(EIGHTEEN.length, 18);
  for (const id of EIGHTEEN) {
    const s = SKILLS[id], d = SPELLS[id];
    assert.ok(d && s.name && s.zh && s.text && s.info && s.ranks.length === 4 && s.ranks.flat().every(Boolean), 'words of ' + id);
    assert.ok(priceOf(id, 0) > 0 && priceOf(id, 0) <= 100 && priceOf(id, .4) < priceOf(id, 0));
  }
  for (let id = 1; id <= 37; id++) assert.ok(SPELLS[id] || BECOMES[id]?.every(n => SPELLS[n]), 'old ' + id);
  for (let id = 0; id <= LAST; id++) if (id < 47 || SPELLS[id]) {
    const [first] = decodeTape(encodeTape([{ skill: id, held: id }, {}]));
    assert.equal(first.skill, id); assert.equal(first.held, id);
  }
  assert.throws(() => encodeTape([{ held: LAST + 1 }]));
});

for (const id of Object.keys(SPELLS).map(Number)) test(`${id} ${SKILLS[id].name}: is seen from the first tick, pays once, ends, and leaves you free`, () => {
  const F = world(id, { at: [[0, 2.4], [1.4, 3]], stats: { shield: SPELLS[id].gear === 'shield' } });
  F.hero.hp = 500;
  const all = run(F, 900, i => ({ ...press(id, 160)(i), attack: i === 60 || i === 100 || i === 140 }));
  const told = of(all, 'spell', id);
  assert.equal(told[0].stage, 'wind'); assert.equal(told[0].tick, 0);
  assert.ok(told.every(e => STAGES.includes(e.stage) && e.rank === 1 && Array.isArray(e.targets) && e.at));
  assert.equal(count(of(all, 'cast', id)), 1, 'counts once');
  assert.ok(told.some(e => ['end', 'break'].includes(e.stage)) || id === 23);
  assert.ok(!F.hero.action && !F.hero.hidden);
  assert.ok(F.enemies.every(e => !e.fly && !e.down && (e.rate ?? 1) === 1 && !(e.lift > 0)), 'nothing stays behind');
  if (id === 23) { run(F, 2, press(id)); assert.equal(F.hero.ward, false); }
});

test('too little Adem: nothing happens, you hear it, and a press just too early still counts', () => {
  const F = world(37); F.hero.breath = 10;
  const all = run(F, 60, press(37));
  assert.equal(count(of(all, 'short', 37)), 1); assert.equal(count(of(all, 'spell')), 0);
  const G = world(39); G.hero.breath = priceOf(39, 0) - .3;
  assert.equal(count(of(run(G, 20, press(39)), 'cast', 39)), 1);
  assert.ok(G.hero.breath >= 0);
});

test('Adem comes from standing your ground: with time, with every cut that lands, and most for a perfect dodge', () => {
  const F = world(39); F.hero.breath = 0;
  run(F, 60); assert.ok(Math.abs(F.hero.breath - BREATH.second) < .01);
  const before = F.hero.breath; run(F, 20, i => ({ attack: !i }));
  assert.ok(F.hero.breath >= before + BREATH.cut);
  const G = world(39, { at: [[0, 9]] }); G.hero.breath = 0;
  run(G, 20, i => ({ attack: !i })); assert.ok(G.hero.breath < 2, 'a cut in the air gives nothing');
});

test('a wall between you: no spell reaches through it', () => {
  const side = p => p.z > 1.2, visible = (a, b) => side(a) === side(b);
  for (const id of [...EIGHTEEN.filter(id => id !== 46), 46]) for (const rank of [1, 4]) {
    const F = world(id, { rank, visible, at: [[0, 2.4], [.8, 2.2]] });
    run(F, 400, i => ({ ...press(id, 200)(i), attack: i === 60 }));
    assert.deepEqual(lost(F), [0, 0], id + ' at rank ' + rank);
    assert.ok(!side(F.player), id + ' carried you through a wall');
    assert.ok(F.enemies.every(e => !e.side && side(e)));
  }
});

test('an edge: nobody is thrown off and you never leap over it', () => {
  const floor = (x, z) => Math.hypot(x, z) < 3.4 ? 0 : NaN;
  for (const id of [...EIGHTEEN, 33, 9]) {
    const F = world(id, { rank: 4, floor, at: [[0, 2.8], [2.2, 1.2], [-1.5, -2]] });
    for (let i = 0; i < 400; i++) {
      F.step({ ...press(id, 200)(i), attack: i === 60 });
      for (const b of [F.player, ...F.enemies]) assert.ok(Number.isFinite(floor(b.x, b.z)), `${id}: ${b.id || 'you'} stands in the air at ${i}`);
    }
  }
});

test('one cast is one blow for each body, and never more bodies than the rank allows', () => {
  const at = Array.from({ length: 10 }, (_, i) => [Math.sin(i * .628) * 1.1, 1.6 + Math.cos(i * .628) * 1.1]);
  for (const id of [38, 39, 37, 8, 21, 29]) for (const rank of [1, 2, 3, 4]) {
    const F = world(id, { rank, at }), all = run(F, 260, press(id, 66)).filter(e => e.type === 'hit' && e.skill === id && e.tier !== 'tick');
    const each = {}; for (const e of all) each[e.to.id] = (each[e.to.id] || 0) + 1;
    const n = Object.keys(each).length, most = [SPELLS[id].targets].flat(), cap = most[rank - 1] ?? most[0];
    assert.ok(Object.values(each).every(k => k === 1), id + ' struck a body twice');
    assert.ok(n >= 1 && n <= cap, `${id} rank ${rank}: ${n} of ${cap}`);
  }
});

test('every rank adds something: never weaker, and the fourth clearly stronger', () => {
  const at = [[0, 2.2], [1, 2.6], [-1, 2.6], [.5, 3.4], [-.5, 3.4]];
  for (const id of BLOWS.filter(id => id !== 29)) {
    const sums = [1, 2, 3, 4].map(rank => { const F = world(id, { rank, at }); run(F, 420, press(id, 200)); return lost(F).reduce((a, b) => a + b); });
    for (let r = 1; r < 4; r++) assert.ok(sums[r] >= sums[r - 1], `${id}: ${sums}`);
    assert.ok(sums[3] >= sums[0] * 1.25, `${id}: ${sums}`);
  }
  const far = [1, 2, 3, 4].map(rank => { const F = world(29, { rank }); let z = 0; run(F, 60, i => { z = Math.max(z, F.enemies[0].z); return press(29)(i); }); return z; });
  assert.ok(far[0] < far[1] && far[1] < far[2] && far[2] < far[3], 'Krachtveld throws further: ' + far);
  assert.deepEqual([0, 3, 4, 9, 10, 19, 20, 500].map(rankOf), [1, 1, 2, 2, 3, 3, 4, 4]);
  assert.deepEqual(RANKS, [0, 4, 10, 20]);
});

test('a dodge breaks off every wind-up: it costs nothing and nothing comes of it later', () => {
  for (const id of EIGHTEEN) {
    const F = world(id), wind = SPELLS[id].wind; F.hero.hp = 500;
    if (!wind) continue;
    const all = run(F, 200, i => ({ skill: i ? 0 : id, held: i < 2 ? id : 0, dodge: i === (wind > 2 ? 2 : 1), move: 0 }));
    if (id !== 15 || wind > 2) {
      assert.equal(count(of(all, 'cast', id)), 0, 'cast ' + id);
      assert.equal(of(all, 'spell', id).at(-1).stage, 'break'); assert.equal(of(all, 'spell', id).at(-1).free, true);
      assert.equal(F.hero.breath, 100); assert.deepEqual(lost(F), [0]);
    }
  }
});

test('letting go ends a held spell at once; a tap on Vuurbloem costs nothing', () => {
  for (const id of [1, 43]) {
    const F = world(id, { rank: 2 }), all = run(F, 200, press(id, 40)), told = of(all, 'spell', id);
    assert.ok(told.at(-1).tick <= 41); assert.ok(['end', 'break'].includes(told.at(-1).stage));
    assert.ok(F.hero.breath > 60);
  }
  const small = world(38), full = world(38);
  run(small, 120, press(38, 26)); run(full, 180, press(38, 70));
  assert.ok(lost(small)[0] > 0 && lost(small)[0] < lost(full)[0] * .75);
});

test('a hard blow breaks what needs your calm, a light one does not', () => {
  for (const id of [1, 43, 37, 46, 38, 8]) for (const [damage, breaks] of [[10, false], [300, true]]) {
    const F = world(id); run(F, 5, press(id));
    const e = F.enemies[0];
    hurt(F, { source: e, kind: 'disc', x: 0, y: 0, z: 0, yaw: 0, range: 3, damage, element: 'physical' });
    assert.equal(!F.hero.action, breaks, `${id} after ${damage}`);
  }
});

test('thrown down once, then it stands firm: no second fall for a while, and what chose its line keeps it', () => {
  for (const id of [21, 29, 37, 8, 38]) {
    const F = world(id, { rank: 4 }), e = F.enemies[0];
    run(F, 110, press(id, 68)); assert.ok(e.firm > 0, id + ' did not take');
    const stun = []; F.hero.breath = 100; Object.assign(e, { x: F.player.x, z: F.player.z + 2.2, stun: 0, down: 0 });
    F.target = e;
    run(F, 110, i => { stun.push(e.down || 0); return { ...press(id, 68)(i), aim: 0 }; });
    assert.ok(stun.slice(3).every(v => !v), id + ' fell twice');
  }
  const F = world(29, { foe: { boss: 'nian' }, at: [[0, 2.6]] });
  run(F, 9, press(29)); assert.ok(!F.enemies[0].fly && !F.enemies[0].down && !F.enemies[0].stun, 'a giant stays where it is');
});

test('no pair of spells keeps the animals from acting for six seconds, not even with Adem without end', () => {
  const roles = [21, 29, 37, 8, 44, 46, 38, 1];
  let top = [0];
  for (const species of ['dakko', 'inkra', 'porsela']) for (const at of [[[0, 2.4]], [[0, 2.4], [1.5, 3]]]) for (const a of roles) for (const b of roles) if (b >= a) {
    const F = world(a === b ? [a] : [a, b], { rank: 4, calm: false, at, life: 60000, stats: { hp: 1e6 }, foe: { species } });
    for (let i = 0, since = 0; i < 60 * 30; i++) {
      F.hero.breath = 100;
      const id = i % 2 ? a : b, busy = F.hero.action?.skill;
      if (!busy) Object.assign(F.player, { x: 0, z: 0 }); // you stay: it is the spell that counts, not your running
      F.step({ skill: busy ? 0 : id, held: busy || id });
      assert.equal(F.result, null);
      if (F.enemies.some(e => e.cue || e.side === 'friend')) since = i; // an attack, or it fights along
      if (i - since > top[0]) top = [i - since, species, at.length, a, b];
    }
  }
  assert.ok(top[0] < 360, `${top.slice(1)}: ${(top[0] / 60).toFixed(1)} s without an attack`);
});

test('Schimslag brings you behind it, looking at its back; without anyone you step where you walk', () => {
  const F = world(15); run(F, 12, press(15));
  assert.ok(F.player.z > F.enemies[0].z && Math.abs(Math.abs(F.player.yaw) - Math.PI) < .2);
  const G = world(15, { at: [[0, 14]] }); run(G, 12, i => ({ ...press(15)(i), move: Math.PI / 2 }));
  assert.ok(G.player.x > 1.5 && Math.abs(G.player.z) < .1);
});

test('Windstoot: the middle of the road is thrown down, the side is only pushed aside; a wall stops you', () => {
  const F = world(21, { rank: 3, at: [[0, 2.4], [.65, 3]] }), all = run(F, 30, press(21));
  const a = of(all, 'hit', 21).find(e => e.to.id === 'e0'), b = of(all, 'hit', 21).find(e => e.to.id === 'e1');
  assert.ok(a.amount > b.amount * 1.5 && F.enemies[0].firm > 0 && !F.enemies[1].firm && F.enemies[1].x > .65);
  const G = world(21, { at: [[0, 9]], visible: (p, q) => q.z < 2 }), told = run(G, 30, press(21));
  assert.ok(G.player.z < 2 && of(told, 'spell', 21).some(e => e.stage === 'land' && e.bump));
});

test('Krachtveld against a wall hurts more, and blows away what flies at you', () => {
  const free = world(29, { rank: 4 }), wall = world(29, { rank: 4, visible: (p, q) => q.z < 3.4 });
  run(free, 80, press(29)); run(wall, 80, press(29));
  assert.ok(lost(wall)[0] > lost(free)[0] && wall.enemies[0].z < 3.4);
  const F = world(29); run(F, 8, press(29));
  hurt(F, { source: F.enemies[0], kind: 'disc', x: 0, y: 0, z: 0, yaw: 0, range: 3, damage: 90, element: 'fire', projectile: true });
  assert.equal(F.hero.hp, 1000);
});

test('Dubbelgangers and Zwaluwpijlen wait for your next cuts, together if you like, and go when their time is up', () => {
  const F = world([16, 42], { rank: 1 });
  run(F, 20, press(16)); run(F, 20, press(42));
  assert.ok(F.hero.prime[16] && F.hero.prime[42]);
  const all = run(F, 90, i => ({ attack: !i }));
  assert.equal(count(of(all, 'hit', 16)), [SPELLS[16].copies].flat()[0]);
  assert.ok(count(of(all, 'hit', 42)) >= 1 && !F.hero.prime[16]);
  run(F, 1200); assert.deepEqual(F.hero.prime, {});
});

test('Tijgermoed: harder, and you pay for it; every blow makes it last longer, up to an end', () => {
  const plain = world(40), rage = world(40);
  run(rage, 14, press(40)); run(plain, 14);
  for (const F of [plain, rage]) run(F, 20, i => ({ attack: !i }));
  assert.ok(lost(rage)[0] > lost(plain)[0]);
  const s = F => ({ source: F.enemies[0], kind: 'disc', x: 0, y: 0, z: 0, yaw: 0, range: 3, damage: 100, element: 'physical' });
  const until = rage.hero.rage.until;
  for (const F of [plain, rage]) hurt(F, s(F));
  assert.ok(rage.hero.hp < plain.hero.hp && rage.hero.rage.until > until);
  for (let i = 0; i < 9; i++) { rage.hero.safe = 0; hurt(rage, s(rage)); }
  assert.ok(rage.hero.rage.until <= until + 2.001);
});

test('Hemels schild: the blow costs Adem and not life, until there is none left', () => {
  const F = world(23), s = d => ({ source: F.enemies[0], kind: 'disc', x: 0, y: 0, z: 0, yaw: 0, range: 3, damage: d, element: 'physical' });
  run(F, 20, press(23)); const breath = F.hero.breath;
  hurt(F, s(100)); assert.equal(F.hero.hp, 1000); assert.ok(F.hero.breath < breath);
  run(F, 60); assert.ok(F.hero.breath < breath, 'no Adem by itself while it is on');
  F.hero.safe = 0; hurt(F, s(900));
  assert.ok(F.hero.hp > 100 && F.hero.hp < 1000 && !F.hero.ward && F.hero.breath < .1);
});

test('blades and the fox catch a light blow now and then, never a heavy one', () => {
  for (const id of [41, 45]) {
    const F = world(id), e = F.enemies[0], s = d => ({ source: e, kind: 'disc', x: 0, y: 0, z: 0, yaw: 0, range: 20, damage: d, element: 'physical' });
    run(F, 60, press(id)); assert.ok(F.aids.length); e.cue = { light: true, t: 0, duration: 1, lock: .5 };
    const lives = () => F.aids.reduce((n, q) => n + q.lives, 0), n = lives();
    hurt(F, s(20)); assert.equal(F.hero.hp, 1000); assert.equal(lives(), n - 1);
    F.hero.safe = 0; hurt(F, s(20)); assert.equal(F.hero.hp, 980, 'the next one is yours');
    F.hero.shielded = 0; F.hero.safe = 0; e.cue.light = false; hurt(F, s(20)); assert.equal(F.hero.hp, 960);
    e.cue = null; F.enemies[0].rest = 999; run(F, 1500); assert.equal(F.aids.length, 0);
  }
});

test('Heilbron heals you and who walks with you; Maanader gives you a part of what it takes', () => {
  const F = world(25, { rank: 1, companions: [{ id: 'c', species: 'vonkel', level: 1, x: 1, y: 0, z: 0, hp: 40, max: 100 }] });
  F.hero.hp = 300; run(F, 20, press(25));
  assert.ok(F.hero.hp > 300 && F.hero.hp < 1000);
  const G = world(43); G.hero.hp = 300; run(G, 90, press(43));
  assert.ok(G.hero.hp > 300 && G.hero.hp - 300 < 200);
});

test('Stiltevijver: they are slow, you are not, and their clock comes back', () => {
  const F = world(44, { rank: 1 }), boss = world(44, { rank: 4, foe: { boss: 'nian' } });
  run(F, 20, press(44)); run(boss, 20, press(44));
  assert.ok(F.enemies[0].rate < 1 && F.hero.speed >= 1); assert.ok(boss.enemies[0].rate >= .7);
  run(F, 900); assert.equal(F.enemies[0].rate, 1); assert.equal(F.hero.still, null);
});

test('Hartlied: it fights along, comes back, not again at once; the last one only becomes calm; a leader refuses', () => {
  const F = world(46, { at: [[0, 2.4], [2, 3]] }), e = F.enemies[0];
  run(F, 200, press(46, 200)); assert.equal(e.side, 'friend');
  run(F, 200); assert.ok(lost(F)[1] > 0 && lost(F)[0] === 0);
  run(F, 400); assert.equal(e.side, null); assert.equal(e.peaceful, false); assert.ok(e.again > F.t);
  const G = world(46); run(G, 200, press(46, 200)); assert.ok(!G.enemies[0].side && G.enemies[0].firm > 0);
  const H = world(46, { at: [[0, 2.4], [2, 3]] }); H.enemies[0].leads = true;
  assert.ok(of(run(H, 60, press(46)), 'spell', 46).some(q => q.no)); assert.ok(!H.enemies[0].side);
  // If the others fall while it helps you, it goes back: a fight always ends.
  const K = world(46, { at: [[0, 2.4], [2, 3]] }); run(K, 200, press(46, 200)); K.enemies[1].hp = 0; run(K, 2);
  assert.equal(K.enemies[0].side, null);
});

test('hold() says whether it took, and never holds a boss', () => {
  const e = { stun: 0, firm: 0 }; assert.equal(hold(e, 1), true); assert.equal(hold(e, 1), false);
  assert.equal(hold({ boss: 'nian', stun: 0, firm: 0 }, 1), false);
});

const WAS = [0, 1, 2, 5, 9, 14, 1, 1, 8, 4, 13, 2, 4, 8, 12, 3, 7, 11, 15, 1, 6, 3, 10, 1, 5, 7, 9]; // when the old spells opened
test('old saves: every old number, alone and in every set of four, plays as four different spells you own', () => {
  for (const level of [1, 2, 5, 8, 12, 20, 40, 60]) for (const sovereign of [false, true]) {
    const had = id => id > 26 ? sovereign : level >= WAS[id];
    for (let a = 1; a <= 37; a++) for (let b = 1; b <= 37; b++) if (a !== b && had(a) && had(b)) {
      const c = [1, 7, 6, 19, 23].filter(id => id !== a && id !== b);
      const set = playSet([a, b, c[0], c[1]], level, sovereign);
      assert.equal(new Set(set).size, 4); assert.ok(set.every(id => SPELLS[id] && ownsSpell({ level, sovereign }, id)), `${a} ${b} at ${level}: ${set}`);
    }
  }
  const h = { ...freshHero(), level: 9, skills: [2, 7, 6, 19], uses: { 2: 11, 7: 4 } }, before = JSON.stringify(h), s = statsOf(h);
  assert.equal(JSON.stringify(h), before, 'the save itself is never rewritten');
  assert.ok(s.skills.every(id => s.ranks[id] >= 1 && s.ranks[id] <= 4));
  assert.ok(BECOMES[2].some(id => usesOf(h, id) >= 11), 'what you practised stays with you');
});

test('a new traveller has four that open at once, and every place accepts what you own', () => {
  const h = freshHero(); assert.ok(h.sets.every(s => new Set(s).size === 4 && s.every(id => opensAt(id) <= 1)));
  assert.deepEqual(statsOf(h).skills, h.skills);
  assert.equal(typeof changeHero, 'function');
});

test('the same presses give the same fight in the browser and on the server', () => {
  for (const [a, b] of [[1, 38], [39, 37], [8, 15], [21, 16], [40, 41], [25, 42], [23, 43], [29, 44], [45, 46]]) {
    const end = [createCombat, server.createCombat].map(make => {
      const F = world([a, b], { make, rank: 4, calm: false, at: [[0, 2.4], [2, 3], [-2, 4]], life: 900, seed: 77 });
      run(F, 900, i => ({ skill: i % 90 === 0 ? a : i % 90 === 45 ? b : 0, held: i % 90 < 40 ? a : b, attack: i % 20 === 9, dodge: i % 130 === 100, move: i / 50 }));
      return JSON.stringify([F.hero.hp, F.hero.breath, F.player, F.t, F.result, F.enemies.map(e => [e.hp, e.x, e.z, e.side, e.rate])]);
    });
    assert.equal(end[0], end[1], a + ' with ' + b);
  }
});

test('who lets the weapon rest breathes deeper after three seconds, and one cut ends that', () => {
  const F = world(1, { at: [[0, 2.4]] }); F.enemies[0].rest = 99; F.hero.breath = 0;
  run(F, 175); const slow = F.hero.breath; assert.ok(Math.abs(slow - 175 / 60 * 4) < .2, slow);
  run(F, 60); const a = F.hero.breath; run(F, 60); assert.ok(Math.abs(F.hero.breath - a - 6.5) < .1);
  run(F, 1, () => ({ attack: true })); run(F, 40); const b = F.hero.breath; run(F, 60); assert.ok(Math.abs(F.hero.breath - b - 4) < .1);
});
