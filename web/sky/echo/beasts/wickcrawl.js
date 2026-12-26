// THE DEMON CASTLE: the Tallow Crawler. Its shape and paint: art/sky/forge/made/wickcrawl.py; what it does: combat/rt_castle.js. Channels: _move.js.
// Four long arms: fl/fr in front, hl/hr behind. blow_<id>: 0 the sign begins, 1 it lands, after that seconds. Its back stays low and still, only the arms work.
export default {
  horde: true,
  grown: {
    gait: { type: 'quad', stride: 1.25, bob: .5, lift: 1.7, bound: false }, stance: { y: -.03, np: -6, hp: -6 }, glow: .7, flicker: .5, breath: 1.5,
    do: {
      // One arm goes up over its head, the long hand hangs there, and tears down.
      blow_claw: { dur: 1.5, at: 1, mood: 'keen', keys: [[.45, { y: .03, pitch: -10, lean: 7, fry: .50, frz: .10, frp: -30, np: -12, open: .5, glow: 1 }, 'out'], [.85, { y: .05, pitch: -14, lean: 10, fry: .66, frz: .14, frp: -40, open: .8, glow: 1.5 }, 'io'],
        [1, { y: -.04, z: .12, pitch: 10, lean: -5, fry: .10, frz: .46, frp: 30, np: 4, open: 1, glow: 1.2 }, 'in'], [1.15, { fry: 0, frz: .40, open: .4, glow: .3 }, 'out'], [1.5, {}, 'io']] },
      // It sinks between its elbows, the candles flare; then all four hands leave the ground.
      blow_pounce: { dur: 1.9, at: 1, mood: 'keen', keys: [[.42, { y: -.24, pitch: -10, z: -.12, np: -18, hp: -12, open: .4, glow: 1.4, sq: -.05 }, 'out'], [.5, { y: -.26, z: -.14, glow: 2 }, 'io'], [.7, { y: .06, z: .06, pitch: -20, fy: .30, fz: .30, fp: -30, hfy: .12, hz: -.24, open: 1 }, 'out'],
        [1, { y: -.20, z: .04, pitch: 12, fy: 0, fz: .10, fp: 0, hfy: 0, hz: .06, np: 6, open: 1, glow: 1, sq: -.08 }, 'in'], [1.3, { y: -.22, pitch: 8, glow: .2, open: .3 }, 'out'], [1.9, {}, 'io']] },
      // The throat fills, the head goes back, and it spits.
      blow_spit: { dur: 1.7, at: 1, mood: 'keen', keys: [[.5, { y: .02, pitch: -12, np: -26, hp: -22, open: .2, glow: 1.5, sq: .04 }, 'out'], [.88, { pitch: -16, np: -32, hp: -28, open: .5, glow: 2 }, 'io'], [1, { z: .08, pitch: 6, np: 16, hp: -4, open: 1.3, glow: 1 }, 'snap'], [1.2, { np: 10, open: 1, glow: .3 }, 'out'], [1.7, {}, 'io']] },
      hit: { dur: .4, mood: 'keen', keys: [[.05, { pitch: -9, lean: 9, np: -16, hr: 14, y: -.05, open: .8, glow: 1.2 }, 'snap'], [.4, {}, 'out']] },
      // The elbows give way, it lies flat between them and runs out (the puddle: combat/view_wicks.js).
      faint: { dur: .9, hold: true, blend: .06, mood: 'closed', keys: [[.12, { y: .03, pitch: -14, np: -26, open: 1.2, glow: 1.6 }, 'snap'], [.5, { y: -.34, pitch: 4, lean: 8, fx: .16, hx: .16, np: 16, hp: 20, open: .4, glow: .3 }, 'in'], [.9, { y: -.40, sq: -.40, lean: 12, np: 24, glow: -.5 }, 'out']] },
      call: { dur: 1.1, at: .45, keys: [[.3, { y: -.10, np: 10, glow: .6 }, 'out'], [.45, { y: .08, pitch: -18, np: -30, hp: -26, open: 1.3, glow: 1.8 }, 'snap'], [.8, { hr: 8, open: 1.1 }], [1.1, {}, 'io']] },
      sit: { dur: .5, hold: true, keys: [[.5, { y: -.20, np: 8, hp: 10, glow: -.2 }, 'out']] },
    },
    idles: { shake: null, sniff: null, scratch: null, stretch: null, tap: null, twitch: { dur: 1, keys: [[.06, { hr: 30, hy: 10 }, 'snap'], [.2, { hr: 26 }], [.28, { hr: -14 }, 'snap'], [.6, { hr: -10 }], [1, {}]] } },
  },
};
