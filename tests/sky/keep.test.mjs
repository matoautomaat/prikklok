// The demon castle in the open world: the demons and bosses without a run, played by a robot; the same recording gives the same again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCombat } from '../../web/sky/combat/rules.js';
import { KEEP, expectAt, strong } from '../../web/sky/combat/rt_keep.js';
import { heroOf, statsOf } from '../../web/sky/echo/rules/hero.js';
import { DT, dist, spot, yawTo } from '../../web/sky/combat/rt_space.js';

const HALF = 12, floor = (x, z) => Math.abs(x) <= HALF && Math.abs(z) <= HALF ? 0 : NaN;
export function fight(species, level, { seed = 1, hero = level, seconds = 170, idle = false, strength = 1 } = {}) {
  const enemies = species.map((s, i) => ({ ...strong({ species: s, id: 'k' + i }, level), ...(species.length > 1 ? { pack: species.length } : {}), ...(species.length > 1 ? spot({ x: 0, z: -5 }, i * 6.28 / species.length, 1.8) : { x: 0, z: -5 }), y: 0, yaw: 0 }));
  const s = statsOf(heroOf({})), stats = { ...s, level: hero, hp: Math.round(1.3 * (100 + 3 * (hero - 1))), attack: strength * 1.14 * (1 + .015 * (hero - 1)) }, p = { x: 0, y: 0, z: 4, yaw: Math.PI, ground: true, vx: 0, vz: 0 };
  const F = createCombat({ player: p, enemies, stats, seed, floor, keep: { at: { x: 0, y: 0, z: 0 }, half: HALF, level } }), seen = new Set(); let crowd = 0, hurt = 0, was = F.hero.hp;
  for (let i = 0; i < seconds * 60 && !F.result; i++) {
    const t = F.enemies.filter(e => e.hp > 0).sort((a, b) => dist(p, a) - dist(p, b))[0]; crowd = Math.max(crowd, F.enemies.filter(e => e.hp > 0).length);
    const danger = F.warnings.some(w => !w.started && w.progress > .75 && w.source?.demon && dist(w, p) < (w.range || 3) + 1);
    const yaw = t ? yawTo(p, t) : 0, near = t ? dist(p, t) : 9;
    if (!idle && !F.hero.dodge && near > 1.6 + (t?.wide || 0)) { const q = spot(p, yaw, 5.2 * DT); if (Number.isFinite(floor(q.x, q.z))) { p.x = q.x; p.z = q.z; } p.yaw = yaw; }
    const spell = F.stats.skills.find(id => F.hero.charge[id] > 0 && i % 90 === 0);
    F.step(idle ? { x: 0, z: 0, aim: 0 } : { x: Math.sin(yaw), z: Math.cos(yaw), aim: yaw, attack: i % 8 === 0, dodge: danger && i % 20 === 0, ...(spell ? { skill: spell } : {}) });
    for (const v of F.events) seen.add(v.type); if (F.hero.hp < was) hurt += was - F.hero.hp; was = F.hero.hp;
    for (const e of F.enemies) assert.ok(Number.isFinite(e.x + e.y + e.z + e.hp), e.species);
  }
  return { result: F.result, t: Math.round(F.t), hurt: Math.round(hurt), hp: Math.round(F.hero.hp), left: F.enemies.filter(e => e.hp > 0).length, crowd, seen, sum: JSON.stringify([F.frame, p.x, p.z, F.hero.hp, F.enemies.map(e => [e.id, e.x, e.z, e.hp])]) };
}
const GROUPS = [['wickimp', 'wickimp', 'wickimp', 'wickimp', 'wickimp', 'wickimp'], ['wickblister', 'wickimp', 'wickimp', 'wickimp'], ['wickcantor', 'wickslag', 'wickimp'], ['wicktoller', 'wickimp', 'wickimp'], ['wicklamp', 'wickimp', 'wickimp'], ['wickwarden', 'wickcantor'], ['wicktwin', 'wickimp', 'wickimp'], ['wickkite', 'wickslag'], ['wickpurse']];
const LORDS = ['knell', 'vesper', 'ozmarel', 'vhorrak'];
if (process.env.TELL) { for (const g of [...GROUPS, ...LORDS.map(b => [b])]) for (const level of [20, 40]) { const r = [1, 2, 3].map(seed => fight(g, level, { seed, strength: +process.env.TELL })); console.log(g[0].padEnd(12), g.length, level, r.map(q => `${q.result} ${q.t}s hurt ${q.hurt} left ${q.left}`).join(' | ')); } }

test('groups of demons and all four bosses fight in the open world, and the same again gives the same', () => {
  for (const g of [...GROUPS, ...LORDS.map(b => [b])]) {
    const a = fight(g, 24, { seed: 7 }), b = fight(g, 24, { seed: 7 }); assert.equal(a.sum, b.sum, g[0]); assert.ok(a.seen.has('hit'), g[0] + ' was never struck'); assert.ok(a.crowd <= g.length + KEEP.helpers + 2, g[0] + ' ' + a.crowd);
  }
});
test('nobody waits in vain: who only stands there is struck by every kind', () => {
  for (const g of [...GROUPS.slice(0, -1), ...LORDS.map(b => [b])]) assert.ok(fight(g, 24, { idle: true, seconds: 20 }).hurt > 0, g[0]);
});
test('strength follows the level, not a run', () => {
  assert.ok(strong({ species: 'knell' }, 30).max > strong({ species: 'knell' }, 20).max * 1.2); assert.ok(expectAt(40) > expectAt(20));
  assert.equal(strong({ species: 'knell' }, 20).boss, 'knell'); assert.equal(strong({ species: 'wickimp' }, 20).boss, undefined);
});
test('after a win the breath that follows runs on with nobody to hit', () => { // integration.js: leave() keeps the fight for the farewell, with a stand-in
  const p = { x: 0, y: 0, z: 4, yaw: Math.PI, ground: true, vx: 0, vz: 0 }, F = createCombat({ player: p, enemies: [{ ...strong({ species: 'wickimp', id: 'k0' }, 24), x: 0, z: -3, y: 0 }], stats: statsOf(heroOf({})), seed: 3, floor, keep: { at: { x: 0, y: 0, z: 0 }, half: HALF, level: 24 } });
  F.enemies[0].hp = 0; F.enemies.push(createCombat({ player: p, enemies: [{ id: 'air', species: 'mosso', dummy: true, x: 9, y: -60, z: 4, yaw: 0 }], stats: F.stats, seed: 1, floor, visible: () => false }).primary);
  for (let i = 0; i < 90; i++) { const g = F.enemies.find(e => e.dummy); g.hp = g.max; F.result = null; F.step({ assist: 0 }); }
  assert.ok(F.enemies.some(e => e.dummy && !e.seat));
});
