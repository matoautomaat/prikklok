// A charge of your ultimate is full: one, two, three. Each a step higher than the last; the third opens into a chord. [from, to, seconds, loudness, wave, later]
export const CHARGED = {
  1: [[392, 396, .26, .05, 'triangle'], [784, 790, .2, .022, 'sine', .02]],
  2: [[523, 528, .28, .055, 'triangle'], [1046, 1054, .22, .026, 'sine', .02], [392, 396, .16, .025, 'triangle', 0]],
  3: [[392, 396, .16, .04, 'triangle'], [523, 528, .18, .045, 'triangle', .06], [784, 790, .55, .065, 'triangle', .12], [1175, 1180, .5, .03, 'sine', .14], [1568, 1580, .45, .02, 'sine', .16], [900, 3200, .35, .03, 'wind', .1]],
};
