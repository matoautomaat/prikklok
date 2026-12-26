// 57 Hound of the Deep: when it comes, whom it strikes, what it is worth, what you may do meanwhile, and how big the beast is that a phone fetches.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createCombat } from '../../web/sky/combat/rules.js';
import * as server from '../../supabase/functions/echo/sky/combat/rules.js';
import { SPELLS, branchOf, classOf, elementsOf } from '../../web/sky/echo/rules/spells.js';
import { MORE } from '../../web/sky/echo/rules/spells_more.js';
import { createTeller } from '../../web/sky/echo/mates_say.js';

const S = SPELLS[57], body = readFileSync(new URL('../../web/sky/combat/hound_body.js', import.meta.url), 'utf8');
const world = ({ skill = 57, rank = 1, at = [[0, 3]], make = createCombat, floor = () => 0, visible, boss, hp = 5e4, rest = 999 } = {}) => {
  const F = make({ player: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true }, floor, visible, enemies: at.map(([x, z], i) => ({ species: 'dakko', id: 'e' + i, level: 1, x, y: 0, z, yaw: Math.PI, ...(boss && { boss }) })), stats: { hp: 1000, crit: 0, shield: true, skills: [skill], ranks: { [skill]: rank } } });
  for (const e of F.enemies) { e.hp = e.max = hp; e.rest = rest; } F.hero.charge[skill] = 400; return F;
};
const play = (F, n, input = i => ({ skill: i ? 0 : 57 }), each = () => {}) => { const all = []; for (let i = 0; i < n; i++) { F.step(input(i)); for (const e of F.events) all.push({ ...e, tick: i }); each(F, i, F.events); } return all; };
const told = (all, stage) => all.filter(e => e.type === 'spell' && e.skill === 57 && e.stage === stage), sum = (all, id) => all.filter(e => e.type === 'hit' && e.skill === 57 && (id == null || e.target === id || e.to?.id === id)).reduce((n, e) => n + e.amount, 0);

test('an ultimate of the shadow branch, for everybody, with both languages and an element that can be added', () => {
  assert.equal(classOf(57), 'ultimate'); assert.ok(branchOf(57).spells.includes(16)); assert.deepEqual(MORE.find(m => m.id === 57).name, ['Hound of the Deep', '深渊之犬']); assert.deepEqual(elementsOf(57), ['fire', 'lightning']);
});

test('the picture keeps the time of the rules', async () => {
  const times = Object.fromEntries([.../export const TIMES = \{([^}]*)\}/.exec(body)[1].matchAll(/(\w+): (\d+)/g)].map(m => [m[1], +m[2]])); assert.equal(Object.keys(times).length, 10);
  for (const [k, v] of Object.entries(times)) assert.equal(S[k], v, k);
});

test('the order: it comes, two paws, the roar, one beam, gone; each is told once, in under five seconds', () => {
  const all = play(world(), 400); assert.equal(told(all, 'start').length, 1); assert.deepEqual(told(all, 'pulse').map(e => e.n), [1, 2, 3, 4]); for (const s of ['peak', 'land', 'end']) assert.equal(told(all, s).length, 1, s);
  const t = s => told(all, s)[0].tick, zero = all.find(e => e.type === 'cast' && e.skill === 57).tick; assert.ok(t('end') - zero <= 290 && t('peak') - zero >= 160 && t('peak') < t('land') && t('land') < told(all, 'pulse')[3].tick);
});

test('most of it is the beam, a little the paws; and it is worth what the other ultimates are', () => {
  for (const rank of [1, 4]) for (const boss of [undefined, 'nian']) {
    const worth = id => { const F = world({ skill: id, rank, boss, at: [[0, 3.4]] }), hp = F.enemies[0].hp; play(F, 520, i => ({ skill: i ? 0 : id })); return hp - F.enemies[0].hp; }, mine = worth(57), others = [47, 48, 53].map(worth), mean = others.reduce((a, b) => a + b) / 3;
    assert.ok(Math.abs(mine / mean - 1) < .1, `rank ${rank} ${boss || 'small'}: ${mine}, the others ${others}`);
  }
  const F = world(), hp = F.enemies[0].hp; let slam = 0; play(F, 400, undefined, (F, i) => { if (i === 150) slam = hp - F.enemies[0].hp; }); const all = hp - F.enemies[0].hp; assert.ok(slam > 0 && slam < all * .25, slam + ' of ' + all);
});

