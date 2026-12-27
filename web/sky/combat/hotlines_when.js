// The beats of Hot Lines (60) in ticks, from its numbers in spells_more.js. A file of its own without imports: the thread that makes the sounds reads it too.
// over: the last stroke hangs · clench: the blade is home, the first line snaps · peak: the last and heaviest
export const beats = s => { const over = s.draw + s.strokes * s.each, clench = over + s.still; return { over, clench, peak: clench + (s.strokes - 1) * s.snap }; };

// The beats of Summon Enlightenment (61), in seconds. short(s): in a fight, from the first tick. LONG: the finale, from its first picture.
export const short = s => { const rain = s.first + s.wait, over = rain + s.beats * s.every; return { join: .12, sky: .3, open: .75, arms: [1.05, 2.25], hush: s.quiet / 60, first: s.first / 60, rain: [rain / 60, (over - s.every) / 60], all: s.last / 60, end: s.last / 60 + 1.5, fall: .36, gone: .6 }; };
export const LONG = { join: .5, sky: 1.5, open: 2.5, arms: [3.4, 5.6], hush: 7.05, first: 7.8, rain: [8.45, 10.1], all: 10.55, end: 12.4, fall: .66, gone: .5 }; // fall: seconds a palm is on its way down; gone: seconds until its light is spent
