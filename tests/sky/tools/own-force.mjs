// Is nobody much stronger than somebody else? The same simple player for all five and for a hero you made: strikes, and casts what is full.
//   node tests/sky/tools/own-force.mjs [seeds] [best]     a number: damage a second against 100 for the average of the five. One giant, and three animals at once.
//   best: with every spell open to everybody, the strongest three each of them can choose, beside his own three
// A program, not a person: a comparison, never a promise.
import { heroOf, statsOf, setFor, unlockAt, PERSONS } from '../../../web/sky/echo/rules/hero.js';
import { SPELLS, classOf } from '../../../web/sky/echo/rules/spells.js';
import { createCombat } from '../../../web/sky/combat/rules.js';
import { usesNow } from '../../../web/sky/combat/rt_spells.js';
const seeds = +process.argv[2] || 3, DT = 1 / 60, FREE = { basic: [21, 1, 16], medium: [54, 29, 23, 19], ultimate: [49, 53] };
export function setOf(who, level, free = false) { // his own three where they are open, the best free one elsewhere
  const out = []; for (const [i, c] of ['basic', 'medium', 'ultimate'].entries()) out.push([free ? 0 : PERSONS[who]?.spells[i], ...FREE[c], 1, 16, 23, 19].find(id => id && unlockAt(id) <= level && !out.includes(id)));
  out.push([1, 16, 23, 19].find(id => !out.includes(id))); return out;
}
// real: nothing is filled up again, so healing counts: won or not, seconds, share of life left
export function force(who, level, many, seed, free, real, only = null, tell = false, beat = .25 /* seconds between two presses of the robot */) {
  const h = { ...heroOf({}), level, who, skills: setOf(who, level, free) }, p = { x: 0, y: 0, z: 0, yaw: 0 };
  const E = many ? [-2, 0, 2].map((x, i) => ({ id: 'e' + i, species: 'inkra', x, y: 0, z: 5 + i % 2, level })) : [{ id: 'raijin', species: 'inkra', boss: 'raijin', x: 0, y: 0, z: 5, level }];
  const F = createCombat({ player: p, enemies: E, stats: { ...statsOf(h), ...(only && { skills: only }) }, seed }); const by = {}; let sum = 0, hurt = 0, next = 0, tried = 0, was = F.enemies.map(e => e.hp);
  for (let f = 0; f < 60 * 60 && !F.result; f++) {
    const e = F.enemies.filter((e, i) => e.hp > 0 || !real).reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a)), d = Math.hypot(e.x - p.x, e.z - p.z), I = {};
    p.yaw = Math.atan2(e.x - p.x, e.z - p.z); if (d > 2.1 && !F.hero.dodge) { p.x += Math.sin(p.yaw) * 7 * DT; p.z += Math.cos(p.yaw) * 7 * DT; }
    if (F.t >= next && d < 3.6) { const id = F.stats.skills.slice(0, 3).reverse().find(id => id !== tried && usesNow(F, id) >= 1 && (id !== 25 || F.hero.hp < F.hero.max * .85)); if (id && !F.hero.action && !F.hero.rage /* a bear knows only its claws */) { I.skill = tried = id; next = F.t + .3; } else { I.attack = true; next = F.t + beat; tried = 0; } }
    if (!F.hero.flight) p.ground = true; F.step(I); if (tell) for (const e of F.events) { const k = e.type === 'cast' ? 'cast' + e.skill : e.type === 'hit' ? (e.skill || 0) : 0; if (k !== 0 || e.type === 'hit') by[k] = Math.round((by[k] || 0) + (e.type === 'hit' ? e.amount || 0 : 1)); } F.enemies.forEach((e, i) => { if (e.hp < was[i]) sum += was[i] - e.hp; if (real) was[i] = e.hp; else e.hp = was[i] = e.max; }); hurt += Math.max(0, F.hero.max - F.hero.hp); if (!real) F.hero.hp = F.hero.max;
  }
  return { by, sum: sum / F.t, hurt: hurt / F.t, t: F.t, won: F.result === 'win', left: F.hero.hp / F.hero.max };
}
// Every spell is for everybody: the best three he can choose at this level. From his own set, one place at a time, until nothing is better.
const damage = (who, level, set, n, step = 7919) => { let s = 0; for (const many of [false, true]) for (let i = 1; i <= n; i++) s += force(who, level, many, i * step, false, false, set).sum / (many ? 1.4 : 1); return s / n; };
export function bestOf(who, level, n = 2) {
  let set = setOf(who, level), top = damage(who, level, set, n, 4801), was = 0;
  for (let round = 0; round < 3 && top > was; round++) { was = top; for (const at of [2, 1, 0]) for (const id of Object.keys(SPELLS).map(Number)) {
    if (unlockAt(id) > level || set.includes(id)) continue; const next = set.map((q, i) => i === at ? id : q); if (next.filter(q => classOf(q) === 'ultimate').length > 1) continue;
    const d = damage(who, level, next, n, 4801); if (d > top * 1.005) { top = d; set = next; } } }
  return set;
}
const main = import.meta.url === 'file://' + process.argv[1], best = process.argv.includes('best');
if (main && best) for (const level of [5, 8, 12, 20, 60]) { // against the average of the five with their own three
  const mean = Object.keys(PERSONS).reduce((n, who) => n + damage(who, level, setOf(who, level), seeds), 0) / 5; console.log('level ' + level + ': own three, best three (measured with other seeds than it was looked for)');
  for (const who of Object.keys(PERSONS).concat('own')) { const set = bestOf(who, level); console.log('  ' + who.padEnd(7), (100 * damage(who, level, setOf(who, level), seeds) / mean).toFixed(0).padStart(4), (100 * damage(who, level, set, seeds) / mean).toFixed(0).padStart(5), ' ' + set.slice(0, 3)); } }
if (main && !best) for (const many of [false, true]) { console.log(many ? 'three animals' : 'one giant'); for (const level of [1, 3, 5, 8, 12, 20, 40, 60]) {
  const all = Object.keys(PERSONS).concat('own').map(who => { let s = 0, h = 0; for (let i = 1; i <= seeds; i++) { const q = force(who, level, many, i * 7919); s += q.sum; h += q.hurt; } return [who, s / seeds, h / seeds]; }), mean = all.slice(0, 5).reduce((n, q) => n + q[1], 0) / 5;
  console.log(String(level).padStart(3), all.map(([w, s, h]) => `${w} ${(100 * s / mean).toFixed(0)}`).join('  '), ' damage/s', mean.toFixed(1)); } }
if (main && !best) { console.log('real fights: won % / seconds / life left %'); for (const level of [3, 8, 12, 20, 40, 60]) console.log(String(level).padStart(3), Object.keys(PERSONS).concat('own').map(who => { let w = 0, t = 0, l = 0, n = 0; for (const many of [false, true]) for (let i = 1; i <= seeds * 3; i++) { const q = force(who, level, many, i * 7919, false, true); n++; w += q.won; t += q.t; l += q.left; } return `${who} ${(100 * w / n).toFixed(0)}/${(t / n).toFixed(1)}/${(100 * l / n).toFixed(0)}`; }).join('   ')); }
