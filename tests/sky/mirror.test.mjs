// 55 Mirror Self: exactly three copies of you, for some seconds, that strike by themselves and repeat your basic and medium spells one after another, each at a fifth.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, FORCE, classOf, forceOf } from '../../web/sky/echo/rules/spells.js';
import { COPIES, door, doors, EACH, ROLL } from '../../web/sky/combat/rt_does_mirror.js';
import { createTeller } from '../../web/sky/echo/mates_say.js';

const S = SPELLS[55], ids = Object.keys(SPELLS).map(Number);
const world = (skills, { rank = 1, at = [[0, 2.4]], make = createCombat, stats = {}, floor = () => 0, visible, boss, hp = 5e4 } = {}) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor, visible, enemies: at.map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI, ...(boss && { boss }) })),
    stats: { hp: 1000, crit: 0, shield: true, skills, ranks: Object.fromEntries(skills.map(i => [i, rank])), ...stats } });
  for (const e of F.enemies) { e.hp = e.max = hp; e.rest = 999; } F.hero.hp = 600; for (const id of skills) F.hero.charge[id] = 400; return F;
};
const there = F => (F.hero.mirror?.all || []).filter(m => !m.gone); // the copies that stand there now
const play = (F, n, input = () => ({}), each = () => {}) => { const all = []; for (let i = 0; i < n; i++) { F.step(input(i)); all.push(...F.events); each(F, i, F.events); } return all; };
const two = (id, o) => { const F = world([55, id], o); return [F, i => ({ skill: i === 0 ? 55 : i === 90 ? id : 0 })]; };

test('three copies, about 17 to 26 seconds, never more, and it is gone when its time is over or the fight ends', () => {
  for (const rank of [1, 2, 3, 4]) {
    const F = world([55], { rank }); const at = []; let n = 0; play(F, 3600, i => ({ skill: i % 2 ? 0 : 55 }), (F, i, ev) => { const before = n; n = there(F).length; assert.ok(n <= 3, n + ' at once'); F.hero.charge[55] = 400; const l = ev.filter(e => e.type === 'spell' && e.skill === 55 && e.stage === 'start'); if (l.length) { assert.equal(before, 0, 'more beside them'); assert.deepEqual(l.map(e => e.copy), [0, 1, 2]); assert.equal(n, 3); at.push(i); } });
    assert.ok(at.length >= 2); for (let k = 1; k < at.length; k++) assert.ok(at[k] - at[k - 1] >= S.lasts[rank - 1], 'only after the first is gone');
  }
  const F = world([55]); let long = 0; play(F, 1400, i => ({ skill: i ? 0 : 55 }), F => { long += there(F).length === 3; }); assert.ok(long / 60 >= 16.5 && long / 60 <= 17.6, long / 60 + ' s'); assert.equal(F.hero.mirror, null);
  const G = world([55], { hp: 40 }); play(G, 600, i => ({ skill: i ? 0 : 55 })); assert.equal(G.result, 'win'); const at = JSON.stringify(G.hero.mirror?.all.map(m => m.p)); play(G, 30); assert.equal(JSON.stringify(G.hero.mirror?.all.map(m => m.p)), at, 'it stops with the fight');
  const T = world([55]); T.hero.charge[55] = 400; const more = play(T, 300, i => ({ skill: i === 0 || i === 120 || i === 200 ? 55 : 0 })); assert.equal(more.filter(e => e.type === 'cast' && e.skill === 55).length, 1);
});

