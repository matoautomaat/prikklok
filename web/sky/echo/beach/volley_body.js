// Coral Beach, the match: how a body digs, sets, jumps, smashes, blocks, dives, is glad and is sorry. One description for everybody: the figures of the lands (folk_moves.js)
// and the heroes of the players (dance_body.js) both take it from here. No pictures and no clips from anywhere: numbers of our own.
//   shape(act, t, o)   t: seconds since it began -> o: hands L R [out, up, forward], up, lean, twist, roll, l r (a foot off the ground), wide, look (head), k (how much of it), face
import { G } from '../folk_moves.js';
const { sin, cos, max, min, abs, PI } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
export const shapeOf = () => ({ L: [0, 0, 0], R: [0, 0, 0], up: 0, lean: 0, twist: 0, roll: 0, l: 0, r: 0, wide: 0, look: 0, k: 1, face: 'open', grip: 'palm', down: 0 });
const put = (a, x, y, z) => { a[0] = x; a[1] = y; a[2] = z; }, go = (a, l, t) => { // through places: [when, x, y, z]
  let i = 1; while (i < l.length - 1 && t > l[i][0]) i++; const p = l[i - 1], q = l[i], k = soft((t - p[0]) / (q[0] - p[0])); for (let j = 0; j < 3; j++) a[j] = mix(p[j + 1], q[j + 1], k); };
