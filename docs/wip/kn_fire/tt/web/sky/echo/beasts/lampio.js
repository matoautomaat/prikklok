// ECHO ISLES: Lampio, a young carp that is a paper lantern; grown up Karpion, the long festival lantern. What is special about it;
// all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/lampio.py
// It swims through the air: a wave from the head to the tail, a lazy fan of its fins, and the tassel hangs still when it does.
const seg = (stiff, max) => ({ stiff, drag: 0.2, g: 0.01, wind: 0.08, max }), hang = { stiff: 1.2, drag: 0.12, g: 0.4, wind: 0.5, max: 40 }, whisk = { stiff: 1.6, drag: 0.14, g: 0.05, wind: 0.5, max: 34 }, top = { stiff: 3.4, drag: 0.2, g: 0, wind: 0.15, max: 12 };
const both = (k, o) => ({ [`${k}_l`]: o, [`${k}_r`]: o });
// its candle burns up: it leans back, takes a breath and shines
const shine = { dur: 2.6, mood: 'closed', keys: [[0.6, { pitch: 8, up: -0.05, w: -16, glow: 0.1 }], [1.3, { pitch: -14, up: 0.12, w: 22, glow: 1.1 }, 'io'], [1.9, { pitch: -10, hr: 6, glow: 0.7 }], [2.6, { pitch: 0, up: 0, w: 0, hr: 0, glow: 0 }]] };
// one lazy round, as in a pond
const round = { dur: 3.0, mood: 'happy', keys: [[0.5, { roll: 12, pitch: -5 }], [2.2, { spin: 360, roll: 16, up: 0.16 }, 'io'], [3.0, { spin: 360, roll: 0, pitch: 0, up: 0 }]] };
const do_ = {
  call: { dur: 1.7, at: 0.6, mood: 'closed', keys: [[0.35, { pitch: 10, up: -0.05, w: -12 }], [0.7, { pitch: -18, up: 0.14, w: 24, open: 0.8, glow: 0.7 }, 'back'], [1.2, { pitch: -14, hr: 7, open: 0.5, glow: 0.5 }], [1.7, { pitch: 0, up: 0, w: 0, hr: 0, open: 0, glow: 0 }]] },
  // a leap as out of water: up, over, and back
  happy: { dur: 1.8, at: 0.6, mood: 'happy', keys: [[0.25, { up: -0.14, pitch: 14 }, 'out'], [0.8, { up: 0.6, pitch: -30, w: 26, glow: 0.6 }, 'out'], [1.25, { up: 0.3, pitch: 26, w: -10 }], [1.8, { up: 0, pitch: 0, w: 0, glow: 0 }, 'back']] },
  attack: { dur: 1.1, at: 0.5, mood: 'keen', keys: [[0.3, { fwd: -0.5, up: 0.16, pitch: -14, w: 26 }, 'out'], [0.5, { fwd: 1.4, up: 0, pitch: 12, w: -26, glow: 0.8 }, 'in'], [0.66, { fwd: 1.4, up: 0.14, yaw: 26, pitch: -4 }, 'snap'], [1.1, { fwd: 0, up: 0, pitch: 0, yaw: 0, w: 0, glow: 0 }, 'io']] },
  special: { dur: 2.2, at: 1.3, mood: 'closed', keys: [[0.5, { up: 0.1, pitch: 10, w: -20, glow: 0.5 }], [1.3, { up: 0.8, spin: 360, pitch: -20, w: 30, glow: 1.6, open: 0.7 }, 'io'], [1.7, { up: 0.6, glow: 1, w: 10 }, 'out'], [2.2, { spin: 360, up: 0, pitch: 0, w: 0, glow: 0, open: 0 }]] },
  sleep: { dur: 1.8, hold: true, blend: 0.5, mood: 'closed', slow: 0.45, keys: [[1.8, { up: -0.2, pitch: 7, roll: 5, w: -20, hr: 4 }]] },
};
export default {
  glow: 0.6, do: do_, idles: { shine, round, roll: null },
  young: { gait: { type: 'serpent', wave: 0.7 }, stance: { up: 0.45 }, loose: { b1: seg(3.6, 10), b2: seg(3, 14), b3: seg(2.2, 24), x_top: top, x_tas: hang, ...both('x_wh', whisk) } },
  grown: { gait: { type: 'serpent', wave: 0.6 }, stance: { up: 0.5 }, loose: { b1: seg(3.6, 10), b2: seg(3.2, 12), b3: seg(2.8, 14), b4: seg(2.4, 18), b5: seg(1.9, 24), x_top: top, x_l1: hang, x_l2: hang, wl2: seg(2.4, 20), wr2: seg(2.4, 20), ...both('x_wh', whisk) } },
};
