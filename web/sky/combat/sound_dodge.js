// The sounds of a dodge and of the blow after it: [from Hz, to Hz, seconds, loudness, wave, delay]. Made from tones, nothing recorded.
// Each has its own shape, so you know with your eyes elsewhere: a step is only air; a clear one a small breath after it; a perfect one
// two bright notes that rise and ring; an answer the same two notes struck together, with weight under them.
export const DODGE = {
  dodge: [[1500, 3600, .13, .2, 'wind'], [900, 420, .15, .11, 'wind', .11]],
  spent: [[176, 128, .06, .05, 'triangle'], [900, 500, .05, .05, 'wind']],
  clear: [[2300, 1300, .13, .09, 'wind'], [784, 784, .12, .022, 'sine', .02]],
  perfect: [[6400, 1200, .075, .13, 'wind'], [1175, 1175, .16, .075, 'triangle', .05], [1760, 1760, .5, .07, 'sine', .105], [3520, 3520, .3, .02, 'sine', .105]],
  draw: [[620, 4300, .12, .2, 'wind'], [294, 587, .12, .05, 'triangle']],
  counter: [[1175, 1175, .22, .06, 'triangle'], [1760, 1740, .42, .055, 'sine'], [96, 44, .2, .15, 'sine'], [4200, 380, .16, .2, 'wind']],
};
