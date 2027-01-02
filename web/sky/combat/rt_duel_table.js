// SIVARRE, THE TIDE-GLASS DUELLIST: every number of the fight that the rules need. Pictures, camera and poses have their own table beside it: duel/table.js.
// A blow: at    seconds from its beginning until the blade is there          after  seconds the blade still needs to come to rest
//         kind  'cone' (range, wide in radians) · 'lane' (range, wide in metres) · 'disc' (range, falls on the place where you stand) · 'round' (range, all round)
//         lock  seconds before the blade is there in which the line stands still: what you see is what comes
//         keep  metres it wants to be away from you when the blade comes, step: metres it may walk for that, go: seconds before the blade in which that begins
//         dash  metres it goes straight on with the blade (after the line stands still)      turn  radians a second it turns after you before that
//         power how hard; low: you can jump over it     leap: seconds before the blade in which it jumps to the place it chose (and stands `keep` from the middle of it)     back: metres it springs back first, to have room
// A move: rest  seconds it needs afterwards: your moment          from, to  metres at which it chooses this      w  how often, for each act
export const ID = 'sivarre';
export const PARTS = [.68, .34]; // the share of its life at which the second and the third act begin
export const HEART = 5.1; // so many times the life of a plain boss of its level
// What it feels of each kind of weapon (1: all of it), so that every weapon has about the same chance here and the fight lasts about two minutes. Set with simulated players
export const EVEN = { hammer: .88, greatsword: .9, sword: .9, katana: .9, spear: .94, book: .96, bow: .96, wand: .95, dual: 1.06, gauntlets: 1, staff: 1.02 };
// The button kept down instead of tapped: what it feels of such a blow (instead of EVEN), and what that puts on its bar on top: about the same chance as tapping
export const HELD = { force: .9, bar: -13, of: { book: -8, bow: -10, greatsword: -11, staff: -11, katana: -14, spear: -14, wand: -14, gauntlets: -17, dual: -17 } };
export const isHeld = F => !F.hero.rage && F.hero.action?.full > 0;
export const ARENA = { r: 12.5, dx: 1.0287, dz: 2.8181, out: 18, gone: 4 }; // metres from the middle of the court it goes at most; where that middle is from its own place (places/skerry_court.js: tests/sky/duel.test.mjs); further out than `out` for `gone` seconds and the fight is over
export const WATCH = { near: 4.3, far: 5.4, walk: 2.15, in: 4.1, back: 2.3, grip: 7.5, turn: 3.3, spin: 15, wait: [.8, .62, .45], more: [.6, .5, .4], hit: .1 }; // how it circles you: distance, metres a second, how quickly it speeds up, how fast it turns, how long between two attacks (wait + chance of more), and how much sooner each blow of yours makes it answer
export const GRACE = .22; // a dodge so short before the blade counts as perfect here (TIMING.protection in rt_hero.js is .16)
export const CAUGHT = { chain: .66, last: 1.1 }; // its blade is in your mirror image: so long it does nothing
export const STUMBLE = { time: .72, far: 1.15, rest: .45, again: 2.2 }; // a heavy blow or the blow after a perfect dodge; again: seconds before another heavy blow does it
export const KNEEL = { down: 2.9, up: .85 }; // its bar is full: on one knee, the guard open
export const TURN = [0, 2.6, 3]; // the moment between two acts
export const PRESS = { guard: -2.2, open: 1.2, answer: 13, keep: 1.1, heavy: { hammer: -3, greatsword: -1.5 } }; // on top of what every blow already puts on the bar: while its guard is up, in an opening, after a perfect dodge; keep: how much runs out again each second; heavy: these two fill it faster than the others by themselves

