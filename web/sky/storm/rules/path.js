// Stormbreak Isle · walking and fighting on one clock, the same on the phone and wherever a run is played again.
import { createRace, newRunner } from '../../sim.js';
import { poseCourse } from '../../kit.js';
import { combatGround } from '../../combat/profile_ground.js';
import { createTape, decodeTape } from '../../combat/profile_codec.js';
import { createField } from './field.js';
import { resume } from './cut.js';

export const PIECE = 60 * 60 * 5; // the longest piece between two cuts: five minutes
// start: { x, y, z, yaw } · clock: the time of the moving things in the land (C) · state: from cut(), to go on from there
export function stormPath({ C, W: live = null, player = newRunner('me'), start = null, clock = 0, seed = 1, stats, companions = [], state = null }) {
  const W = live || createRace({ course: C, runners: [player], countdown: 0 });
  if (!state) {
    W.t = clock; poseCourse(C, clock);
    if (start) Object.assign(player, { vx: 0, vy: 0, vz: 0, ground: null }, start); // no start: you simply walked in, and walk on
  }
  const F = createField({ player, stats: state?.stats || stats, seed: state?.seed ?? seed, companions: state?.companions || companions, ...combatGround(C) });
  if (state) { resume(F, W, state); poseCourse(C, W.t); }
  const stick = {}, hands = { [player.id]: stick };
  let tape = createTape(PIECE);
  // main.js drives W.step itself: prepare() before it, contact() after it. Without a picture advance() does all three.
  function steer(input, I) {
    const h = F.hero;
    I.jump = input.up && !h.hover; I.slide = I.use = false; I.runScale = h.speed || 1;
    I.x = h.dodge ? 0 : input.x; I.z = h.dodge ? 0 : input.z;
  }
  let staged = null;
  function prepare(input, I) { staged = tape.push(input); steer(staged, I); }
  function contact() { const a = staged; staged = null; return a ? F.step(a) : F.result; }
  function advance(input) { prepare(input, stick); W.step(hands); W.ev.length = 0; return contact(); }
  function piece() { const text = tape.encode(); tape = createTape(PIECE); return text; } // call right after cut()
  return { F, W, prepare, contact, advance, piece };
}
// One piece again, from its state: gives the run as it stands at the end, without making the cut.
export function again({ C, state, setup, tape, hooks = () => {} }) {
  const P = stormPath({ C, state, ...setup });
  hooks(P.F, P.W);
  for (const input of decodeTape(tape, PIECE, PIECE)) { if (P.F.result) throw Object.assign(new Error('bad'), { code: 'bad' }); P.advance(input); }
  return P;
}
