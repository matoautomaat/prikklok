// ECHO ISLES: Rimelet, a chick on stilts, and the Sleet Crane, tall and slow and then suddenly not. What is special about it; all numbers:
// _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/sleet.py (it also gives `fold`).
// The wings are shut at rest (wf 1, by `stance`): wf -1 in an action opens them all the way, w then beats them.
const preen = { dur: 3.2, mood: 'closed', keys: [[0.5, { ny: 58, np: 22, hy: 40, hp: 26 }, 'io'], [0.8, { hp: 34 }], [1.1, { hp: 22 }], [1.4, { hp: 34 }], [1.7, { hp: 22 }], [2.2, { hr: 8 }], [3.2, { ny: 0, np: 0, hy: 0, hp: 0, hr: 0 }, 'io']] };
const oneLeg = { dur: 5, keys: [[0.7, { hly: 0.13, hlz: -0.02, hlp: 40, lean: -3, x: -0.02 }, 'io'], [2.2, { hy: 26 }], [3.4, { hy: -18 }], [4.2, { hly: 0.13, hy: 0 }], [5, { hly: 0, hlz: 0, hlp: 0, lean: 0, x: 0 }, 'io']] };
const shake = { dur: 1.5, mood: 'closed', keys: [[0.25, { sq: 0.05, wf: -0.35, w: 10, np: 8 }], [0.4, { lean: 5, w: -6, hr: 12 }], [0.55, { lean: -5, w: 10, hr: -12 }], [0.7, { lean: 4, w: -6, hr: 9 }], [0.85, { lean: -3, w: 8 }], [1.5, { sq: 0, wf: 0, w: 0, np: 0, lean: 0, hr: 0 }, 'io']] };
const do_ = {
  // the neck goes straight up, the bill to the sky, twice
  call: { dur: 1.9, at: 0.45, keys: [[0.22, { np: 12, y: -0.02 }, 'out'], [0.45, { np: -18, hp: -34, jaw: 20, wf: -0.25, sq: 0.03 }, 'back'], [0.8, { jaw: 4, hp: -26 }], [1.0, { jaw: 22, hp: -38, wf: -0.4 }, 'back'], [1.4, { jaw: 6 }], [1.9, { np: 0, hp: 0, jaw: 0, wf: 0, sq: 0, y: 0 }, 'io']] },
  hop: { dur: 0.95, at: 0.74, keys: [[0.18, { y: -0.07, sq: -0.04 }, 'out'], [0.38, { up: 0.34, y: 0, wf: -0.95, w: 26, hfy: 0.05 }, 'out'], [0.56, { up: 0.32, w: -24 }], [0.76, { up: 0, y: -0.05, w: 14, hfy: 0 }, 'in'], [0.95, { y: 0, sq: 0, w: 0, wf: 0 }, 'back']] },
  // a dance: open, one step to each side, a bow
  happy: { dur: 2.4, at: 0.4, mood: 'happy', keys: [[0.2, { y: -0.05, np: 14 }, 'out'], [0.45, { up: 0.16, wf: -1, w: 24, np: -14, hp: -10, side: 0.1 }, 'out'], [0.65, { up: 0, w: -12 }, 'in'], [0.95, { up: 0.16, side: -0.1, w: 24, hr: 14 }, 'out'], [1.15, { up: 0, w: -8, side: 0 }, 'in'], [1.6, { np: 40, hp: 14, pitch: 10, w: 16, hr: 0 }, 'io'], [2.4, { np: 0, hp: 0, pitch: 0, wf: 0, w: 0, y: 0 }, 'io']] },
  eat: { dur: 2.1, at: 0.5, keys: [[0.4, { np: 62, hp: 34, pitch: 18, y: -0.05 }, 'io'], [0.55, { np: 72, hp: 40, jaw: 16 }, 'snap'], [0.75, { np: 60, jaw: 0 }], [0.92, { np: 72, jaw: 16 }, 'snap'], [1.25, { np: -10, hp: -24, pitch: 0, y: 0, jaw: 6 }, 'io'], [1.45, { jaw: 0 }], [2.1, { np: 0, hp: 0 }]] },
  sleep: { dur: 1.8, hold: true, blend: 0.4, mood: 'closed', slow: 0.5, keys: [[0.7, { hly: 0.12, hlp: 40, x: -0.02 }], [1.8, { np: 14, ny: 66, hy: 46, hp: 24, y: -0.02 }, 'io']] },
  sit: { dur: 0.8, hold: true, blend: 0.2, keys: [[0.8, { y: -0.20, np: -4 }, 'back']] },
  play: { dur: 2.6, mood: 'happy', at: 1.0, keys: [[0.4, { np: 46, hp: 20, y: -0.04, jaw: 10 }, 'io'], [0.7, { np: -26, hp: -20, jaw: 0, up: 0.1, wf: -0.9, w: 16 }, 'back'], [1.0, { up: 0, w: -10, spin: 90 }], [1.7, { spin: 360, w: 10 }, 'io'], [2.6, { spin: 360, np: 0, hp: 0, y: 0, wf: 0, w: 0 }, 'io']] },
  // the bill draws back far and shoots out like a spear
  attack: { dur: 1.05, at: 0.52, mood: 'keen', keys: [[0.32, { np: -34, hp: 30, fwd: -0.12, y: -0.05, wf: -0.45, w: 18 }, 'out'], [0.42, { np: -38 }], [0.52, { np: 46, hp: -22, fwd: 0.5, pitch: 14, jaw: 6, w: -10 }, 'snap'], [0.7, { np: 40, fwd: 0.44 }], [1.05, { np: 0, hp: 0, fwd: 0, y: 0, pitch: 0, jaw: 0, wf: 0, w: 0 }, 'io']] },
  // both wings wide, so high that they close the sky, and down
  special: { dur: 2.2, at: 1.1, mood: 'keen', keys: [[0.4, { y: -0.06, np: 10, glow: 0.3 }, 'out'], [0.95, { wf: -1, w: 58, np: -20, hp: 4, y: 0.02, pitch: -14, glow: 1.4 }, 'back'], [1.1, { w: -36, pitch: 14, np: 10, glow: 1.5 }, 'snap'], [1.5, { w: -28, glow: 0.8 }], [2.2, { wf: 0, w: 0, np: 0, hp: 0, y: 0, pitch: 0, glow: 0 }, 'io']] },
  hit: { dur: 0.6, mood: 'worried', keys: [[0.08, { fwd: -0.12, pitch: -8, np: -14, hr: 14, wf: -0.4, w: 16 }, 'snap'], [0.3, { fwd: -0.1, w: -4 }], [0.6, { fwd: 0, pitch: 0, np: 0, hr: 0, wf: 0, w: 0 }, 'out']] },
  faint: { dur: 1.5, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.25, { np: -20, wf: -0.5, w: 18 }, 'out'], [0.8, { y: -0.16, np: 26, lean: 5 }], [1.5, { y: -0.27, np: 52, hp: 24, hr: 14, lean: 7, wf: -0.55, w: -16 }, 'in']] },
  wake: { dur: 1.9, blend: 0.4, at: 1.1, mood: 'closed', keys: [[0.4, { np: 14 }], [1.0, { wf: -0.95, w: 30, np: -20, hp: -14, jaw: 12 }, 'io'], [1.4, { w: 14 }], [1.9, { wf: 0, w: 0, np: 0, hp: 0, jaw: 0 }]] },
};
const still = { wl2: false, wr2: false, wl3: false, wr3: false }, neck = { stiff: 5, drag: 0.24, g: 0, wind: 0.05, max: 5 }, crest = { stiff: 3.4, drag: 0.2, g: 0, wind: 0.2, max: 12 }, tail1 = { stiff: 4, drag: 0.22, g: 0, wind: 0.1, max: 8 };
export default {
  do: do_, idles: { preen, oneLeg, shake, sniff: null, ruffle: null }, stance: { wf: 1 },
  young: { gait: { stride: 0.8, bob: 1.5, peck: 7 }, face: { gaze: 0.05 }, fold: [[16.6, -57.1, -28.8], [-5.8, 150.3, 8.5], [0, 0, -38], [0, 0, -38]], loose: { ...still, ear_l: crest, tail1 } },
  grown: { gait: { stride: 0.72, bob: 0.7, peck: 6, lean: 0.5 }, face: { gaze: 0.03 }, fold: [[18.4, -69.3, -12.9], [8.6, 160.7, 31.8], [0, 0, -47], [0, 0, -47]], loose: { ...still, x_neck: neck, x_nape: neck, ear_l: crest, tail1 } },
};
