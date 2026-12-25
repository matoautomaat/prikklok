// One chord that climbs: a new level. The same shape as in sound_find.js.
const note = (f, d, v, lag, w = 'triangle') => [f, f, d, v, w, lag];
export const RISE = [note(392, .95, .07, 0), note(494, .87, .066, .07), note(587, .8, .066, .14), note(784, .9, .07, .22), note(1568, .6, .02, .22, 'sine')];
