// TABLE TENNIS: the two special things, as plain numbers. The SMASH: a button of its own, once in ten seconds. The SERVE BAR: a marker goes up and down from the first moment, one tap serves at once.
//   COOL  s between two smashes of the same player      FRIEND  how much earlier a friend's smash is still believed: his clock is not ours
//   bar(t, points) -> 0..1  where the marker is, t seconds after it set off; it goes a little faster as the match goes on
//   grade(p) -> 'green' perfect: fast and into a corner | 'yellow' always a good plain serve | 'red' only the very ends: into the net or out, the point is gone
export const COOL = 10, FRIEND = 2.5, MEET = 0.54, START = 0.22; // MEET: s from a smash to the best moment to return it, never less      START: where the marker sets off, already in the yellow: who taps at once serves well
export const GREEN = 0.13, YELLOW = 0.43, MID = 0.5; // half as high as they are, in parts of the bar
export const round_ = points => Math.max(1.7, 2 - 0.03 * points); // s for once up and down
export const bar = (t, points = 0) => { const k = ((t / round_(points) + START / 2) % 1 + 1) % 1; return k < 0.5 ? k * 2 : 2 - k * 2; };
export const grade = p => { const d = Math.abs(p - MID); return d <= GREEN ? 'green' : d <= YELLOW ? 'yellow' : 'red'; };
export const isAce = s => !!s?.serve && !s.bad && s.T < 0.3; // a green serve needs no word of its own: it is known by its speed, on an older page too
