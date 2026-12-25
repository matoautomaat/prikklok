// Quick blows, heard: a short breath in when it gathers itself, a short dry sound when it comes. Never longer than a fifth of a second, so a string of
// three stays three. [from Hz, to Hz, seconds, loudness, wave, later]. Played by view_sound.js on the bus of the game.
const s = 'sine', t = 'triangle', w = 'wind';
const GATHER = {
  nip: [[720, 1250, .1, .07, t], [2600, 3900, .08, .09, w]], claw: [[420, 700, .12, .07, t], [1500, 2900, .12, .1, w]], back: [[520, 820, .12, .07, t], [1700, 3100, .12, .1, w]],
  shove: [[170, 230, .16, .13, t], [700, 420, .12, .1, w]], dash: [[150, 260, .17, .13, t], [600, 1500, .16, .13, w]], pounce: [[300, 210, .12, .1, t], [900, 500, .1, .09, w]],
  spit: [[560, 1040, .12, .08, s], [1200, 2600, .1, .09, w]], puff: [[340, 700, .17, .07, s], [800, 2200, .18, .13, w]], line: [[1180, 1560, .17, .06, s], [2360, 3120, .15, .025, s]],
  thump: [[200, 290, .14, .11, t], [600, 900, .12, .08, w]], lob: [[660, 990, .14, .07, s], [990, 1320, .12, .035, s, .06]], ripple: [[150, 210, .18, .12, s], [400, 900, .17, .1, w]],
};
const LAND = {
  nip: [[1900, 900, .05, .1, t], [4200, 1900, .05, .18, w]], claw: [[4600, 1200, .11, .22, w], [300, 190, .06, .06, t]], back: [[1300, 4400, .11, .22, w], [340, 210, .06, .06, t]],
  shove: [[150, 70, .15, .17, s], [900, 350, .1, .17, w]], dash: [[160, 70, .15, .17, s], [2400, 600, .15, .2, w]], pounce: [[128, 56, .17, .2, s], [1100, 300, .12, .18, w]],
  spit: [[980, 420, .09, .1, t], [2900, 1000, .1, .16, w]], puff: [[2600, 700, .2, .22, w]], line: [[1760, 1175, .14, .07, t], [5200, 2600, .1, .15, w]],
  thump: [[118, 48, .2, .22, s], [700, 240, .12, .17, w]], lob: [[190, 80, .15, .16, s], [2100, 500, .14, .17, w]], ripple: [[104, 60, .2, .2, s], [500, 1600, .2, .15, w]],
};
// a giant: the same, an octave lower and longer
// A deep thud alone is silent on a phone: it gets a tone above it, and is softer itself.
const body = l => l.flatMap(n => n[4] !== w && n[0] < 210 ? [[n[0], n[1], n[2], n[3] * .6, n[4], n[5] || 0], [n[0] * 2.6, n[1] * 2.6, n[2] * .8, n[3] * .6, t, n[5] || 0]] : [n]);
export const quick = e => body((e.land ? LAND : GATHER)[e.name] || []).map(([a, b, l, v, k, d = 0]) => e.giant ? [a * .55, b * .55, l * 1.5, v * 1.15, k, d] : [a, b, l, v, k, d]);
export const call = e => e.call ? [[294, 392, .2, .15, t], [392, 587, .3, .14, t, .19], [196, 294, .42, .08, s, .04]] : [[659, 784, .2, .07, s], [784, 988, .24, .07, s, .18], [988, 1175, .3, .06, s, .38]];
export const mend = e => e.call ? [[587, 294, .3, .15, t], [1400, 400, .25, .16, w]] : [[1175, 1175, .3, .06, s], [1568, 1568, .4, .05, s, .08], [2349, 2349, .4, .025, s, .14]];
export const spring = () => [[300, 520, .1, .09, t], [700, 2100, .14, .15, w], [140, 80, .1, .1, s, .26]];
