// The dance before the door of The Dancing Ladle, made for this house: stir the pot, let the steam rise, taste it, "mm!", clap, and once round with the ladle in the air.
// Numbers only, in the way of dances.js: sixteen beats, by the shared clock, so the staff, you and your friends are always in step. The tune is ours as well.
const { sin, cos, abs, PI, floor, min, max } = Math, TAU = PI * 2, soft = x => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, set = (o, x, y, z) => { o[0] = x; o[1] = y; o[2] = z; };
// how much of a part there is at beat b: in and out within half a beat round its borders, so the hands glide from one to the next
const part = (b, from, to) => soft((b - from + .3) / .6) * (1 - soft((b - to + .3) / .6)) + (from === 0 ? soft((b - 15.7) / .6) : 0) + (to === 16 ? 1 - soft((b + .3) / .6) : 0) * (b < 1 ? 1 : 0);
export function pose(b, P) {
  const hop = abs(sin(PI * b)), side = sin(PI * b / 2), W = [part(b, 0, 4), part(b, 4, 8), part(b, 8, 12), part(b, 12, 14), part(b, 14, 16)], n = W.reduce((a, v) => a + v, 0) || 1, L = [0, 0, 0], R = [0, 0, 0], add = (k, l, r) => { for (let i = 0; i < 3; i++) { L[i] += l[i] * W[k] / n; R[i] += r[i] * W[k] / n; } };
  const a = TAU * b / 2; add(0, [.03 + .13 * sin(a), 1.06, .30 + .09 * cos(a)], [-.03 + .13 * sin(a), 1.00, .31 + .09 * cos(a)]); // both hands on one long ladle, round and round
  const u = (i, q) => .96 + .30 * (.5 - .5 * cos(PI * (b + q))); add(1, [.34 + .07 * sin(PI * b), u(0, 0), .20], [-.34 + .07 * sin(PI * b), u(1, 1), .20]); // the steam: one hand up, one hand down
  const t = soft((b - 8.5) / 1) * (1 - soft((b - 10.6) / .7)), yum = soft((b - 10.6) / .7); add(2, [mix(.26, .44, yum), mix(.98, 1.24, yum), mix(.14, .16, yum)], [mix(mix(-.20, -.07, t), -.44, yum), mix(mix(.86, 1.33, t), 1.24, yum), mix(mix(.34, .24, t), .16, yum)]); // scoop, to the mouth, and arms wide
  const c = abs(cos(PI * b)) ** .7; add(3, [mix(.06, .26, 1 - c), 1.50, .16], [mix(-.06, -.26, 1 - c), 1.50, .16]); const o = sin(PI * soft((b - 14) / 2)); add(4, [.34 + .12 * o, 1.10, .10], [-.28 - .06 * o, 1.34 + .22 * o, .10]); // clap above the head; round with the ladle high
  set(P.L, ...L); set(P.R, ...R); const calm = 1 - .75 * W[4];
  P.x = .07 * side * calm; P.y = -.06 + .05 * hop + .05 * W[3] * hop; P.lean = -.07 * side * calm; P.turn = .14 * side * W[0]; P.chest[2] = .10 * side * calm; P.chest[1] = .22 * sin(a) * W[0] + .20 * side * W[1]; P.chest[0] = .07 * W[0] - .07 * W[3] * hop; P.head[2] = -.11 * side * (.5 + .5 * W[2]); P.head[0] = .08 * W[0] - .12 * t * W[2] - .08 * W[3]; P.head[1] = .18 * side * W[1];
  // the feet: from one to the other on every beat, wide in the second part, a small jump with the claps, little steps in the round
  const i = floor(b) % 2, f = i ? P.r : P.l, d = i ? -1 : 1, up = sin(PI * (b % 1)); f[0] = d * (.12 + .09 * up * (W[1] + .5 * W[2])); f[1] = .085 + .07 * up; f[2] = .05 * up * W[0]; f[3] = .25 * up; if (W[3] > .01) { const j = .07 * W[3] * hop; P.l[1] = max(P.l[1], .085 + j); P.r[1] = max(P.r[1], .085 + j); }
  P.spin = b < 14 ? 0 : TAU * soft((b - 14) / 1.9);
}
export const LADLE = { name: ['Ladle Stir', '舞勺'], only: 'hotpot', icon: 'pot', bpm: 122, beats: 16, key: 62, face: b => (b > 10.4 && b < 12 ? 'wow' : b > 9 && b < 10.4 ? 'shut' : 'happy'), pose, voice: 'pp', vol: .33, hop: b => b >= 12 && b < 14,
  lead: '5.7.8.7.9-8.7.5.a.a.9.7.8.7.9---', bass: '0..0.0.2.3..3.3.2..1.1.14..2.0..', drum: { d_ta: '8...6...8...6.5.8...6...8.6.8...', d_wd: '..6...6...6...66..6...6...6.6.6.', d_sh: '4.5.4.5.4.5.4.5.4.5.4.5.4.5.4.5.' }, chord: '..5...5...7...7...6...6...5.....', bell: 'a...............c...............' };
