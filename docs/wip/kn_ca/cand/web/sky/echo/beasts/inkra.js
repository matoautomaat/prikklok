// ECHO ISLES: Inkra, the dragon that somebody drew with ink; grown up Inkarion, with a grey mane and wings of torn paper. What is
// special about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/inkra.py
// It swims through the air like a brush over paper: slow at the start of a stroke, quick at its end.
const whisk = { stiff: 1.3, drag: 0.1, g: 0.04, wind: 0.7, max: 40 }, paw = { stiff: 1.8, drag: 0.16, g: 0.08, wind: 0.1, max: 28 }, body = (stiff, max) => ({ stiff, drag: 0.2, g: 0.01, wind: 0.1, max });
const chain = { b1: body(3.4, 12), b2: body(3, 14), b3: body(2.6, 16), b4: body(2.2, 20), b5: body(1.9, 24), b6: body(1.7, 26), b7: body(1.5, 30), b8: body(1.2, 36) }, both = (k, o) => ({ [`${k}_l`]: o, [`${k}_r`]: o });
// it writes a sign in the air with its nose, and looks whether it is good
const write = { dur: 3.0, mood: 'calm', keys: [[0.4, { hp: 12, np: 8, hy: -18 }], [0.8, { hy: 20, hp: 6 }, 'out'], [1.1, { hy: -10, hp: -10, np: -6 }], [1.5, { hy: 12, hp: 16, np: 8 }, 'snap'], [1.9, { hy: 0, hp: -8, np: -8, hr: 14, up: 0.06 }, 'out'], [2.4, { hr: -8 }], [3.0, { hr: 0, hp: 0, np: 0, up: 0 }]] };
const coil = { dur: 2.8, mood: 'happy', keys: [[0.5, { up: 0.1, pitch: -12 }], [1.6, { spin: 360, roll: 14, up: 0.24, hr: -10, pitch: -4 }, 'io'], [2.1, { roll: 0, hr: 0, up: 0.1 }], [2.8, { spin: 360, up: 0, pitch: 0 }]] };
const do_ = {
  call: { dur: 1.9, at: 0.6, mood: 'closed', keys: [[0.4, { np: 14, hp: 12, up: -0.06, ap: -10 }], [0.7, { np: -18, hp: -16, pitch: -10, open: 1, w: 30, ap: 34, up: 0.12, glow: 0.6 }, 'back'], [1.3, { np: -15, hp: -13, hr: 7, open: 0.7, w: 20 }], [1.9, { np: 0, hp: 0, pitch: 0, open: 0, w: 0, ap: 0, up: 0, hr: 0, glow: 0 }]] },
  happy: { dur: 1.9, at: 0.7, mood: 'happy', keys: [[0.25, { up: -0.1, pitch: 12, np: 8 }, 'out'], [1.1, { up: 0.55, tip: -200, w: 24, open: 0.6, np: -8 }, 'io'], [1.5, { up: 0.2, tip: -360, w: -10 }, 'out'], [1.9, { tip: -360, up: 0, pitch: 0, np: 0, w: 0, open: 0 }]] },
  // one stroke of the brush: back, a long thrust, and a turn of the head at the end
  attack: { dur: 1.2, at: 0.52, mood: 'keen', keys: [[0.32, { fwd: -0.45, up: 0.24, pitch: -14, np: -20, hp: 10, w: 34, ap: -20 }, 'out'], [0.52, { fwd: 1.25, up: 0.02, pitch: 16, np: 14, hp: -8, w: -22, ap: 50, open: 0.8 }, 'in'], [0.68, { fwd: 1.3, up: 0.12, hy: 34, yaw: 18, np: -4, open: 0.2 }, 'snap'], [1.2, { fwd: 0, up: 0, pitch: 0, np: 0, hp: 0, hy: 0, yaw: 0, w: 0, ap: 0, open: 0 }, 'io']] },
  special: { dur: 2.4, at: 1.45, mood: 'keen', keys: [[0.5, { up: 0.1, np: 16, hp: 14, w: -30, glow: 0.6, ap: -14 }], [1.2, { up: 0.9, spin: 360, roll: 18, pitch: -22, w: 34, glow: 1.3 }, 'io'], [1.45, { fwd: 1.2, up: 0.2, spin: 360, roll: 0, pitch: 20, np: -10, hp: -10, w: -20, open: 1, glow: 1.9, ap: 40 }, 'in'], [1.7, { fwd: 1.1, up: 0.35, pitch: -12, glow: 1, w: 16 }, 'out'], [2.4, { spin: 360, fwd: 0, up: 0, pitch: 0, np: 0, hp: 0, w: 0, ap: 0, open: 0, glow: 0 }, 'io']] },
  sleep: { dur: 1.9, hold: true, blend: 0.5, mood: 'closed', slow: 0.45, keys: [[1.9, { up: -0.12, np: 20, hp: 18, hy: 20, hr: 10, w: -24, pitch: 6, ap: -16 }]] },
};
export default {
  glow: 0.4, do: do_, idles: { write, coil, roll: null },
  young: { gait: { wave: 0.75 }, stance: { up: 0.2 }, loose: { ...chain, ear_l: { stiff: 3.4, drag: 0.2, wind: 0.3, max: 24 }, ear_r: { stiff: 3.4, drag: 0.2, wind: 0.3, max: 24 }, ...both('x_paw', paw), ...both('x_whisk', whisk) } },
  grown: { gait: { wave: 0.6 }, stance: { up: 0.2 }, loose: { ...chain, x_mane: { stiff: 2, drag: 0.16, g: 0.03, wind: 0.6, max: 24 }, wl2: { stiff: 2.4, drag: 0.18, g: 0.02, wind: 0.4, max: 26 }, wr2: { stiff: 2.4, drag: 0.18, g: 0.02, wind: 0.4, max: 26 }, ...both('x_paw', paw), ...both('x_whisk', whisk) } },
};
