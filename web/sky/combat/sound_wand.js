// What a wand sounds like, in the notes of view_sound.js: [from Hz, to Hz, seconds, how loud, wave, seconds later]. Short and light: a swish of the wrist,
// a thread of glass when the light leaves, a dry snap when it lands. The great one gathers, and ends on a low push. When: view_sound.js.
const w = 'wind', t = 'triangle', s = 'sine', UP = [0, 1, 1.189, 1.335, 1.498]; // every flick a step higher
export const WAND_NOTES = {
  flick: (i, wait) => i === 4 ? [[300, 1900, wait + .05, .11, w], [330, 990, wait, .045, s], [495, 1485, wait, .03, t], [1976, 660, .13, .1, t, wait]] : [[900 * UP[i], 3300, wait + .04, .075, w], [2350 * UP[i], 980 * UP[i], .09, .075, t, wait]],
  land: i => i === 4 ? [[150, 48, .3, .2, s], [4200, 500, .24, .2, w], [988, 494, .3, .07, t], [1480, 1470, .4, .035, s, .03]] : [[5200, 1700, .06, .13, w], [1319 * UP[i], 1300 * UP[i], .14, .045, s]],
};
