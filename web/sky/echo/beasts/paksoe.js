// ECHO ISLES: Paksoe, a small whale that is a bok choy; grown up Kropvis, a broad old whale with a whole cabbage for a cloak. What is
// special about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/paksoe.py
// It drifts as slowly as steam: the leaves at its sides row, the leaf tail goes up and down.
const both = (k, o) => ({ [`${k}_l`]: o, [`${k}_r`]: o }), leaf = { stiff: 2.2, drag: 0.2, g: 0.02, wind: 0.3, max: 16 }, small = { stiff: 2.4, drag: 0.14, g: 0, wind: 0.5, max: 24 };
// blows three drops of dew: the small leaves on its head stand up
const spout = { dur: 2.6, mood: 'closed', keys: [[0.5, { pitch: 7, sq: 0.05, up: -0.05 }], [0.8, { sq: -0.05, up: 0.03, pitch: -4 }, 'snap'], [1.15, { sq: 0.05 }], [1.4, { sq: -0.05, up: 0.06 }, 'snap'], [1.75, { sq: 0.04 }], [2.0, { sq: -0.04, up: 0.05 }, 'snap'], [2.6, { sq: 0, up: 0, pitch: 0 }]] };
// chews on nothing, with great content
const chew = { dur: 2.8, mood: 'happy', keys: [[0.3, { hr: 5, sq: 0.02 }], [0.6, { hr: -4, sq: -0.02 }], [0.9, { hr: 5, sq: 0.02 }], [1.2, { hr: -4, sq: -0.02 }], [1.5, { hr: 4, sq: 0.02 }], [2.0, { hr: 0, hp: -9, pitch: -6, w: 14 }], [2.8, { hp: 0, pitch: 0, w: 0, sq: 0 }]] };
// a lazy round
const drift = { dur: 3.4, keys: [[0.6, { roll: 10, pitch: -4, tail: 10 }], [2.7, { spin: 360, roll: 12, up: 0.1, w: 12 }, 'io'], [3.4, { spin: 360, roll: 0, pitch: 0, up: 0, w: 0, tail: 0 }]] };
const do_ = {
  call: { dur: 2.0, at: 0.6, mood: 'closed', keys: [[0.4, { pitch: 9, hp: 5, w: -12, tail: -8 }], [0.8, { pitch: -13, hp: -9, w: 26, up: 0.08, tail: 14, open: 0.8 }, 'io'], [1.5, { pitch: -11, hp: -10, w: 18, hr: 5, open: 0.6 }], [2.0, { pitch: 0, hp: 0, w: 0, up: 0, tail: 0, hr: 0, open: 0 }]] },
  // a slow barrel roll
  happy: { dur: 2.1, at: 0.8, mood: 'happy', keys: [[0.3, { up: -0.08, roll: -16, w: -10 }, 'out'], [1.5, { up: 0.3, roll: 360, w: 30, tail: 12 }, 'io'], [1.8, { up: 0.04, roll: 372 }], [2.1, { roll: 360, up: 0, w: 0, tail: 0 }]] },
  // a soft bump with its belly
  attack: { dur: 1.35, at: 0.62, mood: 'keen', keys: [[0.38, { fwd: -0.4, up: 0.24, pitch: -20, w: 24, tail: 16, sq: 0.05 }, 'out'], [0.62, { fwd: 1.05, up: 0.06, pitch: -12, w: -18, tail: -18, sq: -0.12 }, 'in'], [0.8, { fwd: 0.8, up: 0.16, sq: 0.05, pitch: 0 }, 'out'], [1.35, { fwd: 0, up: 0, pitch: 0, w: 0, tail: 0, sq: 0 }, 'io']] },
  // the quilt of leaves: opens everything wide, then lays it down
  special: { dur: 2.5, at: 1.35, mood: 'closed', keys: [[0.6, { up: -0.06, w: -16, pitch: 8, glow: 0.4 }], [1.35, { up: 0.42, w: 40, pitch: -18, tail: 18, glow: 1.2, open: 0.6 }, 'back'], [1.9, { up: 0.3, w: -8, pitch: 4, glow: 0.8 }, 'io'], [2.5, { up: 0, w: 0, pitch: 0, tail: 0, glow: 0, open: 0 }]] },
  sleep: { dur: 2.2, hold: true, blend: 0.6, mood: 'closed', slow: 0.4, keys: [[2.2, { up: -0.34, pitch: 5, roll: 7, w: -26, tail: -12, hp: 6 }]] },
  sit: { dur: 1.1, hold: true, blend: 0.35, keys: [[1.1, { up: -0.24, w: -8, tail: -5 }]] },
  hit: { dur: 0.7, mood: 'worried', keys: [[0.1, { fwd: -0.2, pitch: -14, roll: 9, sq: -0.09, w: 20 }, 'snap'], [0.3, { roll: -7, sq: 0.05 }], [0.7, { fwd: 0, pitch: 0, roll: 0, sq: 0, w: 0 }, 'out']] },
  faint: { dur: 1.7, hold: true, blend: 0.35, mood: 'closed', slow: 0.6, keys: [[0.3, { up: 0.05, roll: -8 }], [1.3, { up: -0.40, roll: 24, pitch: 6, w: -20, tail: -18 }, 'in'], [1.7, { up: -0.39 }]] },
};
// the grown one is heavy: everything slower, and for joy he leaps like a whale out of the water
const cloak = { stiff: 2.4, drag: 0.16, g: 0, wind: 0.35, max: 9 };
const big = {
  ...do_,
  happy: { dur: 2.4, at: 0.9, mood: 'happy', keys: [[0.4, { up: -0.14, pitch: 16, w: -14, tail: 12 }, 'out'], [1.05, { up: 0.42, pitch: -34, w: 34, tail: -14 }, 'out'], [1.65, { up: 0.16, pitch: 20, w: 6, tail: 18 }, 'io'], [2.4, { up: 0, pitch: 0, w: 0, tail: 0 }, 'back']] },
  // he comes down on you with his soft belly
  attack: { dur: 1.45, at: 0.68, mood: 'keen', keys: [[0.42, { fwd: -0.35, up: 0.26, pitch: -20, w: 26, tail: 16 }, 'out'], [0.68, { fwd: 0.9, up: 0.02, pitch: 10, w: -16, tail: -18, sq: -0.07 }, 'in'], [0.86, { fwd: 0.72, up: 0.10, sq: 0.03, pitch: -4 }, 'out'], [1.45, { fwd: 0, up: 0, pitch: 0, w: 0, tail: 0, sq: 0 }, 'io']] },
  sleep: { dur: 2.4, hold: true, blend: 0.6, mood: 'closed', slow: 0.4, keys: [[2.4, { up: -0.30, pitch: 15, roll: 5, w: -20, tail: -10 }]] },
  sit: { dur: 1.1, hold: true, blend: 0.35, keys: [[1.1, { up: -0.22, pitch: 8, w: -8, tail: -4 }]] },
};
export default {
  glow: 0.3, breath: 0.4, puff: 1.6, idles: { spout, chew, drift, roll: null, dip: null },
  young: { do: do_, gait: { type: 'float', beat: 0.72, flap: 1.0, bob: 0.9 }, stance: { up: 0.61 }, face: { gaze: 0.1, line: 0.08 }, loose: { x_new: { stiff: 3, drag: 0.12, g: 0, wind: 0.4, max: 12 }, ...both('x_tl', leaf), ...both('x_tl2', small), wl2: leaf, wr2: leaf, tail2: { stiff: 2.2, max: 22 }, tail3: { stiff: 2, max: 22 } } },
  grown: { do: big, gait: { type: 'float', beat: 0.55, flap: 0.9, bob: 0.9 }, stance: { up: 0.42, pitch: -13 }, face: { gaze: 0.08, line: 0.08 }, loose: { x_new: { stiff: 2.6, drag: 0.12, g: 0, wind: 0.5, max: 14 }, ...both('x_cl', cloak), x_cb: cloak, ...both('x_tl', leaf), ...both('x_tl2', small), wl2: leaf, wr2: leaf, tail1: { stiff: 2.6, max: 9 }, tail2: { stiff: 2.4, max: 16 }, tail3: { stiff: 2.2, max: 20 } } },
};
