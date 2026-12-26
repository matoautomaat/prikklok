// THE HUNDRED WICKS: the Ash Kite. Its shape: art/sky/beasts/wick_kite.py. It hangs in the air on slow torn wings, cries, folds them and comes
// down like a stone. blow_<id>: 0 the sign begins, 1 it lands, after that seconds (combat/rt_demons.js). No walking legs: it says so itself (`type`).
const string = (stiff, max) => ({ stiff, drag: .2, wind: .4, max });
export default {
  horde: true, both: true, // the wings are flat
  grown: {
    gait: { flap: .8, beat: .62, glide: .7, stand: .5 }, stance: { up: .42, w: 6, np: -8, hp: -14, hz: .02 }, glow: .7, flicker: .5, breath: 1.3,
    loose: { wl3: string(3.2, 20), wr3: string(3.2, 20), tail1: string(2.2, 26), tail2: string(1.5, 38), tail3: string(1.1, 48) },
    do: {
      // Up and back, the wings as wide as they go, the cry; then shut, head first, claws in front.
      blow_dive: { dur: 2.1, at: 1, mood: 'keen', keys: [[.3, { up: .3, z: -.12, pitch: -26, w: 40, np: -12, hp: -14, hz: .1, glow: 1 }, 'out'], [.62, { up: .5, z: -.18, pitch: -34, w: 58, wf: 0, hp: -22, glow: 1.8, tail: 20 }, 'io'], [.86, { up: .5, pitch: 24, w: 26, hz: .16, glow: 2.2 }, 'io'],
        [1, { up: -.25, z: .2, pitch: 38, w: -34, wt: 24, hp: -22, hz: .26, hfy: .08, glow: 1.8, tail: 30 }, 'in'], [1.3, { up: -.2, pitch: 10, w: -20, glow: .4 }, 'out'], [1.7, { up: .1, pitch: -18, w: 34, wt: 0 }, 'io'], [2.1, {}, 'io']] },
      hit: { dur: .4, mood: 'keen', keys: [[.05, { pitch: -28, roll: 16, w: 44, hp: 22, up: .08, z: -.06, glow: 1 }, 'snap'], [.18, { pitch: -12, roll: 8, w: 10 }], [.4, {}, 'out']] },
      // The wings fold over it and it drops.
      faint: { dur: .8, hold: true, blend: .06, mood: 'closed', keys: [[.12, { up: .1, pitch: -24, w: 58, hp: 20, glow: 1.4 }, 'snap'], [.5, { up: -.5, pitch: 40, w: -40, wt: 30, roll: 30, glow: .2 }, 'in'], [.8, { up: -.8, pitch: 74, w: -56, roll: 48, sq: -.4, glow: -.5 }, 'in']] },
      sit: { dur: .4, hold: true, keys: [[.4, { up: -.5, w: -36, pitch: 12, bend: 20, hr: 12 }, 'out']] },
      call: { dur: .9, at: .4, keys: [[.25, { w: -20, bend: 16, np: 12 }, 'out'], [.45, { w: 52, bend: -14, pitch: -16, np: -20, hp: -26, up: .1, glow: 1.8 }, 'snap'], [.9, {}, 'io']] },
    },
    idles: { shake: null, stretch: null, tap: null },
  },
};
