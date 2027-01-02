// ONLY TO FIGHT: the Brinehound of Ebbstone. A drowned hound with a bare skull, salt standing up along its back and weed round its neck. Its shape: art/sky/forge/made/brinehound.py.
// blow_<id>: 0 the sign begins, 1 it lands, after that seconds (combat/rt_threats.js). Channels: _move.js. It never plays and never wags.
const LOW = { y: -.17, z: -.10, pitch: 7, np: 20, hp: -16, tail: -10, sq: -.05 };
export default {
  stern: true, many: true,
  grown: {
    gait: { type: 'quad', stride: 1.05, bob: .8, lift: 1.25, bound: true }, stance: { y: -.05, np: 14, hp: -8, tail: -16, pitch: 2 }, breath: .7, loose: { x_kelp_l: { stiff: 1.2, drag: .12, weight: .28, wind: .4, max: 34 }, x_kelp_r: { stiff: 1.2, drag: .12, weight: .28, wind: .4, max: 34 } },
    do: {
      // It goes flat on its forelegs and shakes, the eyes come up; then the whole hound is in the air, long and straight, and lands on all four.
      blow_saltleap: { dur: 2.15, at: 1, mood: 'keen', keys: [[.16, { y: -.06, np: 4, hp: 0, glow: .4 }, 'out'], [.5, { ...LOW, hz: .10, glow: 1, open: .3 }, 'out'], [.6, { ...LOW, lean: 3, hz: .10, glow: 1.2 }], [.68, { ...LOW, lean: -3, y: -.20, hz: .11, glow: 1.5, open: .5 }],
        [.78, { y: .05, z: .02, pitch: -22, lean: 0, np: 4, hp: -8, fy: .16, fz: .22, fp: -24, hfy: .04, hz: -.26, hfp: 30, open: 1, tail: 12, sq: .08, glow: 1.2 }, 'out'], [.93, { y: .02, pitch: 6, fy: .08, fz: .20, hz: -.14, open: 1.2 }, 'io'],
        [1, { y: -.15, pitch: 13, np: 16, hp: -6, fy: 0, fz: .10, fp: 0, hfy: 0, hz: .06, hfp: 0, open: .2, sq: -.10, glow: .5 }, 'in'], [1.2, { y: -.11, pitch: 8, np: 20, hp: 8, lean: 4, sq: 0, glow: 0 }, 'out'], [1.6, { y: -.08, pitch: 5, np: 24, hp: 14, lean: -2 }], [2.15, {}, 'io']] },
      // The chest swells, the head goes far back; the brine comes out low over the ground, and it coughs after it.
      blow_brinebreath: { dur: 2.2, at: 1, mood: 'keen', keys: [[.3, { y: -.03, pitch: -5, np: -10, hp: -8, bend: -6, sq: .05, glow: .5 }, 'out'], [.62, { pitch: -11, np: -28, hp: -24, bend: -12, sq: .10, open: .5, glow: 1.3, fz: .05 }, 'io'], [.9, { pitch: -13, np: -33, hp: -28, bend: -14, sq: .12, open: .7, glow: 1.8, fz: .05 }],
        [1, { y: -.12, pitch: 11, np: 22, hp: -12, bend: 10, sq: -.08, open: 1.5, glow: 1.4, fz: .09, z: .04 }, 'snap'], [1.34, { y: -.12, hy: 12, np: 24, open: 1.3, glow: .8 }], [1.56, { hy: -10, open: .9, glow: .2 }], [1.7, { hy: 0, np: 38, hp: 20, open: .7, y: -.10 }, 'snap'], [1.82, { np: 26, open: .1 }], [1.94, { np: 37, open: .6 }, 'snap'], [2.2, {}, 'io']] },
      call: { dur: 1.9, at: .5, mood: 'keen', keys: [[.25, { np: 18, hp: 10, y: -.05 }, 'out'], [.6, { np: -46, hp: -34, pitch: -7, bend: -10, open: 1, tail: 6, glow: .8, sq: .04 }, 'back'], [1.3, { np: -49, hp: -37, hr: 6, open: .8 }], [1.9, {}, 'io']] }, // it howls
      look: { dur: 1.9, mood: 'keen', keys: [[.25, { np: -22, hp: -2, y: .04, glow: .4 }, 'snap'], [.7, { hy: 30 }], [1.3, { hy: -30 }], [1.9, {}, 'io']] },
      eat: { dur: 2.2, mood: 'keen', keys: [[.5, { np: 46, hp: 12, pitch: 7, y: -.05 }, 'io'], [.9, { ny: 14, hr: 10 }], [1.1, { hr: -14, hp: 20, open: .6 }, 'snap'], [1.3, { hr: 12, open: .1 }, 'snap'], [1.5, { hr: -10 }, 'snap'], [2.2, {}, 'io']] }, // it noses at what the sea left, and worries it
      sit: { dur: .8, hold: true, mood: 'keen', keys: [[.8, { y: -.30, np: 8, hp: 2, fz: .16, hz: .10 }, 'io']] }, // it lies, the head up
      wake: { dur: .9, mood: 'keen', keys: [[.3, { y: -.24, np: -10, glow: .6 }, 'snap'], [.9, {}, 'io']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -8, lean: 10, np: -14, hr: 16, y: -.05, open: .8 }, 'snap'], [.42, {}, 'out']] },
      faint: { dur: 1.15, hold: true, blend: .06, mood: 'closed', keys: [[.14, { pitch: -12, np: -26, hp: -18, open: 1, glow: 1 }, 'snap'], [.55, { y: -.22, lean: 14, np: 10, hp: 10, fx: .05, open: .4, glow: -.4 }, 'in'], [.9, { y: -.42, lean: 58, roll: 0, np: 20, hp: 16, hr: 10, open: .2, glow: -1.4 }, 'in'], [1.15, { y: -.41, lean: 62, open: 0, glow: -2 }, 'out']] },
    },
    idles: { shake: { dur: 1, mood: 'keen', keys: [[.1, { hr: 18, lean: -6 }], [.22, { hr: -18, lean: 6 }], [.34, { hr: 16, lean: -5 }], [.46, { hr: -13, lean: 4 }], [.6, { hr: 7, lean: 0 }], [1, {}]] }, sniff: { dur: 1.6, mood: 'keen', keys: [[.3, { np: 36, hp: 6 }, 'out'], [.5, { ny: 14 }], [.7, { ny: -14 }], [.9, { ny: 10 }], [1.6, {}, 'io']] }, scratch: null },
  },
};
