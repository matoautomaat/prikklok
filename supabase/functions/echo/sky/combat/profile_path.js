// The same movement and combat clock on the phone and in the verifier.
// Terrain also carries the WORLD revision exported by the selected course.
import { createRace, newRunner } from '../sim.js';
import { poseCourse } from '../kit.js';
import { createCombat } from './rules.js';
import { combatGround } from './profile_ground.js';
import { fellBy, fellOf, wellHit } from './rt_shared.js'; // TOGETHER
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
  Object.assign(player, runner, setup.start, { back: 0, calm: 0, trail: 0, nudge: 0, lift: null, breeze: null, firm: C.demon && setup.start.x < C.demon.LAKE.x + C.demon.LAKE.hx - 5 ? { ...setup.start } : null /* places/demon.js: here the lava lets you hop, also when the fight begins in the air; the same for the service, which does not know where you walked */ });
  const F = createCombat({ ...setup, player, ...combatGround(C) });
  const hold = rim(C, F.enemies); hold(player); // VESPER: his court has no way down while he fights
  const shared = [], struck = new Set(), own = {}; // TOGETHER: who a friend beat and in which step; who your blows reached; who fell by your own hand, and when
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
    const heard = fellOf(input.skill); if (heard >= 0) { if (!setup.friends) bad(); input = { ...input, skill: 0 }; } // only in the open world, with a ticket
    if (!F.result) hold(player); F.step(input); if (!F.result) hold(player);
    wellHit(F.events, struck); for (const e of F.events) if (e.type === 'death' && e.to?.id && e.to !== player) own[e.to.id] ??= F.frame;
    const e = heard >= 0 && fellBy(F, heard); if (e) shared.push({ id: e.id, tick: F.frame }); return F.result;
  }
  function advance(input) {
    steer(input, stick);
    W.step(hands);
    W.ev.length = 0;
    return contact(input);
  }
  return { friends: !!setup.friends, F, steer, contact, advance, shared, struck, own };
}
