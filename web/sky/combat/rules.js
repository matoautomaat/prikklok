// Wolkentuin · real-time field encounters. No renderer, wall clock or network state.
// sim.js owns ordinary movement. Call F.step(input) once immediately after each race
// step and deliver F.events before advancing again. The same calls replay on the server.
// A fight ends by winning, losing or walking away. Making friends is no part of it.
import { rng } from '../echo/rules/rand.js';
import { DT, seek } from './rt_space.js';
import { assist, companion } from './rt_assist.js';
import { enemy, foes } from './rt_threats.js';
import { away, jobs } from './rt_brain.js'; // BRAIN
import { runFields } from './rt_hits.js';
import { stepSpells, chargeStart, finish } from './rt_spells.js'; // SPELLS
import { needOf, storeOf } from '../echo/rules/spells.js'; // BAG
import { carryIn, mirrorIn } from './rt_carry.js'; // CARRY
import { bring } from './rt_does_mirror.js'; // MIRROR
import { tricks } from './rt_tricks.js'; // REWARD
import { rhythm } from './rt_beat.js'; // BEAT
import { breathe } from './rt_breath.js';
import { guests } from './rt_guests.js'; // WICKS
import { GIANTS } from './rt_kits.js'; // PERIL
import { ID as DUELLIST } from './rt_duel_table.js'; // DUEL
import { STARTER } from './rt_skills.js';
import { preview, playHero } from './rt_hero.js';
export { TIMING } from './rt_hero.js';
export { contains } from './rt_space.js';
export { STARTER, SKILLS, REACTIONS } from './rt_skills.js';

// How long a fight may last, in steps of 1/60 s: five minutes with a giant (it rests between its blows and has three acts), four with a lord of the castle, two with any other animal.
// What the service can check quickly, also on the mountain (giants-longest.test.mjs). MAX_STEPS is the longest of them. Who tells the time to the player reads stepsOf(F), never a number of its own.
export const GIANT_STEPS = 5 * 60 * 60, LORD_STEPS = 4 * 60 * 60, SHORT = 2 * 60 * 60, MAX_STEPS = GIANT_STEPS;
export const stepsOf = F => F.horde?.keep && F.horde.boss ? LORD_STEPS : (GIANTS[F.primary?.boss] || F.primary?.boss === DUELLIST) && F.primary.life === undefined ? GIANT_STEPS : SHORT; // life: a room of Lantern Deep

const defaults = {
  hp: 100, level: 1, attack: 1, defence: 0, crit: .05, critDamage: 1.5, attackSpeed: 1, speed: 1, cdr: 0, elemental: 0,
  resist: 0, leech: 0, staggerResist: 0, family: 'sword', perk: null, shield: false, mastery: {}, ranks: {}, skills: STARTER,
};

export function createCombat({ player, enemies, companions = [], stats = {}, seed = 1, nonlethal = false, charge = null, at = null /* MIRROR: when it begins, in the time of the world */, horde = null /* WICKS */, keep = null /* the demon castle: rt_keep.js */, inside = false /* SIGHT: between the walls of a house */,
  visible = () => true, floor = (x, z, y) => y } = {}) {
  const st = { ...defaults, ...stats }, shield = st.shield ? 9 + (st.guard || 0) : 0; // BAG
  const hero = {
    hp: st.hp, max: st.hp, shield, shieldMax: shield, action: null, left: null, combo: 0, comboTime: 0, dodge: 0, dodgeCd: 0, stride: 1, slip: null, evadeStick: undefined, /* EVADE */
    protection: 0, hover: 0, flight: null, safe: 0, slipped: 0, gather: 0, calm: 0, beat: null /* CHAIN */, speed: st.speed, cd: {}, overcharge: 0, answer: 0, // DODGE
    charge: chargeStart(st.skills, st.cdr, st.start) /* BAG */, full: {}, gems: {} /* CHARGES */, prime: {}, ward: null, rage: null, still: null, storm: null, cloud: null, hidden: 0, gust: 0, // SPELLS
  };
  { const had = carryIn(st, charge); for (const id in had) had[id] = Math.min(needOf(+id, st.cdr, st.up?.[id]) * storeOf(+id, st.up?.[id]), had[id] + (st.start || 0)); Object.assign(hero.charge, had); } // CARRY: what you still had; BAG: and your head start
  const pack = enemies.some(e => e.pack); // BRAIN: real neighbours together, not an animal with its Echo
  const hostiles = (pack ? jobs(enemies) : enemies).map(enemy);
  if (horde) { st.skills = st.skills.slice(); st.ranks = { ...st.ranks }; } else if (!hostiles.length || hostiles[0].peaceful) throw new Error('A confirmed opponent is required');
  for (const id of st.skills) hero.full[id] = hero.charge[id] > 0 ? 1 : 0;
  const F = {
    player, hero, enemies: hostiles, primary: hostiles[0], target: hostiles[0], aim: player.yaw || 0, locked: false,
    companions: companions.slice(0, 3).map(companion),
    stats: st, pack, seed, rand: rng(seed), floor, visible, nonlethal, result: null,
    at, inside, t: 0, frame: 0, quiet: 0, hold: false, warnings: [], fields: [], events: [], aids: [],
    preview: (id, aim) => preview(F, id, aim),
    step(input = {}) {
      if (F.wait) return null; // WICKS: a choice lies open, nothing moves
      F.events.length = 0;
      if (F.result) return F.result;
      F.t = ++F.frame * DT;
      if (F.finale) { finish(F); if (F.result) { F.warnings.length = F.fields.length = 0; return F.result; } } // FINALE (rt_finale.js): its film is over, the last blow falls
      if (input.escape || F.frame >= stepsOf(F) && !F.practice || !F.practice && !horde && away(F, input)) { // HANDS: the practice figure (practice.js) has no end of its own
        F.warnings.length = F.fields.length = 0;
        F.result = 'escape';
        return F.result;
      }
      seek(F, input);
      assist(F, input);
      playHero(F, input); if (F.finale) return null; // FINALE: from here nothing moves until its film is over
      stepSpells(F); if (F.finale) return null;
      runFields(F); if (F.finale) return null;
      foes(F); if (F.finale) return null;
      rhythm(F); // BEAT
      tricks(F); if (F.finale) return null; // REWARD
      if (horde) { F.horde.gifts(); F.horde.step(); } else if (keep) F.horde.step(); // WICKS
      if (F.result) F.warnings.length = F.fields.length = 0; else breathe(F);
      return F.result;
    },
  };
  if (horde) guests.openHorde(F, horde); else if (keep) guests.openKeep(F, keep); // WICKS
  seek(F, {}); bring(F, mirrorIn(charge, at)); // MIRROR: who still walked with you fights along
  return F;
}
