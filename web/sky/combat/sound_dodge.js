// The sounds of a dodge and of the blow after it: [from Hz, to Hz, seconds, loudness, wave, delay]. Made from tones, nothing recorded.
// Each has its own shape, so you know with your eyes elsewhere: a step is only air; a clear one a small breath after it; a perfect one
// two bright notes that rise and ring; an answer the same two notes struck together, with weight under them.
export const DODGE = {
  dodge: [[1100, 2400, .13, .6, 'wind'], [900, 420, .15, .34, 'wind', .11]],
  spent: [[352, 256, .07, .07, 'triangle'], [900, 500, .05, .07, 'wind']],
  clear: [[2000, 1300, .13, .14, 'wind'], [784, 784, .12, .034, 'sine', .02]],
  perfect: [[4200, 1200, .075, .1, 'wind'], [1175, 1175, .16, .055, 'triangle', .05], [1760, 1760, .5, .05, 'sine', .105], [587, 587, .3, .03, 'triangle', .105]],
  draw: [[620, 2900, .12, .2, 'wind'], [294, 587, .12, .05, 'triangle']],
  counter: [[1175, 1175, .22, .06, 'triangle'], [1760, 1740, .42, .055, 'sine'], [96, 44, .2, .15, 'sine'], [4200, 380, .16, .2, 'wind']],
};
