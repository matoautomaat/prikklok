// ONLY TO FIGHT: the Eavesfang of the sky castle. Weathered stone with wings that sat on a gutter for some hundred years. As long as nobody comes near it is a statue: not a breath, no light in its eyes.
// Its shape: art/sky/forge/made/eavesfang.py. blow_<id>: 0 the sign begins, 1 it lands, after that seconds. Channels: _move.js.
const STONE = { y: -.03, pitch: -3, np: 8, hp: -6, w: -8, glow: -2 }, LOW = { y: -.11, z: -.05, pitch: 8, np: 12, hp: -18 };
export default {
  stern: true, many: true, both: true,
  grown: {
    gait: { type: 'quad', stride: .9, bob: .8, lift: 1.1, bound: true }, stance: { np: 4 }, breath: .25, loose: { wl2: { stiff: 3.4, drag: .2, weight: .02, wind: .05, max: 14 }, wr2: { stiff: 3.4, drag: .2, weight: .02, wind: .05, max: 14 }, tail1: { stiff: 2.4, drag: .2, weight: .08, wind: 0, max: 18 } },
    do: {
      // The wings go up, slowly, as wide as they are; it leans back on its hind legs and comes down with all its stone.
      blow_stonefall: { dur: 2.3, at: 1, mood: 'keen', keys: [[.3, { ...LOW, w: 22, glow: .6 }, 'out'], [.55, { ...LOW, y: -.13, w: 52, open: .4, glow: 1.2 }, 'io'], [.7, { ...LOW, y: -.15, w: 62, glow: 1.6 }], [.8, { y: .06, z: .02, pitch: -24, np: 6, hp: -4, w: -14, fy: .18, fz: .16, fp: -26, hfy: .05, hz: -.18, open: 1, glow: 1.5 }, 'out'], [.92, { pitch: 2, w: 44, fy: .10, fz: .18, hz: -.10 }, 'io'],
        [1, { y: -.17, pitch: 14, np: 20, hp: -4, w: 18, fy: 0, fz: .09, fp: 0, hfy: 0, hz: .05, sq: -.09, open: .3, glow: .6 }, 'in'], [1.35, { y: -.12, pitch: 9, np: 18, hp: 4, w: 4, sq: 0 }, 'out'], [1.75, { y: -.07, pitch: 4, np: 16, hp: 8, lean: 2 }], [2.3, {}, 'io']] },
      // The neck goes back and it gurgles like a gutter in the rain; then a straight jet out of the old spout.
      blow_gutterjet: { dur: 2.2, at: 1, mood: 'keen', keys: [[.25, { pitch: -4, np: -14, hp: 8, y: .01, glow: .5 }, 'out'], [.5, { pitch: -9, np: -27, hp: 22, open: .15, sq: .05, w: 14, glow: 1 }, 'io'], [.66, { np: -29, hr: 6, sq: .07 }], [.8, { np: -30, hr: -6, sq: .08, glow: 1.6 }], [.92, { pitch: -11, np: -32, hp: 24, hr: 0, sq: .1 }],
        [1, { pitch: 8, y: -.06, np: 14, hp: -16, open: 1.6, sq: -.05, w: 30, glow: 1.4, fz: .06 }, 'snap'], [1.4, { pitch: 7, np: 13, hp: -15, open: 1.4, w: 26, glow: .9 }], [1.6, { np: 22, hp: 10, open: .4, w: 6, glow: .1 }, 'out'], [1.8, { hr: 10 }], [2.2, {}, 'io']] },
      sit: { dur: .9, hold: true, blend: .3, mood: 'closed', keys: [[.9, STONE, 'io']] }, // it is a statue
      wake: { dur: 1, at: .3, mood: 'keen', keys: [[.15, { ...STONE, glow: .8, hr: 8 }, 'snap'], [.3, { ...STONE, glow: 1.4, hr: -8, lean: 3 }, 'snap'], [.48, { y: .03, pitch: -10, np: -18, hp: -14, w: 56, open: 1, glow: 1.8, lean: 0, hr: 0 }, 'snap'], [.7, { w: 40, open: .4 }], [1, {}, 'io']] },
      call: { dur: 1.6, at: .45, mood: 'keen', keys: [[.3, { np: 14, hp: 8, w: 10 }, 'out'], [.5, { np: -24, hp: -24, pitch: -8, w: 54, open: 1.2, glow: 1.2 }, 'snap'], [1, { np: -26, w: 48, hr: 6, open: 1 }], [1.6, {}, 'io']] },
      look: { dur: 2, mood: 'keen', keys: [[.35, { np: -10, hp: -2, glow: .4 }, 'io'], [.8, { hy: 32 }, 'io'], [1.1, { hy: 32, hr: 8 }], [1.5, { hy: -32, hr: 0 }, 'io'], [2, {}, 'io']] },
      eat: { dur: 2.2, mood: 'keen', keys: [[.5, { np: 34, hp: 14, pitch: 8, y: -.06 }, 'io'], [.8, { hr: 12, open: .6 }], [1, { hr: -6, open: 0 }, 'snap'], [1.2, { hr: 10, open: .6 }], [1.4, { open: 0 }, 'snap'], [2.2, {}, 'io']] }, // it chews on a stone
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -6, lean: 7, np: -9, hr: 12, w: 20, y: -.03, open: .6 }, 'snap'], [.42, {}, 'out']] },
      faint: { dur: 1.3, hold: true, blend: .06, mood: 'closed', keys: [[.16, { pitch: -10, np: -22, hp: -16, w: 60, open: 1, glow: 1.4 }, 'snap'], [.55, { y: -.15, pitch: 10, np: 20, lean: 8, w: 10, open: .4, glow: -.4 }, 'in'], [.95, { y: -.27, pitch: 14, lean: 20, np: 40, hp: 20, w: -24, open: .1, glow: -1.6 }, 'in'], [1.3, { y: -.26, glow: -2 }, 'out']] },
    },
    idles: { stretch: { dur: 2, mood: 'keen', keys: [[.6, { w: 46, pitch: -5, np: -8 }, 'io'], [1.1, { w: 50, hr: 8 }], [2, {}, 'io']] }, sniff: null, scratch: null },
  },
};
