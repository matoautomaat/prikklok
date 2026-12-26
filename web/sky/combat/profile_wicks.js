// THE HUNDRED WICKS: the halls for the fight: the floor, the pillars, and one hall played again from its recording. The phone and the service use
// exactly these functions. The crowd: rt_horde.js. The run: echo/rules/wicks.js.
//   courseOf(plan) -> the course · ticketOf(run, load) -> the ticket of the hall the run stands before · setupOf(ticket) -> what fightPath needs
//   endHall(ticket, tape, picks, n) -> { result, hp, tick, run, charge }
import { createKit } from '../kit.js';
import { fightPath, HUNT_VERSION, bad } from './profile_path.js';
import { decodeTape } from './profile_codec.js';
import { MAX_STEPS } from './rules.js';
import './rt_horde.js'; // the demons come along with whoever needs a hall (rt_guests.js)
import { carryOut } from './rt_carry.js';
import { hallOf, strengthOf } from '../echo/rules/wicks.js';

import { AT, DOOR } from './profile_depths.js';
export const START = 10; // the halls stand where the rooms of Lantern Deep stand
// half: from the middle to a wall. pillars: [x, z, r]
export const PLANS = [
  { half: 12, pillars: [] },
  { half: 12, pillars: [[-6, 0, .7], [6, 0, .7]] },
  { half: 12, pillars: [[-6, -6, .6], [6, -6, .6], [-6, 6, .6], [6, 6, .6]] },
  { half: 12, pillars: [[0, -2, 1.1]] },
  { half: 12, pillars: [[-7, 3, .7], [7, -3, .7]] },
  { half: 12, pillars: [[-4, -5, .6], [4, -5, .6], [0, 4, .6]] },
];
export const mapOf = plan => 72000 + plan;
const HALL = 5;
export function courseOf(plan) {
  const L = PLANS[plan]; if (!L) bad();
  const K = createKit({ seed: mapOf(plan) }), { x, y, z } = AT, h = L.half, wall = (a, b, hx, hz) => K.box(x + a, y + 6, z + b, hx, hz, { h: 8, through: { on: true } /* the lens looks through them */, look: 'none' });
  const floor = K.box(x, y, z, h, h, { h: 2, look: 'none', surf: 'normal' });
  K.box(x, y, z - h - HALL / 2, DOOR + .2, HALL / 2, { h: 2, look: 'none' });
  K.checkpoint(floor, z + h - START);
  const side = (h - DOOR) / 2 + .5, mid = DOOR + side;
  wall(-h - .5, 0, .5, h + 1); wall(h + .5, 0, .5, h + 1); wall(0, h + .5, h + 1, .5);
  wall(-mid, -h - .5, side, .5); wall(mid, -h - .5, side, .5);
  wall(-DOOR - .7, -h - HALL / 2 - .5, .5, HALL / 2 + .5); wall(DOOR + .7, -h - HALL / 2 - .5, .5, HALL / 2 + .5); wall(0, -h - HALL - .5, 2.5, .5);
  const gate = wall(0, -h - .5, DOOR, .5);
  for (const [a, b, r] of L.pillars) K.cyl(x + a, y + 5, z + b, r, { h: 7, look: 'none' });
  const C = K.seal({ finish: { x, y, z: z - 9999 }, sea: () => y - 40, wide: 60 });
  C.seed = mapOf(plan); C.gate = gate; C.half = h; C.open = true; C.key = 'wicks';
  C.start = { x, y, z: z + h - START, yaw: Math.PI };
  return C;
}
export function ticketOf(run, load) { const T = hallOf(run, load); return { ...T, version: HUNT_VERSION, map: mapOf(T.plan), stats: strengthOf(run), hp: run.hp, charge: run.charge, run }; }
export function setupOf(T) {
  if (T?.version !== HUNT_VERSION || T.map !== mapOf(T.plan)) bad('old');
  const { x, y, z } = AT, L = PLANS[T.plan];
  return { version: T.version, map: T.map, seed: T.seed, clock: 0, nonlethal: false, stats: T.stats, charge: T.charge, hp: T.hp, companions: [], enemies: [], start: { x, y, z: z + L.half - START, yaw: Math.PI, vx: 0, vz: 0 },
    horde: { ...T, at: { x, y, z }, half: L.half, pillars: L.pillars } };
}
// What the run is after a hall: the same words on the phone and on the service.
export function after(F) {
  const { seed, stage, hall, level, xp, offers, gifts, skills, ranks, weapon, coat, charm, coins, fallen, rolls, sign } = F.result === 'win' ? F.horde.next() : F.run;
  return { seed, stage, hall, level, xp, offers, gifts: { ...gifts }, skills: skills.slice(), ranks: { ...ranks }, weapon, coat, charm, coins, fallen, rolls, sign, hp: F.hero.hp, charge: carryOut(F) };
}
// Played again. picks: what was chosen, in order, one figure a choice; each counts at the very moment the choice lay open.
export function endHall(T, tape, picks, maxSteps) {
  const limit = Math.min(maxSteps, MAX_STEPS); if (!(limit >= 1) || typeof picks !== 'string' || !/^\d{0,60}$/.test(picks)) bad();
  const inputs = decodeTape(tape, limit), { F, advance } = fightPath(courseOf(T.plan), setupOf(T)); let n = 0;
  for (const input of inputs) {
    if (F.result) bad();
    if (input.skill && !F.stats.skills.includes(input.skill)) bad();
    advance(input);
    while (F.wait && !F.result) if (n >= picks.length || !F.pick(+picks[n++])) bad();
  }
  if (n !== picks.length) bad();
  return { result: F.result, hp: F.hero.hp, tick: F.frame, run: after(F), charge: carryOut(F) };
}
export { AT, HUNT_VERSION };
