// THE HUNDRED WICKS: the Twincast, two of pale wax on one pair of legs. Its shape: art/sky/beasts/wick_twin.py. The left head leads, the right
// one looks elsewhere; the arm between them never rests. blow_<id>: 0 the sign begins, 1 it lands, after that seconds (combat/rt_demons.js).
const sweep = l => ({ dur: 1.9, at: 1, mood: 'keen', keys: [ // both arms from one side, all the way round: half a circle
  [.32, { y: -.08, yaw: 34 * l, twist: 30 * l, bend: 16, ap: 20, as: 50, ae: 20, glow: .8 }, 'out'], [.84, { y: -.12, yaw: 48 * l, twist: 44 * l, lean: 8 * l, bend: 10, ap: 34, as: 74, ae: 10, z: -.05, glow: 1.8 }, 'io'],
  [1, { yaw: -40 * l, twist: -46 * l, lean: -10 * l, bend: 26, ap: 58, as: 48, ae: 0, z: .12, glow: 1.3 }, 'in'], [1.18, { yaw: -58 * l, twist: -54 * l, bend: 30, y: -.14, glow: .3 }, 'out'], [1.9, {}, 'io']] });
export default {
  horde: true,
  grown: {
    gait: { stride: .9, lean: 1, arms: 1, bob: 1.5 }, stance: { y: -.03, bend: 4, np: -4, hp: -8, als: 6, ars: 6, ale: 10, are: 10 }, glow: .6, flicker: .5, breath: 1.5,
    loose: { x_neck: { stiff: .9, drag: .3, wind: .1, max: 14 }, x_head: { stiff: .7, drag: .4, wind: .1, max: 24 }, x_arm: { stiff: .8, drag: .35, wind: .3, max: 34 }, x_flap: { stiff: 1.6, drag: .2, wind: .4, max: 50 }, x_rag: { stiff: 1.4, drag: .2, wind: .5, max: 55 } },
    do: {
      blow_sweep: sweep(1), blow_sweepr: sweep(-1),
      hit: { dur: .4, mood: 'keen', keys: [[.05, { pitch: -18, bend: -20, hp: 20, twist: 18, ap: 36, as: 40, glow: 1 }, 'snap'], [.18, { pitch: -8, bend: -10, twist: 8 }], [.4, {}, 'out']] },
      // It tears: arms wide, the trunk opens; the two halves are born from the wax (combat/view_wicks.js).
      faint: { dur: .7, hold: true, blend: .06, mood: 'closed', keys: [[.14, { pitch: -18, bend: -26, ap: 40, as: 90, hp: 20, glow: 1.8 }, 'snap'], [.4, { y: -.2, bend: 10, as: 110, sq: -.2, glow: .6 }, 'in'], [.7, { y: -.42, pitch: 30, bend: 34, sq: -.55, glow: -.4 }, 'in']] },
      sit: { dur: .4, hold: true, keys: [[.4, { y: -.2, bend: 30, ap: 40, ae: 20, hr: 12 }, 'out']] },
      call: { dur: .9, at: .4, keys: [[.25, { y: -.1, bend: 20 }, 'out'], [.45, { bend: -20, np: -20, hp: -24, as: 70, ap: 10, glow: 1.8 }, 'snap'], [.9, {}, 'io']] },
    },
    idles: { shake: null, stretch: null, tap: null, twitch: { dur: 1, keys: [[.06, { hr: 26, hy: -20 }, 'snap'], [.5, { hr: 22, hy: -18 }], [.56, { hr: -10 }, 'snap'], [1, {}]] } },
  },
};
