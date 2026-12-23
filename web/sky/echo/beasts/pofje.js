// ECHO ISLES: Pofje, a red panda in a paper bag of hot chestnuts; grown up Pofpanda, who wears the bag on his belly and blows on every
// chestnut before you get it. What is special about it; all numbers: _move.js (channels), _acts.js (what everybody can do). Its shape: art/sky/beasts/pofje.py
const tail = { tail2: { stiff: 2.6, max: 26 }, tail3: { stiff: 2.2, max: 30 }, x_nuts: { stiff: 4, drag: 0.12, g: 0, wind: 0, max: 5 } };
// looks into the bag: is there one left?
const peek = { dur: 2.6, keys: [[0.4, { np: 16, hp: 16, bend: 5 }], [0.9, { np: 20, hp: 20, hr: 8 }], [1.4, { np: 20, hp: 18, hr: -8, tail: 10 }], [1.9, { np: -8, hp: -8, hr: 0, sq: 0.05, tail: 20 }, 'back'], [2.6, { np: 0, hp: 0, bend: 0, sq: 0, tail: 0 }]] };
// blows on a hot chestnut, three times
const blow = { dur: 2.8, mood: 'closed', keys: [[0.4, { np: 8, hp: 8, alp: 26, sq: 0.03 }], [0.7, { sq: -0.03, np: 12 }, 'out'], [1.0, { sq: 0.03, np: 8 }], [1.3, { sq: -0.03, np: 12 }, 'out'], [1.6, { sq: 0.03, np: 8 }], [1.95, { sq: -0.03, np: 13 }, 'out'], [2.8, { np: 0, hp: 0, alp: 0, sq: 0 }]] };
// both arms up: hot, hot, hot!
const hot = { dur: 1.9, mood: 'worried', keys: [[0.12, { ap: 90, as: 30, up: 0.12, np: -10 }, 'snap'], [0.35, { ap: 100, as: 38, up: 0, lean: 6 }], [0.55, { ap: 85, lean: -6, as: 28 }], [0.75, { ap: 100, lean: 6, as: 38 }], [0.95, { ap: 85, lean: -5 }], [1.9, { ap: 0, as: 0, lean: 0, np: 0 }]] };
const do_ = {
  call: { dur: 1.3, at: 0.35, mood: 'happy', keys: [[0.18, { sq: -0.07, np: 6 }, 'out'], [0.36, { sq: 0.07, np: -10, hp: -8, open: 0.9, tail: 16 }, 'back'], [0.6, { sq: -0.02, open: 0.2 }], [0.78, { sq: 0.06, np: -11, open: 0.8 }, 'out'], [1.3, { sq: 0, np: 0, hp: 0, open: 0, tail: 0 }]] },
};
export default {
  idles: { peek, blow, hot, scratch: null },
  young: { acts: 'two', gait: { type: 'both', stride: 0.9, bob: 1.25 }, stance: { pitch: 4 }, face: { gaze: 0.1, line: 0.08 }, loose: tail,
    do: { ...do_,
      // jumps in with bag and all, and swings round so that the tail hits
      attack: { dur: 1.15, at: 0.55, mood: 'keen', keys: [[0.26, { fwd: -0.16, sq: -0.13, pitch: 8 }, 'out'], [0.42, { fwd: 0.5, up: 0.45, sq: 0.08, spin: 70, pitch: -8, ap: 40, as: 24 }, 'out'], [0.55, { fwd: 0.9, up: 0.18, spin: 200, taily: 24, tail: -20 }, 'in'], [0.74, { fwd: 0.75, up: 0, spin: 330, sq: -0.09, taily: 0 }, 'out'], [1.15, { fwd: 0, spin: 360, sq: 0, pitch: 0, ap: 0, as: 0, tail: 0 }, 'io']] },
      happy: { dur: 1.5, at: 0.5, mood: 'happy', keys: [[0.16, { sq: -0.13 }, 'out'], [0.4, { up: 0.42, sq: 0.08, spin: 180, ap: 80, as: 34, tail: 18 }, 'out'], [0.66, { up: 0, sq: -0.12, spin: 360 }, 'in'], [0.92, { up: 0.26, sq: 0.06, ap: 90 }, 'out'], [1.16, { up: 0, sq: -0.09, ap: 30 }, 'in'], [1.5, { spin: 360, sq: 0, ap: 0, as: 0, tail: 0 }]] },
      special: { dur: 2.0, at: 1.1, mood: 'happy', keys: [[0.5, { np: 16, hp: 14, bend: 5, sq: -0.04 }], [0.8, { np: 12, sq: 0.03 }], [1.1, { np: -8, hp: -6, ap: 76, as: 10, sq: 0.05, glow: 0.8 }, 'back'], [1.5, { ap: 66, hr: 6 }], [2.0, { np: 0, hp: 0, ap: 0, as: 0, bend: 0, sq: 0, hr: 0, glow: 0 }]] },
      // sinks into the bag till only the ears and the tail show
      sleep: { dur: 1.8, hold: true, blend: 0.45, mood: 'closed', slow: 0.5, keys: [[0.5, { np: -6, hp: -6, open: 0.5 }], [0.9, { open: 0 }], [1.8, { np: 9, hp: 9, hr: 7, sq: -0.09, y: -0.012, tail: 24 }]] },
      sit: { dur: 0.8, hold: true, blend: 0.3, keys: [[0.8, { sq: -0.04, np: -2, tail: 8 }, 'back']] },
      faint: { dur: 1.3, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.2, { np: -12, hp: -8, lean: 4 }, 'out'], [0.8, { np: 14, hp: 14, hr: -10, sq: -0.08, lean: -3, tail: -30 }], [1.3, { np: 16, sq: -0.07 }, 'back']] },
    } },
  // weight on one leg, his head tilted, lips ready to blow
  grown: { acts: 'two', gait: { type: 'two', stride: 0.85, bob: 1.1, arms: 0.35 }, stance: { lean: 3, hr: 7, hy: -3 }, face: { gaze: 0.1, line: 0.09 }, loose: { x_bow: { stiff: 3.4, drag: 0.14, g: 0, wind: 0.2, max: 9 }, tail2: { stiff: 3.4, max: 9 }, tail3: { stiff: 3, max: 10 }, tail4: { stiff: 2.4, max: 16 } },
    idles: { offer: { dur: 2.8, mood: 'happy', keys: [[0.5, { alp: 30, ale: -14, bend: 6, hr: -10 }, 'back'], [1.0, { alp: 34, hr: -6, np: 5 }], [1.5, { alp: 26, hr: -12 }], [2.8, { alp: 0, ale: 0, bend: 0, hr: 0, np: 0 }]] } },
    do: { ...do_,
      // his tail lies on the ground: it stays there when he calls or gets a push
      call: { dur: 1.3, at: 0.35, mood: 'happy', keys: [[0.18, { sq: -0.05, np: 6 }, 'out'], [0.36, { sq: 0.05, np: -10, hp: -8, open: 0.9, alp: 22 }, 'back'], [0.6, { sq: -0.02, open: 0.2 }], [0.78, { sq: 0.04, np: -11, open: 0.8, alp: 30 }, 'out'], [1.3, { sq: 0, np: 0, hp: 0, open: 0, alp: 0 }]] },
      hit: { dur: 0.5, mood: 'worried', keys: [[0.07, { fwd: -0.10, bend: -9, hp: 14, hr: 9, sq: -0.05, arp: 14 }, 'snap'], [0.22, { fwd: -0.11, bend: -3, hp: 5 }], [0.5, { fwd: 0, bend: 0, hp: 0, hr: 0, sq: 0, arp: 0 }, 'out']] },
      // brings the cone to his mouth and blows before every bite
      eat: { dur: 2.4, at: 0.55, mood: 'closed', keys: [[0.5, { alp: 30, ale: 26, als: -8, np: 8, hp: 8, hy: 12 }], [0.75, { hp: 14, open: 0.5 }], [0.95, { hp: 9, open: 0 }], [1.2, { hp: 14, open: 0.5 }], [1.4, { hp: 9, open: 0 }], [1.8, { hr: -7, alp: 26 }], [2.4, { alp: 0, ale: 0, als: 0, np: 0, hp: 0, hy: 0, hr: 0 }]] },
      // rocks from one leg to the other and holds the cone high
      play: { dur: 2.2, at: 1, mood: 'happy', keys: [[0.2, { y: -0.05, sq: -0.05 }, 'out'], [0.45, { up: 0.12, alp: 42, arp: 18, hr: 8, lean: 6, sq: 0.03, y: 0 }, 'out'], [0.7, { up: 0, sq: -0.05, lean: 0 }, 'in'], [1.0, { up: 0.12, hr: -10, lean: -6, sq: 0.03, alp: 52 }, 'out'], [1.25, { up: 0, sq: -0.05, lean: 0 }, 'in'], [1.6, { sq: 0.02, hr: 6, open: 0.6 }, 'back'], [2.2, { alp: 0, arp: 0, hr: 0, sq: 0, open: 0 }]] },
      // runs in and swings round: the tail does the work
      attack: { dur: 1.2, at: 0.58, mood: 'keen', keys: [[0.3, { fwd: -0.15, spin: -26, bend: 8, sq: -0.05, tailc: 10 }, 'out'], [0.58, { fwd: 0.85, up: 0.06, spin: 180, taily: 26, tail: 14, lean: 7 }, 'in'], [0.8, { fwd: 0.7, up: 0, spin: 330, taily: 8, lean: 0 }, 'out'], [1.2, { fwd: 0, spin: 360, taily: 0, tail: 0, tailc: 0, bend: 0, sq: 0 }, 'io']] },
      // tosses one up and looks after it
      happy: { dur: 1.9, at: 0.7, mood: 'happy', keys: [[0.25, { alp: -14, sq: -0.05, np: 4 }, 'out'], [0.5, { alp: 60, sq: 0.05, np: -16, hp: -10, up: 0.08 }, 'back'], [0.85, { alp: 46, up: 0, np: -18, hr: 6 }], [1.15, { alp: 20, sq: -0.05, np: 6, hp: 4 }, 'in'], [1.35, { alp: 34, sq: 0.03, np: 0 }, 'back'], [1.9, { alp: 0, sq: 0, np: 0, hp: 0, hr: 0 }]] },
      special: { dur: 2.2, at: 1.25, mood: 'closed', keys: [[0.4, { np: 10, hp: 8, alp: 22, sq: 0.03 }], [0.7, { np: 13, sq: -0.03 }, 'out'], [0.95, { np: 9, sq: 0.03 }], [1.25, { np: -4, hp: 0, alp: 48, ale: -16, bend: 7, glow: 1 }, 'back'], [1.7, { alp: 44, hr: -8, glow: 0.7 }], [2.2, { np: 0, alp: 0, ale: 0, bend: 0, sq: 0, hr: 0, glow: 0 }]] },
      // sits down in the bow of his own tail
      sleep: { dur: 2.0, hold: true, blend: 0.5, mood: 'closed', slow: 0.45, keys: [[0.6, { np: -6, hp: -6, open: 0.5 }], [1.0, { open: 0 }], [2.0, { y: -0.10, hz: 0.12, hx: 0.02, hfp: -14, bend: 9, np: 12, hp: 12, hr: 12, lean: 6, sq: -0.05 }]] },
      sit: { dur: 0.9, hold: true, blend: 0.3, keys: [[0.9, { y: -0.10, hz: 0.12, hx: 0.02, hfp: -14, sq: -0.02 }, 'back']] },
      faint: { dur: 1.4, hold: true, blend: 0.3, mood: 'closed', slow: 0.6, keys: [[0.25, { np: -12, hp: -8, lean: 5, ap: 30 }, 'out'], [0.9, { y: -0.10, hz: 0.12, hx: 0.02, hfp: -14, bend: 14, np: 16, hp: 16, hr: -12, lean: -5, ap: 0 }], [1.4, { bend: 12, sq: -0.06 }, 'back']] },
    } },
};
