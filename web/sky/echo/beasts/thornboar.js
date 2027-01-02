// ONLY TO FIGHT: the Thornboar. A wild boar that an old hedge grew into: root, briar and two pale tusks. Its shape: art/sky/forge/made/thornboar.py.
// blow_<id>: 0 the sign begins, 1 it lands, after that seconds (combat/rt_threats.js). Channels: _move.js.
const SET = { y: -.07, pitch: 9, np: 20, hp: 10, tail: 22 }, RUN = { y: -.05, pitch: 7, np: 24, hp: 2, tail: 30, glow: 1.2 };
export default {
  stern: true, many: true,
  grown: {
    gait: { type: 'quad', stride: .95, bob: .9, lift: 1.1, bound: true }, stance: { np: 6, hp: 4 }, breath: .6, loose: { x_cane_l: { stiff: 2, drag: .1, weight: .12, wind: .25, max: 22 }, x_cane_r: { stiff: 2, drag: .1, weight: .12, wind: .25, max: 22 } },
    do: {
      // The head goes down, one hoof scrapes the ground, twice; then it runs in one line, tusks first.
      blow_bramblerun: { dur: 2.2, at: 1, mood: 'keen', keys: [[.14, { ...SET, glow: .5 }, 'out'], [.3, { ...SET, fry: .09, frz: .12, lean: -4, glow: .8 }, 'out'], [.42, { ...SET, fry: 0, frz: -.16, lean: -2, open: .3 }, 'in'], [.55, { ...SET, fry: .10, frz: .12, lean: -5, glow: 1.2 }, 'out'], [.68, { ...SET, fry: 0, frz: -.18, lean: 0, y: -.10, z: -.09 }, 'in'],
        [.8, { ...RUN, frz: 0, z: .03 }, 'out'], [1, { ...RUN, pitch: 11, np: 30, hp: 14, open: .5 }, 'in'], [1.14, { y: .02, pitch: -12, np: -22, hp: -26, open: .9, fy: .06, tail: 10 }, 'snap'], [1.5, { y: -.06, pitch: 4, np: 20, fy: 0, lean: 5, glow: .2, open: .3 }, 'out'], [1.8, { y: -.05, np: 16, lean: -3 }], [2.2, {}, 'io']] },
      // It draws itself up small and round, all canes shake; then every thorn stands out at once.
      blow_thornburst: { dur: 2.1, at: 1, mood: 'keen', keys: [[.25, { y: -.13, sq: -.06, bend: 12, np: 30, hp: 24, glow: .6 }, 'out'], [.45, { y: -.16, sq: -.09, bend: 16, np: 36, hp: 28, lean: 3, glow: 1.1 }], [.55, { lean: -3 }], [.65, { lean: 3 }], [.75, { lean: -3, glow: 1.6 }], [.86, { y: -.18, sq: -.11, lean: 0, np: 38, hp: 30 }, 'io'],
        [1, { y: .06, sq: .13, bend: -9, np: -16, hp: -14, open: 1, glow: 1.9, fx: .05, hx: .05 }, 'snap'], [1.3, { y: -.05, sq: .02, np: 6, hp: 0, open: .4, glow: .5, fx: 0, hx: 0 }, 'out'], [1.6, { y: -.04, np: 14, lean: 2 }], [2.1, {}, 'io']] },
      call: { dur: 1.5, at: .4, mood: 'keen', keys: [[.25, { np: 22, hp: 8, y: -.05 }, 'out'], [.45, { np: -26, hp: -22, pitch: -9, open: 1.1, glow: 1, tail: 24 }, 'snap'], [.8, { np: -24, hr: 12 }], [1, { np: -26, hr: -12 }], [1.5, {}, 'io']] },
      look: { dur: 1.9, mood: 'keen', keys: [[.3, { np: -14, hp: -8, glow: .4 }, 'snap'], [.8, { hy: 26, hr: 6 }], [1.3, { hy: -26, hr: -6 }], [1.9, {}, 'io']] },
      eat: { dur: 2.3, mood: 'keen', keys: [[.4, { np: 40, hp: 22, pitch: 8, y: -.05 }, 'io'], [.7, { z: .05, np: 34, hp: 6 }, 'in'], [.95, { z: 0, np: 42, hp: 24 }], [1.2, { z: .06, np: 32, hp: 4, hr: 12 }, 'in'], [1.5, { z: 0, np: 40, hr: -8, open: .3 }], [2.3, {}, 'io']] }, // it turns the ground over
      sit: { dur: .9, hold: true, mood: 'keen', keys: [[.9, { y: -.27, np: 14, hp: 10, fz: .12, hz: .08 }, 'io']] },
      wake: { dur: .9, mood: 'keen', keys: [[.25, { y: -.2, np: -14, glow: .7, open: .4 }, 'snap'], [.9, {}, 'io']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -7, lean: 8, np: -12, hr: 14, y: -.04, open: .7 }, 'snap'], [.42, {}, 'out']] },
      faint: { dur: 1.2, hold: true, blend: .06, mood: 'closed', keys: [[.15, { pitch: -12, np: -24, hp: -18, open: 1, glow: 1 }, 'snap'], [.55, { y: -.20, pitch: 8, lean: 14, np: 18, open: .4, glow: -.4 }, 'in'], [.9, { y: -.31, lean: 52, np: 14, hp: 16, hr: 8, open: .2, glow: -1.4 }, 'in'], [1.2, { y: -.30, lean: 56, open: 0, glow: -2 }, 'out']] },
    },
    idles: { shake: { dur: 1.1, mood: 'keen', keys: [[.1, { lean: -7, hr: 14 }], [.22, { lean: 7, hr: -14 }], [.34, { lean: -6, hr: 12 }], [.48, { lean: 4, hr: -8 }], [1.1, {}]] }, sniff: { dur: 1.6, mood: 'keen', keys: [[.3, { np: 30, hp: 12 }, 'out'], [.5, { ny: 12 }], [.75, { ny: -12 }], [1.6, {}, 'io']] }, scratch: null },
  },
};
