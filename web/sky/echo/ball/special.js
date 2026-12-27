// TABLE TENNIS: the two special things, as plain numbers. The SMASH: a button of its own, once in ten seconds. The SERVE BAR: a marker goes up and down, one tap stops it.
//   COOL  s between two smashes of the same player      FRIEND  how much earlier a friend's smash is still believed: his clock is not ours
//   bar(t, points) -> 0..1  where the marker is, t seconds after it set off; it goes a little faster as the match goes on
//   grade(p) -> 'green' perfect: fast and into a corner | 'yellow' a good plain serve | 'red' into the net or out, the point is gone
export const COOL = 10, FRIEND = 2.5, MEET = 0.47, WAIT = 0.25; // MEET: s from a smash to the best moment to return it, never less      WAIT: s before the marker sets off
export const GREEN = 0.07, YELLOW = 0.3, MID = 0.5; // half as high as they are, in parts of the bar
export const round_ = points => Math.max(1.4, 1.9 - 0.04 * points); // s for once up and down
export const bar = (t, points = 0) => { const k = ((t / round_(points)) % 1 + 1) % 1; return k < 0.5 ? k * 2 : 2 - k * 2; };
export const grade = p => { const d = Math.abs(p - MID); return d <= GREEN ? 'green' : d <= YELLOW ? 'yellow' : 'red'; };
export const isAce = s => !!s?.serve && !s.bad && s.T < 0.3; // a green serve needs no word of its own: it is known by its speed, on an older page too
