// THE HUNDRED WICKS: how body B moves, the priest with the white mask: Hollow Cantor and Gravelamp. It does not walk, it hangs a hand above
// the floor and comes closer. Very still, then one sudden turn of the head. blow_<id>: 0 the sign begins, 1 it lands (rt_demons.js).
export default {
  horde: true, both: true,
  grown: {
    gait: { beat: .55, bob: .6 }, stance: { y: .05, bend: 9, hp: -8, ap: 16, as: 4, ae: 24, hlp: 14, hrp: 20 }, glow: .7, flicker: .35, breath: .8,
    loose: { x_lamp: { stiff: 1.2, drag: .12, weight: .4, wind: .1, max: 46 }, x_robe: { stiff: .9, drag: .3, wind: .5, max: 40 }, x_sleeve: { stiff: 1, drag: .25, wind: .5, max: 50 } },
    do: {
      // Both hands gather something in front of the mask, the head goes back; then it is given away.
      blow_ball: { dur: 2, at: 1, mood: 'keen', keys: [[.35, { y: .02, bend: 20, np: 12, ap: 62, as: -8, ae: 74, glow: .8 }, 'out'], [.82, { y: .1, bend: -16, np: -16, hp: -20, ap: 84, as: 4, ae: 92, z: -.05, glow: 1.8 }, 'io'], [1, { y: .06, bend: 16, pitch: 12, ap: 98, as: -4, ae: 4, z: .12, np: -8, glow: 1.2 }, 'in'], [1.3, { ap: 88, ae: 10, bend: 12, glow: .2 }, 'out'], [2, {}, 'io']] },
      // It calls the fallen: bent low over the floor, hands down; then slowly everything goes up.
      blow_raise: { dur: 2, at: 1, mood: 'keen', keys: [[.22, { y: -.06, bend: 40, pitch: 12, ap: 40, as: 20, ae: 10, np: 20, hp: 14, glow: .6 }, 'out'], [.85, { y: .16, bend: -20, pitch: -8, ap: 130, as: 46, ae: 26, np: -20, hp: -24, glow: 2.2 }, 'io'], [1, { y: .2, bend: -26, ap: 150, as: 52, ae: 14, glow: 2.6 }, 'in'], [1.25, { y: .14, ap: 120, as: 60, glow: 1 }, 'out'], [2, {}, 'io']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -18, bend: -20, hp: 20, hr: 16, twist: 16, ap: 50, as: 30, z: -.06, glow: 1 }, 'snap'], [.18, { pitch: -8, bend: -8, hr: 10 }], [.42, {}, 'out']] },
      faint: { dur: .8, hold: true, blend: .06, mood: 'closed', keys: [[.12, { pitch: -20, bend: -26, ap: 120, as: 60, hp: -30, glow: 1.6 }, 'snap'], [.5, { y: -.34, bend: 40, pitch: 16, np: 24, hp: 30, ap: 30, as: 10, sq: -.2, glow: .2 }, 'in'], [.8, { y: -.5, bend: 54, pitch: 30, sq: -.4, glow: -.4 }, 'in']] },
      sit: { dur: .5, hold: true, keys: [[.5, { y: -.2, bend: 34, ap: 30, ae: 10, hr: 14, np: 16 }, 'out']] },
      call: { dur: 1, at: .4, keys: [[.3, { bend: 16, np: 10 }, 'out'], [.5, { bend: -14, np: -20, hp: -20, as: 40, ap: 20, glow: 1.6 }, 'snap'], [1, {}, 'io']] },
    },
    idles: { shake: null, stretch: null, tap: null, look: { dur: 1.6, keys: [[.05, { hr: 30, hy: 10 }, 'snap'], [.9, { hr: 32 }], [.96, { hr: -6 }, 'snap'], [1.6, {}]] } },
  },
};
