// WOLKENTUIN: the three men at the end of the demon castle: Orin (Starless Hour), Kael (Altar of Still Water) and Vesper, the man Pale Vesper was. Shapes: art/sky/men_parts.
//   import { people } from './looks.js'; import './men.js';   const F = await people({ createFolk, w, look, kinds: ['orin', 'kael', 'vesperman'] }), P = F.make('orin');
//   standing, walking and running come from P.set(x, y, z, yaw) as for everybody. P.band = 'joy': Orin's blindfold is on, 'brow': pushed up, null: off.
//   P.play(...): stand  sit (P.seat = how high)  ground (cross-legged)  nod  bow  heart  wave  offer ("come with me?")  shade (stands in the dark; play('idle') lets him step out)
//                blindfold (Orin pushes it up)  chin (Kael, chin on his hand)  kneel (on one knee)  knees  hands (on his knees, looks at his own hands)  rise (from his knees)
//                once, seldom, see men_walk.js: stars (Orin)  water (Kael)  dust, gather (Vesper)
//   Being carried: the one system for everybody, echo/carry.js and carry_pose.js (move 'carried', SKIRTS below for the robes).
import { LOOKS, MOVES, LONG, G } from '../folk_moves.js';
const { sin, cos, min, max, PI } = Math, W = '#FFFFFF', soft = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
const K = (t, ...p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * soft((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1]; };
const SIT = [-1.22, 0.10, -0.95, 0.94, 0.62, 0.92], FLOOR = [-1.30, 0.55, -1.0, 0.72, 0.62, 0.72]; // how the robe lies: on a seat, on the ground
const DOWN = [[0.10, 0.02, -0.40, 1.25], [0.10, 0.02, -0.40, 1.25]], ONE = [[0.11, 0, 0.30, 0], [0.10, 0.02, -0.38, 1.25]], CROSS = [[-0.05, -0.02, 0.27, 0.5], [-0.09, -0.02, 0.36, 0.5]];
const man = (tall, more) => ({ face: 'person', tall, elbow: 0.30, heavy: 0.85, lap: SIT, sets: [[W, W, '#6cbcff', '#e6bd63', W, W, W, W]], ...more }); // colour 2: the light in Orin's eyes, 3: the gold of Kael's mask
export const MEN = { orin: man(1.84), kael: man(1.85, { elbow: 0.42 }), vesperman: man(1.82, { heavy: 0.72 }) };
const low = (P, g, up) => { g[G.up] = up; g[G.side] = g[G.roll] = 0; };
const kneel = (P, g, k) => { if (k > 0.02) P.knee = DOWN; low(P, g, -0.455 * k); };
const all = { ...MOVES.any,
  base(P, g, l, o) { MOVES.any.base(P, g, l, o); P.L.lap = SIT; P.L.bow = 0.02; g[G.swing] = 0.8; g[G.hp] = sin(l * 0.8) * 0.015; },
  nod(P, g, t) { const k = K(t, [0, 0], [0.45, 1], [0.9, 1], [1.5, 0]); g[G.hp] = k * 0.42; g[G.lean] = k * 0.09; g[G.hy] = g[G.hr] = 0; P.face = k > 0.5 ? 'shut' : 'open'; },
  bow(P, g, t, { hand }) { const k = K(t, [0, 0], [0.8, 1], [1.5, 1], [2.25, 0]); hand(g, 0, 0.02, 1.075, 0.135, 'fold'); hand(g, 1, -0.20, 0.80, -0.03 + k * 0.02, 'hang'); g[G.lean] = k * 0.72; g[G.hp] = k * 0.26; g[G.hy] = 0; g[G.fz] = -k * 0.05; P.face = k > 0.5 ? 'shut' : 'open'; },
  heart(P, g, t, { hand }) { hand(g, 0, 0.035, 1.085, 0.135, 'fold'); g[G.hp] = 0.10 + sin(t * 1.3) * 0.02; g[G.hr] = 0.07; g[G.lean] = 0.04; },
  wave(P, g, t, { hand }) { hand(g, 0, -0.27 + sin(t * 6) * 0.045, 1.40, 0.12, 'wave'); g[G.R + 3] += sin(t * 6 - 0.6) * 0.22; g[G.hr] = 0.08; g[G.roll] = -0.03; P.quick = 1.4; },
  offer(P, g, t, { hand }) { const k = K(t, [0, 0], [0.9, 1]); hand(g, 0, -0.10 - 0.10 * (1 - k), 0.80 + k * 0.23, 0.05 + k * 0.33, 'give', 0.42); hand(g, 1, -0.02 - 0.18 * (1 - k), 0.93, 0.02 - k * 0.14, 'hip'); g[G.lean] = k * 0.17; g[G.fz] = k * 0.03; g[G.hp] = k * 0.03; g[G.hr] = k * 0.08; g[G.hy] *= 1 - k; },
  shade(P, g, t) { g[G.hp] = 0.30 + sin(t * 0.7) * 0.015; g[G.hy] = g[G.hr] = 0; g[G.lean] = 0.03; P.face = 'half'; },
  sit(P, g, t, { hand }) { g[G.sit] = 1; hand(g, 0, -0.11, 0.945, 0.29, 'lap'); hand(g, 1, -0.10, 0.94, 0.27, 'lap'); g[G.lean] = 0.02; g[G.hp] = 0.02 + sin(t * 0.7) * 0.02; },
  ground(P, g, t, { hand }) { g[G.sit] = 1; g[G.up] = -P.seat / P.size + 0.02; P.L.lap = FLOOR; P.L.bow = 2.4; P.knee = CROSS; hand(g, 0, -0.15, 0.86, 0.22, 'lap'); hand(g, 1, -0.15, 0.86, 0.22, 'lap'); g[G.lean] = 0.10; g[G.hp] = -0.02 + sin(t * 0.7) * 0.02; },
  chin(P, g, t, { hand }) { g[G.sit] = 1; hand(g, 0, 0.035, 1.228, 0.165, 'chin'); hand(g, 1, 0.05, 0.99, 0.21, 'fold'); g[G.lean] = 0.20; g[G.hr] = -0.13; g[G.hp] = -0.02 + sin(t * 0.6) * 0.02; g[G.hy] = 0.10 + sin(t * 0.4) * 0.10; g[G.roll] = -0.05; },
  kneel(P, g, t, { hand }) { const k = K(t, [0, 0], [0.5, 0.35], [1.5, 1]); if (t > 0.15) P.knee = ONE; low(P, g, -0.445 * k); g[G.lean] = 0.24 * k + K(t, [0, 0], [0.6, 0.16], [1.5, 0]); g[G.hp] = 0.34 * k; g[G.hy] = 0; hand(g, 1, -0.12, 0.93, 0.22, 'lap'); hand(g, 0, -0.18, 0.80, 0.10, 'hang'); P.quick = 0.7; P.face = k > 0.6 ? 'shut' : 'half'; },
  knees(P, g, t, { hand }) { kneel(P, g, K(t, [0, 0], [1.2, 1])); hand(g, 0, -0.13, 0.80, 0.15, 'lap'); hand(g, 1, -0.13, 0.80, 0.15, 'lap'); g[G.lean] = 0.12 + sin(t * 1.1) * 0.012; g[G.hp] = 0.36; g[G.hy] = g[G.hr] = 0; P.quick = 0.7; P.face = 'half'; },
  hands(P, g, t, { hand }) { kneel(P, g, 1); const u = K(t, [0, 0], [1.3, 1]), a = sin(t * 0.9) * 0.012; hand(g, 0, -0.115 + a, 0.86 + u * 0.13, 0.19 + u * 0.09, u > 0.4 ? 'give' : 'lap', 0.35 + sin(t * 0.8) * 0.15); hand(g, 1, -0.115 + a, 0.86 + u * 0.13, 0.19 + u * 0.09, u > 0.4 ? 'give' : 'lap', 0.35 + sin(t * 0.8 + 0.7) * 0.15); g[G.lean] = 0.10; g[G.hp] = 0.40; g[G.hy] = sin(t * 0.55) * 0.13; g[G.hr] = 0.04; P.quick = 0.7; P.face = t % 5 > 4.4 ? 'shut' : 'open'; },
  rise(P, g, t, { hand }) { const k = K(t, [0, 1], [0.7, 0.86], [2.0, 0]); if (t < 0.7) P.knee = DOWN; else if (t < 1.35) P.knee = ONE; low(P, g, -0.455 * k); g[G.lean] = 0.10 + K(t, [0, 0], [0.8, 0.28], [2.0, -0.10]); g[G.hp] = K(t, [0, 0.36], [1.2, 0.25], [2.2, 0]); g[G.hy] = 0; hand(g, 1, -0.12, 0.92 - 0.14 * (1 - k), 0.20 * k, k > 0.3 ? 'lap' : 'hang'); hand(g, 0, -0.17, 0.80, 0.08 * k, 'hang'); P.quick = 0.8; P.face = t < 1.4 ? 'half' : 'open'; },
};
const blindfold = { blindfold(P, g, t, { hand }) { // two fingers under the cloth, up it goes, and he looks at you
  const a = K(t, [0, 0], [0.7, 1], [2.1, 1], [2.9, 0]), u = K(t, [0.8, 0], [1.4, 1]); hand(g, 0, -0.20 + a * 0.085, 0.80 + a * (0.600 + u * 0.030), 0.04 + a * 0.12, a > 0.3 ? 'temple' : 'hang', 0.75); g[G.hp] = 0.14 * a - 0.10 * u * a; g[G.hy] = g[G.hr] = 0; if (t > 1.05) P.band = 'brow'; else P.band = 'joy'; P.face = 'open'; } };
// Small things on the way, seldom (men_walk.js says when): a hand behind his back and up to the stars; still at the water; Vesper wipes something clean, and picks something up
const back = (g, hand, s, k) => hand(g, s, -0.20 + k * 0.19, 0.80 + k * 0.13, 0.02 - k * 0.15, k > 0.5 ? 'hip' : 'hang');
const stars = { stars(P, g, t, { hand }) { const k = K(t, [0, 0], [1.4, 1], [5.6, 1], [6.8, 0]), l = K(t, [2.6, 0], [4.2, 1]); back(g, hand, 1, k); hand(g, 0, -0.20, 0.80, 0.03, 'hang'); g[G.hp] = -0.66 * k; g[G.hy] = k * (0.16 - 0.34 * l); g[G.hr] = k * 0.05; g[G.lean] = -0.10 * k; P.quick = 0.7; P.face = t > 5.0 ? 'happy' : 'open'; } };
const water = { water(P, g, t, { hand }) { const k = K(t, [0, 0], [1.2, 1], [6.4, 1], [7.6, 0]); back(g, hand, 0, k); back(g, hand, 1, k); g[G.hp] = 0.34 * k + sin(t * 0.7) * 0.012; g[G.hy] = k * sin(t * 0.45) * 0.10; g[G.hr] = 0; g[G.lean] = 0.07 * k; P.quick = 0.7; P.face = t > 3.2 && t < 4.4 ? 'shut' : 'half'; } };
const house = {
  dust(P, g, t, { hand }) { const k = K(t, [0, 0], [0.7, 1], [3.9, 1], [4.7, 0]), a = sin((t - 0.7) * 3.0) * k; hand(g, 0, -0.20 + k * 0.10 + a * 0.12, 0.80 + k * 0.32, 0.03 + k * 0.32, k > 0.4 ? 'palm' : 'hang'); back(g, hand, 1, k); g[G.lean] = 0.12 * k; g[G.hp] = 0.24 * k; g[G.hy] = -a * 0.10; g[G.hr] = 0.04 * k; P.face = 'half'; },
  gather(P, g, t, { hand }) { const d = K(t, [0, 0], [1.1, 1], [1.6, 1], [2.7, 0]), u = K(t, [2.1, 0], [2.9, 1], [4.3, 1], [5.1, 0]); low(P, g, -0.17 * d); g[G.lean] = 0.98 * d + 0.03 * u; g[G.fz] = -0.10 * d; g[G.hp] = 0.10 * d + 0.26 * u; g[G.hy] = 0; hand(g, 0, -0.20 + u * 0.12, 0.80 + u * 0.24 - d * 0.22, 0.04 + d * 0.30 + u * 0.22, u > 0.5 ? 'give' : 'hang'); hand(g, 1, -0.16, 0.80 + d * 0.02 + u * 0.18, 0.05 + d * 0.14 + u * 0.18, d > 0.5 || u > 0.5 ? 'lap' : 'hang'); P.quick = 0.8; P.face = u > 0.6 ? 'happy' : 'half'; } };
Object.assign(LONG, { stars: 6.8, water: 7.6, dust: 4.7, gather: 5.1, nod: 1.6, heart: 3, offer: 3.4, blindfold: 3, rise: 2.5, kneel: 4 });
Object.assign(LOOKS, MEN); MOVES.orin = { ...all, ...blindfold, ...stars }; MOVES.kael = { ...all, ...water }; MOVES.vesperman = { ...all, ...house };
export const ROBE = [-0.98, -0.6, -0.78, 0.8, 0.7, 0.74, 0.62, 0.3]; // how their robes lie in somebody's arms, for SKIRTS in carry_pose.js
