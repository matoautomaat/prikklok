// ECHO ISLES: Zegella, the slug with a jade seal on her back; grown up Pagodella, with a pagoda and twelve bells that ring by themselves.
// What is special about it; all numbers: _move.js (channels, gait `slide`), _acts.js (what everybody can do). Its shape: art/sky/beasts/zegella.py
// She has no legs: what others do with a jump she does by drawing in and stretching. `ear` = the stalks of her eyes, she feels with them.
const stalk = { stiff: 3.4, drag: 0.2, g: 0.01, wind: 0.04, max: 14 }, top = { stiff: 3.8, drag: 0.2, g: 0.01, wind: 0.03, max: 9 }, tail = { stiff: 3, drag: 0.24, g: 0, wind: 0, max: 14 };
const eyes = { ear_l: stalk, ear_r: stalk, ear_l2: top, ear_r2: top, tail1: tail, tail2: tail };
const bell = { stiff: 1.5, drag: 0.07, g: 0.14, wind: 0.5, max: 34 }, bells = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`x_bell${i}`, bell]));
// one eye goes to look round the corner, then the other
const peek = { dur: 3.0, keys: [[0.4, { np: -6, hp: -3, earl: 26, sq: 0.02 }], [0.9, { earl: 34, hy: 14, hr: -5 }], [1.4, { earl: 0, earr: 26, hy: 0, hr: 0 }], [1.9, { earr: 34, hy: -14, hr: 5 }], [2.4, { earr: 0, hy: 0, hr: 0, earo: 10 }], [3.0, { np: 0, hp: 0, earo: 0, sq: 0 }]] };
const stretch = { dur: 2.6, mood: 'closed', keys: [[0.5, { sq: -0.08, np: 12, hp: 8, ear: 16 }, 'out'], [1.2, { sq: 0.10, np: -14, hp: -10, ear: -14, earo: 12, tail: 10 }, 'io'], [1.7, { sq: 0.09, hr: 8 }], [2.0, { hr: -6 }], [2.6, { sq: 0, np: 0, hp: 0, ear: 0, earo: 0, hr: 0, tail: 0 }]] };
const wiggle = { dur: 2.2, mood: 'happy', keys: [[0.3, { twist: 9, lean: 5, hr: -8 }], [0.65, { twist: -9, lean: -5, hr: 8 }], [1.0, { twist: 8, lean: 4, hr: -7 }], [1.35, { twist: -7, lean: -4, hr: 6 }], [1.7, { twist: 4, lean: 2, hr: -3 }], [2.2, { twist: 0, lean: 0, hr: 0 }]] }; // shakes her house straight
const do_ = {
  hop: { dur: 0.7, at: 0.5, keys: [[0.18, { sq: -0.14, np: 12, hp: 8, ear: 20 }, 'out'], [0.38, { up: 0.16, sq: 0.13, np: -10, hp: -6, ear: -22, tail: 14 }, 'out'], [0.5, { up: 0, sq: -0.11, np: 6, ear: 16 }, 'in'], [0.7, { sq: 0, np: 0, hp: 0, ear: 0, tail: 0 }, 'back']] },
  call: { dur: 1.7, at: 0.45, mood: 'closed', keys: [[0.24, { sq: -0.07, np: 10, hp: 6, ear: 14 }, 'out'], [0.5, { sq: 0.08, np: -12, hp: -8, open: 1, ear: -8, earo: 12, twist: 5 }, 'back'], [0.85, { open: 0.4, hr: 7, twist: -5, sq: 0.05 }], [1.1, { open: 1, hr: -7, twist: 5, sq: 0.08 }, 'out'], [1.4, { open: 0.3, hr: 0, twist: 0 }], [1.7, { sq: 0, np: 0, hp: 0, open: 0, ear: 0, earo: 0 }]] },
  happy: { dur: 1.9, at: 0.4, mood: 'happy', keys: [[0.18, { sq: -0.12, ear: 16 }, 'out'], [0.42, { sq: 0.11, lean: 11, hr: 10, open: 0.8, ear: -10, earo: 10 }, 'back'], [0.72, { sq: -0.03, lean: -11, hr: -11, taily: 22 }], [1.02, { sq: 0.09, lean: 10, hr: 10, taily: -22 }], [1.32, { sq: 0, lean: -7, hr: -8, open: 0.5, taily: 14 }], [1.9, { lean: 0, hr: 0, sq: 0, open: 0, ear: 0, earo: 0, taily: 0 }]] },
  eat: { dur: 2.2, at: 0.5, keys: [[0.4, { bend: 8, np: 30, hp: 14, ear: -26 }], [0.6, { hp: 20, open: 0.6 }], [0.8, { hp: 12, open: 0 }], [1.0, { hp: 20, open: 0.6 }], [1.2, { hp: 12, open: 0 }], [1.5, { np: 0, hp: -4, bend: 0, ear: 0, open: 0.4 }, 'out'], [1.7, { open: 0, hr: 5 }], [1.9, { open: 0.3 }], [2.2, { hp: 0, hr: 0, open: 0 }]] },
  sleep: { dur: 1.9, hold: true, blend: 0.45, mood: 'closed', slow: 0.5, keys: [[0.6, { np: -6, hp: -4, open: 0.6, sq: 0.03 }], [1.0, { open: 0 }], [1.9, { sq: -0.10, bend: 9, np: 18, hp: 12, hr: 6, ear: 24, earo: 8, tail: -4, taily: 20 }, 'io']] }, // eyes hang, she sinks a little into herself
  sit: { dur: 0.7, hold: true, blend: 0.25, keys: [[0.7, { sq: -0.05, np: -3, ear: -3, taily: 14 }, 'back']] },
  play: { dur: 2.5, mood: 'happy', at: 1.2, keys: [[0.25, { sq: -0.08, np: 14, ear: 18, taily: 22 }, 'out'], [0.55, { taily: -22, hr: 9 }], [0.8, { taily: 20, hr: -9 }], [1.5, { spin: 360, sq: 0.06, np: -8, lean: -8, ear: -12, open: 0.8, hr: 0 }, 'io'], [1.8, { sq: -0.04, lean: 5 }], [2.1, { sq: 0.03, lean: -3 }], [2.5, { spin: 360, sq: 0, np: 0, lean: 0, ear: 0, open: 0, taily: 0 }]] },
  // she rears up and comes down with house and all: a stamp
  attack: { dur: 1.2, at: 0.56, mood: 'keen', keys: [[0.34, { fwd: -0.14, sq: 0.10, pitch: -15, np: -8, ear: -18 }, 'out'], [0.56, { fwd: 0.62, sq: -0.13, pitch: 11, np: 10, hp: -4, ear: 26, open: 0.7 }, 'in'], [0.74, { fwd: 0.6, sq: 0.04, pitch: 3, ear: -6 }, 'out'], [1.2, { fwd: 0, sq: 0, pitch: 0, np: 0, hp: 0, ear: 0, open: 0 }, 'io']] },
  // head and eyes go in, the jade lights up, and out again
  special: { dur: 2.0, at: 0.95, mood: 'closed', keys: [[0.45, { sq: -0.13, bend: 10, np: 20, hp: 14, ear: 34, glow: 0.5 }, 'out'], [0.85, { sq: -0.15, glow: 1.2 }], [1.05, { sq: 0.09, bend: -4, np: -12, hp: -8, ear: -14, earo: 14, glow: 1.6, open: 0.6 }, 'back'], [1.5, { sq: 0.05, glow: 0.9, np: -8 }], [2.0, { sq: 0, bend: 0, np: 0, hp: 0, ear: 0, earo: 0, glow: 0, open: 0 }]] },
  hit: { dur: 0.6, mood: 'worried', keys: [[0.08, { fwd: -0.10, sq: -0.13, np: 14, hp: 8, ear: 34, hr: 8 }, 'snap'], [0.3, { fwd: -0.08, sq: 0.03, ear: 8 }], [0.6, { fwd: 0, sq: 0, np: 0, hp: 0, ear: 0, hr: 0 }, 'out']] },
  faint: { dur: 1.4, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.2, { np: -10, ear: -12, sq: 0.04, lean: 5 }, 'out'], [0.7, { sq: -0.08, lean: -4, np: 20, hp: 12, hr: 12, ear: 26 }], [1.4, { sq: -0.13, bend: 12, np: 28, hp: 16, hr: 14, ear: 34, earo: 14, lean: -2 }, 'in']] },
  wake: { dur: 1.7, blend: 0.4, at: 1.2, mood: 'closed', keys: [[0.4, { sq: -0.10, np: 14 }], [0.9, { sq: 0.11, np: -14, hp: -8, open: 1, ear: -10, earo: 12 }, 'io'], [1.2, { sq: 0.10, hr: 8 }], [1.45, { open: 0, hr: -5, sq: 0 }], [1.7, { np: 0, hp: 0, hr: 0, ear: 0, earo: 0 }]] },
};
const smile = (at, w, h, deep) => ({ gaze: 0.12, mouth: { at, w, h, deep, up: 6, color: '#5E1420', tongue: '#EF7F78' } });
export default {
  acts: 'four', do: do_, idles: { peek, stretch, wiggle, sniff: null, shake: null, scratch: null }, soul: 0.9,
  young: { gait: { bob: 1.1 }, face: smile([0, 0.292, 0.385], 0.05, 0.045, 0.08), loose: { ...eyes, x_shell: { stiff: 6, drag: 0.2, g: 0, wind: 0, max: 4 }, x_cord: { stiff: 1.1, drag: 0.08, g: 0.12, wind: 0.6, max: 40 } } },
  grown: { gait: { bob: 0.75, beat: 0.75 }, face: smile([0, 0.62, 0.66], 0.07, 0.055, 0.12), loose: { ...eyes, x_shell: { stiff: 6, drag: 0.22, g: 0, wind: 0, max: 2.6 }, ...bells } },
};
