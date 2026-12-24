// Bespoke body cues on the existing species rigs. Field displacement comes from the
// simulation, so no clip is allowed to jump forward out of its own lane.
import { compile } from '../echo/beasts/_move.js';
import { DT } from './rt_space.js';
import { heldBack, late, poseOf, recoverOf } from './view_moves.js';

const prepare = {
  charge: { sq: -.13, pitch: 16, np: 17, hp: -14, ear: -32, tail: 25, w: 17, fwd: -.12, y: -.1 },
  breath: { sq: .08, pitch: -9, np: -16, hp: 5, open: .68, w: 13, ear: -12, tail: -8 },
  beam: { y: .04, pitch: -12, np: -19, hp: 28, w: 38, wf: -.88, wt: -13, open: .32, ap: -14 },
  bolt: { y: -.047, lean: 8, twist: -18, hp: 15, hlz: -.08, ap: 34, ae: 65, ear: 21 },
  tail: { twist: 29, yaw: -36, taily: -68, tail: 23, lean: -18, hp: 16, hr: -16 },
  meteor: { up: .12, sq: .08, hp: -29, np: -18, open: 1, ear: 26, w: 29, tail: -13 },
  slam: { up: .58, sq: .11, pitch: -16, ap: 133, w: 24, hfy: .13, hz: -.18, fy: .16, fz: .14 },
  wave: { y: -.12, sq: -.14, hp: 14, w: -23, wf: .24, ap: -20, ear: 14, fz: -.08 },
  blast: { sq: .14, up: .08, np: -18, hp: -21, w: 32, wf: -.71, ear: 16, as: 45 },
  // The world simulation already lifts a diving body. Fold the legs up to it.
  dive: { w: 34, wf: -.49, np: 16, pitch: 21, ear: -20, fy: .12, hfy: .11, tail: -16 },
  pool: { y: -.09, np: 32, hr: 18, hy: -11, jaw: 13, ear: 24, tail: 18 },
};
const strike = {
  charge: { sq: .03, y: -.042, fwd: 0, pitch: 7, np: 22, hp: -12, ear: -18, w: -17, open: .75, tail: -4 },
  tail: { twist: -23, yaw: 32, taily: 45, lean: 13, tail: 17, fwd: .06, hp: -9, hr: 12 },
  slam: { up: 0, sq: -.16, y: -.1, pitch: 19, hp: 11, ear: 16, w: -14, fy: 0, hfy: 0, ap: 28, open: .81 },
  dive: { y: -.1, sq: -.11, pitch: 28, w: -38, ear: 11, hp: -13, fy: 0, hfy: 0, tail: 23, wf: .05 },
  beam: { y: 0, pitch: 8, np: 12, hp: -15, w: -18, wf: -.26, wt: 17, open: 1, ap: 41 },
  breath: { sq: -.07, fwd: .07, pitch: 15, np: 19, hp: -21, open: 1, w: -16, ear: -29, tail: 19 },
  bolt: { y: .016, lean: -5, twist: 22, hp: -8, ap: 92, ae: 9, ear: -23, open: .63 },
  meteor: { up: 0, sq: -.075, pitch: 11, hp: 26, np: 12, open: .61, ear: -27, w: -38, tail: 14 },
  wave: { y: .063, sq: .086, pitch: -9, hp: -12, w: 36, wf: -.53, ap: 83, ear: -21 },
  blast: { up: 0, sq: -.082, np: 22, hp: -4, w: -21, wf: .08, ear: -23, as: 88, open: .89 },
  pool: { y: .03, np: -16, hp: -13, hr: -8, hy: 8, jaw: 0, open: .82, ear: -17, tail: 8 },
};
const casts = {};
for (const [move, cue] of Object.entries(prepare)) {
  // The eyes lead the load. Shoulders and spine change direction before the
  // ears, tail and wing tips. Return the body to neutral in the recovery opening.
  const sweep = move === 'tail', air = move === 'slam' || move === 'dive';
  casts[move] = compile({ dur: 1.55, at: 1, mood: 'keen', keys: [
    [.16, { y: air ? -.09 : -.043, np: 9, glow: .23, ear: 11, wide: .36 }, 'out'],
    [.42, { hp: (cue.hp || 0) * .76, np: (cue.np || 0) * .73, ear: (cue.ear || 0) * .83, wide: .12 }, 'io'],
    [.78, { ...cue, glow: .92 }, 'io'],
    [.86, { ...cue, glow: 1.12 }, 'out'],
    [1, { ...strike[move], glow: 1.3, wide: .35 }, 'io'],
    [1.08, { tail: sweep ? 7 : 19, taily: sweep ? 73 : 0, ear: -19, glow: .84 }, 'out'],
    [1.25, { sq: .023, y: 0, np: 8, hp: 11, w: 5, glow: .17, open: .1, wide: 0 }, 'io'],
    [1.55, {}, 'io'],
  ] });
}
// MARKS: a run is read from the body, not from a lane on the floor. It looks at you, sets its front feet, and at .37, where it can no longer
// turn (rt_kits.js), it stands low with its weight behind them. Then only the weight goes further back, and at 1 it is let go.
casts.charge = compile({ dur: 1.55, at: 1, mood: 'keen', keys: [
  [.12, { y: .05, sq: .06, np: -14, hp: 8, ear: 16, glow: .2, wide: .4 }, 'out'],
  [.36, { y: -.16, sq: -.1, pitch: 13, np: 16, hp: -16, ear: -26, fwd: -.08, fz: .16, fx: .05, hz: .05, tail: 22, w: 14, glow: .6, wide: .1 }, 'snap'],
  [.58, { y: -.15, sq: -.12, pitch: 17, np: 18, hp: -18, ear: -32, fwd: -.17, fz: .25, fx: .06, hz: .1, tail: 34, w: 19, glow: .85 }, 'io'],
  [.86, { y: -.19, sq: -.16, pitch: 20, np: 20, hp: -20, ear: -36, fwd: -.24, fz: .31, fx: .06, hz: .12, tail: 42, w: 22, glow: 1.12 }, 'io'],
  [1, { ...strike.charge, glow: 1.3, wide: .35 }, 'in'],
  [1.08, { tail: 19, ear: -19, glow: .84 }, 'out'], [1.25, { sq: .023, y: 0, np: 8, hp: 11, w: 5, glow: .17, open: .1, wide: 0 }, 'io'], [1.55, {}, 'io'],
] });
// Its bar is full, or it has lost: it sits down in the way of its own kind. How it staggers there, with its head going round
// and stars about it, lies on top of this (view_impact.js, layer).
const slump = compile({ dur: .5, hold: true, blend: .14, mood: 'worried', keys: [
  [.12, { pitch: -9, hp: -10, w: 20 }, 'snap'], [.5, { y: -.12, pitch: 8, hp: 12, w: -20, ear: -20 }, 'out'],
] });
export function sink(B) { if (B.body) begin(B, B.body.form.acts.sit || slump, 'catch-breath'); }
// The last blow: down with its whole weight, eyes shut. The way it goes over and what it leaves behind: view_impact.js.
export function fall(B) { if (B.body) begin(B, B.body.form.acts.faint || slump, 'catch-breath'); }

