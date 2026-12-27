// The same movement and combat clock on the phone and in the verifier.
// Terrain also carries the WORLD revision exported by the selected course.
import { createRace, newRunner } from '../sim.js';
import { poseCourse } from '../kit.js';
import { createCombat } from './rules.js';
import { combatGround } from './profile_ground.js';
import { brink } from './rt_brink.js';
import { rim } from './rt_rim.js'; // VESPER

import { HUNT_VERSION } from './profile_version.js';
export { HUNT_VERSION };
export const bad = (code = 'bad') => { throw Object.assign(new Error(code), { code }); };

export function fightPath(C, setup, player = newRunner('me'), live = null) {
  if (setup?.version !== HUNT_VERSION || setup.map !== C.seed || !setup.start || !Number.isFinite(setup.clock)) bad('old');
  const W = live || createRace({ course: C, runners: [player], countdown: 0 });
  W.t = setup.clock;
  poseCourse(C, W.t);
  // Start at rest. Never inherit a slide, launch velocity or a power from
  // exploration. Keep cosmetic fields, the checkpoint and collection counters.
  const runner = newRunner(player.id || 'me', player);
  for (const key of ['cp','falls','fallsHere','lights','gems','coins','hits']) runner[key] = player[key] || 0;
  Object.assign(player, runner, setup.start, { back: 0, calm: 0, trail: 0, nudge: 0, lift: null });
  const F = createCombat({ ...setup, player, ...combatGround(C) });
  const hold = rim(C, F.enemies); hold(player); // VESPER: his court has no way down while he fights
  const way = {}, stick = {}, hands = { [player.id]: stick };
  function steer(input, I) {
    I.jump = input.up && !F.hero.hover;
    I.slide = I.use = false;
    I.runScale = F.hero.speed || 1;
    I.x = F.hero.dodge ? 0 : input.x;
    I.z = F.hero.dodge ? 0 : input.z;
    if (!I.jump && !F.hero.hover) { brink(F.floor, player, I.x || 0, I.z || 0, way); I.x = way.x; I.z = way.z; } // PLAY: not off the island
  }
  function contact(input) {
    if (player.dead > 0 || !Number.isFinite(player.x + player.y + player.z)) bad('far');
    if (!F.result) hold(player); const r = F.step(input); if (!F.result) hold(player); return r;
  }
  function advance(input) {
    steer(input, stick);
    W.step(hands);
    W.ev.length = 0;
    return contact(input);
  }
  return { F, steer, contact, advance };
}
