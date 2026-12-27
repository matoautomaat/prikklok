// WOLKENTUIN, the hundred-year night, film 2: the one table of cuts, on the clock of the song (T, seconds). Move a cut here and nowhere else.
// Every shot has seconds of its own (from .. to in wood_near.js and wood_far.js). A row says: from T on, show this shot from its second a to its second b; it runs quicker or slower to fit.
//   [T, shot, a, b, more]   more: { white: false } without its white moment, { day: true } all colour is there from its first picture, { other: true } seen from the other side
export const END = 75, TURN = 67; // TURN: the white moment, here the real land takes over from the stage
export const CUTS = [
  [0, 'leaf', 0, 4.17],            // harp; the last picture of film 1
  [5, 'drop', 4.17, 7.5],
  [9.3, 'crown', 7.5, 10],         // the first sung word: one drop of water
  [12.9, 'pond', 10, 15],          // and at 16.5 the black lake breathes
  [17.9, 'race', 15.2, 20],
  [22.9, 'thorn', 20.7, 27.3],     // it opens its eyes
  [28.1, 'cloth', 33.6, 37.2],     // the dusk goes off the sky
  [30.2, 'wave', 40.2, 43.4],      // the pick-up runs up the hill
  [31.9, 'awake', 62.5, 67.6, { white: false }], // the whole orchestra: everything in full colour
  [37, 'bark', 29.7, 32.5, { day: true }], // colour is everywhere now; only life still comes out
  [40.2, 'deer', 45, 48.4, { day: true }],
  [43.4, 'fisher', 49.55, 51.75],
  [45.6, 'sing', 80, 85],          // I still want to dance with you
  [50.6, 'home', 54.1, 57.4],
  [54.2, 'elowen', 57.5, 62.5],
  [60.2, 'sing', 85, 89.4],        // for you to take my hand
  [64.6, 'awake', 62.7, 65, { other: true }],
  [TURN, 'awake', 65, 73],         // only on the stage alone (pictures, clips); in the game the real land is here
];
export const cutAt = T => { let i = 0; while (i < CUTS.length - 1 && CUTS[i + 1][0] <= T) i++; const [from, id, a, b, more = {}] = CUTS[i], to = CUTS[i + 1]?.[0] ?? END; return { i, id, from, to, a, b, more, own: a + (Math.min(T, to) - from) / (to - from) * (b - a) }; };
// the words: [from, until, Chinese, English]. She sings them; the English stands under it
export const LINES = [
  [9.3, 15.9, '一滴水，落进夜里', 'A drop of water falls into the night'], [16.5, 22.4, '黑色的湖，有了呼吸', 'The black lake begins to breathe'], [23, 30.4, '轻轻地，睁开了眼睛', 'Softly it opens its eyes'],
  [31.9, 38.1, '醒来吧，我的森林', 'Wake up, my forest'], [38.7, 45, '哪怕只有一天光阴', 'Even if we have only one day'], [45.6, 52.2, '我也要，和你跳一曲', 'I still want to dance with you'],
  [52.8, 59.6, '一百年，就等今天', 'A hundred years I waited for today'], [60.2, 69.4, '等你牵起我的手', 'for you to take my hand'],
];
export const lineAt = T => LINES.find(l => T >= l[0] - .1 && T < l[1]) || null;
// how far her mouth is open: one time for every sung word, the last one long
export function mouth(T) { const l = LINES.find(q => T >= q[0] && T < q[1]); if (!l) return 0; const n = l[2].replace(/[，。]/g, '').length, k = (T - l[0]) / Math.min(l[1] - l[0], n * .72), u = k * n; return u >= n ? .5 : .12 + .88 * Math.sin(Math.PI * (u % 1)) ** .7; }
