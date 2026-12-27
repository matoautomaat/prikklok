// WOLKENTUIN: the three men at the end of the demon castle: Orin (Starless Hour), Kael (Altar of Still Water) and Vesper, the man Pale Vesper was. Shapes: art/sky/men_parts.
//   import { people } from './looks.js'; import './men.js';   const F = await people({ createFolk, w, look, kinds: ['orin', 'kael', 'vesperman'] }), P = F.make('orin');
//   standing, walking and running come from P.set(x, y, z, yaw) as for everybody. P.band = 'joy': Orin's blindfold is on, 'brow': pushed up, null: off.
//   P.play(...): stand  sit (P.seat = how high)  ground (cross-legged)  nod  bow  heart  wave  offer ("come with me?")  shade (stands in the dark; play('idle') lets him step out)
//                blindfold (Orin pushes it up)  chin (Kael, chin on his hand)  kneel (on one knee)  knees  hands (on his knees, looks at his own hands)  rise (from his knees)  carried  carry
//   carried: lay(P, x, y, z, yaw) puts P in the arms of somebody who stands at x, y, z and looks to yaw; every picture again. A folk figure that carries plays 'carry'.
import { LOOKS, MOVES, LONG, G } from '../folk_moves.js';
const { sin, cos, min, max, PI } = Math, W = '#FFFFFF', soft = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
const K = (t, ...p) => { if (t <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (t < p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * soft((t - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1]; };
const SIT = [-1.22, 0.10, -0.95, 0.94, 0.62, 0.92], AIR = [-1.30, -1.05, -1.20, 0.94, 0.80, 0.92], FLOOR = [-1.30, 0.55, -1.0, 0.72, 0.62, 0.72]; // how the robe lies: on a seat, in somebody's arms, on the ground
const DOWN = [[0.10, 0.02, -0.40, 1.25], [0.10, 0.02, -0.40, 1.25]], ONE = [[0.11, 0, 0.30, 0], [0.10, 0.02, -0.38, 1.25]], CROSS = [[-0.05, -0.02, 0.27, 0.5], [-0.09, -0.02, 0.36, 0.5]];
const man = (tall, more) => ({ face: 'person', tall, elbow: 0.30, heavy: 0.85, lap: SIT, sets: [[W, W, '#6cbcff', '#e6bd63', W, W, W, W]], ...more }); // colour 2: the light in Orin's eyes, 3: the gold of Kael's mask
export const MEN = { orin: man(1.84), kael: man(1.85, { elbow: 0.42 }), vesperman: man(1.82, { heavy: 0.72 }) };
export const HOLD = { ahead: 0.37, side: 0.04, hip: 0.93, nape: 1.47 }; // for a carrier of 1.8 m: how far before him, to his left, how high the hips lie, and where his neck is
export function lay(P, x, y, z, yaw, { k = 1, nape } = {}) { // k: how tall the one who carries is, 1 = 1.8 m. nape: { x, y, z } if you know better where his neck is
  const s = sin(yaw), c = cos(yaw), a = HOLD.ahead, b = HOLD.side; P.seat = (HOLD.hip * k - 0.088 * P.size); P.set(x + s * a + c * b, y, z + c * a - s * b, yaw - PI / 2); P.nape = nape || { x: x - s * 0.07 - c * 0.05, y: y + HOLD.nape * k, z: z - c * 0.07 + s * 0.05 }; return P;
}
const low = (P, g, up) => { g[G.up] = up; g[G.side] = g[G.roll] = 0; };
const kneel = (P, g, k) => { if (k > 0.02) P.knee = DOWN; low(P, g, -0.455 * k); };
const all = { ...MOVES.any,
  base(P, g, l, o) { MOVES.any.base(P, g, l, o); P.L.lap = SIT; P.L.bow = 0.02; g[G.swing] = 0.8; g[G.hp] = sin(l * 0.8) * 0.015; },
  nod(P, g, t) { const k = K(t, [0, 0], [0.45, 1], [0.9, 1], [1.5, 0]); g[G.hp] = k * 0.42; g[G.lean] = k * 0.09; g[G.hy] = g[G.hr] = 0; P.face = k > 0.5 ? 'shut' : 'open'; },
  bow(P, g, t, { hand }) { const k = K(t, [0, 0], [0.8, 1], [1.5, 1], [2.25, 0]); hand(g, 0, 0.02, 1.075, 0.135, 'fold'); hand(g, 1, -0.20, 0.80, -0.03 + k * 0.02, 'hang'); g[G.lean] = k * 0.72; g[G.hp] = k * 0.26; g[G.hy] = 0; g[G.fz] = -k * 0.05; P.face = k > 0.5 ? 'shut' : 'open'; },
  heart(P, g, t, { hand }) { hand(g, 0, 0.035, 1.085, 0.135, 'fold'); g[G.hp] = 0.10 + sin(t * 1.3) * 0.02; g[G.hr] = 0.07; g[G.lean] = 0.04; },
  wave(P, g, t, { hand }) { hand(g, 0, -0.27 + sin(t * 6) * 0.045, 1.40, 0.12, 'wave'); g[G.R + 3] += sin(t * 6 - 0.6) * 0.22; g[G.hr] = 0.08; g[G.roll] = -0.03; P.quick = 1.4; },
  offer(P, g, t, { hand }) { const k = K(t, [0, 0], [0.9, 1]); hand(g, 0, -0.10 - 0.10 * (1 - k), 0.80 + k * 0.23, 0.05 + k * 0.33, 'give'); hand(g, 1, -0.02 - 0.18 * (1 - k), 0.93, 0.02 - k * 0.14, 'hip'); g[G.lean] = k * 0.17; g[G.fz] = k * 0.03; g[G.hp] = k * 0.03; g[G.hr] = k * 0.08; g[G.hy] *= 1 - k; },
  shade(P, g, t) { g[G.hp] = 0.30 + sin(t * 0.7) * 0.015; g[G.hy] = g[G.hr] = 0; g[G.lean] = 0.03; P.face = 'half'; },
  sit(P, g, t, { hand }) { g[G.sit] = 1; hand(g, 0, -0.11, 0.945, 0.29, 'lap'); hand(g, 1, -0.10, 0.94, 0.27, 'lap'); g[G.lean] = 0.02; g[G.hp] = 0.02 + sin(t * 0.7) * 0.02; },
  ground(P, g, t, { hand }) { g[G.sit] = 1; g[G.up] = -P.seat / P.size + 0.02; P.L.lap = FLOOR; P.L.bow = 2.4; P.knee = CROSS; hand(g, 0, -0.15, 0.86, 0.22, 'lap'); hand(g, 1, -0.15, 0.86, 0.22, 'lap'); g[G.lean] = 0.10; g[G.hp] = -0.02 + sin(t * 0.7) * 0.02; },
  chin(P, g, t, { hand }) { g[G.sit] = 1; hand(g, 0, 0.035, 1.228, 0.165, 'chin'); hand(g, 1, 0.05, 0.99, 0.21, 'fold'); g[G.lean] = 0.20; g[G.hr] = -0.13; g[G.hp] = -0.02 + sin(t * 0.6) * 0.02; g[G.hy] = 0.10 + sin(t * 0.4) * 0.10; g[G.roll] = -0.05; },
  kneel(P, g, t, { hand }) { const k = K(t, [0, 0], [0.5, 0.35], [1.5, 1]); if (t > 0.15) P.knee = ONE; low(P, g, -0.445 * k); g[G.lean] = 0.24 * k + K(t, [0, 0], [0.6, 0.16], [1.5, 0]); g[G.hp] = 0.34 * k; g[G.hy] = 0; hand(g, 1, -0.12, 0.93, 0.22, 'lap'); hand(g, 0, -0.18, 0.80, 0.10, 'hang'); P.quick = 0.7; P.face = k > 0.6 ? 'shut' : 'half'; },
  knees(P, g, t, { hand }) { kneel(P, g, K(t, [0, 0], [1.2, 1])); hand(g, 0, -0.13, 0.80, 0.15, 'lap'); hand(g, 1, -0.13, 0.80, 0.15, 'lap'); g[G.lean] = 0.12 + sin(t * 1.1) * 0.012; g[G.hp] = 0.36; g[G.hy] = g[G.hr] = 0; P.quick = 0.7; P.face = 'half'; },
  hands(P, g, t, { hand }) { kneel(P, g, 1); const u = K(t, [0, 0], [1.3, 1]), a = sin(t * 0.9) * 0.012; hand(g, 0, -0.115 + a, 0.86 + u * 0.13, 0.19 + u * 0.09, u > 0.4 ? 'give' : 'lap', 0.35 + sin(t * 0.8) * 0.15); hand(g, 1, -0.115 + a, 0.86 + u * 0.13, 0.19 + u * 0.09, u > 0.4 ? 'give' : 'lap', 0.35 + sin(t * 0.8 + 0.7) * 0.15); g[G.lean] = 0.10; g[G.hp] = 0.40; g[G.hy] = sin(t * 0.55) * 0.13; g[G.hr] = 0.04; P.quick = 0.7; P.face = t % 5 > 4.4 ? 'shut' : 'open'; },
  rise(P, g, t, { hand }) { const k = K(t, [0, 1], [0.7, 0.86], [2.0, 0]); if (t < 0.7) P.knee = DOWN; else if (t < 1.35) P.knee = ONE; low(P, g, -0.455 * k); g[G.lean] = 0.10 + K(t, [0, 0], [0.8, 0.28], [2.0, -0.10]); g[G.hp] = K(t, [0, 0.36], [1.2, 0.25], [2.2, 0]); g[G.hy] = 0; hand(g, 1, -0.12, 0.92 - 0.14 * (1 - k), 0.20 * k, k > 0.3 ? 'lap' : 'hang'); hand(g, 0, -0.17, 0.80, 0.08 * k, 'hang'); P.quick = 0.8; P.face = t < 1.4 ? 'half' : 'open'; },
  carry(P, g, t, { hand }) { hand(g, 0, -0.13, 0.905, 0.32, 'tray'); hand(g, 1, -0.16, 1.045, 0.30, 'tray'); g[G.lean] = -0.09; g[G.hp] = 0.14; g[G.hy] = 0.22; g[G.swing] = 0; },
  carried(P, g, t, { hand }) { // on his back in two arms: the right arm round the neck of who carries him
    const b = sin(t * 1.1) * 0.012; g[G.sit] = 1; g[G.side] = g[G.roll] = 0; g[G.lean] = -0.66 + b; g[G.hp] = 0.34; g[G.hy] = -0.34; g[G.hr] = -0.06; g[G.free] = 1; g[G.swing] = 0; P.L.lap = AIR; hand(g, 1, 0.02, 0.93, 0.16, 'fold'); const q = P.hug ||= [-0.25, 1.35, 0.05];
    if (P.nape) { const h = P.at('handR'), dx = P.nape.x - h.x, dy = P.nape.y - h.y, dz = P.nape.z - h.z, u = 0.06; q[0] = min(0.1, max(-0.55, q[0] + (dx * P.co - dz * P.si) * u)); q[1] = min(1.7, max(0.8, q[1] + dy * u)); q[2] = min(0.5, max(-0.3, q[2] + (dx * P.si + dz * P.co) * u)); } // his hand finds the neck by itself, however tall the other one is
    hand(g, 0, q[0], q[1], q[2], 'fold', 0.5); g[G.R + 3] = -0.45; g[G.R + 4] = -0.1; g[G.R + 5] = 0.9; g[G.R + 6] = 0.85; g[G.R + 7] = -0.2; g[G.R + 8] = 0.4; P.face = t % 6 > 5 ? 'shut' : 'open'; },
};
const blindfold = { blindfold(P, g, t, { hand }) { // two fingers under the cloth, up it goes, and he looks at you
  const a = K(t, [0, 0], [0.7, 1], [2.1, 1], [2.9, 0]), u = K(t, [0.8, 0], [1.4, 1]); hand(g, 0, -0.20 + a * 0.045, 0.80 + a * (0.600 + u * 0.030), 0.04 + a * 0.12, a > 0.3 ? 'temple' : 'hang', 0.4); g[G.hp] = 0.14 * a - 0.10 * u * a; g[G.hy] = g[G.hr] = 0; if (t > 1.05) P.band = 'brow'; else P.band = 'joy'; P.face = 'open'; } };
Object.assign(LONG, { nod: 1.6, heart: 3, offer: 3.4, blindfold: 3, rise: 2.5, kneel: 4 });
Object.assign(LOOKS, MEN); MOVES.orin = { ...all, ...blindfold }; MOVES.kael = { ...all }; MOVES.vesperman = { ...all };
