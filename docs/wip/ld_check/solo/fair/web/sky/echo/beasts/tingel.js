// ECHO ISLES: Tingel, the fawn with bells in its antlers; grown up Tingelaar, who carries a small roof with bells on them. What is
// special about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/tingel.py
// It lies down like a deer (legs folded under), nods its bells into song, and never pushes: it lets the sound do the work.
const bell = { stiff: 0.9, drag: 0.035, g: 0.5, wind: 0.7, max: 48 }, ear = { stiff: 4.2, drag: 0.22, wind: 0.2, max: 20 }, tail = { stiff: 3.4, drag: 0.2, max: 24 };
const chime = { dur: 2.1, mood: 'closed', keys: [[0.25, { np: 6, hr: 14 }], [0.5, { hr: -14 }], [0.75, { hr: 13, np: 2 }], [1.0, { hr: -11 }], [1.3, { np: -12, hp: -8, hr: 0, ear: 10 }, 'out'], [1.7, { np: -11, hp: -9 }], [2.1, { np: 0, hp: 0, hr: 0, ear: 0 }]] };
const listen = { dur: 2.3, keys: [[0.2, { np: -8, hp: 4, earl: 24, earr: -12, y: 0.015 }, 'snap'], [0.8, { hy: 26, earl: 6, earr: 20 }], [1.3, { hy: -20, earl: 22, earr: -8 }], [1.65, { flp: 30, fly: 0.08, flz: 0.03 }, 'out'], [1.9, { fly: 0, flp: 0, flz: 0 }, 'in'], [2.3, { np: 0, hp: 0, hy: 0, earl: 0, earr: 0, y: 0 }]] };
const lie = (y, f, h) => ({ dur: 1.9, hold: true, blend: 0.4, mood: 'closed', slow: 0.55, keys: [[0.55, { y: y * 0.4, pitch: 9, fz: -f * 0.4, bend: 4 }], [1.1, { y: y * 0.8, pitch: 6, fz: f, hz: h * 0.7 }], [1.5, { y, pitch: 0, fz: f, hz: h, np: 14, hp: 12, ear: -14 }], [1.9, { y, np: 34, hp: 20, hy: 30, hr: 12, ear: -26, tail: -10 }]] });
// it lowers its antlers and swings them up: the bells fly out
const attack = { dur: 1.05, at: 0.46, mood: 'keen', keys: [[0.26, { fwd: -0.2, y: -0.07, pitch: 6, np: 34, hp: 18, ear: -26, sq: -0.03 }, 'out'], [0.46, { fwd: 0.85, up: 0.1, pitch: -3, np: 20, hp: 14, fz: 0.12, hz: -0.14, sq: 0.03 }, 'in'], [0.6, { fwd: 0.9, up: 0.05, np: -24, hp: -14, fz: 0.02, hz: -0.04 }, 'snap'], [0.82, { fwd: 0.3, up: 0, y: -0.04, np: -4, hp: 0 }], [1.05, { fwd: 0, y: 0, pitch: 0, np: 0, hp: 0, ear: 0, sq: 0, fz: 0, hz: 0 }, 'io']] };
const special = { dur: 2.1, at: 1.15, mood: 'closed', keys: [[0.35, { y: -0.06, np: 18, hp: 12, glow: 0.4, ear: -10 }], [0.55, { hr: 12, glow: 0.7 }], [0.75, { hr: -12 }], [0.95, { hr: 10, np: 12, y: -0.08, glow: 1 }], [1.15, { up: 0.16, y: 0.02, pitch: -20, np: -18, hp: -12, hr: 0, fy: 0.2, fz: 0.07, fp: 40, glow: 1.6, open: 0.8, ear: 12, tail: 20 }, 'snap'], [1.5, { up: 0.1, pitch: -18, np: -20, fy: 0.17, glow: 1.2 }], [1.75, { up: 0, y: -0.06, pitch: 3, np: 4, fy: 0, fz: 0, fp: 0, open: 0.2 }, 'in'], [2.1, { y: 0, pitch: 0, np: 0, hp: 0, glow: 0, open: 0, ear: 0, tail: 0 }, 'back']] };
export default {
  face: { gaze: 0.12 }, glow: 0.35,
  young: {
    gait: { stride: 1.0, bob: 1.25, lift: 1.15 }, do: { attack, special, sleep: lie(-0.36, 0.1, 0.17) }, idles: { chime, listen, scratch: null },
    loose: { ear_l: ear, ear_r: ear, x_bell_l: bell, x_bell_r: bell, tail1: tail, tail2: tail },
  },
  grown: {
    gait: { stride: 0.95, bob: 0.8, lift: 0.9 }, do: { attack, special, sleep: lie(-0.37, 0.09, 0.16) }, idles: { chime, listen, scratch: null },
    loose: { ear_l: ear, ear_r: ear, x_bell_l1: bell, x_bell_l2: bell, x_bell_r1: bell, x_bell_r2: bell, tail1: tail, tail2: tail },
  },
};