test('every basic and medium spell three times more, a moment later, one copy after another and each at a fifth; an ultimate never', () => {
  for (const id of ids.filter(i => i !== 55)) {
    const [F, input] = two(id), all = play(F, 420, input), own = all.findIndex(e => e.type === 'cast' && e.skill === id), copy = all.filter(e => e.type === 'mirror' && e.what === 'cast');
    if (classOf(id) === 'ultimate') { assert.equal(copy.length, 0, 'never ' + id); assert.ok(!all.some(e => e.mirror && e.skill === id)); continue; }
    if ([23, 25, 46].includes(id)) { assert.equal(copy.length, 0); continue; } // these only help you: a gesture
    assert.deepEqual(copy.map(e => e.copy), [0, 1, 2], 'each once ' + id); assert.ok(copy.every(e => e.ev.skill === id)); assert.ok(own >= 0 && all.indexOf(copy[0]) > own);
    const when = []; { const [G, again] = two(id); play(G, 420, again, (G, i, ev) => { for (const e of ev) if (e.type === 'mirror' && e.what === 'cast') when.push(i); }); } assert.ok(when[1] - when[0] >= 4 && when[2] - when[1] >= 4 && when[2] - when[0] <= 3 * ROLL, 'a volley ' + id + ': ' + when);
  }
  for (const id of [38, 39, 43, 41]) { // the same spell, the same body: a fifth of it, three times
    const [F, input] = two(id), all = play(F, 420, input), sum = m => all.filter(e => e.type === 'hit' && e.skill === id && !!e.mirror === m).reduce((n, e) => n + e.amount, 0), hits = all.filter(e => e.type === 'hit' && e.mirror && e.skill === id).length; // (every hit is a whole number)
    assert.ok(sum(true) > 0 && sum(true) <= sum(false) * EACH * COPIES + hits, `${id}: ${sum(true)} of ${sum(false)}`);
  }
});

test('together at most a quarter more than the one copy did that there was before (half of a spell, .3 of a blow)', () => { assert.equal(COPIES, 3); assert.ok(COPIES * EACH <= .5 * 1.25); assert.ok(COPIES * S.share <= .3 * 1.25); S.light.forEach((n, i) => assert.ok(n <= [330, 350, 372, 394][i] * 1.25 * FORCE.ultimate) /* FORCE: spells grew, an ultimate five times; so did the light it has */); });

test('a spell done by three stuns, throws or lifts an animal once more, not three times', () => {
  let some = 0;
  for (const id of ids.filter(i => i !== 55 && classOf(i) !== 'ultimate')) {
    const count = with55 => { // how often each animal is newly stunned, thrown or lifted, when it never stands firm by itself
      const F = world([55, id], { rank: 4, at: [[0, 2.4], [1.4, 3]] }), was = new Map(), n = { e0: 0, e1: 0 };
      play(F, 300, i => { for (const e of F.enemies) { e.firm = 0; e.hung = 0; was.set(e, [e.stun || 0, e.fly, e.aloft]); } return { skill: i === 0 && with55 ? 55 : i === 90 ? id : 0 }; },
        F => { for (const e of F.enemies) { const [stun, fly, aloft] = was.get(e); if (e.stun > stun + .05 || e.fly && e.fly !== fly || e.aloft && e.aloft !== aloft) n[e.id]++; } }); return n;
    }, you = count(false), all = count(true);
    for (const e of ['e0', 'e1']) { assert.ok(all[e] <= you[e] * 2, `${id}: ${all[e]} with them, ${you[e]} without`); some += all[e] > you[e]; }
  }
  assert.ok(some >= 3, some + ' times by a copy');
});

test('a copied spell gives you nothing: no charge, no life, no shield, no step, and you are not hidden', () => {
  for (const id of ids.filter(i => classOf(i) !== 'ultimate')) {
    const run = with55 => { const F = world([55, id]); F.hero.charge[id] = SPELLS[id].need || 99; play(F, 420, i => ({ skill: i === 0 && with55 ? 55 : i === 90 ? id : 0 })); return F; }, F = run(true), G = run(false);
    assert.ok(F.hero.charge[id] <= G.hero.charge[id] + 1e-9, 'charge ' + id); assert.ok(F.hero.hp <= G.hero.hp + 1e-9, 'life ' + id); assert.ok(F.hero.shield <= G.hero.shield + 1e-9, 'shield ' + id); assert.equal(!!F.hero.hidden, !!G.hero.hidden);
    assert.ok(Math.hypot(F.player.x - G.player.x, F.player.z - G.player.z) < .6, 'place ' + id); // (what it shoves may stand a little elsewhere)
  }
});

