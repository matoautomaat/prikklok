// 55 Mirror Self: exactly one copy of you, for some seconds, that strikes by itself and repeats your basic and medium spells at half strength.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, classOf } from '../../web/sky/echo/rules/spells.js';
import { door, HALF } from '../../web/sky/combat/rt_does_mirror.js';
import { createTeller } from '../../web/sky/echo/mates_say.js';

const S = SPELLS[55], ids = Object.keys(SPELLS).map(Number);
const world = (skills, { rank = 1, at = [[0, 2.4]], make = createCombat, stats = {}, floor = () => 0, visible, boss, hp = 5e4 } = {}) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor, visible, enemies: at.map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI, ...(boss && { boss }) })),
    stats: { hp: 1000, crit: 0, shield: true, skills, ranks: Object.fromEntries(skills.map(i => [i, rank])), ...stats } });
  for (const e of F.enemies) { e.hp = e.max = hp; e.rest = 999; } F.hero.hp = 600; for (const id of skills) F.hero.charge[id] = 99; return F;
};
const play = (F, n, input = () => ({}), each = () => {}) => { const all = []; for (let i = 0; i < n; i++) { F.step(input(i)); all.push(...F.events); each(F, i, F.events); } return all; };
const two = (id, o) => { const F = world([55, id], o); return [F, i => ({ skill: i === 0 ? 55 : i === 90 ? id : 0 })]; };

test('one copy, about 17 to 26 seconds, never a second one, and it is gone when its time is over or the fight ends', () => {
  for (const rank of [1, 2, 3, 4]) {
    const F = world([55], { rank }); const at = []; let there = false; play(F, 3600, () => ({ skill: 55 }), (F, i, ev) => { const before = there; there = !!F.hero.mirror && !F.hero.mirror.gone; F.hero.charge[55] = 99; for (const e of ev) if (e.type === 'spell' && e.skill === 55 && e.stage === 'start') { assert.ok(!before, 'a second one beside it'); at.push(i); } });
    assert.ok(at.length >= 2); for (let k = 1; k < at.length; k++) assert.ok(at[k] - at[k - 1] >= S.lasts[rank - 1], 'only after the first is gone');
  }
  const F = world([55]); let long = 0; play(F, 1400, i => ({ skill: i ? 0 : 55 }), F => { long += !!F.hero.mirror && !F.hero.mirror.gone; }); assert.ok(long / 60 >= 16.5 && long / 60 <= 17.6, long / 60 + ' s'); assert.equal(F.hero.mirror, null);
  const G = world([55], { hp: 40 }); play(G, 600, i => ({ skill: i ? 0 : 55 })); assert.equal(G.result, 'win'); const at = JSON.stringify(G.hero.mirror?.p); play(G, 30); assert.equal(JSON.stringify(G.hero.mirror?.p), at, 'it stops with the fight');
  const T = world([55]); T.hero.charge[55] = 99; const more = play(T, 300, i => ({ skill: i === 0 || i === 120 || i === 200 ? 55 : 0 })); assert.equal(more.filter(e => e.type === 'cast' && e.skill === 55).length, 1);
});

test('every basic and medium spell once more, a moment later and at half; an ultimate never', () => {
  for (const id of ids.filter(i => i !== 55)) {
    const [F, input] = two(id), all = play(F, 420, input), own = all.findIndex(e => e.type === 'cast' && e.skill === id), copy = all.filter(e => e.type === 'mirror' && e.what === 'cast');
    if (classOf(id) === 'ultimate') { assert.equal(copy.length, 0, 'never ' + id); assert.ok(!all.some(e => e.mirror && e.skill === id)); continue; }
    if ([23, 25, 46].includes(id)) { assert.equal(copy.length, 0); continue; } // these only help you: a gesture
    assert.equal(copy.length, 1, 'once ' + id); assert.equal(copy[0].ev.skill, id); assert.ok(own >= 0 && all.indexOf(copy[0]) > own);
  }
  for (const id of [38, 39, 43, 41]) { // the same spell, the same body: half of it
    const [F, input] = two(id), all = play(F, 420, input), sum = m => all.filter(e => e.type === 'hit' && e.skill === id && !!e.mirror === m).reduce((n, e) => n + e.amount, 0), hits = all.filter(e => e.type === 'hit' && e.mirror && e.skill === id).length; // (every hit is a whole number)
    assert.ok(sum(true) > 0 && sum(true) <= sum(false) * HALF + hits, `${id}: ${sum(true)} of ${sum(false)}`);
  }
});

test('a copied spell gives you nothing: no charge, no life, no shield, no step, and you are not hidden', () => {
  for (const id of ids.filter(i => classOf(i) !== 'ultimate')) {
    const run = with55 => { const F = world([55, id]); F.hero.charge[id] = SPELLS[id].need || 99; play(F, 420, i => ({ skill: i === 0 && with55 ? 55 : i === 90 ? id : 0 })); return F; }, F = run(true), G = run(false);
    assert.ok(F.hero.charge[id] <= G.hero.charge[id] + 1e-9, 'charge ' + id); assert.ok(F.hero.hp <= G.hero.hp + 1e-9, 'life ' + id); assert.ok(F.hero.shield <= G.hero.shield + 1e-9, 'shield ' + id); assert.equal(!!F.hero.hidden, !!G.hero.hidden);
    assert.ok(Math.hypot(F.player.x - G.player.x, F.player.z - G.player.z) < .6, 'place ' + id); // (what it shoves may stand a little elsewhere)
  }
});

