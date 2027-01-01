// SIVARRE, THE TIDE-GLASS DUELLIST: every number of the fight that the rules need. Pictures, camera and poses have their own table beside it: duel/table.js.
// A blow: at    seconds from its beginning until the blade is there          after  seconds the blade still needs to come to rest
//         kind  'cone' (range, wide in radians) · 'lane' (range, wide in metres) · 'disc' (range, falls on the place where you stand) · 'round' (range, all round)
//         lock  seconds before the blade is there in which the line stands still: what you see is what comes
//         keep  metres it wants to be away from you when the blade comes, step: metres it may walk for that, go: seconds before the blade in which that begins
//         dash  metres it goes straight on with the blade (after the line stands still)      turn  radians a second it turns after you before that
//         power how hard; low: you can jump over it
// A move: rest  seconds it needs afterwards: your moment          from, to  metres at which it chooses this      w  how often, for each act
export const ID = 'sivarre';
export const PARTS = [.68, .34]; // the share of its life at which the second and the third act begin
export const HEART = 2.1; // so many times the life of a plain boss of its level
export const ARENA = { r: 12.5, out: 24 }; // metres from the middle of the court it goes at most; further away than `out` it waits for you
export const WATCH = { near: 4.3, far: 5.4, walk: 1.55, in: 4.1, back: 2.3, grip: 7.5, turn: 3.3, spin: 15, wait: [.8, .62, .45], more: [.6, .5, .4], hit: .1 }; // how it circles you: distance, metres a second, how quickly it speeds up, how fast it turns, how long between two attacks (wait + chance of more), and how much sooner each blow of yours makes it answer
export const GRACE = .22; // a dodge so short before the blade counts as perfect here (TIMING.protection in rt_hero.js is .16)
export const CAUGHT = { chain: .66, last: 1.1 }; // its blade is in your mirror image: so long it does nothing
export const STUMBLE = { time: .72, far: 1.15, rest: .45, again: 2.2 }; // a heavy blow or the blow after a perfect dodge; again: seconds before another heavy blow does it
export const KNEEL = { down: 2.9, up: .85 }; // its bar is full: on one knee, the guard open
export const TURN = [0, 2.6, 3]; // the moment between two acts
export const PRESS = { guard: -2.2, open: 1.2, answer: 13, keep: 1.1 }; // on top of what every blow already puts on the bar: while its guard is up, in an opening, after a perfect dodge; keep: how much runs out again each second

const cut = (at, after, o = {}) => ({ at, after, kind: 'cone', range: 5.3, wide: 2.5, lock: .24, keep: 3.3, step: 3.6, go: .5, turn: 4.2, power: 15, ...o });
export const MOVES = {
  // three blows that flow into each other: from its right, back from its left, and down from above
  tide: { rest: 1.15, from: 0, to: 7.5, w: [4, 2.4, 1.2], blows: [cut(.92, .2), cut(.56, .2, { power: 14 }), cut(.82, .5, { kind: 'lane', range: 6, wide: 1.9, power: 19, keep: 3.2, lock: .26 })] },
  // one long thrust: step aside
  needle: { rest: 1.2, from: 4, to: 12, w: [2.4, 1.8, 1.4], blows: [cut(1.05, .55, { kind: 'lane', range: 9.5, wide: 1.7, lock: .34, dash: 5.4, keep: 6.5, step: 2.4, go: .8, turn: 3.4, power: 20 })] },
};
export const MOVE = Object.keys(MOVES);
