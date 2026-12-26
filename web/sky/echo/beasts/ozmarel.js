// THE HUNDRED WICKS: Ozmarel, body D. Its shape: art/sky/beasts/wick_ozmarel.py. blow_<id>: 0 the sign begins, 1 it lands, after that seconds
// (rt_demon_court.js). He is a judge: upright, slow, every gesture finished. The upper arms are ap as ae, the lower pair is w (up) wt (forward).
const palm = (l, r) => ({ dur: 1.9, at: 1, mood: 'keen', keys: [ // one flat hand from the side, the other three stay folded
  [.4, { yaw: 24 * l, twist: 24 * l, lean: 4 * l, [`a${r}p`]: -30, [`a${r}s`]: 66, [`a${r}e`]: 40, wt: 20, w: 8, y: -.04, glow: .4 }, 'out'], [.84, { yaw: 32 * l, twist: 34 * l, [`a${r}p`]: -44, [`a${r}s`]: 84, [`a${r}e`]: 60, glow: 1.2 }, 'io'],
  [1, { yaw: -24 * l, twist: -34 * l, lean: -6 * l, [`a${r}p`]: 84, [`a${r}s`]: -12, [`a${r}e`]: 4, z: .12, bend: 14, y: -.08, glow: 1 }, 'in'], [1.14, { yaw: -32 * l, twist: -40 * l, [`a${r}p`]: 70, [`a${r}s`]: -30, glow: .3 }, 'out'], [1.9, {}, 'io']] });
