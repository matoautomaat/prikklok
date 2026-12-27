// WOLKENTUIN, the snow quest: her song on the singing stones. Pure: the notes, and the game of three rounds. No picture, no sound card, no clock.
// The notes are read out of her own voice in our own song (assets/snow_song.mp3; art/sky/snow/stones_sound.py checks every one of them against the recording).
// TONES: the five stones, low to high (midi; A flat, B flat, C, D flat, E flat). They sound one octave higher than she sings.
// LINES: { zh, en, cut: [from, to] in the song, notes: [[second in the song, stone], ...] }: one note for each syllable. She often slides a step into it (B flat, C); then the tone that keeps the shape of her line stands here.
export const TONES = [56, 58, 60, 61, 63];
export const LINES = [
  { zh: '谁在叫我', en: 'Who is calling me', cut: [13.4, 15.65], notes: [[13.46, 2], [13.82, 1], [14.22, 2], [14.69, 0]] },
  { zh: '家一直等我', en: 'Home was waiting all along', cut: [28.45, 31.95], notes: [[28.5, 0], [28.94, 1], [29.18, 1], [29.6, 2], [30.36, 0]] },
  { zh: '我回来了，我的雪', en: 'I have come home, my snow', cut: [47.5, 53.4], notes: [[47.57, 2], [47.91, 1], [48.36, 2], [49.1, 4], [50.6, 4], [51.4, 3], [52.09, 0]] },
  { zh: '有一点光', en: 'There is a small light', cut: [38.08, 41.25], notes: [[38.18, 2], [38.6, 1], [38.98, 1], [39.53, 2]] },
  { zh: '过好长的路', en: 'So long a road', cut: [25.04, 27.55], notes: [[25.1, 2], [25.46, 2], [25.8, 1], [26.24, 2], [26.65, 0]] },
  { zh: '我回来了，门开着', en: 'I have come home, the door is open', cut: [65.52, 70.9], notes: [[65.6, 2], [65.91, 1], [66.36, 2], [67.1, 0], [68.58, 0], [68.96, 1], [69.49, 0]] },
];
export const ROUNDS = 3, SLOW = [1.45, 1.4, 1.15]; // so much slower than she sings, so that you can follow with your eyes
export const songOf = n => (n % 2 ? [3, 4, 5] : [0, 1, 2]); // n: how often the palace stood already: the next time three other lines
// when each stone sounds in the demonstration, seconds from its beginning
export const beats = (line, slow = 1) => LINES[line].notes.map(([t]) => (t - LINES[line].notes[0][0]) * slow);

// The game. It never punishes: a wrong stone only means that you hear the line again.
//   const G = createTune({ lines, done: rounds you have already })   G.round  G.line  G.got  G.all  G.next (the right stone now)  G.hint (it may glimmer)
//   G.press(i) -> 'good' | 'wrong' | 'round' | 'all' | ''
export function createTune({ lines, done = 0 }) {
  let round = Math.max(0, Math.min(ROUNDS, done | 0)), got = 0, miss = 0;
  const notes = () => (round < ROUNDS ? LINES[lines[round]].notes : []);
  return {
    get round() { return round; }, get line() { return lines[round] ?? -1; }, get got() { return got; }, get all() { return round >= ROUNDS; }, get next() { return notes()[got]?.[1] ?? -1; }, get hint() { return miss > 1; }, get misses() { return miss; }, again() { got = 0; }, sync(r, g) { if (r !== round) miss = 0; round = Math.max(0, Math.min(ROUNDS, r | 0)); got = Math.max(0, Math.min(notes().length - 1, g | 0)); },
    press(i) {
      const l = notes(); if (!l.length) return ''; if (i !== l[got][1]) { got = 0; miss++; return 'wrong'; }
      if (++got < l.length) return 'good'; got = 0; miss = 0; round++; return round >= ROUNDS ? 'all' : 'round';
    },
  };
}