test('their own blows: each an eighth of yours, times the force of an ultimate (FORCE), so about as hard as you strike, and they break nothing off and charge nothing', () => {
  const F = world([55, 38]); F.hero.charge[38] = 0; const all = play(F, 700, i => ({ skill: i ? 0 : 55 })), blows = all.filter(e => e.type === 'hit' && e.skill === 55);
  assert.ok(blows.length >= 30 && blows.length <= 48, blows.length + ' blows'); assert.ok(blows.every(e => e.mirror && e.tier === 'tick' && !e.broke)); assert.equal(F.hero.charge[38], 0);
  const MORE = FORCE.ultimate / FORCE.cut, mine = world([38]), one = play(mine, 60, i => ({ attack: i === 0 })).find(e => e.type === 'hit').amount; assert.ok(blows[0].amount > one * .08 * MORE && blows[0].amount < one * .17 * MORE, blows[0].amount + ' of ' + one);
});

test('do you strike, then they strike with you: the same blow, one after another after yours; never in between', () => {
  const F = world([55]); let both = 0, alone = 0, mine = -99, same = 0, combo = 0; play(F, 700, i => ({ skill: i ? 0 : 55, attack: i > 60 && i % 6 === 0 }), (F, i, ev) => { for (const e of ev) { if (e.type === 'hit' && !e.mirror && !e.skill) { mine = i; combo = F.hero.action?.combo; } if (e.type === 'spell' && e.skill === 55 && e.stage === 'pulse') { if (e.both) { both++; assert.ok(i - mine <= 9 + ROLL * e.copy, /* one step more: the third may still be finishing its last blow when yours follow each other without a pause */ 'later than ' + (i - mine)); same += e.n === combo; } else if (i > 130) alone++; } } });
  assert.ok(both >= 21, both + ' together'); assert.equal(alone, 0); assert.ok(same >= both - 1, same + ' of ' + both);
  const G = world([55]); let own = 0; play(G, 700, i => ({ skill: i ? 0 : 55 }), (F, i, ev) => { for (const e of ev) if (e.type === 'spell' && e.stage === 'pulse') { own++; assert.ok(!e.both); } }); assert.ok(own >= 30, 'by itself when you do nothing');
});

test('no animal looks at it or hits it, and what would multiply does not', () => {
  const F = world([55]); for (const e of F.enemies) e.rest = .5; let hurt = 0; play(F, 700, i => ({ skill: i ? 0 : 55 }), (F, i, ev) => { for (const e of ev) if (e.type !== 'mirror' && !(e.type === 'spell' && e.skill === 55) && there(F).some(m => e.to === m.p)) hurt++; for (const m of there(F)) assert.ok(!F.enemies.includes(m.p) && F.enemies.every(e => e.target !== m.p)); }); assert.equal(hurt, 0);
  for (const id of [16, 42, 45]) { const F = world([55, id], { rank: 4 }); let most = 0; play(F, 2100, i => ({ skill: i ? (i % 70 === 0 ? id : 0) : 55, attack: i % 24 === 0 }), F => { most = Math.max(most, F.aids.length + there(F).reduce((n, m) => n + m.aids.length, 0)); F.hero.charge[id] = 400; });
    assert.ok(most <= 16, id + ' helpers ' + most); assert.equal(F.hero.mirror, null); }
});

test('their light: however fast you cast the three together are never worth more than about one and a half other ultimates on one body', () => {
  for (const rank of [1, 4]) for (const id of [38, 43, 16, 41]) { const F = world([55, id], { rank }); const all = play(F, 1800, i => ({ skill: i ? id : 55 }), F => { F.hero.charge[id] = 400; }); const sum = all.filter(e => e.type === 'hit' && e.mirror).reduce((n, e) => n + e.amount, 0); assert.ok(sum <= S.light[rank - 1] + 95 * forceOf(id) /* the last blow may go over it */, `${id} rank ${rank}: ${sum}`); }
});