const stamp = { dur: 2.3, at: 1, mood: 'keen', keys: [[.4, { y: .04, bend: -14, pitch: -6, hrp: 50, ap: 60, as: 40, w: 30, np: -8, glow: .8 }, 'out'], [.86, { y: .06, bend: -20, hrp: 72, ap: 90, as: 56, w: 44, glow: 1.6 }, 'io'], [1, { y: -.14, bend: 26, hrp: -4, ap: 26, as: 20, w: -16, wt: 20, hp: -14, sq: -.05, glow: 1.4 }, 'in'], [1.6, { y: -.12, bend: 22, glow: .2 }, 'io'], [2.3, {}, 'io']] };
const grab = { dur: 2.4, at: 1, mood: 'keen', keys: [[.4, { yaw: 14, bend: -10, z: -.08, ap: -20, as: 30, ae: 70, wt: -30, w: 20, glow: .8 }, 'out'], [.88, { bend: -16, z: -.14, ap: -30, ae: 88, wt: -40, glow: 1.6 }, 'io'], [1, { bend: 28, z: .2, ap: 96, as: -10, ae: 0, wt: 70, w: 0, y: -.1, hp: -20, glow: 1.6 }, 'in'], [1.3, { ap: 88, as: -20, ae: 40, wt: 60 }, 'out'], [2.4, {}, 'io']] };
// The Verdict: all four hands rise, the head goes back; then they come down together.
const doom = (dur, hold) => ({ dur, at: 1, mood: 'keen', keys: [[.3, { y: .02, bend: -8, as: 50, ap: 20, w: 20, np: -10, hp: -14, glow: .8 }, 'out'], [.6, { y: .06, bend: -14, as: 96, ap: 30, ae: 20, w: 54, np: -16, hp: -20, glow: 1.6 }, 'io'], [.94, { as: 112, w: 66, bend: -18, y: .08, hr: 4, glow: 2.4 }, 'lin'], [1, { as: 14, ap: 60, ae: 10, w: -20, wt: 40, bend: 28, y: -.12, hp: 10, sq: -.05, glow: 2.4 }, 'in'], [1.3, { y: -.16, bend: 32, hp: 20, np: 10, ap: 30, as: 10, w: -24, wt: 10, glow: -.2 }, 'io'], [1 + hold, { y: -.16, bend: 34, hp: 22, ap: 26, w: -26, glow: -.3 }, 'io'], [dur, {}, 'io']] });
const raise = (dur, hold) => ({ dur, at: 1, mood: 'keen', keys: [[.3, { ap: 60, as: 30, ae: 40, w: 20, wt: 20, bend: -6, glow: .8 }, 'out'], [.9, { ap: 50, as: 76, ae: 10, w: 44, wt: 30, bend: -14, hp: -14, y: .04, glow: 2 }, 'io'], [1 + hold, { ap: 46, as: 82, w: 48, bend: -12, hr: 5, glow: 1.6 }, 'io'], [dur, {}, 'io']] });
const both = { dur: 2, at: 1, mood: 'keen', keys: [[.45, { bend: -14, as: 76, ap: -10, ae: 30, w: 34, z: -.06, glow: .8 }, 'out'], [.87, { bend: -20, as: 96, w: 46, glow: 1.5 }, 'io'], [1, { bend: 24, as: -16, ap: 88, ae: 10, w: 0, wt: 66, z: .12, y: -.1, sq: -.04, glow: 1.6 }, 'in'], [1.25, { as: -20, ap: 80 }, 'out'], [2, {}, 'io']] };
export default {
  both: true, // the torn skirt is one layer
  grown: {
    gait: { stride: .7, lean: .4, arms: .35, bob: .7 }, stance: { y: 0, bend: 2, as: -6, ap: 8, ae: 18, w: -8, wt: 14 }, glow: .5, flicker: .3, breath: 1.5,
    loose: { x_front: { stiff: 1.6, drag: .25, wind: .15, max: 40 }, x_back: { stiff: 1.3, drag: .4, wind: .3, max: 50 } },
    do: {
      blow_palm1: palm(1, 'l'), blow_palml: palm(1, 'l'), blow_palmr: palm(-1, 'r'), blow_stamp: stamp, blow_stampring: stamp, blow_grab: grab, blow_grab1: grab,
      blow_half: { dur: 2, at: 1, mood: 'keen', keys: [[.4, { yaw: 40, twist: 30, as: 60, ap: 0, w: 30, y: -.05, glow: .6 }, 'out'], [.86, { yaw: 60, twist: 40, as: 84, w: 40, glow: 1.4 }, 'io'], [1, { yaw: -40, twist: -34, as: 70, ap: 40, w: 20, wt: 30, bend: 14, y: -.1, glow: 1.2 }, 'in'], [1.16, { yaw: -74, twist: -44, glow: .4 }, 'out'], [2, {}, 'io']] },
      blow_palms: both, blow_palms3: both,
      blow_verdict: doom(4.2, 2.6), blow_verdict1: doom(1.9, .5), blow_verdict2: doom(4.2, 2.6), blow_waxrain: raise(2, .4), blow_waxcross: raise(5, 3.2),
      blow_palmq: palm(1, 'l'), blow_palmr3: palm(-1, 'r'), blow_palml3: palm(1, 'l'), blow_gavel: { ...stamp, dur: 3 }, blow_verdict3: doom(1.9, .5), blow_verdict4: doom(1.9, .5), blow_verdict5: doom(4.2, 2.6),
      // He melts into the floor with all hands up, and shoots out of it in the same way (e.lift, rt_demon_last.js).
      blow_sink: { dur: 2.6, at: 1, mood: 'keen', keys: [[.1, { y: -.1, bend: 20, as: 70, ap: 20, w: 40, hp: 16, glow: 1.2 }, 'in'], [.5, { bend: 0, as: 108, ap: 40, w: 66, hp: -10, glow: 1.6 }, 'io'], [.9, { bend: -10, as: 116, ap: 60, w: 70, hp: -20, np: -14, glow: 2.6 }, 'io'], [1.08, { bend: 26, as: 20, ap: 60, w: -16, wt: 40, y: -.14, sq: -.05, glow: 2.2 }, 'in'], [1.9, { bend: 28, y: -.14, hp: 14, ap: 30, w: -20, glow: 0 }, 'io'], [2.6, {}, 'io']] },
      hit: { dur: .3, mood: 'keen', keys: [[.05, { bend: -4, hp: 8, twist: 4, glow: .4 }, 'snap'], [.3, {}, 'out']] },
      call: { dur: 2.1, at: .6, keys: [[.4, { bend: 12, ap: 40, ae: 60, wt: 30, hp: 14 }, 'out'], [.75, { y: .05, bend: -18, as: 92, ap: 10, w: 56, np: -18, hp: -22, glow: 2.2 }, 'out'], [1.5, { as: 98, w: 60, hr: 5, glow: 1.8 }, 'io'], [2.1, {}, 'io']] },
      sit: { dur: .6, hold: true, blend: .15, keys: [[.3, { y: -.2, bend: 26, pitch: 4, ap: 30, w: -20, hp: 18 }, 'in'], [.6, { y: -.18, bend: 30, hp: 22 }, 'out']] },
      faint: { dur: 2.4, hold: true, blend: .15, mood: 'closed', keys: [[.35, { bend: -20, as: 100, w: 60, np: -20, hp: -26, glow: 2.6 }, 'out'], [1, { y: -.24, bend: 12, as: 40, ap: 30, w: 0, hp: 10, glow: 1.4 }, 'in'], [1.6, { y: -.28, bend: 26, hp: 26, ap: 20, as: 8, w: -26 }, 'io'], [2.2, { y: -.5, pitch: 52, bend: 28, sq: -.2, ap: 60, glow: -.2 }, 'in'], [2.4, { y: -.54, pitch: 58, sq: -.26, glow: -.5 }, 'out']] },
    },
    idles: { shake: null, stretch: null, tap: null },
  },
};