export function shape(act, t, o = shapeOf()) {
  o.up = o.lean = o.twist = o.roll = o.l = o.r = o.look = o.down = 0; o.wide = .06; o.k = 1; o.face = 'open'; o.grip = 'palm';
  switch (act) {
    case 'dig': { const k = soft(t / .13), b = soft((t - .22) / .28); for (const h of [o.L, o.R]) put(h, .045, mix(.70, 1.12, k) - .16 * b, mix(.40, .50, k)); o.up = mix(-.24, -.03, k); o.lean = mix(.42, .12, k) + .1 * b; o.wide = .15; o.look = -.2 - .2 * k; o.grip = 'fold'; o.face = 'happy'; break; }
    case 'set': { const k = soft(t / .12), b = soft((t - .2) / .25); for (const h of [o.L, o.R]) put(h, .12 + .05 * k, mix(1.50, 1.84, k) - .3 * b, mix(.17, .24, k)); o.up = mix(-.14, .05, k) - .05 * b; o.lean = -.06; o.look = -.55; o.wide = .08; o.grip = 'up'; break; }
    case 'jump': { const k = soft(t / .2), c = soft((t - .5) / .16); put(o.R, .24 + .08 * k, mix(.95, 1.66, k) - .5 * c, mix(-.25, -.26, k)); put(o.L, .20, mix(.95, 1.72, k) - .5 * c, mix(-.2, .34, k)); o.lean = -.24 * k + .3 * c; o.twist = -.45 * k * (1 - c); o.l = .34 * k * (1 - c); o.r = .46 * k * (1 - c); o.look = -.45; o.grip = 'up'; o.face = 'wow'; break; }
    case 'smash': { go(o.R, [[0, .20, 1.88, -.02], [.07, .06, 1.72, .50], [.2, -.14, .98, .46], [.45, .16, .95, .2]], t); go(o.L, [[0, .20, 1.5, .3], [.12, .22, 1.02, .02], [.45, .24, .95, .1]], t); const k = soft(t / .12), c = soft((t - .25) / .2); o.lean = mix(-.16, .46, k) - .2 * c; o.twist = mix(-.3, .5, k) * (1 - c); o.l = .30 * (1 - c); o.r = .22 * (1 - c); o.look = .1; o.grip = 'up'; o.face = 'laugh'; break; }
    case 'tip': { const k = soft(t / .12); put(o.R, .10, 1.86 - .3 * soft((t - .2) / .25), .28 * k); put(o.L, .24, 1.1, .2); o.lean = .05; o.l = o.r = .2 * (1 - soft((t - .25) / .2)); o.look = -.4; o.grip = 'up'; break; }
    case 'block': { const k = soft(t / .15), c = soft((t - .48) / .16); for (const h of [o.L, o.R]) put(h, .15 + .02 * k, mix(1.25, 1.92, k) - .7 * c, mix(.2, .30, k)); o.lean = .06 * k; o.look = -.25; o.l = .10 * k * (1 - c); o.r = .10 * k * (1 - c); o.up = -.12 * c; o.grip = 'up'; o.face = 'wow'; break; }
    case 'serve': { go(o.R, [[0, .20, 1.86, -.06], [.09, .08, 1.70, .46], [.25, -.10, 1.02, .42], [.5, .2, .95, .2]], t); go(o.L, [[0, .18, 1.62, .34], [.15, .22, 1.05, .1], [.5, .22, .95, .15]], t); const k = soft(t / .14); o.lean = mix(-.18, .26, k); o.twist = mix(-.35, .35, k); o.wide = .12; o.look = -.15; o.grip = 'up'; break; }
    case 'dive': { const k = soft(t / .2) * (1 - soft((t - .78) / .36)); o.down = k; for (const h of [o.L, o.R]) put(h, mix(.2, .07, k), mix(.95, 1.72, k), mix(.3, .12, k)); o.look = -.55 * k; o.up = -.1 * (1 - k); o.grip = 'fold'; o.face = 'wow'; break; }
    case 'whiff': { const k = soft(t / .12), b = soft((t - .18) / .2); for (const h of [o.L, o.R]) put(h, .07, mix(.9, 1.35, k) - .35 * b, .42); o.lean = .2; o.look = .1; o.face = 'wow'; break; }
    case 'joy': case 'joy2': { const u = t * (act === 'joy' ? 7.4 : 6.6), h = abs(sin(u)) * (1 - soft((t - 1.1) / .3)), f = soft((t - 1.05) / .14) * (1 - soft((t - 1.55) / .3)); put(o.L, .34, 1.62 + .12 * h - .5 * f, .06); put(o.R, .34 - .2 * f, 1.62 + .12 * h + .1 * f, .06 + .34 * f); if (act === 'joy2') { o.L[1] -= .5 * (1 - f); o.L[2] = .24; } o.up = .16 * h - .04; o.l = o.r = .10 * h; o.roll = .08 * sin(u * .5); o.look = -.2; o.grip = f > .4 ? 'up' : 'fist'; o.face = 'laugh'; break; }
    case 'sad': { const k = soft(t / .35); for (const h of [o.L, o.R]) put(h, mix(.22, .10, k), mix(.95, 1.60, k), mix(.2, .02, k)); o.look = .42 * k; o.lean = .14 * k; o.roll = .06 * sin(t * 2); o.up = -.03 * k; o.grip = 'temple'; o.face = 'shy'; break; }
    case 'sad2': { const k = soft(t / .4); for (const h of [o.L, o.R]) put(h, .17, mix(.95, .72, k), mix(.2, .34, k)); o.lean = .5 * k; o.up = -.12 * k; o.look = .25 * k + .06 * sin(t * 3); o.wide = .1; o.face = 'shy'; break; }
    case 'clap': { const s = abs(sin(t * 9)); for (const h of [o.L, o.R]) put(h, .03 + .13 * s, 1.24, .34); o.up = .015 * s; o.face = 'laugh'; break; }
    case 'hold': { put(o.R, .14, 1.04, .34); put(o.L, .10, 1.04, .34); o.lean = .06; o.look = 0; break; }
    default: { const b = .015 * sin(t * 5); for (const h of [o.L, o.R]) put(h, .20, .98 + b, .32); o.lean = .30; o.up = -.12 + b; o.wide = .12; o.look = -.22; }
  }
  return o;
}
// ---- the figures of the lands
const S = shapeOf(), ACTS = ['ready', 'dig', 'set', 'jump', 'smash', 'tip', 'block', 'serve', 'dive', 'whiff', 'joy', 'joy2', 'sad', 'sad2', 'clap', 'hold'];
export const moveOf = a => 'v' + a, moves = Object.fromEntries(ACTS.map(a => ['v' + a, (P, g, t, { hand }) => {
  shape(a, t, S); g[G.side] = g[G.hr] = g[G.hy] = 0; hand(g, 0, -S.R[0], S.R[1], S.R[2], S.grip); hand(g, 1, -S.L[0], S.L[1], S.L[2], S.grip); g[G.up] = S.up; g[G.lean] = S.lean; g[G.twist] = S.twist; g[G.roll] = S.roll; g[G.hp] = S.look; g[G.kL] = S.l * 1.5; g[G.kR] = S.r * 1.5; P.quick = a === 'ready' ? 2 : 4; P.face = S.face;
}]));
export const tipOf = (a, t) => (a === 'dive' ? shape(a, t, S).down : 0);
// ---- a hero: into the pose of dance_body.js
export function heroOf(P, act, t) {
  shape(act, t, S); const d = S.down, put = (o, ...v) => { for (let i = 0; i < v.length; i++) o[i] = v[i]; }; Object.assign(P, { x: 0, y: S.up * .9, z: 0, tip: S.lean * .45, turn: -S.twist * .4, lean: S.roll, spin: 0, elbow: S.R[1] > 1.4 ? .15 : -.8, knee: 0 }); put(P.chest, S.lean * .55, -S.twist * .6, 0); put(P.head, S.look * .8 - S.lean * .3, 0, 0);
  put(P.L, S.L[0], S.L[1], S.L[2]); put(P.R, -S.R[0], S.R[1], S.R[2]); const w = .1 + S.wide, air = (k, s, o) => put(o, s * w, .085 + k * .75 + max(0, S.up) * .9, -.42 * k + (s > 0 ? .06 : -.04), -k * 1.6, s * .12); air(S.l, 1, P.l); air(S.r, -1, P.r);
  if (d > 0) { P.y = mix(P.y, -.67, d); P.z = .78 * d; P.tip = mix(P.tip, 1.44, d); put(P.chest, -.22 * d, 0, 0); put(P.head, -.75 * d, 0, 0); for (const [h, s] of [[P.L, 1], [P.R, -1]]) put(h, s * mix(.2, .07, d), mix(.98, .93, d), mix(.3, 1.02, d)); put(P.l, .13, mix(.085, .16, d), -.05 * d, 1.2 * d, 0); put(P.r, -.12, mix(.085, .30, d), -.02 * d, 1.3 * d, 0); }
  return P;
}