test('each finds a free place: never inside you or each other, in a wall or over the edge, also when it steps out', () => {
  const edge = (x, z) => x > 1.6 ? NaN : 0, wall = (a, b) => !(Math.min(a.x, b.x) < -1.7 && Math.max(a.x, b.x) >= -1.7);
  for (const boss of [undefined, 'nian']) { const F = world([55], { floor: edge, visible: wall, boss, at: [[0, 3.4]] }); let near = 9; play(F, 760, i => ({ skill: i ? 0 : 55 }), F => { const l = there(F).map(m => m.p); for (const p of l) { for (const q of [F.player, ...l]) if (q !== p) near = Math.min(near, Math.hypot(p.x - q.x, p.z - q.z)); assert.ok(p.x < 1.6 && p.x > -1.75, 'x ' + p.x); } }); assert.ok(near > .45, 'near ' + near); }
  for (const boss of [undefined, 'nian']) { const F = world([55], { boss, at: [[0, 3.4]] }); let near = 9; play(F, 760, i => ({ skill: i ? 0 : 55 }), F => { const l = there(F).map(m => m.p); for (const p of l) for (const q of [F.player, ...l]) if (q !== p) near = Math.min(near, Math.hypot(p.x - q.x, p.z - q.z)); }); assert.ok(near > .8, 'in the open ' + near); }
  { const F = world([55], { at: [[0, 3.4]] }); play(F, 260, i => ({ skill: i ? 0 : 55 })); const e = F.enemies[0], a = there(F).map(m => Math.atan2(m.p.x - e.x, m.p.z - e.z)).sort((x, y) => x - y), gaps = a.map((x, i) => (i ? x - a[i - 1] : x - a[2] + 2 * Math.PI)); assert.ok(Math.min(...gaps) > 1.2, 'on three sides: ' + gaps); }
  const F = world([55]), l = doors(F, 0); assert.equal(l.length, 3); assert.deepEqual(door(F, 0), l[0]); for (const q of l) { assert.ok(Math.hypot(q.x, q.z) > 1); for (const o of l) assert.ok(o === q || Math.hypot(q.x - o.x, q.z - o.z) > 1); }
});

test('the same fight again on the server, with every spell copied', () => {
  for (const id of ids.filter(i => i !== 55 && classOf(i) !== 'ultimate')) for (const rank of [1, 4]) { const at = [[0, 2.4], [1.6, 3.4]], run = make => { const F = world([55, id], { rank, at, make, stats: { crit: .3 } }); play(F, 900, i => ({ skill: i === 0 ? 55 : i % 130 === 0 ? id : 0, attack: i % 31 === 0, x: Math.sin(i / 50) })); return JSON.stringify([F.hero.hp, F.hero.charge, F.player, F.enemies.map(e => [e.hp, e.x, e.z, e.yaw]), F.rand()]); }; assert.equal(run(createCombat), run(server.createCombat), 'spell ' + id); }
});

test('the others are told where each of the three stands', () => {
  const F = world([55, 38]), T = createTeller(), seen = new Set(), which = new Set(); let t = 0; T.start(() => t); const tale = { F, kind: 'wild', on: true };
  for (let i = 0; i < 900; i++) { F.step({ skill: i ? i === 200 ? 38 : 0 : 55 }); t += 1000 / 60; T.watch(tale); T.tick(250); if (i % 15 === 0) { const m = JSON.parse(JSON.stringify(T.show())); T.sent(); for (const v of m.f?.[0]?.v || []) if (v[3] === 55 && v.length >= 10) { seen.add(v[5]); which.add(v[4]); } } }
  assert.ok(seen.size >= 4, [...seen].join()); assert.deepEqual([...which].sort(), [1, 2, 3], 'their numbers, in the place of the rank');
});
