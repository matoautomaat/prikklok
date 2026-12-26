// Is a wand as strong as a sword and a staff? The same simple player with each: strikes as soon as it can, and casts what is full.
//   node tests/sky/tools/wand-force.mjs [seeds]     damage a second, sword = 100. A program, not a person: a comparison, never a promise.
import { heroOf, statsOf, PERSONS } from '../../../web/sky/echo/rules/hero.js';
import { createCombat } from '../../../web/sky/combat/rules.js';
import { usesNow } from '../../../web/sky/combat/rt_spells.js';
import { setOf } from './own-force.mjs';
export function force(weapon, who, level, { spells = true, many = false, seed = 1 } = {}) {
  const h = { ...heroOf({}), level, who, gear: { weapon }, skills: setOf(who, level) }, p = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, ground: true };
  const E = (many ? [-1.6, 0, 1.6] : [0]).map((x, i) => ({ id: 'e' + i, species: 'inkra', x, y: 0, z: 5 + i % 2, level }));
  const F = createCombat({ player: p, enemies: E, stats: { ...statsOf(h), hp: 1e6 }, seed }); let sum = 0, tried = 0, next = 0; for (const e of F.enemies) e.hp = e.max = 1e6;
  for (let f = 0; f < 3600; f++) {
    const e = F.primary, d = Math.hypot(e.x - p.x, e.z - p.z), I = {}; p.yaw = Math.atan2(e.x - p.x, e.z - p.z);
    if (d > 2.1 && !F.hero.dodge) { p.x += Math.sin(p.yaw) * 7 / 60; p.z += Math.cos(p.yaw) * 7 / 60; }
    if (d < 3.6) { const id = spells && F.t >= next ? F.stats.skills.slice(0, 3).reverse().find(id => id !== tried && usesNow(F, id) >= 1) : 0; if (id) { I.skill = tried = id; next = F.t + .5; } else { I.attack = f % 4 === 0; if (F.t >= next) tried = 0; } }
    if (!F.hero.flight) p.ground = true; F.step(I); for (const ev of F.events) if (ev.type === 'hit') sum += ev.amount;
  }
  return sum / 60;
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const seeds = +process.argv[2] || 3, W = process.env.W?.split(',') || ['sword', 'staff', 'wand'];
  for (const [name, o] of [['weapon only', { spells: false }], ['with spells', {}], ['three animals', { many: true }]]) { console.log(name); for (const [level, tier] of [[1, 0], [10, 2], [25, 3], [45, 5]]) for (const who of ['own', ...Object.keys(PERSONS)]) {
    const all = W.map(w => { let s = 0; for (let i = 1; i <= seeds; i++) s += force(w + tier, who, level, { ...o, seed: i * 7919 }); return s / seeds; }); console.log(String(level).padStart(3), who.padEnd(7), W.map((w, i) => w + ' ' + (100 * all[i] / all[0]).toFixed(0)).join('  '), ' ', all[0].toFixed(0)); } }
}
