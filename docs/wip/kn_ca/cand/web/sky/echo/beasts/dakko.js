// ECHO ISLES: Dakko, the pangolin of roof tiles; grown up Dakkoning, with the ridge of a palace. He rolls up when it gets too much.
// What is special about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/dakko.py
const loose = { ear_l: { stiff: 5, max: 12 }, ear_r: { stiff: 5, max: 12 }, tail1: { stiff: 4, drag: 0.2, g: 0.01, max: 12 }, tail2: { stiff: 3, drag: 0.18, g: 0.01, max: 16 }, tail3: { stiff: 2.6, drag: 0.16, g: 0.01, max: 20 } };
// k = how far he bows his head: the young one holds it high, the grown one low already
const does = (k, far, high) => ({
  sleep: { dur: 1.8, hold: true, blend: 0.4, mood: 'closed', slow: 0.5, keys: [[0.6, { y: -0.06, np: 14 * k, hp: 10 * k }], [1.8, { y: -0.1 - 0.03 * k, bend: 16 * k, np: 26 * k, hp: 22 * k, hy: 10, tail: 12, taily: 26, ear: -20, fz: -0.08, hz: 0.08, sq: -0.02 }]] },
  faint: { dur: 1.1, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.15, { pitch: -8, hp: -14, ear: -14 }, 'out'], [0.6, { y: -0.1, pitch: 0, np: 20 * k, hp: 14 * k, hr: 10, tail: 8 }], [1.1, { y: -0.11 - 0.03 * k, bend: 10 * k, np: 26 * k, hp: 14 * k, hr: 20, tail: 13, sq: -0.03 }, 'in']] },
  sit: { dur: 0.7, hold: true, blend: 0.2, keys: [[0.7, { y: -0.08, pitch: -7, bend: -4, np: 4, hp: 4, hz: 0.06, tail: 13, taily: 12 }, 'back']] },
  eat: { dur: 2.0, at: 0.5, keys: [[0.4, { bend: 14 * k, np: 32 * k, hp: 22 * k, y: -0.05, pitch: 5 * k }], [0.6, { hp: 28 * k }], [0.8, { hp: 18 * k }], [1.0, { hp: 28 * k }], [1.2, { hp: 18 * k }], [1.4, { np: 0, hp: 0, bend: 0, hr: 6 }, 'out'], [1.6, { hr: -4 }], [2.0, { y: 0, pitch: 0, hr: 0 }]] },
  // rolls up and over like a loose tile
  attack: { dur: 1.2, at: 0.68, mood: 'closed', keys: [[0.24, { fwd: -0.24, y: -0.1, bend: 26 * k, np: 40 * k, hp: 30 * k, tail: 4, sq: -0.04, fz: -0.1, fy: 0.08, hz: 0.1, hfy: 0.06, tip: 0 }, 'out'], [0.42, { up: high, tip: 170, tail: -26 }, 'out'], [0.6, { fwd: far, up: high * 0.7, tip: 360, tail: 12, sq: 0 }, 'lin'], [0.7, { fwd: far * 0.92, up: 0, bend: 6 * k, np: 6 * k, hp: 0, y: -0.07, tail: 14, sq: -0.07, fz: 0, fy: 0, hz: 0, hfy: 0 }, 'out'], [1.2, { fwd: 0, tip: 360, y: 0, bend: 0, np: 0, tail: 0, sq: 0 }, 'io']] },
  hit: { dur: 0.5, mood: 'worried', keys: [[0.07, { fwd: -0.12, pitch: -2, np: 12 * k, hp: 10 * k, sq: -0.09, ear: 20, y: -0.03, tail: 9 }, 'snap'], [0.2, { fwd: -0.13, hp: 4 * k, sq: 0.03 }], [0.5, { fwd: 0, pitch: 0, np: 0, hp: 0, sq: 0, ear: 0, y: 0, tail: 0 }]] }, // a wall: it hardly gives way
  special: { dur: 1.9, at: 0.95, mood: 'keen', keys: [[0.4, { y: 0.03, pitch: -13, np: 8 * k, fy: 0.16, sq: 0.04, glow: 0.3, tail: 12 }, 'out'], [0.6, { y: -0.11, pitch: 2, bend: 12 * k, np: 24 * k, hp: 18 * k, fy: 0, sq: -0.08, glow: 0.8, tail: 14 }, 'in'], [0.95, { y: -0.12, glow: 1.4, sq: -0.09 }], [1.35, { y: -0.1, glow: 1.1 }], [1.9, { y: 0, pitch: 0, bend: 0, np: 0, hp: 0, sq: 0, glow: 0, tail: 0 }, 'back']] },
});
const small = k => ({
  scratch: null, shake: null,
  hide: { dur: 2.6, keys: [[0.18, { wide: 0.6, ear: 18, y: 0.02 }, 'snap'], [0.45, { y: -0.1, bend: 22 * k, np: 34 * k, hp: 30 * k, ear: -24, lid: 1, wide: 0, tail: 12, taily: 24, sq: -0.05 }, 'out'], [1.3, { y: -0.1, hp: 30 * k }], [1.6, { np: 16 * k, hp: 2, lid: 0, bend: 14 * k, ear: 6 }], [1.9, { hy: 26 }], [2.2, { hy: -22, np: 8 * k }], [2.6, { y: 0, bend: 0, np: 0, hp: 0, hy: 0, tail: 0, taily: 0, ear: 0, sq: 0 }]] },
  rattle: { dur: 1.5, mood: 'happy', keys: [[0.2, { y: -0.04, sq: -0.03 }], [0.3, { lean: 7, tilt: -5 }], [0.4, { lean: -7, tilt: 5 }], [0.5, { lean: 7, tilt: -5 }], [0.6, { lean: -7, tilt: 5 }], [0.72, { lean: 5, tilt: -4 }], [0.9, { lean: 0, tilt: 0, y: 0.03, np: -12, hp: -6, tail: 14, sq: 0.03 }], [1.5, { y: 0, np: 0, hp: 0, tail: 0, sq: 0 }]] },
});
export default {
  loose, face: { gaze: 0.13 },
  young: { gait: { stride: 0.95, bob: 1.3, wag: 0.7, bound: false }, do: does(1, 0.95, 0.6), idles: small(1) },
  grown: { gait: { stride: 0.95, bob: 0.9, wag: 0.8, bound: false }, do: does(0.28, 0.8, 0.82), idles: small(0.3) },
};
