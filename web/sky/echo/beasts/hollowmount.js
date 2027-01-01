// ONLY TO FIGHT: the Hollowmount. A horse of a merry-go-round that broke off its floor: carved wood, the brass pole still through its back, nothing inside but a red glow. You cannot ride it.
// Its shape: art/sky/forge/made/hollowmount.py. blow_<id>: 0 the sign begins, 1 it lands, after that seconds. Channels: _move.js.
export default {
  stern: true, many: true,
  grown: {
    gait: { type: 'quad', stride: 1, bob: 1.7, lift: 1.5, bound: true }, stance: { np: 4 }, breath: 0, glow: .4, loose: { tail1: { stiff: 4, drag: .2, weight: .05, max: 10 }, tail2: { stiff: 3.4, drag: .2, weight: .05, max: 14 }, x_rein_l: { stiff: 1, drag: .1, weight: .4, wind: .5, max: 50 }, x_rein_r: { stiff: 1, drag: .1, weight: .4, wind: .5, max: 50 } }, // wood does not breathe
    do: {
      // It goes up and down on the spot, stiff, as if the music had started; faster each time; then it breaks loose and runs in one line.
      blow_carousel: { dur: 2.2, at: 1, mood: 'keen', keys: [[.16, { y: .07, pitch: -7, glow: .5 }, 'io'], [.32, { y: -.06, pitch: 6 }, 'io'], [.46, { y: .09, pitch: -9, glow: .9 }, 'io'], [.58, { y: -.07, pitch: 7 }, 'io'], [.68, { y: .11, pitch: -11, open: .5, glow: 1.3 }, 'io'], [.78, { y: -.09, pitch: 8, np: 16, z: -.07 }, 'io'], [1, { y: -.03, pitch: 5, np: 26, hp: -16, z: .04, open: 1, glow: 1.8 }, 'in'],
        [1.16, { y: .03, pitch: -14, np: -14, open: 1.2, fy: .08 }, 'snap'], [1.5, { y: -.04, pitch: 3, np: 14, fy: 0, lean: 6, open: .3, glow: .2 }, 'out'], [1.8, { lean: -4, y: -.03 }], [2.2, {}, 'io']] },
      // The jaw falls open, far too far, and it glows inside; then the heat of the old lamps comes out.
      blow_lampbreath: { dur: 2.2, at: 1, mood: 'keen', keys: [[.25, { np: -12, hp: 10, open: .4, glow: .8 }, 'out'], [.55, { pitch: -8, np: -24, hp: 20, open: 1, sq: .04, glow: 1.8 }, 'io'], [.7, { hr: 8, glow: 2.2 }], [.82, { hr: -8, glow: 2.7 }], [.92, { pitch: -10, np: -28, hp: 24, hr: 0, open: 1.1, sq: .06, glow: 3.1 }],
        [1, { pitch: 8, np: 26, hp: -22, open: 1.5, sq: -.03, y: -.04, glow: 2.6 }, 'snap'], [1.4, { np: 24, hp: -18, open: 1.4, hy: 6, glow: 1.6 }], [1.65, { pitch: 2, np: 16, hp: 6, open: .3, sq: 0, hy: 0, glow: -.2 }, 'out'], [2.2, {}, 'io']] },
      call: { dur: 1.6, at: .45, mood: 'keen', keys: [[.3, { np: 14, hp: 8 }, 'out'], [.5, { pitch: -26, np: -16, hp: -16, fy: .26, fz: .08, fp: -40, open: 1.4, glow: 1.6 }, 'snap'], [.95, { pitch: -22, hr: 10, fy: .20 }], [1.2, { pitch: 3, fy: 0, fz: 0, fp: 0, open: .2 }, 'in'], [1.6, {}, 'io']] },
      look: { dur: 2, mood: 'keen', keys: [[.3, { np: -8, glow: .6 }, 'snap'], [.6, { hy: 30 }, 'snap'], [1.2, { hy: 30 }], [1.4, { hy: -30 }, 'snap'], [1.8, { hy: -30 }], [2, {}, 'snap']] }, // in jerks
      eat: { dur: 2.2, mood: 'keen', keys: [[.5, { np: 46, hp: 14, pitch: 6 }, 'io'], [.9, { open: .7 }], [1, { open: 0 }, 'snap'], [1.3, { open: .7 }], [1.4, { open: 0 }, 'snap'], [2.2, {}, 'io']] },
      sit: { dur: .9, hold: true, mood: 'closed', keys: [[.9, { y: -.02, np: 14, hp: 12, glow: -.8 }, 'io']] }, // it sleeps standing, as it always stood
      wake: { dur: .9, mood: 'keen', keys: [[.2, { np: -12, hr: 14, glow: 1.4 }, 'snap'], [.4, { hr: -14, open: .8 }, 'snap'], [.9, {}, 'io']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -6, lean: 9, np: -8, hr: 12, y: -.03, open: .8 }, 'snap'], [.16, { lean: -4 }], [.42, {}, 'out']] },
      faint: { dur: 1.3, hold: true, blend: .06, mood: 'closed', keys: [[.16, { pitch: -18, np: -20, fy: .14, open: 1.4, glow: 2 }, 'snap'], [.5, { pitch: 4, fy: 0, lean: 18, glow: .2 }, 'in'], [.85, { y: -.40, lean: 84, np: 6, open: .5, glow: -1.2 }, 'in'], [.95, { y: -.37, lean: 78 }, 'out'], [1.3, { y: -.40, lean: 84, open: .3, glow: -2 }, 'in']] }, // it falls over like a thing
    },
    idles: { shake: null, stretch: null, sniff: null, scratch: null, bob: { dur: 2.4, mood: 'keen', keys: [[.4, { y: .05, pitch: -5 }, 'io'], [.8, { y: -.04, pitch: 4 }, 'io'], [1.2, { y: .05, pitch: -5 }, 'io'], [1.6, { y: -.04, pitch: 4 }, 'io'], [2.4, {}, 'io']] } },
  },
};
