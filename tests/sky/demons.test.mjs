// THE HUNDRED WICKS: the demons. Hidden entries, and what every kind does in an empty hall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BY_ID, SPECIES } from '../../web/sky/echo/rules/species.js';
import { DEMON_KINDS } from '../../web/sky/echo/rules/giants.js';
import { BLOWS, KINDS, SHUT, mind, past } from '../../web/sky/combat/rt_demons.js';
import { hit } from '../../web/sky/combat/rt_hits.js';
import { worth } from '../../web/sky/combat/rt_demon_boss.js';
import { dist, spot, yawTo } from '../../web/sky/combat/rt_space.js';
import { hall, trail } from './demons_hall.mjs';

const IDS = 'wickimp wickblister wickcantor wickslag wicktoller wicklamp wickpurse wickwarden wicktwin wickkite knell ozmarel vhorrak vesper halberdier wickcrawl wickstilt'.split(' ');
const count = (F, type) => F.seen.filter(v => v.type === type).length;
// PLAIN, 26-12-2026: every demon has a normal attack now that no dodge avoids; what these tests ask is about its red one. ripe: that one is ready at once.
const ripe = F => { F.redAt = -99; for (const e of F.enemies) Object.assign(mind(e), { hits: 9, cool: 0 }); return F; };
const red = (F, type) => F.seen.filter(v => v.type === type && !v.plain);

