// ECHO ISLES: Vonkel, the marten whose tail is a candle wick; grown up Vlamaran, with candles in a collar of wax. What is special
// about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/vonkel.py
const tail = { tail1: { stiff: 3, drag: 0.2, g: 0.02, max: 16 }, tail2: { stiff: 2.4, drag: 0.18, g: 0.03, max: 20 }, tail3: { stiff: 2, drag: 0.16, g: 0.03, max: 24 }, tail4: { stiff: 1.8, drag: 0.15, g: 0.03, max: 26 }, x_flame: { stiff: 1.5, drag: 0.3, g: -0.05, wind: 1.1, max: 40 } };
export default {
  flicker: 0.32, glow: 0.62,
  young: {
    acts: 'two', gait: { type: 'two', stride: 1.15, lean: 0.8, arms: 0.35, bob: 1.3 }, arm: [0.75, 0.75], face: { gaze: 0.12 },
    loose: { ...tail, ear_l: { stiff: 5, max: 12 }, ear_r: { stiff: 5, max: 12 } },
    do: {
      call: { dur: 1.3, at: 0.35, mood: 'closed', keys: [[0.2, { np: 10, hp: 8, y: -0.05, sq: -0.04 }, 'out'], [0.38, { np: -18, hp: -16, bend: -12, y: 0.05, open: 1, tail: 26, glow: 0.9, sq: 0.05 }, 'back'], [0.55, { hr: 5 }], [0.72, { hr: -5 }], [0.95, { np: -16, open: 0.8 }], [1.3, { np: 0, hp: 0, bend: 0, y: 0, open: 0, tail: 0, glow: 0, sq: 0, hr: 0 }]] },
      attack: { dur: 0.95, at: 0.4, mood: 'keen', keys: [[0.2, { fwd: -0.3, y: -0.14, pitch: 16, sq: -0.08, tail: -14, ap: -20 }, 'out'], [0.4, { fwd: 1.1, up: 0.32, y: 0, pitch: 4, sq: 0.08, spin: 300, tail: 30, ap: 50, glow: 1, hfp: 30 }, 'in'], [0.55, { fwd: 1.0, up: 0.05, spin: 360, tail: 10, ap: 10 }, 'out'], [0.68, { up: 0, y: -0.1, sq: -0.07, glow: 0.4, hfp: 0 }, 'in'], [0.95, { fwd: 0, y: 0, sq: 0, pitch: 0, spin: 360, tail: 0, ap: 0, glow: 0 }, 'io']] },
      sit: { dur: 0.8, hold: true, blend: 0.25, keys: [[0.8, { y: -0.13, pitch: 4, bend: -8, np: 4, tail: 13, taily: 14, ap: 8 }, 'back']] },
      sleep: { dur: 1.8, hold: true, blend: 0.4, mood: 'closed', slow: 0.5, keys: [[0.6, { y: -0.06, pitch: 10, np: 12, hp: 10, ap: 14 }], [1.8, { y: -0.17, pitch: 24, bend: 14, np: 20, hp: 22, hy: 20, hr: 8, ap: 34, ae: 20, ear: -14, tail: 9, taily: 16, glow: -0.25, sq: -0.02 }]] },
      faint: { dur: 1.2, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.2, { pitch: -8, hp: -14 }, 'out'], [0.65, { y: -0.12, pitch: 14, hr: 12 }], [1.2, { y: -0.18, pitch: 28, bend: 14, np: 22, hp: 14, hr: 18, ap: 30, tail: 9, glow: -0.45 }, 'in']] },
      special: { dur: 1.7, at: 1.02, mood: 'keen', keys: [[0.4, { y: -0.16, bend: 14, np: 10, sq: -0.08, tail: 34, glow: 0.8, ap: 20 }, 'out'], [0.62, { fwd: -0.45, y: -0.18, pitch: 14, taily: 14, glow: 1.4 }], [0.78, { taily: -14 }], [1.02, { fwd: 2.0, up: 0.16, y: 0, pitch: 26, bend: 0, np: -16, sq: 0.12, tail: 6, taily: 0, glow: 1.9, ap: -40 }, 'in'], [1.25, { fwd: 1.7, up: 0, y: -0.08, pitch: 0, sq: -0.06, glow: 0.8, ap: 0 }, 'out'], [1.7, { fwd: 0, y: 0, np: 0, sq: 0, tail: 0, glow: 0 }, 'io']] },
    },
    idles: {
      stretch: null,
      periscope: { dur: 2.4, keys: [[0.22, { y: 0.07, bend: -16, pitch: -12, np: -4, hp: 12, sq: 0.05, ear: 10, ap: -10 }, 'back'], [0.6, { hy: 34 }], [0.95, { hy: 32 }], [1.2, { hy: -34 }, 'snap'], [1.7, { hy: -30 }], [2.4, { y: 0, bend: 0, pitch: 0, np: 0, hp: 0, sq: 0, ear: 0, hy: 0, ap: 0 }]] },
      warm: { dur: 2.7, mood: 'happy', keys: [[0.4, { hy: 46, twist: 22, np: 10, taily: 34, tail: 12, glow: 0.5, alp: 34, arp: 34, ae: 14 }], [0.7, { alp: 24, arp: 44 }], [0.95, { alp: 44, arp: 24 }], [1.2, { alp: 24, arp: 44 }], [1.45, { alp: 44, arp: 24, glow: 0.7 }], [1.8, { alp: 34, arp: 34, hy: 40 }], [2.7, { hy: 0, twist: 0, np: 0, taily: 0, tail: 0, glow: 0, alp: 0, arp: 0, ae: 0 }]] },
    },
  },
  grown: {
    gait: { stride: 1.2, bob: 1.1 }, face: { gaze: 0.12 },
    loose: { ...tail, ear_l: { stiff: 5, max: 12 }, ear_r: { stiff: 5, max: 12 } },
    do: {
      attack: { dur: 0.95, at: 0.42, mood: 'keen', keys: [[0.24, { fwd: -0.3, y: -0.12, pitch: 6, sq: -0.06, tail: 18, hp: 8 }, 'out'], [0.42, { fwd: 1.0, up: 0.26, y: 0, pitch: -10, np: 10, sq: 0.07, fz: 0.2, fy: 0.12, tail: -16, glow: 1.1, open: 0.8, hfp: 30 }, 'in'], [0.56, { fwd: 1.0, up: 0.04, pitch: 8, fz: 0.05, fy: 0 }, 'out'], [0.68, { up: 0, y: -0.09, sq: -0.06, glow: 0.4, hfp: 0, tail: 20 }, 'in'], [0.95, { fwd: 0, y: 0, pitch: 0, np: 0, sq: 0, fz: 0, open: 0, tail: 0, glow: 0, hp: 0 }, 'io']] },
      sleep: { dur: 1.8, hold: true, blend: 0.4, mood: 'closed', slow: 0.5, keys: [[0.6, { y: -0.08, np: 10, hp: 8 }], [1.8, { y: -0.21, bend: 8, np: 18, hp: 16, hy: 18, hr: 8, ear: -14, tail: 10, taily: 18, glow: -0.25, fz: 0.08, hz: 0.06 }]] },
      special: { dur: 1.8, at: 1.05, mood: 'keen', keys: [[0.45, { y: -0.13, pitch: 8, np: 14, sq: -0.06, tail: 40, glow: 1 }, 'out'], [0.65, { fwd: -0.4, y: -0.15, taily: 16, glow: 1.6 }], [0.82, { taily: -16 }], [1.05, { fwd: 2.2, up: 0.14, y: 0, pitch: -4, np: 0, sq: 0.1, fz: 0.18, hz: -0.16, tail: -4, taily: 0, glow: 2.1 }, 'in'], [1.3, { fwd: 1.9, up: 0, y: -0.08, sq: -0.06, fz: 0, hz: 0, glow: 0.9 }, 'out'], [1.8, { fwd: 0, y: 0, pitch: 0, sq: 0, tail: 0, glow: 0 }, 'io']] },
    },
    idles: {
      scratch: null,
      candlelight: { dur: 3.0, mood: 'closed', keys: [[0.6, { np: -14, hp: -8, y: 0.02, tail: 24, glow: 0.7 }], [1.2, { taily: 20, hr: 7, glow: 1 }], [1.9, { taily: -20, hr: -7, glow: 0.8 }], [2.4, { taily: 0, hr: 0 }], [3.0, { np: 0, hp: 0, y: 0, tail: 0, glow: 0 }]] },
      sneeze: { dur: 1.5, keys: [[0.3, { np: -12, hp: -14, lid: 0.7, open: 0.4, sq: 0.03 }], [0.5, { np: -16, hp: -18, lid: 1 }], [0.6, { np: 16, hp: 18, y: -0.05, open: 0, glow: -0.55, sq: -0.05, ear: 20 }, 'snap'], [0.85, { np: 4, hp: 2, lid: 0, y: 0, glow: -0.4, ear: 0, wide: 0.5, sq: 0 }], [1.05, { glow: 0.9, hy: 14 }, 'snap'], [1.5, { np: 0, hp: 0, glow: 0, hy: 0, wide: 0 }]] },
    },
  },
};
