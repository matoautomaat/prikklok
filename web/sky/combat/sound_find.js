// What a find sounds like when it touches the ground: [from Hz, to Hz, seconds, loudness, wave, later]. Tier 0 and 1 say nothing; 5 to 7 keep their old run of notes (view_sound.js).
const note = (f, d, v, lag = 0, w = 'sine') => [f, f, d, v, w, lag];
export const FIND = {
  2: [note(1568, .15, .085, 0, 'triangle'), note(3136, .07, .03)], // one clear tick
  3: [note(784, .3, .075), note(1568, .16, .02, 0, 'triangle'), note(1175, .46, .08, .13), note(2350, .2, .02, .13, 'triangle')], // a pair that goes up
  4: [note(587, 1.7, .085), note(1174, 1.2, .045), note(1620, .8, .035), note(2450, .42, .026), note(880, 1.5, .04, .2), note(1760, .9, .016, .34)], // a bell and its tail
};
