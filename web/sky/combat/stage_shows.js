// What the living stage plays for every skill: 2 to 5 seconds, with the real rules, on your own phone only. Data; combat/stage.js plays it.
//   kind: the weapon in your hands (the page uses your own if it goes with the skill). shield: with one. need: only this kind shows it.
//   secs: how long. at: figures [x, z, size]. do: [second, input]. walk: [from, to, yaw, speed].
//   foe: a real animal instead of straw. friend: who helps you. loose: straw that can be thrown. hp: how you begin. crit: true every blow, 1 the third.
//   until: the time counts until this blow. spell: whose charge the number counts (says 'charge').
//   rest: so many seconds the animals do nothing. still: they stay on their spot. level: of the animal. two: play it twice, first without and then with it, half the time each. says: which number stands above it .
//   says 'lasts': how many seconds the skill stays, once it works.
//   ends: where somebody ends up, so that it stays in the picture [x, z, size].
//   lens: { wide, tall } metres in the picture, turn (20: from the side and a little in front, -50: from behind), mid: what is in the middle, floor: radius of the stone.
// at, secs, lens and the end of hold may depend on the rank, so that you SEE what the next rank adds.
const ONE = [[0, 3.2, 1]], CLOSE = [[0, 2.1, 1]];
const cuts = (a, n = 3, gap = .4) => Array.from({ length: n }, (_, i) => [a + i * gap, { attack: true }]);
const FOUR = [[0, 3.2, .9], [-1.35, 4.1, .72], [1.35, 4.1, .72], [0, 5.3, .72]]; // one more is hit with every rank
const RING = [[0, 2.3, .85], [-1.9, 1.2, .72], [1.9, 1.2, .72], [-2.6, 2.7, .72], [2.7, 3.1, .72], [0, 4.7, .72]]; // each a little further out
const HILL = [[0, 4, .85], [-1.3, 4.7, .72], [1.3, 4.6, .72], [-1.2, 2.6, .72], [1.9, 2.4, .72], [.4, 6.5, .72]];
const COURT = [[0, 2.8, .85], [-2, 2, .72], [2, 2, .72], [0, 5, .72], [-2.4, 4.2, .72], [2.4, 4.2, .72], [-1.4, 6, .72], [1.5, 6, .72]];
const BESIDE = { wide: 4.7, mid: 1.35, floor: 1.9 }, DEEP = { wide: 5.6, tall: 3, turn: -42, mid: 2.9, floor: 3.6, up: .24 }, AIR = { wide: 4.4, tall: 3.8, y: 1.6, mid: 0, floor: 1.4 };
const hurt = { two: true, foe: 'theepo', level: 60, at: [[0, 2.2, 1]], do: [], lens: { wide: 4.2, mid: 1.05, floor: 1.9 } };
export const SHOWS = {
  1: { secs: r => 2.8 + r * .27, at: FOUR, do: [[.3, { skill: 1 }]], lens: DEEP },
  15: { secs: 2.4, kind: 'sword', at: r => [[0, 5.6 + r, 1]], ends: r => [[0, 7.1 + r, 1]], do: [[.5, { skill: 15 }]], lens: r => ({ wide: 5.2 + r * .5, tall: 3, turn: -48, mid: 3.4 + r * .5, floor: 4.6 + r * .4, up: .22 }) },
  21: { secs: 2.1, kind: 'sword', loose: true, ends: r => [[0, [6, 7, 8, 9.5][r - 1] + .3, 1]], at: r => r > 2 ? [[0, 3, .9], [.35, 4.6, .8], [-.35, 6.2, .8]] : [[0, 3, .9], [.35, 4.6, .8]], do: [[.4, { skill: 21 }]], lens: r => ({ wide: 5.6 + r * .4, tall: 3, turn: -40, mid: 3.4 + r * .3, floor: 4.6 + r * .4, up: .22 }) },
  38: { secs: 2.4, at: [[0, 3.6, .9], [-1.2, 4, .72], [1.5, 4.5, .72], [-1.6, 5.9, .72]], do: [[.3, { skill: 38 }]], lens: DEEP },
  39: { secs: 2.6, kind: 'staff', at: RING, do: [[.4, { skill: 39 }]], lens: { wide: 6.6, tall: 3.2, turn: -38, mid: 1.6, floor: 5.2, up: .34 } },
  37: { secs: 3.6, kind: 'staff', at: COURT, do: [[.4, { skill: 37 }]], lens: { wide: 7.2, tall: 3.9, turn: -40, mid: 2.8, floor: 5.2, up: .32, y: 1.2 } },
  8: { secs: 3.4, at: HILL, do: [[.4, { skill: 8 }]], lens: { wide: 6.8, tall: 3.4, turn: -40, mid: 3, floor: 5, up: .3 } },
  16: { secs: r => 2 + r * .3, at: CLOSE, says: 'hit', do: [[.3, { skill: 16 }], [1, { attack: true }]], lens: { wide: 3.7, tall: 2.3, y: 1, mid: 1.05, floor: 1.7 } },
  40: { secs: 5, two: true, says: 'hit', kind: 'greatsword', at: CLOSE, do: [[.2, { skill: 40 }], ...cuts(.75)], lens: BESIDE },
  41: { secs: 4, kind: 'sword', at: ONE, says: 'hit', do: [[.3, { skill: 41 }]], lens: { wide: 5.2, mid: 1.7, floor: 2.4 } },
  25: { secs: 3.6, at: [], hp: .4, says: 'life', do: [[.4, { skill: 25 }]], walk: [1.4, 2.4, 0, 2], lens: r => ({ wide: 4.4 + r, tall: 3, mid: 0, floor: 3 + r, turn: 40, up: .3 }) },
  42: { secs: 3.6, kind: 'bow', at: FOUR, says: 'hit', do: r => [[.3, { skill: 42 }], ...cuts(.9, r, .55)], lens: DEEP },
  23: { secs: 5.6, two: true, foe: 'theepo', at: [[0, 2.2, 1]], says: 'life', do: [[.2, { skill: 23 }]], lens: { wide: 4.2, mid: 1.05, floor: 1.9 } },
  43: { secs: 3.4, at: [[0, 3.2, .9], [-1.3, 4, .72], [1.3, 4, .72]], hp: .5, says: 'life', do: [[.4, { skill: 43 }]], lens: DEEP },
  29: { secs: 2.8, kind: 'sword', shield: true, need: 'sword', loose: true, at: [[0, 1.8, .9], [-1.2, 1.5, .72], [1.2, 1.5, .72]], ends: r => [[0, 5 + r * .6, .9]], do: [[.5, { skill: 29 }]], lens: { wide: 5.6, tall: 3.2, turn: -38, mid: 2.6, floor: 5.4, up: .28 } },
  45: { secs: 4.6, at: ONE, says: 'lasts', do: [[.3, { skill: 45 }]], lens: { wide: 5, mid: 1.7, floor: 2.4 } },
  46: { secs: 7, foe: 'theepo', rest: 9, still: true, says: 'lasts', at: [[0, 2.7, 1], [1.5, 3.4, 1]], do: [[.3, { skill: 46 }]], lens: { ...DEEP, wide: 5, mid: 2.2 } },
  9: { secs: 2.8, at: [[0, 4.6, 1], [-1.4, 5.2, .72], [1.4, 5.2, .72]], do: [[.4, { skill: 9 }]], lens: { wide: 6, tall: 5.2, turn: -42, mid: 2.7, floor: 4.4, up: .2, y: 1.95 } },
  19: { secs: r => 2.4 + r * .5, at: [[0, 2.1, .9]], says: 'hit', do: r => [[.3, { skill: 19 }], ...Array.from({ length: r + 2 }, (_, i) => [.7 + i * .5, { dodge: true, move: (i % 2 ? -1 : 1) * Math.PI / 2 }])], ends: [[3.4, 0, 1], [-1, 0, 1]], lens: { wide: 6, tall: 3, turn: -14, mid: .8, floor: 4, up: .26 } }, 20: { secs: 3, at: [], do: [[.4, { skill: 20 }]], walk: [.6, 2.4, 0, 2.6], ends: [[0, 4.8, 1]], lens: { wide: 6.8, tall: 3.5, y: 1.4, mid: 2.6, turn: 5, floor: 4 } },
  28: { secs: 3, at: [], says: 'shield', do: [[.4, { skill: 28 }]], lens: AIR }, 33: { secs: 2.2, at: [], ends: [[0, 6, 1]], do: [[.5, { skill: 33 }]], lens: { wide: 6, tall: 3, turn: -30, mid: 3, floor: 4.2, up: .2 } },
  47: { secs: 3.8, at: COURT, do: [[.3, { skill: 47 }]], lens: { wide: 7.2, tall: 4.6, turn: -40, mid: 2.4, floor: 5.2, up: .26, y: 1.6 } },
  48: { secs: 3.4, at: COURT, do: [[.3, { skill: 48 }]], lens: { wide: 7.2, tall: 3.9, turn: -40, mid: 2.6, floor: 5.2, up: .32, y: 1.2 } },
  49: { secs: 4.8, at: HILL, do: [[.3, { skill: 49 }]], lens: { wide: 6.8, tall: 3.4, turn: -40, mid: 2.6, floor: 5, up: .3 } },
  50: { secs: 2.6, kind: 'sword', shield: true, need: 'sword', at: FOUR, do: [[.3, { skill: 50 }]], lens: DEEP },
  51: { secs: 2.6, kind: 'sword', at: RING, do: [[.3, { skill: 51 }]], lens: { wide: 7.6, tall: 3.3, turn: -38, mid: 1.4, floor: 4.6, up: .34 } },
  52: { secs: 5.4, two: true, says: 'hit', kind: 'sword', at: CLOSE, do: [[.2, { skill: 52 }], ...cuts(.9)], lens: BESIDE },
  53: { secs: 3, at: FOUR, do: [[.3, { skill: 53 }]], lens: DEEP },
  55: { secs: r => 6 + r * .5, at: ONE, foe: 'theepo', rest: 20, still: true, level: 60, says: 'lasts', do: [[.3, { skill: 55 }], ...cuts(1.4, 6, .6)], lens: { wide: 7.4, tall: 3.2, turn: -35, mid: 2.2, floor: 4.6, up: .2 } },
  56: { secs: r => 3.4 + r * .1, foe: 'theepo', level: 60, rest: 12, at: [[0, 3.2, 1], [1.5, 4, 1], [-1.8, 4.6, 1]], says: 'hit', do: [[.3, { skill: 56 }], ...cuts(.9, 3, .4)], lens: { wide: 6, tall: 3.6, turn: -42, mid: 2.6, floor: 4, up: .2, y: 1.3 } }, // SKYHOLD
  60: { secs: 4.8, at: HILL, do: [[.3, { skill: 60 }]], lens: { wide: 6.8, tall: 3.6, turn: -40, mid: 2.6, floor: 5, up: .3 } },
  61: { secs: 6.6, at: COURT, do: [[.3, { skill: 61 }]], lens: { wide: 9, tall: 6.4, turn: 150, mid: 2, floor: 5.4, up: .12, y: 2.6 } },
  57: { secs: 5.4, at: COURT, do: [[.3, { skill: 57 }]], lens: { wide: 7.6, tall: 4.6, turn: -48, mid: 2.4, floor: 5.4, up: .26, y: 1.6 } },
  59: { secs: 9.6, at: [[0, 3, 1], [-1.5, 4, .8], [1.4, 4.2, .8]], says: 'lasts', still: true, do: [[.3, { skill: 59 }]], lens: { wide: 13, tall: 6, turn: 38, mid: 5.6, floor: 7, up: .2, y: 2 } }, // the drive, the change, the roar and its first shells
  54: { secs: 2.4, at: [[0, 6.4, .9], [-1.3, 7, .72], [1.3, 7, .72], [0, 8, .72]], do: [[.3, { skill: 54 }]], lens: { wide: 6.8, tall: 3, turn: -46, mid: 4, floor: 5.4, up: .24 } },
  hand: { secs: 4.4, two: true, says: 'hit', at: CLOSE, do: cuts(.2), lens: BESIDE }, wrist: { secs: 6.4, two: true, says: 'time', until: 9, kind: 'dual', at: CLOSE, do: cuts(.2, 40, .06), lens: BESIDE },
  swing: { secs: 4.4, two: true, says: 'hit', kind: 'greatsword', at: CLOSE, do: cuts(.2), crit: true, lens: BESIDE }, spark: { secs: 4.4, two: true, says: 'hit', at: ONE, ends: [[0, 4.2, 1.3]], do: [[.2, { skill: 38 }]], lens: { wide: 5.2, mid: 1.7, floor: 2.4 } },
  staff: { secs: 5.6, two: true, says: 'hit', kind: 'staff', at: ONE, ends: [[0, 3.7, 1.2]], do: [[.2, { skill: 1 }]], lens: { wide: 5.2, mid: 1.7, floor: 2.4 } }, tough: { ...hurt, secs: 5, says: 'left' },
  arm: { ...hurt, secs: 5, says: 'life', kind: 'sword', shield: true, need: 'sword' }, stand: { ...hurt, secs: 5, says: 'life' },
  thick: { ...hurt, secs: 5, says: 'life' }, eye: { secs: 3, says: 'hit', at: CLOSE, do: cuts(.3), crit: 1, lens: BESIDE },
  gap: { secs: 4.4, two: true, says: 'hit', at: CLOSE, do: cuts(.2), crit: true, lens: BESIDE }, string: { secs: 6, two: true, says: 'time', until: 8, kind: 'bow', at: ONE, do: cuts(.2, 40, .06), lens: { wide: 5.2, mid: 1.7, floor: 2.4 } },
  calm: { ...hurt, two: false, secs: 3.4, says: 'charge', spell: 23, dodge: true, ends: [[-2.6, 0, 1], [2.6, 0, 1]], lens: { wide: 5.4, tall: 3, turn: -35, mid: 1.1, floor: 3.4, up: .24 } }, feet: { secs: 4, two: true, says: 'far', at: [], walk: [.2, 1.2, 0, 6], do: [], lens: { wide: 7.6, tall: 2.6, turn: 0, mid: 3, floor: 4.2 } },
  start: { secs: 4, two: true, says: 'charge', spell: 23, at: [], do: [], lens: { wide: 3, tall: 2.6, mid: 0, floor: 1.2, turn: 50 } }, skin: { ...hurt, secs: 5, says: 'life' },
  drink: { secs: 5, two: true, says: 'heal', at: CLOSE, hp: .5, do: cuts(.2, 5, .4), lens: BESIDE }, long: { secs: 5.6, two: true, says: 'charge', spell: 23, at: CLOSE, do: cuts(.2, 6, .4), lens: BESIDE },
  // the six lessons
  'root.dance': { secs: 6.4, two: true, says: 'time', until: 7, at: CLOSE, do: cuts(.2, 40, .06), lens: BESIDE }, 'root.storm': { secs: 4.4, two: true, says: 'hit', at: ONE, ends: [[0, 4.2, 1.3]], do: [[.2, { skill: 38 }]], lens: { wide: 5.2, mid: 1.7, floor: 2.4 } },
  'root.guard': { ...hurt, secs: 5, says: 'left' }, 'root.shade': { secs: 3, says: 'hit', at: CLOSE, do: cuts(.3), crit: 1, lens: BESIDE },
  'root.wind': { secs: 4, two: true, says: 'far', at: [], walk: [.2, 1.2, 0, 6], do: [], lens: { wide: 7.6, tall: 2.6, turn: 0, mid: 3, floor: 4.2 } }, 'root.life': { secs: 5, two: true, says: 'heal', at: CLOSE, hp: .5, do: cuts(.2, 5, .4), lens: BESIDE },
  64: { secs: 4.8, at: COURT, do: [[.3, { skill: 64 }]], lens: { wide: 7.2, tall: 4, turn: -40, mid: 2.4, floor: 5.2, up: .28, y: 1.4 } },
  65: { secs: 5.4, at: COURT, do: [[.3, { skill: 65 }]], lens: { wide: 7.2, tall: 4, turn: -40, mid: 2.4, floor: 5.4, up: .4, y: 1 } },
  66: { secs: 4.8, at: COURT, do: [[.3, { skill: 66 }]], lens: { wide: 7.2, tall: 4.4, turn: -40, mid: 2.4, floor: 5.4, up: .4, y: 1 } },
  67: { secs: 3.8, at: COURT, do: [[.3, { skill: 67 }]], lens: { wide: 7.2, tall: 4.4, turn: -40, mid: 2.4, floor: 5.4, up: .4, y: 1 } },
  58: { secs: 5, at: COURT, do: [[.3, { skill: 58 }]], lens: { wide: 7.4, tall: 5.4, turn: -42, mid: 2.8, floor: 5.4, up: .16, y: 1.9 } },
};