const cues = new WeakMap(); // which blow the body is busy with: the same one twice is two blows
function begin(B, clip, name, again = false) {
  if (B.now === clip && !again) return;
  // A contact can arrive in the same picture that starts the tell. Move that
  // hit to the rig's additive layer before the authored cue takes its place.
  const hit = B.what === 'hit' && !B.time;
  B.stop(); B.start(clip, name);
  if (hit) B.do('hit');
}

// own: the clip of an opening that belongs to one kind only (view_tells.js).
export function express(B, e, shape, dt, own) {
  if (!B.body) return;
  const wind = e.windup || 0, move = shape?.move || e.move, now = poseOf(B, e) || own || casts[move], quick = !!e.cue?.light;
  const duration = e.cue?.duration || 1;
  const released = Math.max(0, (e.cue?.t || 0) - duration);
  B.glow(Math.max(wind * (quick ? .4 : .68) * Math.max(0, 1 - released * 3), e.shock ? .42 : 0));
  B.mood(e.stun ? 'worried' : 'keen');
  if (wind > 0 && wind < 1 && now && !e.stun) {
    const again = e.cue && cues.get(B) !== e.cue; if (again) cues.set(B, e.cue);
    begin(B, now, 'anticipate', again);
    // Interpolate between fixed steps, corrected against the simulation clock
    // each picture. beasts.tick adds dt once just before sampling the clip.
    const part = !own && heldBack(e) ? late(wind) : 0; // it seems to go, and draws in again
    const next = part || Math.min(wind, Math.max(wind - DT / duration, B.time + dt / duration));
    B.time = Math.max(0, next - dt);
  } else if (e.broken) {
    sink(B);
  } else if (B.what === 'catch-breath' || B.what === 'anticipate' && (e.stun || B.time < .8)) {
    B.do('idle');
  } else if (B.what === 'anticipate' && B.time < 1) {
    // Waves and pools remain dangerous after the creature has finished casting.
    // Land the strike on the impact frame, then let its own recovery clock run.
    B.time = Math.max(B.time, 1 - dt);
  } else if (!e.stun && !e.cue && e.open > .12 && (!B.now || B.what === '' || B.what === 'anticipate' && B.time > 1.24)) begin(B, recoverOf(B), 'recover'); // the whole string is out: you come in now
  else if (B.what === 'recover' && (e.stun || !(e.open > 0) || e.cue)) B.do('idle');
}