test('it finds everybody before it, also a group, and never more than it may', () => {
  const four = world({ at: [[-1.5, 4], [0, 5], [1.5, 4], [2.5, 6]] }); play(four, 400); assert.ok(four.enemies.every(e => e.hp < 5e4 - 100), four.enemies.map(e => 5e4 - e.hp).join());
  const many = world({ at: Array.from({ length: 8 }, (_, i) => [(i % 4 - 1.5) * 1.3, 4 + (i >> 2) * 1.6]) }); const all = play(many, 400); assert.ok(told(all, 'peak')[0].targets.length <= S.targets[0]);
});

test('nothing hurts you during the dance; after it you walk, strike and dodge while the hound goes on', () => {
  const F = world({ rest: 0, at: [[0, 2], [1, 2.2]] }), hp = F.hero.hp; let last = -1; play(F, S.free + 6, undefined, (F, i) => { if (F.hero.hp < hp && last < 0) last = i; }); assert.ok(last < 0 || last >= S.free - 1, 'hurt at ' + last);
  const G = world(), all = play(G, 400, i => ({ skill: i ? 0 : 57, x: 0, z: i > 110 ? -1 : 0, dodge: i === 112 })); assert.ok(all.some(e => e.type === 'dodge')); assert.ok(Math.hypot(G.player.x, G.player.z) > .8, 'you moved'); assert.equal(told(all, 'peak').length, 1); assert.equal(told(all, 'end').length, 1);
});

test('it comes up on the floor, beside you, at a wall and at an edge too, and never in a giant', () => {
  const edge = (x, z) => (x > 1 || z > 2.6 ? NaN : 0), wall = (a, b) => !(Math.min(a.x, b.x) < -1.2 && Math.max(a.x, b.x) >= -1.2);
  for (const o of [{}, { floor: edge }, { visible: wall }, { boss: 'nian', at: [[0, 3.6]] }]) { const F = world(o), q = told(play(F, 40), 'start')[0].at; assert.ok(Number.isFinite(q.y) && Number.isFinite((o.floor || (() => 0))(q.x, q.z)), JSON.stringify(q)); assert.ok(Math.hypot(q.x, q.z) > .9 && Math.hypot(q.x, q.z) < 4); if (o.boss) assert.ok(Math.hypot(q.x - F.enemies[0].x, q.z - F.enemies[0].z) > 2.6); }
});

test('the server plays the same fight', () => {
  for (const boss of [undefined, 'nian']) for (const rank of [1, 4]) { const at = [[0, 3.2], [1.8, 4.4], [-2, 5]], run = make => { const F = world({ make, rank, boss, at: boss ? at.slice(0, 1) : at, rest: 1 }); play(F, 500, i => ({ skill: i ? 0 : 57, attack: i % 40 === 5, x: i > 130 && i < 180 ? 1 : 0 })); return JSON.stringify([F.hero.hp, F.player.x, F.player.z, F.enemies.map(e => [e.hp, e.x, e.z])]); }; assert.equal(run(createCombat), run(server.createCombat)); }
});

test('a friend is told where it stands and where the beam begins', () => {
  const F = world(), T = createTeller(), seen = new Set(); let t = 0; T.start(() => t); const tale = { F, kind: 'wild', on: true };
  for (let i = 0; i < 320; i++) { F.step({ skill: i ? 0 : 57 }); t += 1000 / 60; T.watch(tale); T.tick(250); if (i % 15 === 0) { const m = JSON.parse(JSON.stringify(T.show())); T.sent(); for (const v of m.f?.[0]?.v || []) if (v[3] === 57 && v.length >= 10) seen.add(v[5]); } } assert.ok(seen.size >= 4, [...seen].join());
});

test('the beast: at most 7000 triangles and 150 kB, six bones, and the page can read it', async () => {
  const z = readFileSync(new URL('../../web/sky/assets/spell/hound.pack', import.meta.url)); assert.ok(z.length <= 150e3, z.length + ' bytes'); const { readHound } = await import('../../web/sky/combat/hound_body.js'), d = readHound(new Uint8Array(gunzipSync(z)));
  assert.ok(d.I.length / 3 <= 7000 && d.I.length / 3 > 4000, d.I.length / 3 + ' triangles'); assert.equal(d.pivot.length, 6); assert.equal(d.eyes.length, 3); const n = d.P.length / 3; assert.ok(d.I.every(i => i < n) && d.P.every(Number.isFinite)); assert.ok(new Set(d.J.filter((_, i) => i % 4 < 2)).size === 6);
  assert.equal(String.fromCharCode(...d.picture.slice(0, 4)), 'RIFF'); assert.ok(/new URL\('\.\.\/assets\/spell\/hound\.pack'/.test(body));
});
