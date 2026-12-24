// What the living stage plays for every skill: 2 to 4 seconds, with the real rules, on your own phone only. Data; combat/stage.js plays it.
//   kind: the weapon in your hands (the page may use your own if it goes with the skill). secs: how long. at: figures [x, z, size]. do: [second, input].
//   hold: [from, to] a button that stays down. walk: [from, to, yaw, speed]. foe: a real animal instead of straw. breath, hp: how you begin.
//   two: play it twice, first without and then with it, half the time each. says: which number stands above the straw figure.
const ONE = [[0, 3.2, 1]], CLOSE = [[0, 2.1, 1]], THREE = [[0, 3.2, 1], [-1.5, 4, .72], [1.5, 4, .72]], ROUND = [[0, 2.3, 1], [-2, .9, .72], [2, .9, .72]];
const cuts = (a, n = 3, gap = .4) => Array.from({ length: n }, (_, i) => [a + i * gap, { attack: true }]);
export const SHOWS = {
  1: { secs: 2.6, at: THREE, do: [[.3, { skill: 1 }]], hold: [.3, 1.6] },
  15: { secs: 2.4, kind: 'sword', at: [[0, 4.2, 1]], do: [[.4, { skill: 15 }], [1.2, { attack: true }]] },
  21: { secs: 2.4, kind: 'sword', at: ONE, do: [[.4, { skill: 21 }]] },
  38: { secs: 2.8, at: THREE, do: [[.4, { skill: 38 }]] },
  39: { secs: 2.6, kind: 'staff', at: ROUND, do: [[.4, { skill: 39 }]] },
  37: { secs: 3.6, kind: 'staff', at: THREE, do: [[.4, { skill: 37 }]] },
  8: { secs: 3.6, at: THREE, do: [[.4, { skill: 8 }]] },
  16: { secs: 3, at: CLOSE, do: [[.3, { skill: 16 }], ...cuts(.8)] },
  40: { secs: 3.2, kind: 'greatsword', at: CLOSE, do: [[.3, { skill: 40 }], ...cuts(.9)] },
  41: { secs: 4, kind: 'sword', at: ONE, do: [[.3, { skill: 41 }]] },
  25: { secs: 2.6, at: [], hp: .4, do: [[.5, { skill: 25 }]] },
  42: { secs: 2.8, kind: 'bow', at: THREE, do: [[.3, { skill: 42 }], ...cuts(.9, 2, .7)] },
  23: { secs: 3.6, foe: 'theepo', at: [[0, 2.6, 1]], do: [[.3, { skill: 23 }]] },
  43: { secs: 3.4, at: ONE, hp: .6, do: [[.4, { skill: 43 }]], hold: [.4, 3] },
  29: { secs: 2.4, kind: 'sword', shield: true, at: ROUND, do: [[.5, { skill: 29 }]] },
  44: { secs: 4, kind: 'staff', foe: 'theepo', at: [[0, 4.4, 1]], do: [[.5, { skill: 44 }]] },
  45: { secs: 4, at: ONE, do: [[.3, { skill: 45 }]] },
  46: { secs: 4, foe: 'theepo', at: [[0, 3, 1], [1.8, 4.6, 1]], do: [[.3, { skill: 46 }]], hold: [.3, 4] },
  9: { secs: 3, at: ONE, do: [[.4, { skill: 9 }]] },
  19: { secs: 2.6, at: [], do: [[.4, { skill: 19 }]] }, 20: { secs: 3, at: [], do: [[.4, { skill: 20 }]] },
  28: { secs: 3, at: [], do: [[.4, { skill: 28 }]] }, 33: { secs: 2.2, at: [], do: [[.5, { skill: 33 }]] },
  hand: { secs: 4, two: true, says: 'hit', at: CLOSE, do: cuts(.2) }, wrist: { secs: 4, two: true, kind: 'dual', at: CLOSE, do: cuts(.2, 6, .25) },
  swing: { secs: 4, two: true, says: 'hit', kind: 'greatsword', at: CLOSE, do: cuts(.2), crit: true }, spark: { secs: 4, two: true, says: 'hit', at: ONE, do: [[.2, { skill: 38 }]] },
  staff: { secs: 4, two: true, says: 'hit', kind: 'staff', at: ONE, do: cuts(.2, 3, .45) }, tough: { secs: 4, two: true, says: 'life', foe: 'theepo', at: [[0, 2.2, 1]], do: [] },
  arm: { secs: 4, two: true, says: 'shield', kind: 'sword', shield: true, foe: 'theepo', at: [[0, 2.2, 1]], do: [] }, stand: { secs: 4, two: true, foe: 'theepo', at: [[0, 2.2, 1]], do: [] },
  thick: { secs: 4, two: true, says: 'life', foe: 'theepo', at: [[0, 2.2, 1]], do: [] }, eye: { secs: 3, says: 'hit', at: CLOSE, do: cuts(.3), crit: 1 },
  gap: { secs: 4, two: true, says: 'hit', at: CLOSE, do: cuts(.2), crit: true }, string: { secs: 4, two: true, kind: 'bow', at: ONE, do: cuts(.2, 5, .3) },
  calm: { secs: 3.6, says: 'breath', foe: 'theepo', at: [[0, 2.2, 1]], breath: 20, dodge: true, do: [] }, feet: { secs: 4, two: true, at: [], walk: [.2, 1.8, 0, 5], do: [] },
  start: { secs: 3, says: 'breath', at: ONE, do: [[.4, { skill: 38 }]] }, skin: { secs: 4, two: true, says: 'life', foe: 'theepo', at: [[0, 2.2, 1]], do: [] },
  drink: { secs: 3.4, says: 'life', at: CLOSE, hp: .5, do: cuts(.3, 5, .45) }, long: { secs: 4, two: true, says: 'breath', at: ONE, do: [[.2, { skill: 38 }]] },
  bond: { secs: 4, two: true, says: 'hit', friend: 'vliero', at: ONE, do: [] },
};
