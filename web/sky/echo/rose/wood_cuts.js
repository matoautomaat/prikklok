// WOLKENTUIN, the hundred-year night, film 2: the one table of cuts, on the clock of the song (T, seconds). Move a cut here and nowhere else.
// Every shot has seconds of its own (from .. to in wood_near.js and wood_far.js). A row says: from T on, show this shot from its second a to its second b; it runs quicker or slower to fit.
//   [T, shot, a, b, more]   more: { white: false } without its white moment, { day: true } all colour is there from its first picture, { other: true } seen from the other side
export const END = 75, TURN = 68.6; // TURN: the white moment, here the real land takes over from the stage
export const CUTS = [
  [0, 'leaf', 0, 4.17],            // harp; the last picture of film 1
  [5, 'drop', 4.17, 7.5],
  [9.3, 'crown', 7.5, 10],         // the first sung word (9.4): one drop of water; the sound of the drop lies at 9.3
  [12.9, 'pond', 10, 15],          // from 16.9 on: the black lake comes back
  [20.9, 'race', 15.6, 20],
  [24.2, 'thorn', 20.7, 26.2],     // it opens its eyes (24.3)
  [28.2, 'cloth', 33.6, 36.8],     // the dusk goes off the sky
  [30, 'wave', 40.2, 43.4],        // the pick-up runs up the hill
  [31.75, 'awake', 62.5, 67.6, { white: false }], // the whole orchestra: everything in full colour
  [37.6, 'bark', 29.7, 32.5, { day: true }], // colour is everywhere now; only life still comes out
  [40.9, 'deer', 45, 48.4, { day: true }],
  [44.3, 'fisher', 49.55, 51.75],
  [46.6, 'sing', 80, 85],          // I still want to dance with you (46.9)
  [51.9, 'home', 54.6, 57.4],
  [54.4, 'elowen', 57.5, 62.5],    // a hundred years I waited for today
  [61.6, 'sing', 85, 89.4],        // for you to take my hand (61.9)
  [66.5, 'awake', 62.8, 65, { other: true }], // the last word is held to 69.95
  [TURN, 'awake', 65, 73],         // only on the stage alone (pictures, clips); in the game the real land is here
];
export const cutAt = T => { let i = 0; while (i < CUTS.length - 1 && CUTS[i + 1][0] <= T) i++; const [from, id, a, b, more = {}] = CUTS[i], to = CUTS[i + 1]?.[0] ?? END; return { i, id, from, to, a, b, more, own: a + (Math.min(T, to) - from) / (to - from) * (b - a) }; };
// the words stand in words.js, measured in the recording: [from, until, Chinese, English]; mouth(T) is her voice, 0..1
import { LINES as SUNG, mouth } from './words.js';
export const LINES = SUNG.map(l => [l[0], l[1], l[2], l[4]]), lineAt = T => LINES.find(l => T >= l[0] - .1 && T < l[1]) || null;
export { mouth };
