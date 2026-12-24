// Stormbreak Isle · walking and fighting on one clock, the same on the phone and wherever a run is played again.
import { createRace, newRunner } from '../../sim.js';
import { poseCourse } from '../../kit.js';
import { combatGround } from '../../combat/profile_ground.js';
import { createTape } from '../../combat/profile_codec.js';
import { createField } from './field.js';
import { resume } from './cut.js';
import { rng, hash } from '../../echo/rules/rand.js';

const COUNT = ['lights', 'gems', 'coins', 'hits']; // only counted, never used by the rules of walking
export const PIECE = 60 * 90; // the longest piece between two cuts: a minute and a half, so the server plays it again well within its 2 seconds
// start: { x, y, z, yaw } · clock: the time of the moving things in the land (C) · state: from cut(), to go on from there
export function stormPath({ C, W: live = null, player = newRunner('me'), start = null, clock = 0, seed = 1, stats, companions = [], state = null }) {
  const W = live || createRace({ course: C, runners: [player], countdown: 0 });
  if (!state) {
    // Both begin with the same runner: nothing of a slide, a jump or a power from before. You keep your place and your speed.
    W.t = clock; W.R = rng(hash(seed, 0, 7)); W.puddles.length = 0; poseCourse(C, clock);
    const clean = newRunner(player.id, player); for (const k of COUNT) clean[k] = player[k] || 0;
    for (const k of Object.keys(player)) if (!(k in clean) && k !== 'remote') delete player[k]; // sim.js adds some while you walk
    Object.assign(player, clean, { vx: 0, vy: 0, vz: 0, ground: null }, start);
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
  let staged = null, count = 0;
  function prepare(input, I) { staged = tape.push(input); count++; steer(staged, I); }
  function contact() { const a = staged; staged = null; return a ? F.step(a) : F.result; }
  function advance(input) { prepare(input, stick); W.step(hands); W.ev.length = 0; return contact(); }
  function piece() { const text = tape.encode(); tape = createTape(PIECE); count = 0; return text; } // together with cut(), between two steps
  return { F, W, prepare, contact, advance, piece, get steps() { return count; },
    // A long stretch without a choice: time to cut in between. As soon as no blow is coming, so nobody sees it; at the end in any case.
    get due() { return count >= PIECE - 1 || count >= PIECE * .8 && !F.warnings.length && !F.fields.length && !F.hero.dodge && !F.hero.action; } };
}