test('the demons can be looked up, but nobody who goes through a list meets them', () => {
  assert.deepEqual(DEMON_KINDS.map(k => k.id), IDS);
  for (const id of IDS) { assert.ok(BY_ID[id].stages[1].size > 0 && BY_ID[id].stages[1].name.length === 2, id); assert.ok(!SPECIES.some(s => s.id === id)); assert.ok(!Object.keys(BY_ID).includes(id)); assert.deepEqual(BY_ID[id].homes, {}); }
  for (const id in KINDS) assert.ok(BY_ID[id], id);
});
test('no clock, no loose dice, no unsafe sums in the rule files', () => {
  for (const f of ['rt_demons', 'rt_demon_boss']) { const s = readFileSync(new URL(`../../web/sky/combat/${f}.js`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.ok(!/\*\*|Math\.random|Date|performance|Math\.pow/.test(s), f); if (/Math\./.test(s)) assert.match(s, /import \{ Math \} from '.\/rt_exact.js'/); }
});
test('every sign can be seen for at least half a second', () => { for (const [id, b] of Object.entries(BLOWS)) assert.ok(b.tell >= .5, id); });
test('imps come, bite normally and hurt for just under 3 %, now and then in red for 5; whoever is out of reach in time is not hurt', () => {
  const F = hall(Array.from({ length: 8 }, (_, i) => ({ species: 'wickimp', x: 8 * Math.sin(i), z: 8 * Math.cos(i) }))); F.run(12);
  const hurts = F.seen.filter(v => v.type === 'hurt'); assert.ok(hurts.length > 5, 'bites ' + hurts.length); assert.ok(hurts.every(v => v.plain ? v.amount === 2 || v.amount === 3 : v.amount === 5)); const small = hurts.filter(v => v.plain); assert.ok(Math.abs(small.reduce((n, v) => n + v.amount, 0) / small.length - 2.8) < .15); assert.ok(hurts.filter(v => v.plain).length > hurts.length / 2); assert.ok(F.seen.find(v => v.type === 'warn').plain, 'never red first');
  assert.ok(F.enemies.every(e => Number.isFinite(e.x + e.z + e.yaw)));
  const G = hall([{ species: 'wickimp', z: 4 }]); G.run(6, f => { if (f.enemies[0].blow) f.player.x -= 7 / 60; }); assert.ok(count(G, 'warn') > 0); assert.equal(count(G, 'hurt'), 0);
});
test('a blister stops, swells and takes its friends with it; felled early it spares you', () => {
  const F = hall([{ species: 'wickblister', z: 5 }, { species: 'wickimp', z: 1.2, x: 1, rest: 99 }]); F.run(6);
  assert.equal(F.enemies[0].hp, 0); assert.equal(F.enemies[1].hp, 0); assert.ok(F.seen.some(v => v.type === 'hurt' && v.amount === 18));
  const G = hall([{ species: 'wickblister', z: 2 }, { species: 'wickimp', z: 3, rest: 99 }]); G.run(.2); while (G.enemies[0].hp > 0) hit(G, G.enemies[0], 30, 'physical', 0, {}); G.run(1);
  assert.equal(G.enemies[1].hp, 0); assert.equal(count(G, 'hurt'), 0);
});
test('a cantor keeps its distance; its ball can be walked out of', () => {
  const F = ripe(hall([{ species: 'wickcantor', z: 6 }])); F.run(10); assert.ok(F.enemies[0].near > 5.5 && F.enemies[0].near < 11); assert.ok(F.seen.some(v => v.type === 'hurt' && v.amount === 8));
  const G = ripe(hall([{ species: 'wickcantor', z: 6 }])); G.run(6, f => { if (f.warnings.some(s => s.ball)) f.player.x += 7 / 60; f.player.x = Math.min(6, f.player.x); }); assert.ok(count(G, 'shot') > 0); assert.equal(red(G, 'hurt').length, 0);
});
test('a slaghorn runs over its own, and a wall stuns it', () => {
  const F = hall([{ species: 'wickslag', z: 6 }, { species: 'wickimp', z: 3, rest: 99 }], { at: { x: 0, y: 0, z: -2 } }); ripe(F).run(4, f => { f.enemies[1].x = 0; f.enemies[1].z = 1; }); assert.equal(F.enemies[1].hp, 0); assert.ok(F.seen.some(v => v.type === 'hurt' && v.amount === 14));
  const G = hall([{ species: 'wickslag', z: -6 }], { at: { x: 0, y: 0, z: -11 } }); ripe(G).run(6, f => { if (f.enemies[0].blow?.t > .7) f.player.x = 3; }); assert.ok(count(G, 'bonk') > 0);
});
test('a toller rings before it strikes, and six blows bring it down on a knee', () => {
  const F = ripe(hall([{ species: 'wicktoller', z: 4 }])); F.run(8); const bell = F.seen.find(v => v.type === 'bell'), hit1 = F.seen.find(v => v.type === 'impact' && !v.plain); assert.ok(Math.abs(hit1.t - bell.t - .6) < .03); assert.ok(F.seen.some(v => v.type === 'hurt' && v.amount === 26));
  const G = hall([{ species: 'wicktoller', z: 4 }]); G.run(1); for (let i = 0; i < 7; i++) { hit(G, G.enemies[0], 16.5, 'physical', 0, { combo: 1 }); G.run(.2); } assert.equal(count(G, 'kneel'), 1);
});
test('a gravelamp calls the fallen back, they fall with it', () => {
  const F = hall([{ species: 'wicklamp', z: 7 }, { species: 'wickimp', z: 4 }, { species: 'wickimp', z: 5 }]); F.enemies[1].hp = F.enemies[2].hp = 0; ripe(F).run(5); assert.equal(F.enemies.length, 5);
  F.enemies[0].hp = 0; F.run(.1); assert.ok(F.enemies.slice(3).every(e => !e.hp));
  const G = hall([{ species: 'wicklamp', z: 7 }, { species: 'wickimp', z: 4 }]); G.enemies[1].hp = 0; ripe(G).run(6, f => { const e = f.enemies[0]; if (e.blow && e.blow.t > .5) hit(f, e, 40, 'physical', 0, {}); }); assert.equal(G.enemies.length, 2);
});
test('a gremlin never strikes, trips three times and is gone after twelve seconds', () => {
  const F = hall([{ species: 'wickpurse', z: 4 }]); F.run(5, f => { if (f.frame === 60) hit(f, f.enemies[0], 60, 'physical', 0, {}); }); assert.equal(count(F, 'warn'), 0); assert.equal(count(F, 'trip'), 1); F.run(9); assert.ok(F.enemies[0].gone);
});
test('a warden: its bell stops the front; it turns slowly, so you get behind it; its shove throws you back', () => {
  const F = hall([{ species: 'wickwarden', z: 4, yaw: Math.PI }]), e = F.enemies[0]; F.run(1); assert.equal(past(F, e, F.player), SHUT.left); assert.equal(past(F, e, { x: e.x - Math.sin(e.yaw), z: e.z - Math.cos(e.yaw) }), 1); assert.equal(worth(F, e, F.player), SHUT.left);
  ripe(F).run(5, f => { if (!f.seen.some(v => v.type === 'hurt' && !v.plain)) f.player.z = 0; }); const v = red(F, 'hurt')[0]; assert.equal(v.amount, 9); assert.ok(dist(F.player, { x: 0, z: 0 }) > 2.5, 'thrown back');
  const G = hall([{ species: 'wickwarden', z: 3, yaw: Math.PI, rest: 99 }]), w = G.enemies[0]; let behind = 0; G.run(3, f => { const p = f.player, a = yawTo(w, p) + 5 / 60 / 2; const q = spot(w, a, 2); p.x = q.x; p.z = q.z; if (past(f, w, p) === 1) behind++; }); assert.ok(behind > 60, 'behind ' + behind);
  const H = hall([{ species: 'wickwarden', z: 2, yaw: Math.PI }]); let open = 0; H.run(4, f => { if (f.enemies[0].open > 0 && past(f, f.enemies[0], f.player) === 1) open++; }); assert.ok(open > 30);
});
test('a twincast sweeps half a circle, tears in two; fire closes it', () => {
  const F = ripe(hall([{ species: 'wicktwin', z: 4 }])); F.run(5); assert.ok(F.seen.some(v => v.type === 'hurt' && v.amount === 10));
  const G = ripe(hall([{ species: 'wicktwin', z: 4 }])); G.run(6, f => { const e = f.enemies[0]; if (!e.blow?.plain && e.blow?.t > .42) { const q = spot(e, e.yaw + Math.PI, 1.2); f.player.x = q.x; f.player.z = q.z; } }); assert.ok(red(G, 'warn').length > 0); assert.equal(red(G, 'hurt').length, 0, 'behind it you are safe');
  const kill = (o, el) => { while (o.enemies[0].hp > 0) hit(o, o.enemies[0], 30, el, 0, {}); o.run(.05); }; const A = hall([{ species: 'wicktwin', z: 3 }]); A.run(.2); kill(A, 'physical'); assert.equal(A.enemies.length, 3); assert.ok(A.enemies.slice(1).every(e => e.half && e.hp === 40 && e.stun > .5)); A.enemies[1].hp = 0; A.run(1); assert.equal(A.enemies.length, 3);
  const B = hall([{ species: 'wicktwin', z: 3 }]); B.run(.2); kill(B, 'fire'); assert.equal(B.enemies.length, 1); assert.equal(count(B, 'seared'), 1);
});
test('a kite hangs in the air, its shadow stops before it falls; then it lies there', () => {
  const F = hall([{ species: 'wickkite', z: 6 }]), e = F.enemies[0]; ripe(F).run(.45); assert.ok(e.lift > .5); F.run(8); assert.ok(F.seen.some(v => v.type === 'hurt' && v.amount === 9)); assert.ok(count(F, 'cry') > 0);
  const G = hall([{ species: 'wickkite', z: 6 }]), k = G.enemies[0]; let low = 0; ripe(G).run(10, f => { if (!k.blow?.plain && k.blow?.t > .5) f.player.x += 5 / 60; if (k.open > 0 && k.lift === 0) low++; f.player.x = Math.min(8, f.player.x); }); assert.ok(red(G, 'warn').length > 0); assert.equal(red(G, 'hurt').length, 0, 'walk on and it misses'); assert.ok(low > 50);
});
test('elites: fire behind them, a dome that breaks, three circles', () => {
  const F = hall([{ species: 'wickslag', z: 8, props: ['smoulder'] }]); F.run(8); assert.ok(F.horde.pools.length > 0); F.enemies[0].hp = 0; F.run(.1); assert.equal(F.horde.pools.length, 0);
  const G = hall([{ species: 'wicktoller', z: 6, props: ['dome'] }]); G.run(.1); assert.equal(G.enemies[0].shield, 78); hit(G, G.enemies[0], 90, 'physical', 0, {}); G.run(.1); assert.ok(G.enemies[0].bared > 1 && G.enemies[0].stun <= .35); /* 28-12: a flinch, then every blow counts for more */ G.run(9); assert.ok(G.enemies[0].shield > 0);
  const H = hall([{ species: 'wickcantor', z: 8, props: ['toll'] }]); H.run(5.1); let most = 0; H.run(3, f => { most = Math.max(most, f.warnings.filter(s => s.move === 'meteor').length); }); assert.ok(most >= 2);
});
test('the same dice, the same end; no red is left when all have fallen', () => {
  const list = () => ['wickimp', 'wickimp', 'wickblister', 'wickcantor', 'wickslag', 'wicktoller', 'wicklamp', 'wickpurse', 'wickwarden', 'wicktwin', 'wickkite'].map((species, i) => ({ species, x: 7 * Math.sin(i * .8), z: 7 * Math.cos(i * .8), props: i > 4 && i < 7 ? ['smoulder', 'toll'] : undefined }));
  for (const seed of [1, 2, 3]) {
    const walk = f => { f.player.x = 5 * Math.sin(f.t * .7); f.player.z = 4 * Math.cos(f.t * .9); }, a = hall(list(), { seed }).run(30, walk), b = hall(list(), { seed }).run(30, walk);
    assert.equal(trail(a), trail(b)); assert.ok(a.enemies.every(e => Number.isFinite(e.x + e.z + e.yaw + e.hp)));
    for (const e of a.enemies) e.hp = 0; a.run(.1); assert.equal(a.warnings.length, 0);
  }
});
