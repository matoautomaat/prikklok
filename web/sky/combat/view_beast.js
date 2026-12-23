// Bespoke body cues on the existing species rigs. Field displacement comes from the
// simulation, so no clip is allowed to jump forward out of its own lane.
import { compile } from '../echo/beasts/_move.js';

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
  dive: { up: .76, w: 34, np: 16, pitch: 21, ear: -20, fy: .12, tail: -16 },
  pool: { y: -.09, np: 32, hr: 18, hy: -11, jaw: 13, ear: 24, tail: 18 },
};
const strike = {
  charge: { pitch: -7, np: 22, hp: -12, ear: -18, w: -17, open: .75 },
  tail: { twist: -23, yaw: 39, taily: 60, lean: 13, tail: 17, fwd: .09 },
  slam: { sq: -.16, y: -.1, pitch: 19, hp: 11, ear: 16, w: -14, fy: 0 },
  dive: { y: -.1, sq: -.11, pitch: 28, w: -38, ear: 11, hp: -13 },
};
const casts = {};
for (const [move, cue] of Object.entries(prepare)) {
  const peak = strike[move] || { fwd: .08, pitch: 14, np: 8, hp: -16, open: 1, glow: 1.3, w: -32, wt: 23, ap: 60, ear: -21 };
  casts[move] = compile({ dur: 1.55, at: 1, mood: 'keen', keys: [
    [.19, { y: -.05, np: 14, glow: .23, ear: 8 }, 'out'],
    [.75, { ...cue, glow: .92 }, 'io'],
    [.9, { ...cue, glow: 1.12 }, 'out'],
    [1, peak, 'in'],
    [1.19, { sq: -.05, hp: 12, glow: .28 }, 'out'],
    [1.55, {}, 'io'],
  ] });
}
const knocked = compile({ dur: .43, hold: true, mood: 'worried', keys: [
  [.1, { pitch: -11, hp: -12, ear: -14, w: 21, fwd: -.09 }, 'snap'],
  [.43, { y: -.12, pitch: 12, lean: 14, hp: 17, w: -23, glow: -.4, ear: -38 }, 'out'],
] });
const low = compile({ dur: .52, hold: true, mood: 'calm', keys: [
  [.52, { y: -.09, pitch: 7, hp: -15, hr: 11, np: 19, ear: -13, w: -11, glow: .3 }, 'io'],
] });

export function express(B, e, shape, dt) {
  if (!B.body) return;
  const wind = e.windup || 0, move = shape?.move || e.move, now = casts[move];
  B.glow(wind * .68 || (e.shock ? .42 : 0));
  B.mood(e.stun ? 'worried' : e.canCapture ? 'calm' : 'keen');
  if (wind && now && !e.stun) {
    if (B.now !== now) { B.stop(); B.start(now, 'anticipate'); }
    // The enemy system advances the clip once at the end of each picture.
    B.time = Math.max(0, wind - dt);
  } else if (e.broken || e.canCapture) {
    const clip = e.broken ? knocked : low;
    if (B.now !== clip) { B.stop(); B.start(clip, 'catch-breath'); }
  } else if (B.what === 'catch-breath' || B.what === 'anticipate' && B.time < .8) B.do('idle');
}
