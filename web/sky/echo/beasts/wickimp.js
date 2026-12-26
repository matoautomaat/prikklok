// THE HUNDRED WICKS: the Tallow Imp, body A. Its shape: art/sky/beasts/wick_imp.py. Channels: _move.js. blow_<id>: the clip of one blow of
// combat/rt_demons.js: 0 the sign begins, 1 it lands, after that seconds (combat/view_tells.js). Silent and low: it never hops about.
const low = { y: -.09, bend: 16, np: -10, hp: -14 }; // how it always stands: bent, head up at you
export default {
  horde: true,
  grown: {
    gait: { stride: 1.15, lean: 1.5, arms: 1.5, bob: 1.3 }, stance: { y: -.05, bend: 8, np: -6, hp: -8, als: 8, ale: 14, alp: 12 }, glow: .6, flicker: .5, breath: 1.4,
    loose: { x_flap: { stiff: 1.6, drag: .2, wind: .4, max: 50 }, x_rag: { stiff: 1.4, drag: .2, wind: .5, max: 55 } },
    do: {
      // Coils, both claws wide and high, the flame flares; then it falls on you with both arms.
      blow_bite: { dur: 1.7, at: 1, mood: 'keen', keys: [[.3, { y: -.16, bend: 26, pitch: -4, ap: -40, as: 34, ae: 40, np: -24, hp: -20, glow: .8, sq: -.05 }, 'out'], [.66, { y: -.05, bend: -14, pitch: -16, ap: 128, as: 46, ae: 34, np: -8, hp: -18, glow: 1.7, sq: .06, z: -.05 }, 'out'], [.9, { ap: 138, bend: -18, glow: 1.9 }, 'io'],
        [1, { y: -.15, z: .14, bend: 36, pitch: 18, ap: 34, as: -14, ae: 6, np: -20, hp: -20, glow: 1.2, sq: -.05 }, 'in'], [1.14, { ap: 6, bend: 40, glow: .3 }, 'out'], [1.42, { y: -.1, z: .05, bend: 24, pitch: 6, ap: -6, as: 6, glow: 0 }, 'io'], [1.7, {}, 'io']] },
      hit: { dur: .38, mood: 'keen', keys: [[.05, { pitch: -26, bend: -24, hp: 24, twist: 18, ap: 46, as: 40, y: -.05, glow: 1 }, 'snap'], [.16, { pitch: -14, bend: -12, twist: 10 }], [.38, {}, 'out']] },
      // Knees go, it sinks forward on its hands and is gone in wax (the puddle: combat/view_wicks.js).
      faint: { dur: .7, hold: true, blend: .06, mood: 'closed', keys: [[.12, { pitch: -24, bend: -22, ap: 70, as: 60, hp: 20, glow: 1.2 }, 'snap'], [.42, { y: -.3, pitch: 34, bend: 34, np: 24, hp: 26, ap: 60, as: 24, ae: 10, hz: -.1, sq: -.2, glow: .3 }, 'in'], [.7, { y: -.42, pitch: 62, bend: 40, sq: -.5, ap: 80, as: 50, glow: -.4 }, 'out']] },
      sit: { dur: .4, hold: true, keys: [[.4, { ...low, y: -.24, ap: 40, ae: 20, bend: 34, hr: 10 }, 'out']] },
      call: { dur: .8, at: .3, keys: [[.25, { y: -.1, bend: 20, np: -20 }, 'out'], [.45, { y: 0, bend: -18, np: -26, hp: -20, ap: -30, as: 50, glow: 1.4 }, 'snap'], [.8, {}, 'io']] },
    },
    idles: { shake: null, stretch: null, tap: null, twitch: { dur: .9, keys: [[.06, { hr: 24, hy: 14 }, 'snap'], [.16, { hr: 20 }], [.22, { hr: -8, twist: 8 }, 'snap'], [.5, { hr: -6 }], [.9, {}]] } },
  },
};