const cut = (at, after, o = {}) => ({ at, after, kind: 'cone', range: 4.7, wide: 2.4, lock: .24, keep: 2.9, step: 3.6, go: .5, turn: 4.2, power: 15, ...o });
export const MOVES = {
  // three blows that flow into each other: from its right, back from its left, and down from above
  tide: { rest: 1.15, from: 0, to: 7.5, w: [4, 2.4, 1.2], blows: [cut(.92, .2), cut(.56, .2, { power: 14 }), cut(.82, .5, { kind: 'lane', range: 5.3, wide: 1.8, power: 19, keep: 3, lock: .26 })] },
  // round itself, once, with the whole length of the blade: out of its reach, or through it
  crescent: { rest: 1.25, from: 0, to: 4.6, w: [1.6, 1.5, .9], blows: [cut(1.2, .55, { kind: 'round', range: 5.1, lock: .3, keep: 2.9, step: 1.6, power: 17 })] },
  // one long thrust: step aside
  needle: { rest: 1.2, from: 0, to: 12, w: [2.6, 1.5, 1.1], blows: [cut(1.25, .55, { kind: 'lane', range: 9.5, wide: 1.7, lock: .34, dash: 5.4, keep: 6.5, step: 2.4, go: .8, back: 2.6, turn: 3.4, power: 20 })] },
  // --- from the second act. It cuts the water, and the water runs: jump over it, or step aside
  wave: { rest: 1.05, from: 0, to: 12, w: [0, 1.9, 1.1], blows: [cut(1.3, .5, { kind: 'lane', range: 12, wide: 3, lock: .46, keep: 5, step: 1.2, back: 2.8, power: 16, low: true })] },
  // up, and down on the place where you stand
  dive: { rest: 1.35, from: 0, to: 11, w: [0, 2.1, 1.3], blows: [cut(1.5, .7, { kind: 'disc', range: 3.1, far: 9.5, lock: .5, keep: 1.5, step: 0, leap: .5, back: 3, power: 21 })] },
  // a run, a turn head over heels through the air, and the whole weight of it into the floor: the stone breaks. Its heaviest single blow: it throws you
  breaker: { rest: 1.6, from: 0, to: 10, w: [0, 1.5, 1.3], blows: [cut(1.7, .9, { kind: 'disc', range: 3.4, far: 8.5, lock: .55, keep: 1.7, step: 0, leap: .56, back: 2.4, power: 22, throws: true })] },
  // two thrusts, the second one after you
  twin: { rest: 1.1, from: 0, to: 9, w: [0, 1.5, 1.4], blows: [cut(.95, .22, { kind: 'lane', range: 7, wide: 1.6, lock: .3, dash: 2.6, keep: 5, step: 2, back: 1.4, turn: 3.6, power: 15 }), cut(.86, .5, { kind: 'lane', range: 7.5, wide: 1.6, lock: .3, dash: 3, keep: 5, step: 1.5, turn: 5, power: 17 })] },
  // --- the third act. Six blows, two and two and two; each of them can be met at the last moment
  flood: { rest: 2, from: 0, to: 7, w: [0, 0, 2.2], blows: [cut(.86, .18, { power: 12 }), cut(.56, .2, { power: 12 }), cut(.84, .18, { power: 12 }), cut(.56, .2, { power: 12 }), cut(.9, .22, { kind: 'lane', range: 7, wide: 1.6, lock: .3, dash: 2.2, keep: 4.4, power: 15 }), cut(1.05, .6, { kind: 'lane', range: 5.6, wide: 2, lock: .28, keep: 3, power: 18 })] },
  // it stands still, and the whole court with it. Then everything rises: walk away while there is time
  still: { rest: 2.1, from: 0, to: 9, w: [0, 0, 1], blows: [cut(2.3, .9, { kind: 'round', range: 7.6, lock: 1.2, keep: 3, step: 0, turn: 1.2, power: 24, throws: true })] },
};
export const ONCE = { still: 24, breaker: 9 }; // seconds before the same great move comes again
// The two heaviest blows throw you: low over the floor, on your heels, one hand on the stone, and you stand up by yourself. far: metres, time: seconds you slide, breath: seconds until you can strike again
// (a dodge works as soon as you have stopped), safe: seconds in which nothing else can reach you
export const TOSS = { far: 4.4, time: .7, breath: 1.1, safe: 1.25 };
export const MOVE = Object.keys(MOVES);
// You in the duel: an ordinary dodge goes this much further, and the blow after a perfect one reaches as much further back in.
export const SLIDE = { dodge: 1.32, answer: 1.5 };
