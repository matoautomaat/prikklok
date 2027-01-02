// ONLY TO FIGHT: the Weirfang of the river. An eel as long as a boat, its head held high, with teeth of glass. It pours itself over the ground.
// Its shape: art/sky/forge/made/weirfang.py. blow_<id>: 0 the sign begins, 1 it lands, after that seconds (combat/rt_threats.js). Channels: _move.js. A serpent: b1 .. b5 go back from its middle.
const gill = { stiff: 1.6, drag: .16, wind: .4, weight: .1, max: 40 };
export default {
  stern: true, many: true, both: true, // its fins are one sheet
  grown: {
    gait: { type: 'serpent', wave: .62 }, stance: { up: .03 }, glow: .6, breath: .5, loose: { x_gill_l: gill, x_gill_r: gill, wl2: { stiff: 2.4, drag: .2, wind: .2, max: 20 }, wr2: { stiff: 2.4, drag: .2, wind: .2, max: 20 } },
    do: {
      // The neck bends far back, like a spring, the mouth open; then it strikes in one straight line.
      blow_weirlunge: { dur: 2, at: 1, mood: 'keen', keys: [[.25, { fwd: -.10, np: -16, hp: 10, w: 20, glow: .5 }, 'out'], [.55, { fwd: -.20, pitch: -14, np: -32, hp: 34, w: 46, open: .5, glow: 1 }, 'io'], [.9, { fwd: -.24, pitch: -17, np: -36, hp: 38, w: 54, open: 1.1, glow: 1.5 }],
        [1, { fwd: .40, pitch: 9, np: 44, hp: -38, w: -20, open: 1.3, glow: 1.2 }, 'snap'], [1.1, { fwd: .36, np: 42, hp: -34, open: 0 }, 'snap'], [1.4, { fwd: .10, pitch: 12, np: 20, hp: -6, hr: 12, w: 4, glow: .2 }, 'out'], [2, {}, 'io']] },
      // It draws itself together and stands quite still; its lamps burn brighter and brighter, and the ground round it crackles.
      blow_lampshock: { dur: 2.2, at: 1, mood: 'keen', keys: [[.3, { up: -.02, np: 16, hp: 18, w: -18, bend: 14, glow: 1 }, 'out'], [.55, { np: 20, hp: 22, w: -26, twist: 8, glow: 2 }, 'io'], [.7, { twist: -8, glow: 2.6 }], [.82, { twist: 7, glow: 3.2 }], [.92, { twist: 0, np: 24, hp: 24, w: -30, glow: 3.8 }],
        [1, { up: .05, np: -26, hp: -22, w: 62, bend: -10, open: 1.2, glow: 4.4 }, 'snap'], [1.3, { np: -18, hp: -14, w: 40, open: .7, glow: 1.4 }, 'out'], [1.7, { up: 0, np: 12, hp: 10, w: 4, bend: 0, open: 0, glow: -.4 }, 'io'], [2.2, {}, 'io']] },
      call: { dur: 1.5, at: .45, mood: 'keen', keys: [[.3, { np: 16, hp: 10, w: -10 }, 'out'], [.5, { np: -18, hp: -20, w: 56, open: 1.3, glow: 1.4 }, 'snap'], [1, { np: -16, hr: 8, w: 50, open: 1.1 }], [1.5, {}, 'io']] },
      look: { dur: 2, mood: 'keen', keys: [[.35, { np: -8, glow: .5 }, 'io'], [.8, { hy: 34, yaw: 8 }, 'io'], [1.4, { hy: -34, yaw: -8 }, 'io'], [2, {}, 'io']] },
      eat: { dur: 2.3, mood: 'keen', keys: [[.6, { np: 48, hp: 20, pitch: 10 }, 'io'], [.85, { open: .9 }], [1, { open: 0, np: 52 }, 'snap'], [1.3, { np: 20, hp: -24, open: .5 }, 'out'], [1.5, { open: 0 }, 'snap'], [2.3, {}, 'io']] },
      sit: { dur: 1, hold: true, mood: 'closed', keys: [[1, { np: 56, hp: -10, pitch: 8, w: -34, glow: -.4 }, 'io']] },
      wake: { dur: .9, mood: 'keen', keys: [[.3, { np: -14, hp: -8, w: 50, open: .9, glow: 1.4 }, 'snap'], [.9, {}, 'io']] },
      hit: { dur: .42, mood: 'keen', keys: [[.05, { np: -18, hp: 16, hr: 16, fwd: -.06, w: 30, open: .8 }, 'snap'], [.42, {}, 'out']] },
      faint: { dur: 1.4, hold: true, blend: .06, mood: 'closed', keys: [[.16, { np: -24, hp: -24, w: 60, open: 1.3, glow: 2 }, 'snap'], [.6, { np: 10, hr: 24, w: 16, glow: .2, yaw: 12 }, 'io'], [1, { np: 62, hp: 8, roll: 14, w: -20, open: .6, glow: -1 }, 'in'], [1.4, { np: 66, hp: 4, roll: 18, glow: -2 }, 'out']] },
    },
    idles: { shake: null, stretch: null, tap: null, sniff: { dur: 1.6, mood: 'keen', keys: [[.4, { np: 20, hp: -10, fwd: .05 }, 'io'], [.7, { ny: 14 }], [1, { ny: -14 }], [1.6, {}, 'io']] }, scratch: null },
  },
};
