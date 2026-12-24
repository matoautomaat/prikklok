// Wolkentuin · real-time field encounters. No renderer, wall clock or network state.
// sim.js owns ordinary movement. Call F.step(input) once immediately after each race
// step and deliver F.events before advancing again. The same calls replay on the server.
import { rng } from '../echo/rules/rand.js';
import { DT, dist, seek } from './rt_space.js';
import { assist, companion } from './rt_assist.js';
import { enemy, foes } from './rt_threats.js';
import { runFields } from './rt_hits.js';
import { STARTER } from './rt_skills.js';
import { preview, playHero } from './rt_hero.js';
export { TIMING } from './rt_hero.js';
export { contains } from './rt_space.js';
export { STARTER, SKILLS, REACTIONS } from './rt_skills.js';

export const MAX_STEPS = 2 * 60 * 60; // Two active minutes: what the service can check quickly, also on the mountain.

const defaults = {
  hp: 100, level: 1, attack: 1, defence: 0, crit: .05, critDamage: 1.5, attackSpeed: 1, speed: 1, cdr: 0, elemental: 0,
  resist: 0, leech: 0, staggerResist: 0, family: 'sword', perk: null, shield: false, mastery: {}, skills: STARTER,
};

export function createCombat({ player, enemies, companions = [], stats = {}, seed = 1, nonlethal = true,
  visible = () => true, floor = (x, z, y) => y } = {}) {
  const st = { ...defaults, ...stats }, shield = st.shield ? 9 : 0;
  const hero = {
    hp: st.hp, max: st.hp, shield, shieldMax: shield, action: null, left: null, combo: 0, comboTime: 0, dodge: 0, dodgeCd: 0,
    protection: 0, hover: 0, flight: null, fire: 0, safe: 0, speed: st.speed, cd: {}, counter: 0, reflect: 0, clones: 0, overcharge: 0,
  };
  const hostiles = enemies.map(enemy);
  if (!hostiles.length || hostiles[0].peaceful) throw new Error('A confirmed opponent is required');
  const F = {
    player, hero, enemies: hostiles, primary: hostiles[0], target: hostiles[0], aim: player.yaw || 0, locked: false,
    companions: companions.slice(0, 3).map(companion),
    stats: st, seed, rand: rng(seed), floor, visible, nonlethal, capturing: false, result: null,
    t: 0, frame: 0, warnings: [], fields: [], events: [],
    preview: (id, aim) => preview(F, id, aim),
    capture(ok) {
      F.capturing = false;
      if (F.result || !F.primary.canCapture) return false;
      if (ok) { F.result = 'capture'; F.warnings.length = F.fields.length = 0; }
      else { hero.safe = 1; hero.action = hero.pending = null; }
      return true;
    },
    step(input = {}) {
      F.events.length = 0;
      if (F.result || F.capturing) return F.result;
      F.t = ++F.frame * DT;
      if (input.escape || F.frame >= MAX_STEPS || dist(player, F.primary) > 24) {
        F.warnings.length = F.fields.length = 0;
        F.result = 'escape';
        return F.result;
      }
      seek(F, input);
      assist(F);
      playHero(F, input);
      runFields(F);
      foes(F);
      const e = F.primary;
      const ready = e.boss ? e.phase === 3 && e.hp <= .3 * e.max : e.hp <= .3 * e.max || e.broken;
      e.canCapture = !!(e.capturable && !F.result && ready && dist(player, e) <= 10 && visible(player, e));
      if (F.result) F.warnings.length = F.fields.length = 0;
      return F.result;
    },
  };
  seek(F, {});
  return F;
}
