// ECHO ISLES: Vliero, half swallow and half kite; grown up Vliegaard, with three pairs of wings and thunder in them. What is special
// about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/vliero.py
// Quick beats, then a long glide on stiff wings; the bows behind it draw its way through the air.
const string = (stiff, max) => ({ stiff, drag: 0.07, g: 0.05, wind: 0.7, max }), wing = (stiff, max) => ({ stiff, drag: 0.22, g: 0.01, wind: 0.08, max });
// it lets itself fall, catches the wind and stands still on it
const catchWind = { dur: 2.4, keys: [[0.3, { w: -26, up: -0.1, pitch: 12 }, 'out'], [0.7, { w: 34, up: 0.35, pitch: -14, wt: -10, tail: 16 }, 'out'], [1.2, { roll: 12, up: 0.42, hr: -10 }], [1.7, { roll: -12, up: 0.36, hr: 10 }], [2.4, { w: 0, wt: 0, roll: 0, up: 0, pitch: 0, hr: 0, tail: 0 }]] };
const preen = { dur: 1.9, mood: 'closed', keys: [[0.35, { hy: 70, hp: 16, w: 16 }, 'io'], [0.55, { hp: 6 }], [0.7, { hp: 18 }], [0.85, { hp: 7 }], [1.0, { hp: 17 }], [1.35, { hy: 0, hp: -6, sq: 0.05, w: 24 }, 'out'], [1.9, { hy: 0, hp: 0, sq: 0, w: 0 }]] };
const do_ = {
  call: { dur: 1.3, at: 0.3, mood: 'happy', keys: [[0.15, { hp: 8, w: 10 }], [0.3, { hp: -18, w: 26, open: 1, up: 0.1 }, 'snap'], [0.45, { hp: -8, open: 0.2 }], [0.6, { hp: -20, open: 1, hr: 10 }, 'snap'], [0.75, { hp: -9, open: 0.2 }], [0.9, { hp: -20, open: 1, hr: -10 }, 'snap'], [1.3, { hp: 0, open: 0, w: 0, up: 0, hr: 0 }]] },
  happy: { dur: 1.6, at: 0.6, mood: 'happy', keys: [[0.2, { up: -0.1, pitch: 14, w: 20 }, 'out'], [0.85, { up: 0.9, tip: -200, w: -16, open: 0.6 }, 'io'], [1.25, { up: 0.3, tip: -360, w: 26 }, 'out'], [1.6, { tip: -360, up: 0, pitch: 0, w: 0, open: 0 }]] },
  // up, wings shut, and down like an arrow
  attack: { dur: 1.15, at: 0.58, mood: 'keen', keys: [[0.32, { fwd: -0.5, up: 0.9, pitch: -26, w: 38 }, 'out'], [0.44, { fwd: -0.1, up: 0.95, pitch: 30, w: 8, wt: 16 }], [0.58, { fwd: 1.7, up: 0.0, pitch: 24, w: 24, wt: 24, open: 0.4, tail: 12 }, 'in'], [0.74, { fwd: 1.9, up: 0.5, pitch: -22, w: -20, wt: 0 }, 'out'], [1.15, { fwd: 0, up: 0, pitch: 0, w: 0, open: 0, tail: 0 }, 'io']] },
  special: { dur: 2.1, at: 1.35, mood: 'keen', keys: [[0.45, { up: 0.9, pitch: -30, w: 34, glow: 0.5 }, 'out'], [0.95, { up: 1.5, roll: 360, w: -8, pitch: -10, glow: 1.2 }, 'io'], [1.15, { up: 1.5, pitch: 34, w: 20, wt: 20, glow: 1.5 }], [1.35, { fwd: 1.9, up: 0, pitch: 26, w: 26, wt: 26, open: 0.6, glow: 1.7 }, 'in'], [1.6, { fwd: 1.7, up: 0.7, pitch: -26, w: -22, wt: 0, glow: 0.7 }, 'out'], [2.1, { roll: 360, fwd: 0, up: 0, pitch: 0, w: 0, open: 0, glow: 0 }, 'io']] },
  sleep: { dur: 1.6, hold: true, blend: 0.5, mood: 'closed', slow: 0.5, keys: [[1.6, { up: -0.12, hp: 26, w: -10, hr: 8, pitch: 6, tail: -8 }]] },
};
const loose = { wl2: wing(4.6, 14), wr2: wing(4.6, 14), wl3: wing(3.4, 18), wr3: wing(3.4, 18), tail1: { stiff: 4, drag: 0.22, max: 14 } };
export default {
  glow: 0.2, do: do_, idles: { catchWind, preen, roll: null },
  young: { gait: { flap: 0.95, beat: 1.15, glide: 1.1 }, stance: { w: -20, up: 0.75 }, loose: { ...loose, tail2: string(1.4, 34), tail3: string(1, 46), tail4: string(0.8, 54) } },
  grown: { gait: { flap: 0.8, beat: 0.78, glide: 1.15 }, stance: { w: 4, up: 0.6 }, loose: { ...loose, x_sl1: string(1.5, 30), x_sr1: string(1.5, 30), x_sl2: string(1.05, 44), x_sr2: string(1.05, 44), x_sl3: string(0.8, 54), x_sr3: string(0.8, 54) } },
};
