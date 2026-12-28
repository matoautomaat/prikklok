// TABLE TENNIS: the moment is the game (the owner, 27-12: pressing all the time hit every ball, and the ball always came in the middle). Plain numbers, no pictures.
//   judge(ms, wide) -> { k: 'perfect' | 'good' | 'early' | 'late' | 'miss', pull -1..1, clean 0..1 }      ms: when you pressed, minus when the ball was there
//     pull: where the moment sends the ball, early (-) across the table, late (+) along the line      clean: how much of the power is left
//   BUSY  s: a press at nothing is a swing in the air, and the arm needs so long to come back. Pressing again before that begins it anew: who keeps pressing never hits
//   PREP  s from the press to the ball at the least: the arm swings at once, and what the finger does in this time still says where the ball goes
//   kindOf(stroke) -> 'fire' | 'top' | 'under' | 'lob' | 'flat'      HUE: what colour its trail has      edge(stroke)  it touches the very edge of the table
export const TIMES = { perfect: 50, good: 110, edge: 175 }, BUSY = 0.55, PREP = 0.09;
const { abs, sign } = Math;
export function judge(ms, wide = 1) {
  const e = abs(ms) / wide, s = sign(ms); if (e <= TIMES.perfect) return { k: 'perfect', pull: 0, clean: 1 }; if (e > TIMES.edge) return { k: 'miss', pull: 0, clean: 0 };
  if (e <= TIMES.good) return { k: 'good', pull: s * (0.5 + 0.2 * (e - TIMES.perfect) / (TIMES.good - TIMES.perfect)), clean: 0.85 }; return { k: s < 0 ? 'early' : 'late', pull: s * (0.8 + 0.2 * (e - TIMES.good) / (TIMES.edge - TIMES.good)), clean: 0.35 };
}
export const HUE = { fire: '#ff5a12', top: '#ff8a2a', under: '#35d0c8', lob: '#c58bff', flat: '#fff0c8' };
export const kindOf = s => (!s ? 'flat' : s.smash ? 'fire' : s.spin > 0.3 ? 'top' : s.spin < -0.25 ? 'under' : !s.serve && s.T > 0.86 ? 'lob' : 'flat'); // read from the numbers themselves: on the other phone it has the same colour
export const edge = s => !!s && !s.bad && (abs(s.x) > 0.69 || s.f > 1.29);
