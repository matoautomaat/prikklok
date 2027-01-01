// ONLY TO FIGHT: the Leafreaper of the maple woods. A mantis taller than you, with gold sickles and two wings that were leaves. It rocks like a branch in the wind, and the wind has nothing to do with it.
// Its shape: art/sky/forge/made/leafreaper.py. blow_<id>: 0 the sign begins, 1 it lands, after that seconds. Channels: _move.js.
const OPEN = { y: .02, pitch: -6, bend: -12, ap: 74, as: 74, ae: -34, w: 34, np: -6 };
const SHUT = { y: -.05, pitch: 9, bend: 17, ap: 62, as: -30, ae: -40, w: 10, np: 4 };
const none = p => Object.fromEntries(Object.keys(p).map(k => [k, 0]));
export default {
  stern: true, many: true,
  grown: {
    gait: { type: 'quad', stride: .85, bob: .6, lift: 1.4, bound: false }, stance: { bend: 2 }, breath: .4, loose: { wl1: { stiff: 4, drag: .2, weight: .02, wind: .25, max: 10 }, wr1: { stiff: 4, drag: .2, weight: .02, wind: .25, max: 10 }, tail1: { stiff: 4, drag: .2, weight: .04, wind: .05, max: 8 } },
    do: {
      // Both sickles go wide open, the leaves stand up behind them; then they shut in front of it, all the way from side to side.
      blow_reaping: { dur: 2.1, at: 1, mood: 'keen', keys: [[.22, { y: -.04, bend: 8, ap: 20, ae: 24, glow: .3 }, 'out'], [.52, { ...OPEN, glow: 1 }, 'out'], [.9, { ...OPEN, bend: -17, as: 84, pitch: -9, glow: 1.6 }, 'io'], [1, { ...SHUT, glow: 1 }, 'in'], [1.14, { ...SHUT, bend: 21, glow: .3 }, 'out'], [1.6, { ...SHUT, bend: 18, glow: 0 }], [2.1, {}, 'io']] },
      // It sinks deep between its knees, the leaves tremble; it goes up on them and comes down with both points.
      blow_leafdive: { dur: 2.1, at: 1, mood: 'keen', keys: [[.34, { y: -.14, bend: 12, pitch: 5, ap: 30, ae: 30, w: 14, glow: .5, tail: 16 }, 'out'], [.44, { y: -.17, w: 34 }], [.52, { w: 16 }], [.6, { y: -.19, w: 40, glow: 1.2 }], [.72, { y: .05, pitch: -18, bend: -14, ap: 120, as: 20, ae: -10, w: 80, fy: .08, fz: .05, hz: -.10, tail: -10, glow: 1.4 }, 'out'], [.92, { y: .03, pitch: 10, w: 46, ap: 104, ae: -30 }, 'io'],
        [1, { y: -.15, pitch: 16, bend: 20, ap: 38, as: 4, ae: -46, w: 20, fy: 0, fz: .05, hz: 0, tail: 12, glow: .7 }, 'in'], [1.3, { y: -.12, bend: 18, pitch: 12, w: 4, glow: 0 }, 'out'], [1.65, { y: -.11, lean: 3 }], [2.1, {}, 'io']] },
      sit: { dur: 1, hold: true, blend: .3, mood: 'keen', keys: [[1, { y: -.09, ap: 22, ae: 26, bend: -3 }, 'io']] },
      wake: { dur: .8, mood: 'keen', keys: [[.25, { y: .04, bend: -10, w: 40, hy: 20, glow: 1 }, 'snap'], [.8, {}, 'io']] },
      call: { dur: 1.4, at: .4, mood: 'keen', keys: [[.35, { ...OPEN, w: 86, glow: 1.3 }, 'back'], [.6, { w: 70 }], [.72, { w: 88 }], [.84, { w: 70 }], [.96, { w: 86 }], [1.4, none(OPEN), 'io']] }, // it shows itself: as large as it can
      look: { dur: 2, mood: 'keen', keys: [[.2, { hy: 32, hr: 16 }, 'snap'], [.8, { hy: 32, hr: 18 }], [.95, { hy: -30, hr: -18 }, 'snap'], [1.5, { hy: -30, hr: -15 }], [2, {}, 'io']] },
      eat: { dur: 2.2, mood: 'keen', keys: [[.4, { arp: 34, are: 48, hp: 16, hy: -14 }, 'io'], ...[0, 1, 2, 3].map(i => [.65 + i * .25, { arp: i % 2 ? 34 : 40, hp: i % 2 ? 14 : 24 }]), [2.2, {}, 'io']] }, // it draws a sickle through its jaws
      hit: { dur: .42, mood: 'keen', keys: [[.05, { pitch: -7, bend: -13, twist: 10, hr: 18, w: 26, as: 20 }, 'snap'], [.42, {}, 'out']] },
      faint: { dur: 1.3, hold: true, blend: .06, mood: 'closed', keys: [[.15, { bend: -20, pitch: -8, ap: 90, as: 50, w: 90, glow: 1.4 }, 'snap'], [.6, { y: -.20, bend: 14, lean: 9, ap: 50, as: 20, w: 20, fx: .05, hx: .05 }, 'in'], [1, { y: -.36, bend: 42, pitch: 14, lean: 14, ap: 20, as: 26, ae: 20, np: 20, hp: 20, w: -14, glow: -1.4 }, 'in'], [1.3, { y: -.355, glow: -2 }, 'out']] },
    },
    idles: { shake: null, sniff: null, scratch: null, rock: { dur: 2.6, mood: 'keen', keys: [0, 1, 2, 3, 4].map(i => [.4 + i * .42, { lean: i % 2 ? -5 : 5, x: i % 2 ? -.025 : .025, hr: i % 2 ? 6 : -6 }]).concat([[2.6, {}, 'io']]) } },
  },
};
