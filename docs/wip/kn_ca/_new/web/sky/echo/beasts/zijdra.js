// ECHO ISLES: Zijdra, the silk ray; grown up Zijdewaal, a cloud of silk with golden edges. What is special about it; all numbers:
// _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/zijdra.py
// It never hurries: broad slow beats, and the silk behind it goes on when it stops.
const silk = (stiff, max) => ({ stiff, drag: 0.09, g: 0.03, wind: 0.5, max }), fin = { stiff: 1.6, drag: 0.14, g: 0.02, wind: 0.4, max: 26 }, wing = { stiff: 2.6, drag: 0.16, g: 0.03, wind: 0.15, max: 20 }, ear = { stiff: 2.6, drag: 0.18, wind: 0.4, max: 22 };
const loose = { ear_l: ear, ear_r: ear, wl2: wing, wr2: wing, wl3: { ...wing, stiff: 1.8, max: 26 }, wr3: { ...wing, stiff: 1.8, max: 26 }, x_fin_l: fin, x_fin_r: fin, tail1: silk(1.8, 26), tail2: silk(1.1, 40), x_sl1: silk(1.9, 24), x_sr1: silk(1.9, 24), x_sl2: silk(1.2, 38), x_sr2: silk(1.2, 38), x_sl3: silk(0.8, 48), x_sr3: silk(0.8, 48) };
// it folds its wings round itself like a cloak, peeps out, and opens them
const cloak = { dur: 3.0, mood: 'closed', keys: [[0.7, { w: -52, pitch: -14, up: -0.06, hp: 10 }, 'io'], [1.2, { w: -56, hr: 8 }], [1.6, { w: -54, hr: -8 }], [2.1, { w: 22, pitch: -6, up: 0.14, hp: -6, hr: 0 }, 'out'], [3.0, { w: 0, pitch: 0, up: 0, hp: 0 }]] };
const bank = { dur: 2.6, mood: 'happy', keys: [[0.6, { roll: -26, yaw: 14, up: 0.1 }], [1.3, { roll: 24, yaw: -14, up: 0.2 }], [2.0, { roll: -10, yaw: 6, up: 0.08 }], [2.6, { roll: 0, yaw: 0, up: 0 }]] };
const do_ = {
  call: { dur: 1.9, at: 0.7, mood: 'closed', keys: [[0.35, { w: -22, hp: 10, up: -0.08 }], [0.8, { w: 26, hp: -16, pitch: -14, up: 0.2, open: 0.8, glow: 0.5 }, 'out'], [1.3, { w: 14, hr: 7, glow: 0.4 }], [1.9, { w: 0, hp: 0, pitch: 0, up: 0, open: 0, hr: 0, glow: 0 }]] },
  happy: { dur: 1.9, at: 0.7, mood: 'happy', keys: [[0.25, { up: -0.12, w: 24, pitch: 10 }, 'out'], [1.1, { up: 0.9, roll: 360, w: -16, pitch: -8, open: 0.6 }, 'io'], [1.45, { up: 0.3, w: 18, pitch: 4 }, 'out'], [1.9, { roll: 360, up: 0, w: 0, pitch: 0, open: 0 }]] },
  attack: { dur: 1.2, at: 0.56, mood: 'keen', keys: [[0.32, { fwd: -0.6, up: 0.5, pitch: -20, w: 36 }, 'out'], [0.56, { fwd: 1.9, up: 0.05, pitch: 18, w: -34, open: 0.3 }, 'in'], [0.74, { fwd: 1.9, up: 0.4, pitch: -16, w: 20 }, 'out'], [1.2, { fwd: 0, up: 0, pitch: 0, w: 0, open: 0 }]] },
  // it turns slowly with its wings wide, and the silk fans out round it
  special: { dur: 2.4, at: 1.4, mood: 'closed', keys: [[0.5, { up: 0.1, w: -34, pitch: 6, glow: 0.7 }], [1.4, { up: 1.0, w: 30, pitch: -24, spin: 420, glow: 1.6, open: 0.8 }, 'io'], [1.9, { up: 0.8, w: 14, spin: 690, glow: 1.0, pitch: -8 }, 'out'], [2.4, { spin: 720, up: 0, w: 0, pitch: 0, glow: 0, open: 0 }]] },
  sleep: { dur: 1.8, hold: true, blend: 0.5, mood: 'closed', slow: 0.5, keys: [[1.8, { up: -0.25, hp: 14, w: -34, tail: -20, hr: 6, pitch: 5 }]] },
};
export default {
  glow: 0.25, do: do_, idles: { cloak, bank, roll: null }, loose,
  young: { gait: { flap: 1.15, beat: 1.05 }, stance: { w: -12, up: 0.75 } },
  grown: { gait: { flap: 0.95, beat: 0.72, bob: 1.3 }, stance: { w: 6, up: 0.5 }, face: { gaze: 0.12 } },
};
