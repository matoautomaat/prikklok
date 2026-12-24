// Stormbreak Isle · the open hunt. The hero, the blows and the threats are those of web/sky/combat/; what is different is
// here: enemies come and go, there is no first opponent and no edge you may not cross, you may cast at nothing at all.
// No renderer, no clock, no network. Call step(input) once, right after each step of sim.js, and read F.events before the
// next one. Everything that must survive a cut (cut.js) is plain data; what is not plain hangs on `F.hooks`.
import { createCombat } from '../../combat/rules.js';
import { DT, dist, seek, spot, turn, yawTo } from '../../combat/rt_space.js';
import { assist } from '../../combat/rt_assist.js';
import { runFields } from '../../combat/rt_hits.js';
import { playHero } from '../../combat/rt_hero.js';
import { SKILLS } from '../../combat/rt_skills.js';
import { rng, hash } from '../../echo/rules/rand.js';
import { crowd } from './crowd.js';
import { runLines, guard } from './lines.js';

export { DT };
// Nobody in particular: there is no first opponent here until the boss wakes. (hit() looks at F.primary at every death.)
export const NOBODY = Object.freeze({ id: null, hp: 0, max: 1, rank: 0 });

// player: a runner of sim.js · stats: statsOf(hero) · floor and visible: combatGround(C) · seed: a whole number
export function createField({ player, stats, seed = 1, companions = [], floor, visible, lane = null }) {
  // One hero, made in one place. The animal is only there because a duel cannot be made without one; it never takes part.
  const F = createCombat({ player, stats, seed, companions, floor, visible, enemies: [{ species: 'vonkel', x: player.x, y: player.y, z: player.z + 9 }] });
  Object.assign(F, {
    enemies: [], primary: NOBODY, target: null, locked: false,
    lines: [], hooks: [], late: [], born: 0, cuts: 0, lane, calm: 0, // calm: seconds in which nobody begins a blow
    most: 2, gap: .55, room: 12, // so many blows at once, so long between two of them, so many alive at the same time
    rand: rng(hash(seed, 0)),
    step: input => step(F, input),
  });
  return F;
}

// Shock, arc, ice prison and shadow strike ask for a target. Without a good one they go to a point in the air: from there
// lightning still jumps to whoever is near it, so where you point is where it lands.
const AIMED = [1, 13, 15, 27];
function free(F, input) {
  const h = F.hero, a = h.action, wait = h.pending?.key || input.skill;
  const id = a && AIMED.includes(a.skill) ? a.skill : AIMED.includes(wait) ? wait : 0;
  if (!id) return undefined;
  const p = F.player, e = F.target, reach = SKILLS[id].range, yaw = a?.skill === id ? a.yaw : h.pending?.aim ?? F.aim;
  if (e?.hp && dist(p, e) <= reach && Math.abs(turn(yaw - yawTo(p, e))) <= .72) return undefined;
  const q = spot(p, yaw, reach * .72), y = F.floor(q.x, q.z, p.y);
  F.target = { ...q, y: Number.isFinite(y) ? y : p.y, yaw, id: 'air', hp: 1, max: 1, peaceful: true, reacts: {} };
  return e;
}

function step(F, input = {}) {
  F.events.length = 0;
  if (F.result) return F.result;
  F.t = ++F.frame * DT;
  if (input.escape) { still(F); return F.result = 'escape'; }
  if (F.calm > 0) F.calm = Math.max(0, F.calm - DT);
  seek(F, input);
  assist(F, input);
  for (const k of F.hooks) k.before?.(F, input);
  const real = free(F, input);
  playHero(F, input);
  if (F.target?.id === 'air') F.target = real ?? null;
  runFields(F);
  crowd(F);
  runLines(F);
  guard(F);
  // Upgrades and the run itself listen here. What they cause themselves (F.late) they hear one step later: so one upgrade
  // can feed the next, and nothing runs away within one step. The picture gets every event once, in F.events.
  const { late, events } = F, n = events.length;
  for (const k of F.hooks) {
    if (k.event) { for (const ev of late) k.event(F, ev); for (let i = 0; i < n; i++) k.event(F, events[i]); }
    k.step?.(F);
  }
  if (events.length > n || late.length) F.late = events.slice(n);
  // The dead lie a moment for the picture, then make room.
  for (let i = F.enemies.length - 1; i >= 0; i--) {
    const e = F.enemies[i];
    if (e.away || !e.hp && (e.lies = (e.lies ?? 1.6) - DT) <= 0) { F.enemies.splice(i, 1); if (F.target === e) F.target = null; }
  }
  settle(F);
  if (F.result) still(F);
  return F.result;
}

// Nothing hangs in the air any more: every blow that was coming and every field are gone.
export function still(F) {
  F.warnings.length = F.fields.length = 0;
  for (const e of F.enemies) { e.cue = e.move = null; e.windup = 0; e.lift = e.boss ? e.lift : 0; }
}

// sin, atan2 and hypot differ in the very last digit between an iPhone and the server. Put on a grid of a quarter of a
// millimetre after each step such a difference is gone before it can grow, and both see the same run.
const GRID = 4096, snap = n => Math.round(n * GRID) / GRID;
function settle(F) {
  const p = F.player;
  p.x = snap(p.x); p.z = snap(p.z); p.vx = snap(p.vx); p.vy = snap(p.vy); p.vz = snap(p.vz); p.yaw = snap(turn(p.yaw));
  if (!p.ground) p.y = snap(p.y);
  F.aim = snap(turn(F.aim));
  for (const e of F.enemies) {
    e.x = snap(e.x); e.y = snap(e.y); e.z = snap(e.z); e.yaw = snap(turn(e.yaw)); e.lift = snap(e.lift || 0);
    if (e.shove) { e.shove.yaw = snap(e.shove.yaw); e.shove.left = snap(e.shove.left); }
  }
}