test('its own blows: about a third of yours, and they break nothing off and charge nothing', () => {
  const F = world([55, 38]); F.hero.charge[38] = 0; const all = play(F, 700, i => ({ skill: i ? 0 : 55 })), blows = all.filter(e => e.type === 'hit' && e.skill === 55);
  assert.ok(blows.length >= 10 && blows.length <= 16, blows.length + ' blows'); assert.ok(blows.every(e => e.mirror && e.tier === 'tick' && !e.broke)); assert.equal(F.hero.charge[38], 0);
  const mine = world([38]), one = play(mine, 60, i => ({ attack: i === 0 })).find(e => e.type === 'hit').amount; assert.ok(blows[0].amount > one * .22 && blows[0].amount < one * .4, blows[0].amount + ' of ' + one);
});

test('do you strike, then it strikes with you: the same blow, at once after yours; it never falls in between', () => {
  const F = world([55]); let both = 0, alone = 0, mine = -99, same = 0; play(F, 700, i => ({ skill: i ? 0 : 55, attack: i > 60 && i % 6 === 0 }), (F, i, ev) => { for (const e of ev) { if (e.type === 'hit' && !e.mirror && !e.skill) mine = i; if (e.type === 'spell' && e.skill === 55 && e.stage === 'pulse') { if (e.both) { both++; assert.ok(i - mine <= 8, 'later than ' + (i - mine)); same += e.n === F.hero.action?.combo; } else if (i > 130) alone++; } } });
  assert.ok(both >= 7, both + ' together'); assert.equal(alone, 0); assert.ok(same >= both - 1);
  const G = world([55]); let own = 0; play(G, 700, i => ({ skill: i ? 0 : 55 }), (F, i, ev) => { for (const e of ev) if (e.type === 'spell' && e.stage === 'pulse') { own++; assert.ok(!e.both); } }); assert.ok(own >= 10, 'by itself when you do nothing');
});

test('no animal looks at it or hits it, and what would multiply does not', () => {
  const F = world([55]); for (const e of F.enemies) e.rest = .5; let hurt = 0; play(F, 700, i => ({ skill: i ? 0 : 55 }), (F, i, ev) => { for (const e of ev) if (e.type !== 'mirror' && !(e.type === 'spell' && e.skill === 55) && F.hero.mirror && e.to === F.hero.mirror.p) hurt++; assert.ok(!F.enemies.includes(F.hero.mirror?.p) && F.enemies.every(e => !F.hero.mirror || e.target !== F.hero.mirror.p)); }); assert.equal(hurt, 0);
  for (const id of [16, 42, 45]) { const F = world([55, id], { rank: 4 }); let most = 0; play(F, 2100, i => ({ skill: i ? (i % 70 === 0 ? id : 0) : 55, attack: i % 24 === 0 }), F => { most = Math.max(most, F.aids.length + (F.hero.mirror?.aids.length || 0)); F.hero.charge[id] = 99; });
    assert.ok(most <= 8, id + ' helpers ' + most); assert.equal(F.hero.mirror, null); }
});

test('its light: however fast you cast it is never worth more than about one and a half other ultimates on one body', () => {
  for (const rank of [1, 4]) for (const id of [38, 43, 16, 41]) { const F = world([55, id], { rank }); const all = play(F, 1800, i => ({ skill: i ? id : 55 }), F => { F.hero.charge[id] = 99; }); const sum = all.filter(e => e.type === 'hit' && e.mirror).reduce((n, e) => n + e.amount, 0); assert.ok(sum <= S.light[rank - 1] + 95, `${id} rank ${rank}: ${sum}`); }
});

test('it finds a free place: never inside you, in a wall or over the edge, also when it steps out', () => {
  const edge = (x, z) => x > 1.6 ? NaN : 0, wall = (a, b) => !(Math.min(a.x, b.x) < -1.7 && Math.max(a.x, b.x) >= -1.7);
  for (const boss of [undefined, 'nian']) { const F = world([55], { floor: edge, visible: wall, boss, at: [[0, 3.4]] }); let near = 9; play(F, 760, i => ({ skill: i ? 0 : 55 }), F => { const m = F.hero.mirror; if (!m) return; near = Math.min(near, Math.hypot(m.p.x - F.player.x, m.p.z - F.player.z)); assert.ok(m.p.x < 1.6 && m.p.x > -1.75, 'x ' + m.p.x); }); assert.ok(near > .45, 'near ' + near); }
  const F = world([55]), q = door(F, 0); assert.ok(Math.hypot(q.x, q.z) > 1);
});

test('the same fight again on the server, with every spell copied', () => {
  for (const id of ids.filter(i => i !== 55 && classOf(i) !== 'ultimate')) for (const rank of [1, 4]) { const at = [[0, 2.4], [1.6, 3.4]], run = make => { const F = world([55, id], { rank, at, make, stats: { crit: .3 } }); play(F, 900, i => ({ skill: i === 0 ? 55 : i % 130 === 0 ? id : 0, attack: i % 31 === 0, x: Math.sin(i / 50) })); return JSON.stringify([F.hero.hp, F.hero.charge, F.player, F.enemies.map(e => [e.hp, e.x, e.z, e.yaw]), F.rand()]); }; assert.equal(run(createCombat), run(server.createCombat), 'spell ' + id); }
});

test('the others are told where it stands', () => {
  const F = world([55, 38]), T = createTeller(), seen = new Set(); let t = 0; T.start(() => t); const tale = { F, kind: 'wild', on: true };
  for (let i = 0; i < 900; i++) { F.step({ skill: i ? i === 200 ? 38 : 0 : 55 }); t += 1000 / 60; T.watch(tale); T.tick(250); if (i % 15 === 0) { const m = JSON.parse(JSON.stringify(T.show())); T.sent(); for (const v of m.f?.[0]?.v || []) if (v[3] === 55 && v.length >= 10) seen.add(v[5]); } }
  assert.ok(seen.size >= 4, [...seen].join());
});
