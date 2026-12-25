// ECHO ISLES: Kolibij, a bumblebee with a coal briquette for a behind; grown up Gloeihommel, a small tin stove that flies.
// What is special about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/kolibij.py
// A low lazy hum: quick small beats, no gliding, and a heavy behind that swings after it. Young: tail1 is the coal. Grown: tail1 is the
// kettle, tail2 its lid (`tail`, `taily` tip them), pl1 and pr1 the two halves of the fire tongs (`as` opens them).
const feel = { stiff: 3.4, drag: 0.2, g: 0.01, wind: 0.1, max: 16 }, leg = { stiff: 1.7, drag: 0.14, g: 0.10, wind: 0.12, max: 32 }, legs = Object.fromEntries(['fa', 'fb', 'fc'].flatMap(k => ['l', 'r'].map(s => [`x_${k}_${s}`, leg])));
// a small figure of eight on the spot
const eight = { dur: 3.4, mood: 'happy', keys: [[0.5, { side: 0.22, roll: -12, up: 0.08, yaw: 14 }], [1.0, { side: 0, roll: 0, up: -0.05, yaw: 0 }], [1.5, { side: -0.22, roll: 12, up: 0.08, yaw: -14 }], [2.0, { side: 0, roll: 0, up: -0.05, yaw: 0 }], [2.5, { side: 0.16, roll: -9, up: 0.06, yaw: 9 }], [3.4, { side: 0, roll: 0, up: 0, yaw: 0 }]] };
const rattle = (t, n, a) => Array.from({ length: n }, (_, i) => [t + i * 0.11, { tail: i % 2 ? a : -a * 0.6, taily: i % 2 ? -a * 0.7 : a * 0.7 }]); // the lid dances: it boils
const young = {
  // looks round at its coal, blows on it, and the holes light up
  blow: { dur: 3.0, mood: 'happy', keys: [[0.45, { spin: 28, hy: 62, hp: 6, tail: 16, taily: 14, lean: -8 }], [0.8, { sq: 0.05, hp: 0 }], [1.05, { sq: -0.05, hp: 10, glow: 0.7 }, 'out'], [1.4, { sq: 0.05, hp: 0, glow: 0.5 }], [1.7, { sq: -0.06, hp: 11, glow: 1.4 }, 'out'], [2.2, { glow: 1.1, sq: 0 }], [3.0, { spin: 0, hy: 0, hp: 0, tail: 0, taily: 0, lean: 0, glow: 0 }]] },
  // warms its feelers: the coal comes up, the feelers go back to it
  warm: { dur: 2.6, mood: 'closed', keys: [[0.5, { ear: -58, earo: -10, tail: 26, hp: -12, pitch: 10, glow: 0.5 }], [0.9, { earl: 10, earr: -10 }], [1.25, { earl: -10, earr: 10, glow: 0.9 }], [1.6, { earl: 10, earr: -10 }], [2.0, { earl: 0, earr: 0, glow: 0.4 }], [2.6, { ear: 0, earo: 0, tail: 0, hp: 0, pitch: 0, glow: 0 }]] },
};
const grown = {
  // does the water boil yet? puts its head askew and listens; then the lid answers
  listen: { dur: 3.2, keys: [[0.35, { hy: 34, hr: 22, earr: -18, earl: 14, lean: -4 }, 'back'], [1.2, { hy: 36, hr: 24 }], ...rattle(1.3, 6, 7), [2.05, { tail: 0, taily: 0, hr: 24, hy: 34 }], [2.4, { hy: 0, hr: 0, hp: 8, glow: 0.8 }], [3.2, { hp: 0, earl: 0, earr: 0, lean: 0, glow: 0 }]] },
  // tries its tongs: click, click
  tongs: { dur: 1.9, mood: 'keen', keys: [[0.3, { as: 20, ap: 12, hp: 8 }], [0.42, { as: -5 }, 'snap'], [0.7, { as: 20 }], [0.82, { as: -5 }, 'snap'], [1.1, { ap: 20, as: 8 }], [1.9, { ap: 0, as: 0, hp: 0 }]] },
};
export default {
  glow: 0.95, flicker: 0.22,
  young: {
    gait: { beat: 3.2, flap: 0.72, glide: 0, stand: 0.34 }, stance: { up: 0.72, w: 4 }, face: { gaze: 0.09 }, loose: { ear_l: feel, ear_r: feel, ...legs, tail1: { stiff: 2.6, drag: 0.12, g: 0.05, wind: 0.05, max: 14 } }, idles: { eight, ...young, roll: null, dip: null },
    do: {
      call: { dur: 1.4, at: 0.35, mood: 'happy', keys: [[0.2, { hp: 10, tail: -10, sq: -0.05 }], [0.4, { hp: -14, tail: 22, sq: 0.06, up: 0.08, glow: 1.1, ear: 14, w: 12 }, 'back'], [0.65, { hp: -6, tail: 6, glow: 0.4 }], [0.85, { hp: -14, tail: 22, sq: 0.06, glow: 1.2, w: 12 }, 'back'], [1.4, { hp: 0, tail: 0, sq: 0, up: 0, glow: 0, ear: 0, w: 0 }]] },
      happy: { dur: 1.7, at: 0.7, mood: 'happy', keys: [[0.2, { up: -0.12, sq: -0.06, tail: -8 }, 'out'], [0.9, { up: 0.5, spin: 360, tail: 24, glow: 1.8, w: 16, sq: 0.05 }, 'io'], [1.25, { up: 0.2, spin: 360, glow: 1.4, tail: 8 }], [1.7, { up: 0, spin: 360, tail: 0, glow: 0, w: 0, sq: 0 }]] },
      // turns its back on you in the air and comes disc first
      attack: { dur: 1.2, at: 0.6, mood: 'keen', keys: [[0.34, { fwd: -0.35, up: 0.34, spin: 180, pitch: 4, glow: 1.1, w: 14 }, 'out'], [0.44, { fwd: -0.4, up: 0.36, pitch: -26, glow: 1.5 }], [0.6, { fwd: 1.05, up: 0.0, pitch: -34, glow: 2.2, tail: 6 }, 'in'], [0.74, { fwd: 0.85, up: 0.22, pitch: -12, tail: -14, glow: 1 }, 'out'], [1.2, { fwd: 0, up: 0, spin: 360, pitch: 0, tail: 0, glow: 0, w: 0 }, 'io']] },
      special: { dur: 2.2, at: 1.3, mood: 'keen', keys: [[0.4, { up: -0.1, sq: -0.07, tail: -10, glow: 0.6 }], [0.95, { up: 0.75, spin: 540, fwd: -0.4, sq: 0.04, glow: 1.8, w: 16 }, 'io'], [1.12, { up: 0.8, pitch: -28, glow: 2.4 }], [1.3, { fwd: 1.15, up: -0.02, pitch: -38, tail: 8, glow: 3 }, 'in'], [1.5, { fwd: 0.85, up: 0.3, pitch: -8, tail: -16, glow: 1.4 }, 'out'], [2.2, { fwd: 0, up: 0, spin: 720, pitch: 0, tail: 0, glow: 0, w: 0, sq: 0 }, 'io']] },
      // sits down like a coal in the shed; the holes are nearly out
      sleep: { dur: 2.0, hold: true, blend: 0.5, mood: 'closed', slow: 0.45, keys: [[0.8, { up: -0.5, glow: -0.3 }], [2.0, { up: -0.735, w: -30, wt: -10, pitch: -4, hp: 14, hr: 7, ear: 26, glow: -0.62, sq: -0.04 }]] },
      sit: { dur: 1.0, hold: true, blend: 0.3, keys: [[1.0, { up: -0.66, w: -6, pitch: -8, hp: 4 }]] },
      faint: { dur: 1.5, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.3, { up: 0.06, roll: -10, glow: -0.2 }], [1.05, { up: -0.72, roll: 15, pitch: -4, w: -34, hp: 14, ear: 36, glow: -0.75, sq: -0.05 }, 'in'], [1.2, { up: -0.68, sq: 0 }, 'out'], [1.5, { up: -0.72 }]] },
    },
  },
  grown: {
    gait: { beat: 2.7, flap: 0.5, glide: 0, stand: 0.08, bob: 0.8 }, stance: { up: 0.38, lid: 0.16 }, face: { gaze: 0.07 }, loose: { ear_l: feel, ear_r: feel, tail1: { stiff: 5, drag: 0.24, g: 0, wind: 0.02, max: 10 }, tail2: { stiff: 4, drag: 0.2, g: 0, wind: 0.02, max: 13 } }, idles: { eight: { ...eight, dur: 4.2, keys: eight.keys.map(([t, p, e]) => [t * 1.22, Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v * 0.6])), e]) }, ...grown, roll: null, dip: null },
    do: {
      call: { dur: 1.7, at: 0.4, mood: 'happy', keys: [[0.25, { hp: 9, sq: -0.04, tail: -4 }], [0.45, { hp: -14, sq: 0.05, up: 0.05, glow: 0.9, as: 16, ap: 10, ear: 12 }, 'back'], ...rattle(0.5, 7, 8), [1.7, { hp: 0, sq: 0, up: 0, glow: 0, as: 0, ap: 0, ear: 0, tail: 0, taily: 0 }]] },
      happy: { dur: 1.9, at: 0.5, mood: 'happy', keys: [[0.2, { up: -0.1, sq: -0.05 }, 'out'], [0.55, { up: 0.2, lean: 9, glow: 1.5, as: 22, ap: 24 }, 'back'], ...rattle(0.6, 9, 10), [0.9, { lean: -9, up: 0.1 }], [1.25, { lean: 7, up: 0.18, glow: 1.6, as: 6 }], [1.55, { lean: -3, up: 0.04, as: 20, tail: 0, taily: 0 }], [1.9, { lean: 0, up: 0, sq: 0, glow: 0, as: 0, ap: 0 }]] },
      // tongs wide, forward, and snap: the kettle jumps
      attack: { dur: 1.25, at: 0.6, mood: 'keen', keys: [[0.36, { fwd: -0.3, up: 0.12, pitch: -9, as: 34, ap: 16, glow: 0.7, tail: -4 }, 'out'], [0.54, { fwd: 0.82, up: 0.02, pitch: 8, as: 32, ap: 8 }, 'in'], [0.62, { fwd: 0.86, as: -7, sq: -0.05, tail: 14, taily: 8 }, 'snap'], [0.72, { tail: -8, taily: -8, up: 0.08, sq: 0.03 }], [0.84, { tail: 6, as: -6 }], [1.25, { fwd: 0, up: 0, pitch: 0, as: 0, ap: 0, tail: 0, taily: 0, glow: 0, sq: 0 }, 'io']] },
      special: { dur: 2.3, at: 1.35, mood: 'keen', keys: [[0.4, { up: -0.12, pitch: 7, as: 14, glow: 0.8, sq: -0.04 }], [0.95, { up: 0.4, fwd: -0.35, pitch: -12, as: 36, ap: 20, glow: 2, sq: 0.04 }, 'io'], ...rattle(0.5, 7, 9), [1.35, { fwd: 1.0, up: -0.04, pitch: 12, as: 26, ap: 6, glow: 2.6, tail: 16 }, 'in'], [1.45, { as: -8, taily: 9, tail: -9 }, 'snap'], [1.62, { up: 0.12, taily: -7, tail: 6, glow: 1.2 }], [2.3, { fwd: 0, up: 0, pitch: 0, as: 0, ap: 0, glow: 0, tail: 0, taily: 0, sq: 0 }, 'io']] },
      // the stove stands on its four feet, the wings lie down, the fire is banked
      sleep: { dur: 2.2, hold: true, blend: 0.5, mood: 'closed', slow: 0.45, keys: [[0.9, { up: -0.3, glow: -0.3 }], [2.2, { up: -0.38, w: -13, hp: 12, hr: 5, ear: 24, ap: -8, as: -2, glow: -0.62 }]] },
      sit: { dur: 1.0, hold: true, blend: 0.3, keys: [[1.0, { up: -0.375, w: -4 }]] },
      hit: { dur: 0.7, mood: 'worried', keys: [[0.08, { fwd: -0.14, pitch: -10, hp: 12, roll: 7, tail: -14, taily: 10 }, 'snap'], [0.2, { tail: 10, taily: -8 }], [0.32, { roll: -5, tail: -6 }], [0.7, { fwd: 0, pitch: 0, hp: 0, roll: 0, tail: 0, taily: 0 }, 'out']] },
      faint: { dur: 1.5, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.3, { up: 0.04, roll: -5, tail: -8, glow: -0.2 }], [1.0, { up: -0.36, roll: 5, w: -15, hp: 17, hr: 8, ear: 34, ap: -10, tail: 12, glow: -0.75, sq: -0.05 }, 'in'], [1.15, { up: -0.34, sq: 0, tail: 4 }, 'out'], [1.5, { up: -0.37, roll: 4, tail: 8 }]] },
    },
  },
};
