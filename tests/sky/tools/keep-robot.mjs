// How hard is the demon castle? Two players of plain rules fight the yards and the lords with the real fight, no picture.  One command:
//   node tests/sky/tools/keep-robot.mjs                      yards dc1 dc2 dc3, a player of level 10
//   node tests/sky/tools/keep-robot.mjs dc1,dc2,knell 12 2 10     which places (or all), your level (or own: that of who stands there), gear 0..5, how many tries
// clumsy: walks up, hits, dodges now and then without looking, no spells.   careful: steps out of a blow that is coming, casts what is full (hand() of wicks-robot.mjs).
import '../../../web/sky/combat/rt_keep.js';
import { statsOf, heroOf } from '../../../web/sky/echo/rules/hero.js';
import { giantFor } from '../../../web/sky/echo/rules/hunt.js';
import { foesAt, YARDS } from '../../../web/sky/echo/rules/keep.js';
import { COURTS } from '../../../web/sky/echo/rules/keep_places.js';
import { openSetup } from '../../../web/sky/combat/profile_open.js';
import { fightPath } from '../../../web/sky/combat/profile_path.js';
import { HUNT_VERSION } from '../../../web/sky/combat/profile_version.js';
import { hand } from './wicks-robot.mjs';
import { makeCourse } from '../../../web/sky/places/castle.js';

const [where = 'dc1,dc2,dc3', lv = '10', tier = '2', tries = '10'] = process.argv.slice(2), C = makeCourse(), T0 = 1.8e12, all = [...YARDS, ...COURTS].sort((a, b) => a.level - b.level);
const slots = ['helmet', 'chest', 'gloves', 'boots', 'necklace', 'ring', 'artifact', 'cloak', 'offhand'], gear = Object.fromEntries(slots.map(k => [k, k + tier])); gear.weapon = 'sword' + tier;
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function fight(q, n, careful) {
  const lord = COURTS.includes(q), at = T0 + n * 90000 + 40000, foes = lord ? [giantFor({ lair: { id: q.id, at }, giants: {} }, q.id, at, {})] : foesAt(at, 'castle').filter(f => f.home === q.id); if (!foes.length) return null;
  const level = lv === 'own' ? q.level : +lv, stats = statsOf(Object.assign(heroOf({}), { level, gear, bag: Object.values(gear), found: Object.values(gear) }));
  const { F, advance } = fightPath(C, openSetup(C, { version: HUNT_VERSION, map: C.seed, seed: 5 + n, land: 'castle', animals: foes, stats }, { at, start: q.stand || { x: q.x + q.half - 1, y: q.y, z: q.z, yaw: -Math.PI / 2 }, animals: foes.map(f => ({ id: f.id, ...(lord ? { x: q.x, y: q.y, z: q.z, yaw: q.yaw } : { ...f.at, yaw: 0 }) })) }));
  for (let i = 0; i < 60 * 175 && !F.result; i++) {
    const p = F.player, e = F.enemies.filter(o => o.hp > 0).sort((a, b) => far(a, p) - far(b, p))[0] || F.primary;
    if (careful) { advance(hand(F)); continue; }
    const yaw = Math.atan2(e.x - p.x, e.z - p.z), go = far(e, p) > 2.2; advance({ x: go ? Math.sin(yaw) : 0, z: go ? Math.cos(yaw) : 0, aim: yaw, attack: i % 9 === 0, dodge: i % 52 === 0 });
  }
  return { win: F.result === 'win', t: F.t, left: Math.max(0, F.hero.hp) / F.hero.max };
}
for (const q of where === 'all' ? all : all.filter(o => where.split(',').includes(o.id))) for (const careful of [false, true]) {
  const l = Array.from({ length: +tries }, (_, n) => fight(q, n, careful)).filter(Boolean), won = l.filter(r => r.win), mean = (a, k) => a.length ? a.reduce((s, r) => s + r[k], 0) / a.length : 0;
  console.log(`${q.id.padEnd(8)} level ${String(q.level).padEnd(3)} ${careful ? 'careful' : 'clumsy '}  won ${won.length} of ${l.length}, ${Math.round(mean(l, 't'))} s, life left after a win ${won.length ? Math.round(100 * mean(won, 'left')) + '%' : '-'}`);
}
