// TABLE TENNIS: when you press. The owner, 27-12: pressing all the time hit every ball, and the ball always came in the middle; 28-12: too hard, and no waiting for a green sign.
// So: from the bounce on your side until the ball is past you EVERY press is a good stroke, and the arm goes at once. The exact moment only makes it better. Plain numbers, no pictures.
//   judge(ms, wide) -> { k: 'perfect' | 'good', pull -1..1, clean 0..1 }      ms: when you pressed, minus when the ball was right before you      pull: where a tap goes, early (-) across the table, late (+) along the line      clean: how much of the power is left
//   SOON  s before the bounce a press is kept, and struck as soon as it is there      LATE  s after it was right before you a press still counts
//   BUSY  s: a press with no ball near is a swing in the air, and the arm needs so long to come back. Pressing again before that begins it anew: who keeps pressing never hits
//   tired: every swing in the air adds one, and it wears off in TIRED seconds; above FLAIL your stroke is only a weak high ball (TORN), above WORN it goes into the net. So pressing like a clock is no way either
//   PREP  s from the press to the ball at the least: what the finger does in this time still says where the ball goes
//   kindOf(stroke) -> 'fire' | 'top' | 'under' | 'lob' | 'flat'      HUE: what colour its trail has      edge(stroke)  it touches the very edge of the table
export const TIMES = { perfect: 75, best: -30, full: 200 }, SOON = 0.2, LATE = 0.24, BUSY = 0.32, PREP = 0.08, TIRED = 1.3, FLAIL = 1.05, WORN = 1.9, TORN = { k: 'wild', pull: 0, clean: 0.3 };
const { abs, min, sign } = Math;
export function judge(ms, wide = 1) {
  const d = ms - TIMES.best, e = abs(d) / wide; if (e <= TIMES.perfect) return { k: 'perfect', pull: 0, clean: 1 };
  return { k: 'good', pull: sign(d) * (0.5 + 0.35 * min(1, (e - TIMES.perfect) / TIMES.full)), clean: 0.85 };
}
export const HUE = { fire: '#ff5a12', top: '#ff8a2a', under: '#35d0c8', lob: '#c58bff', flat: '#fff0c8' };
export const kindOf = s => (!s ? 'flat' : s.smash ? 'fire' : s.spin > 0.3 ? 'top' : s.spin < -0.25 ? 'under' : !s.serve && s.T > 0.86 ? 'lob' : 'flat'); // read from the numbers themselves: on the other phone it has the same colour
export const edge = s => !!s && !s.bad && (abs(s.x) > 0.69 || s.f > 1.29);
