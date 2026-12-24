// The five small effects of things you made better (event trick, rt_tricks.js): one soft sound each, under the blow, never louder.
// [from Hz, to Hz, seconds, loudness, wave, later]
const w = 'wind', t = 'triangle', s = 'sine';
const POP = { fire: [330, 150], ice: [990, 740], lightning: [880, 440], water: [420, 760], wind: [520, 300], shadow: [294, 185], gravity: [247, 110], poison: [370, 520] };
export const TRICKS = {
  spring: () => [[440, 880, .13, .075, t], [660, 1400, .11, .035, s, .02]],               // a spring that lets go
  burst: e => { const [a, b] = POP[e.element] || POP.wind; return [[a, b, .2, .085, t], [1500, 420, .24, .11, w], [a * 1.5, b * 1.5, .13, .03, s, .05]]; }, // a soft puff all round, in the colour of its element
  inhale: () => [[500, 1300, .28, .2, w], [523, 698, .26, .045, s, .05]],                 // breath in
  opening: () => [[523, 523, .09, .06, t], [784, 784, .2, .06, s, .07]],                  // two notes: here
  tailwind: () => [[420, 1250, .34, .3, w], [1100, 700, .26, .16, w, .16]],              // wind that comes past
};
export const trick = e => TRICKS[e.trick]?.(e) || [];
