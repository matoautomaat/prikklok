// THE HUNDRED WICKS: the Slaghorn, body E without its wings. Its shape: art/sky/beasts/wick_kiln.py. It walks bent, horns first; it scrapes
// the floor, lowers its head and runs through everything, its own kind too. blow_<id>: 0 the sign begins, 1 it sets off (rt_demons.js).
export default {
  horde: true,
  grown: {
    gait: { stride: 1, lean: 1.6, arms: 1.1, bob: 1.5 }, stance: { y: -.05, bend: 20, pitch: 6, np: -10, hp: -10, ap: 14, as: 12, ae: 26 }, glow: .9, flicker: .5, breath: 1.9,
    do: {
      blow_charge: { dur: 2.2, at: 1, mood: 'keen', keys: [[.2, { y: -.1, bend: 30, pitch: 10, z: -.08, ap: -30, as: 20, ae: 40, hp: 14, glow: 1 }, 'out'], [.4, { z: .02, hrp: 34, y: -.06, glow: .8 }, 'in'], [.55, { z: -.1, hrp: -10, y: -.12, glow: 1.4 }, 'out'], [.85, { y: -.2, z: -.18, bend: 44, pitch: 22, np: 16, hp: 26, ap: -56, as: 24, ae: 50, tail: 30, glow: 2.2 }, 'io'], [1, { y: -.12, z: .12, pitch: 34, bend: 40, np: 18, hp: 30, ap: -70, tail: 10, glow: 2 }, 'in'], [1.6, { pitch: 32, bend: 38, z: .1, ap: -66, glow: 1.6 }, 'lin'], [2.2, {}, 'io']] },
      hit: { dur: .34, mood: 'keen', keys: [[.05, { pitch: -12, bend: -14, hp: 20, twist: 10, ap: 30, glow: 1.2 }, 'snap'], [.34, {}, 'out']] },
      sit: { dur: .5, hold: true, blend: .08, keys: [[.2, { y: -.24, pitch: 10, bend: 30, ap: 50, ae: 6, hp: 26 }, 'in'], [.5, { y: -.22, bend: 34, hp: 30, hr: 12 }, 'out']] },
      call: { dur: 1, at: .4, keys: [[.3, { bend: 20, np: 14 }, 'out'], [.5, { bend: -24, np: -26, hp: -26, jaw: 24, ap: -30, as: 56, glow: 2 }, 'snap'], [1, {}, 'io']] },
      faint: { dur: .9, hold: true, blend: .06, mood: 'closed', keys: [[.12, { pitch: -16, bend: -18, ap: 50, as: 50, hp: -20, glow: 1.6 }, 'snap'], [.45, { y: -.26, pitch: 30, bend: 30, hp: 30, ap: 60, glow: .4 }, 'in'], [.9, { y: -.42, pitch: 66, bend: 34, sq: -.24, glow: -.5 }, 'in']] },
    },
    idles: { shake: null, stretch: null, tap: null },
  },
};
