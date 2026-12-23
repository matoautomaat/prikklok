// ECHO ISLES: De Holle Keizer, the empty dragon in the deepest hall: a harness of jade plates with moonlight where somebody should be. All numbers:
// _move.js (channels); what a giant can be asked to do: rules/giants.js. Its shape: art/sky/beasts/holle.py.
// `wf` = its breast doors and shoulder shields: shut (0, as it sits) .. wide open (1). It moves like a machine that remembers: still, then all at once.
const armour = (stiff, max) => ({ stiff, drag: 0.16, g: 0.01, wind: 0.02, max });
const do_ = {
  // ---- the usual blows: two hands of knives, and the sword at the end of its tail
  attack: { dur: 1.5, at: 0.62, mood: 'keen', keys: [[0.4, { twist: 24, pitch: -8, y: 0.03, alp: 118, als: 46, ale: 40, arp: 10, ars: 20, hp: 8 }, 'out'], [0.62, { twist: -30, pitch: 26, y: -0.05, fwd: 0.1, alp: 44, als: -14, ale: 6, open: 0.8 }, 'in'], [0.85, { twist: -24, alp: 26, ale: 14 }, 'out'], [1.5, { twist: 0, pitch: 0, y: 0, fwd: 0, ap: 0, as: 0, ae: 0, hp: 0, open: 0 }, 'io']] },
  special: { dur: 2.3, at: 1.15, mood: 'keen', keys: [[0.6, { ap: 60, as: 74, ae: 10, pitch: -12, wf: 0.35, glow: 0.8, hp: 6 }, 'io'], [1.0, { ap: 96, as: 60, ae: 24, y: 0.04, glow: 1.2 }], [1.18, { ap: 58, as: 8, ae: 4, pitch: 16, y: -0.03, wf: 0.8, open: 1, glow: 1.8 }, 'in'], [1.6, { as: 14, glow: 1 }], [2.3, { ap: 0, as: 0, ae: 0, pitch: 0, y: 0, wf: 0, open: 0, glow: 0, hp: 0 }, 'io']] },
  // ---- the three signs: they hold until the blow
  sign_aim: { dur: 1.2, hold: true, blend: 0.25, mood: 'keen', slow: 0.5, keys: [[1.2, { y: -0.04, pitch: 26, np: 4, hp: -20, hr: 12, twist: 12, tail: -9, taily: -14, alp: 40, als: 22, ale: 50, arp: -20, ars: 26, glow: 0.4 }, 'io']] },
  sign_wide: { dur: 1.4, hold: true, blend: 0.25, mood: 'keen', slow: 0.4, keys: [[0.4, { y: -0.02, hp: 14 }, 'io'], [1.4, { y: 0.04, pitch: -12, np: 0, hp: 12, open: 1.2, jaw: 8, wf: 0.45, as: 58, ap: 16, ae: 24, glow: 1.3 }, 'io']] },
  sign_heavy: { dur: 1.8, hold: true, blend: 0.3, mood: 'keen', slow: 0.4, keys: [[0.5, { y: -0.03, pitch: 8, as: 8 }, 'io'], [1.8, { y: 0.10, pitch: -16, hp: 24, ap: 158, as: 22, ae: 34, wf: 0.2, tail: -10, glow: 0.8 }, 'io']] },
  // ---- the great blows: each lands at .55
  great_aim: { dur: 1.8, at: 0.55, mood: 'keen', keys: [[0.32, { pitch: -14, twist: 34, tail: -16, taily: -20, y: 0.05, arp: 60, ars: 60 }, 'out'], [0.55, { pitch: 38, twist: -26, fwd: 0.16, tail: 48, taily: -16, y: -0.05, arp: 70, ars: -6, are: 4, open: 1.1, glow: 1.1 }, 'in'], [0.85, { pitch: 32, twist: -20 }, 'out'], [1.8, { pitch: 0, twist: 0, fwd: 0, tail: 0, taily: 0, y: 0, ap: 0, as: 0, ae: 0, open: 0, glow: 0 }, 'io']] },
  great_wide: { dur: 1.8, at: 0.55, mood: 'keen', keys: [[0.3, { pitch: -20, wf: -0.05, as: 14, ap: 60, ae: 90, hp: 16, y: -0.02, glow: 1.2 }, 'out'], [0.55, { pitch: 2, wf: 1.15, as: 88, ap: 20, ae: 4, open: 1.5, jaw: 14, hp: 4, y: 0.05, glow: 2.4 }, 'in'], [1.0, { wf: 1, as: 76, glow: 1.6 }], [1.8, { pitch: 0, wf: 0, as: 0, ap: 0, ae: 0, open: 0, jaw: 0, hp: 0, y: 0, glow: 0 }, 'io']] },
  great_heavy: { dur: 2.0, at: 0.55, mood: 'keen', keys: [[0.3, { y: 0.13, pitch: -22, ap: 172, as: 18, ae: 20, hp: 22, glow: 0.9 }, 'out'], [0.55, { y: -0.08, pitch: 44, ap: 62, as: 6, ae: 4, hp: -24, open: 1.2, glow: 1.6, wf: 0.3 }, 'in'], [0.75, { y: -0.05, pitch: 40 }, 'back'], [1.25, { pitch: 38 }], [2.0, { y: 0, pitch: 0, ap: 0, as: 0, ae: 0, hp: 0, open: 0, glow: 0, wf: 0 }, 'io']] },
  broken: { dur: 1.7, mood: 'worried', keys: [[0.16, { pitch: -20, twist: 14, wf: 0.6, as: 60, ae: 30, hr: 26, hp: -20, open: 0.7 }, 'out'], [0.5, { pitch: 14, lean: 14, hr: -24, as: 10, y: -0.05 }, 'in'], [0.95, { lean: -8, hr: 12, wf: 0.3 }], [1.7, { pitch: 0, lean: 0, twist: 0, hr: 0, hp: 0, as: 0, ae: 0, wf: 0, y: 0, open: 0 }]] },
  // ---- the weak place: its doors fly open, there is nobody inside, only light
  open: { dur: 0.9, hold: true, blend: 0.2, mood: 'worried', slow: 1.6, keys: [[0.9, { wf: 1, pitch: -14, hp: -8, hr: 16, np: -4, as: 46, ap: -34, ae: 20, y: -0.02, open: 0.8, glow: 0.9 }, 'back']] },
  shut: { dur: 0.5, keys: [[0.0, {}], [0.22, { wf: -0.06, pitch: 5, as: 4 }, 'in'], [0.5, { wf: 0, pitch: 0, as: 0 }]] },
  roar: { dur: 2.1, at: 0.7, mood: 'keen', keys: [[0.45, { y: -0.03, pitch: 14, hp: 10, ap: 20, ae: 60 }, 'io'], [0.75, { y: 0.06, pitch: -12, np: 4, hp: 12, open: 1.6, jaw: 14, as: 70, ap: 26, ae: 30, wf: 0.5, tail: -7, glow: 1.7 }, 'out'], [0.88, { hr: 4 }], [0.98, { hr: -4 }], [1.08, { hr: 4 }], [1.18, { hr: -4 }], [1.28, { hr: 3 }], [1.5, { hr: 0, open: 1.4, glow: 1.4 }], [2.1, { y: 0, pitch: 0, np: 0, hp: 0, open: 0, jaw: 0, as: 0, ap: 0, ae: 0, wf: 0, tail: 0, glow: 0 }, 'io']] },
  hit: { dur: 0.7, mood: 'worried', keys: [[0.1, { pitch: -10, twist: 8, hr: 18, hp: -10, wf: 0.22, as: 16, glow: 0.7 }, 'snap'], [0.32, { hr: -10 }], [0.7, { pitch: 0, twist: 0, hr: 0, hp: 0, wf: 0, as: 0, glow: 0 }, 'out']] },
  // ---- it bends to the ground, hands flat, sword laid down, an empty helmet before you
  bow: { dur: 3, hold: true, blend: 0.5, mood: 'calm', slow: 0.5, keys: [[0.9, { pitch: -4, as: 30, ap: 20, hp: 10 }, 'io'], [3, { pitch: 62, bend: 14, np: -22, hp: -26, fwd: 0.02, y: 0.02, ap: 78, as: 18, ae: 14, tail: 46, taily: 6, glow: -0.15 }, 'io']] },
  faint: { dur: 2.8, hold: true, blend: 0.5, mood: 'closed', slow: 0.3, keys: [[2.8, { pitch: 58, bend: 18, np: 20, hp: 14, hr: 20, ap: 20, as: 16, ae: 10, tail: 30, wf: 0.3, glow: -0.4 }, 'io']] },
  sleep: { dur: 2.4, hold: true, blend: 0.5, mood: 'closed', slow: 0.4, keys: [[2.4, { pitch: 14, bend: 8, np: 18, hp: 18, ap: 8, glow: -0.3 }]] },
  happy: { dur: 2.6, at: 0.8, mood: 'happy', keys: [[0.7, { hr: 16, np: 8, alp: 40, ale: 60 }], [1.3, { hr: -8, open: 0.4, glow: 0.5 }], [1.9, { hr: 4, alp: 20 }], [2.6, { hr: 0, np: 0, alp: 0, ale: 0, open: 0, glow: 0 }]] },
  call: { dur: 1.9, at: 0.7, mood: 'keen', keys: [[0.5, { hp: 12, y: -0.02 }], [0.8, { hp: -6, open: 1.1, glow: 0.9, y: 0.03, as: 24 }, 'out'], [1.3, { open: 0.8 }], [1.9, { hp: 0, open: 0, glow: 0, y: 0, as: 0 }]] },
  // ---- the first time: a statue without light, bent over, that puts itself upright
  heap: { dur: 0.4, hold: true, blend: 0.1, mood: 'closed', slow: 0.2, keys: [[0.4, { pitch: 24, bend: 10, np: 12, hp: 6, y: -0.10, ap: 6, as: 2, tail: 10, wf: 0.15, glow: -0.9 }]] },
  rise: { dur: 4.2, mood: 'keen', blend: 0.1, keys: [[0, { pitch: 24, bend: 10, np: 12, hp: 6, y: -0.10, ap: 6, as: 2, tail: 10, wf: 0.15, glow: -0.9 }], [0.8, { glow: -0.3 }], [1.0, { hr: 16, hy: 18, hp: 4 }, 'snap'], [1.7, { pitch: 30, y: -0.06, alp: 74, als: 24 }, 'io'], [1.9, {}], [2.7, { pitch: 14, bend: 6, np: 14, y: 0, arp: 60, ars: 30, tail: 0, hr: 0, hy: 0 }, 'io'], [3.4, { pitch: -8, bend: 0, np: 0, hp: 20, as: 24, ap: 0, wf: 0.1, y: 0.04, glow: 0.5 }, 'io'], [4.2, { pitch: 0, hp: 0, as: 0, y: 0, wf: 0, glow: 0 }, 'io']] },
};
// it sits still for so long that you think it is a statue. Then only the helmet turns.
const look = { dur: 5, mood: 'keen', keys: [[0.25, { hy: 24, hr: 6 }, 'snap'], [2.2, { hy: 24 }], [2.45, { hy: -20, hr: -6 }, 'snap'], [4.3, { hy: -20 }], [5, { hy: 0, hr: 0 }]] };
const hands = { dur: 3.4, keys: [[0.7, { alp: 58, ale: 46, als: 8, np: 10 }, 'io'], [1.8, { alp: 62, hr: 8 }], [3.4, { alp: 0, ale: 0, als: 0, np: 0, hr: 0 }]] };
export default {
  glow: 0.3, breath: 0.11, puff: 2.2, flicker: 0.05, do: do_, idles: { roll: null, dip: null, sniff: null, shake: null, scratch: null, stretch: null, look, hands },
  fold: [[0, 84, 0], [0, 0, 30]],
  grown: {
    gait: { type: 'serpent', wave: 0.16 }, stance: { hp: 4 }, line: 1.4,
    loose: { x_beads: { stiff: 5, drag: 0.16, wind: 0.2, max: 26 }, x_ban: { stiff: 3, drag: 0.16, wind: 0.8, max: 26 }, tail2: armour(6, 6), tail3: armour(6, 6), tail4: armour(6, 6), wl2: armour(7, 6), wr2: armour(7, 6), tail1: false, b1: false, b2: false, b3: false, b4: false },
  },
};
