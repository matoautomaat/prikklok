// WOLKENTUIN, the palace of ice: how it stands in the sea. Its own foot of ice in the water, waves that froze as they broke against it, icicles at the water
// line, and the bridge of big feathers from the stair to the shore. It grows and melts with the rest: zone `foot` of castle.js. Local metres; the water: places/skerry_bay.js.
import { TAU, SIDES, PALE, RAW } from './castle_kit.js';
import { mix, smooth, dice } from './shapes.js';
import { LEVEL } from '../../places/skerry_bay.js';
const { sin, cos, PI, min, max, abs, floor } = Math, D = PI / 180;
export const FOOT = { z: -2, r: 17.6 }, BRIDGE = { z0: 15.3, z1: 20.5, hx: 2.8, y: .2, t0: 54, sec: 2.6 }; // the bridge: wide enough for two, or for who rides. t0: when it comes in the song (before that she lays her own feathers, film.js)
const row = (L, w) => { const n = L.length - 1, k = min(n - 1, floor(w * n + 1e-6)), f = w * n - k; return [mix(L[k][0], L[k + 1][0], f), mix(L[k][1], L[k + 1][1], f)]; };

const at = rank => ({ t0: BRIDGE.t0 + BRIDGE.sec * .55 * rank, sec: BRIDGE.sec * .45 });

export const seaWorks = m => [
  () => { const L = [[15.4, -3.2], [18.5, -1.9], [19, -1.1], [18.4, -.45], [17.75, .05], [14, .09], [0, .1]]; m.ink(RAW).fx(0, 1).piece('seam', 0, [0, -1.6, FOOT.z]); // the foot: thick, undercut by the water
    m.grid(32, 6, (u, w) => { const a = u * TAU, [r, y] = row(L, w), k = r * (1 + (r < 18 && y > -1 ? .006 : .02) * sin(a * 7) + .012 * sin(a * 17 + 1)); return [sin(a) * k, y, FOOT.z + cos(a) * k]; }); },
  () => { // seven waves that broke against it and stayed: each climbs, bends over outwards and ends in claws of ice
    const W = [[52, 24, 1.5], [112, 30, 2.1], [150, 26, 1.7], [188, 30, 2.4], [228, 28, 1.8], [266, 28, 2.2], [306, 24, 1.5]], S = [[-1.4, -.1], [-.7, .35], [-.15, .8], [.35, 1], [.95, 1.02], [1.35, .82], [1.2, .7], [.75, .72], [.5, .45], [.6, 0], [.9, -.9]];
    W.forEach(([deg, wide, h], i) => { m.ink(RAW).fx(0, .75).piece('seam', .15 + i * .11, p => [p[0] * .93, LEVEL - .6, p[2] * .93]); const n = 10;
      m.grid(n, S.length - 1, (u, w) => { const a = (deg + (u - .5) * wide) * D, e = sin(u * PI) ** .7, [r, y] = row(S, w), tip = w > .45 && w < .65 ? .28 * sin(u * n * PI) * e : 0, R = 17.9 + r * (.35 + .65 * e) + tip; return [sin(a) * R, y > 0 ? y * h * e * (1 + .06 * sin(u * 23)) : y * (y < -.5 ? 1.6 : 1), FOOT.z + cos(a) * R]; }); }); },
  () => { const R = dice(77); m.ink(PALE).fx(0, .3); for (let i = 0; i < 34; i++) { const a = (24 + i / 33 * 312 + R() * 5) * D, r = 18.35, l = .4 + R() * .5, x = sin(a) * r, z = FOOT.z + cos(a) * r; m.piece('seam', .4 + .6 * R(), [x, -.3, z]); m.lathe(x, z, 4, [[0, -.45 - l], [.11, -.5]], { flat: true }); } },
  () => { // the bridge: nine feathers side by side, their quills at the stair, their tips on the snow of the shore
    for (let i = 0; i < 9; i++) { const c = i - 4, y0 = .1 + (abs(c) % 2 ? .015 : .05); m.ink(PALE).fx(0, .25, 'feather').piece('stair', 0, [c * .6, LEVEL - .2, BRIDGE.z0 + 2.6], at(abs(c) / 4));
      m.grid(4, 7, (u, t) => { const s = (u - .5) * 2, long = BRIDGE.z1 - BRIDGE.z0 + .35 - abs(c) * .07, w = .62 * (t < .14 ? .55 + t * 3.2 : t > .74 ? max(.02, 1 - ((t - .74) / .26) ** 1.7) : 1); return [c * mix(.6, .66, t) + s * w * .62, y0 + .1 * sin(t * PI) + .06 * (1 - abs(s)) + (t > .9 ? (t - .9) * .3 : 0) - abs(s) * .035, BRIDGE.z0 - .15 + long * t - abs(s) * .3 * smooth(0, .5, t)]; }, { flip: true }); }
    m.ink(RAW).fx(0, .9).piece('stair', 0, [0, LEVEL - .6, 17.6], at(0)); for (const s of SIDES) m.grid(8, 3, (u, w) => { const z = mix(BRIDGE.z0 - .4, BRIDGE.z1 - .55, u), up = .08 + .1 * sin(u * PI), [x, k] = row([[2.75, 1], [2.9, .8], [2.5, .3], [1.2, .1]], w); return [s * x, mix(LEVEL - .3 + 1.05 * sin(u * PI) ** .6, up, k), z]; }, { flip: s > 0 }); // two ribs carry it
    for (const s of SIDES) for (let i = 0; i < 5; i++) { const z = 16 + i * .92, k = 1 - abs(i - 2) * .12; m.ink(PALE).fx(.05, .2, 'feather').piece('stair', 0, [s * 2.7, -.2, z], at(.5 + i * .12)); // and along both sides more of them, that stand up and bend outwards
      m.grid(2, 5, (u, t) => { const q = (u - .5) * 2, w = .5 * (t < .15 ? .4 + t * 4 : t > .6 ? max(.03, 1 - ((t - .6) / .4) ** 1.8) : 1); return [s * (2.72 + .25 * t + .85 * t * t * t - abs(q) * .05), .05 + 1.25 * k * t - .1 * abs(q) * t, z + q * w + .28 * t]; }, { both: true }); } },
];
