// The beats of Hot Lines (60) in ticks, from its numbers in spells_more.js. A file of its own without imports: the thread that makes the sounds reads it too.
// over: the last stroke hangs · clench: the blade is home, the first line snaps · peak: the last and heaviest
export const beats = s => { const over = s.draw + s.strokes * s.each, clench = over + s.still; return { over, clench, peak: clench + (s.strokes - 1) * s.snap }; };

// The beats of Summon Enlightenment (61), in seconds. short(s): in a fight, from the first tick. LONG: the finale, from its first picture.
export const short = s => { const rain = s.first + s.wait, over = rain + s.beats * s.every; return { join: .12, sky: .3, open: .75, arms: [1.05, 2.25], hush: s.quiet / 60, first: s.first / 60, rain: [rain / 60, (over - s.every) / 60], all: s.last / 60, end: s.last / 60 + 1.5, fall: .36, gone: .6 }; };
export const LONG = { join: .5, sky: 1.5, open: 2.5, arms: [3.4, 5.6], hush: 7.05, first: 7.8, rain: [8.45, 10.1], all: 10.55, end: 12.4, fall: .66, gone: .5 }; // fall: seconds a palm is on its way down; gone: seconds until its light is spent

// The parts of the Great Courier (59): when every part is on its way. Here, so the thread that makes the sounds loads one file less.
// ---- when: [from, to] on the way 0..1, and the bow it makes: sideways (outward), up, forward
export const WHEN = {
  screen: [0, .3, 0, .9, -.1], cab: [.03, .36, 0, 1.15, -.5], roof: [.1, .44, 0, .9, -.7], side: [.12, .48, .75, .1, -.3], sill: [.1, .42, .6, .05, .2], arch: [.2, .52, .9, .15, -.3], bump: [.06, .34, .35, -.1, .55],
  foot: [.08, .36, .15, 0, .3], shin: [.12, .44, .12, 0, .1], thigh: [.16, .48, .1, 0, 0], wheel_b: [.2, .52, .7, .1, -.3], pelvis: [.18, .5, 0, .1, .5],
  core: [.26, .6, 0, 0, 0], hood: [.3, .66, .45, .5, .6], lantern: [.36, .68, 0, .55, .9], wheel_f: [.4, .74, .85, .3, .1], arm: [.44, .76, .5, 0, 0], fist: [.48, .82, .6, 0, .25], breech: [.48, .8, .6, 0, .2],
  barrel: [.52, .9, .9, .35, .5], back: [.5, .84, .7, .25, -.4], door: [.54, .92, .75, .45, .15], head: [.7, .97, 0, -.1, 0], jaw: [.7, .97, 0, -.1, 0] };
export const CLICKS = [...new Set(Object.values(WHEN).map(w => w[1]))].sort((a, b) => a - b); // a part that arrives, clicks (the sound reads the same list)
