// Is nobody much stronger than somebody else? The same simple player for all five and for a hero you made: strikes, and casts what is full.
//   node tests/sky/tools/own-force.mjs [seeds]        a number: damage a second against 100 for the average of the five. One giant, and three animals at once.
// A program, not a person: a comparison, never a promise.
import { heroOf, statsOf, setFor, unlockAt, PERSONS } from '../../../web/sky/echo/rules/hero.js';
import { SPELLS, classOf } from '../../../web/sky/echo/rules/spells.js';
import { createCombat } from '../../../web/sky/combat/rules.js';
import { usesNow } from '../../../web/sky/combat/rt_spells.js';
const seeds = +process.argv[2] || 3, DT = 1 / 60, FREE = { basic: [21, 1, 16], medium: [54, 29, 23, 19], ultimate: [49] };
export function setOf(who, level, free = false) { // his own three where they are open, the best free one elsewhere
  const out = []; for (const [i, c] of ['basic', 'medium', 'ultimate'].entries()) out.push([free ? 0 : PERSONS[who]?.spells[i], ...FREE[c], 1, 16, 23, 19].find(id => id && unlockAt(id) <= level && !out.includes(id)));
  out.push([1, 16, 23, 19].find(id => !out.includes(id))); return out;
}
export function force(who, level, many, seed, free) {
  const h = { ...heroOf({}), level, who, skills: setOf(who, level, free) }, p = { x: 0, y: 0, z: 0, yaw: 0 };
  const E = many ? [-2, 0, 2].map((x, i) => ({ id: 'e' + i, species: 'inkra', x, y: 0, z: 5 + i % 2, level })) : [{ id: 'raijin', species: 'inkra', boss: 'raijin', x: 0, y: 0, z: 5, level }];
  const F = createCombat({ player: p, enemies: E, stats: statsOf(h), seed }); let sum = 0, hurt = 0, next = 0, was = F.enemies.map(e => e.hp);
  for (let f = 0; f < 60 * 60 && !F.result; f++) {
    const e = F.enemies.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a)), d = Math.hypot(e.x - p.x, e.z - p.z), I = {};
    p.yaw = Math.atan2(e.x - p.x, e.z - p.z); if (d > 2.1 && !F.hero.dodge) { p.x += Math.sin(p.yaw) * 7 * DT; p.z += Math.cos(p.yaw) * 7 * DT; }
    if (F.t >= next && d < 3.6) { const id = F.stats.skills.slice(0, 3).find(id => usesNow(F, id) >= 1); if (id && !F.hero.action) { I.skill = id; next = F.t + .3; } else { I.attack = true; next = F.t + .25; } }
    F.step(I); F.enemies.forEach((e, i) => { if (e.hp < was[i]) sum += was[i] - e.hp; e.hp = was[i] = e.max; }); hurt += Math.max(0, F.hero.max - F.hero.hp); F.hero.hp = F.hero.max;
  }
  return { sum: sum / F.t, hurt: hurt / F.t, t: F.t };
}
if (import.meta.url === 'file://' + process.argv[1]) for (const many of [false, true]) { console.log(many ? 'three animals' : 'one giant'); for (const level of [1, 3, 5, 8, 12, 20, 40, 60]) {
  const all = Object.keys(PERSONS).concat('own').map(who => { let s = 0, h = 0; for (let i = 1; i <= seeds; i++) { const q = force(who, level, many, i * 7919); s += q.sum; h += q.hurt; } return [who, s / seeds, h / seeds]; }), mean = all.slice(0, 5).reduce((n, q) => n + q[1], 0) / 5;
  console.log(String(level).padStart(3), all.map(([w, s, h]) => `${w} ${(100 * s / mean).toFixed(0)}`).join('  '), ' damage/s', mean.toFixed(1)); } }
