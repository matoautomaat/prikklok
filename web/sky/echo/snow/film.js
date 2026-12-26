// WOLKENTUIN, the snow quest: the film of 96 seconds in the game itself. Eira sings, and her hands pull a palace of ice out of the earth.
// One clock: song.T. Camera, places, hands, light and air are functions of T alone; pose(T) puts everything in the state of T, from whatever state it comes.
//   const F = createFilm(K, { castle, far, land, eira, pal, cover, song })     F.play({ again }) -> 'end' | 'skip'     F.update(dt)  after the figures, camera last
//   F.pose(T)   F.release()  gives everybody back to himself   F.on  F.T  F.skip()  F.dispose()
import { END, GROW, LIFT, LIT, LINES } from './cues.js';
import { teach, keys, turnOf } from './moves.js';
import { createAir, frontOf } from './fx.js';
const { sin, cos, min, max, abs, atan2, hypot, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = k => (k = clamp(k)) * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const discY = T => LIFT.y0 + (LIFT.y1 - LIFT.y0) * ease((T - LIFT.t0) / (LIFT.t1 - LIFT.t0));
// along marks [T, x, y, z, yaw]; a mark with a sixth number is a cut: nobody walks to it
function along(marks, T) { let i = 0; while (i < marks.length - 1 && T >= marks[i + 1][0]) i++; const a = marks[i], b = marks[i + 1]; if (!b || b[5]) return a.slice(1, 5); const k = ease((T - a[0]) / (b[0] - a[0])), turn = Math.atan2(sin(b[4] - a[4]), cos(b[4] - a[4])); return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k), a[4] + turn * k]; }
const HER = [[0, 0, 0, 21, .55], [11.6, 0, 0, 21, .55], [13.6, -.3, 0, 21, -1.2], [15, -.9, 0, 20.9, -1.5], [20, -5.6, 0, 19.2, -1.75], [22, -6.0, 0, 18.9, -.75], [22.8, -.6, 0, 18, .75, 1], [23.3, -.6, 0, 18, .85], [24.4, -.6, 0, 18, 1.35], [25.9, -.6, 0, 18, 1.45], [27.2, -.6, 0, 18, 2.7], [35, 0, 0, 17.4, PI], [36, 0, 0, 18.4, -1.15, 1], [36.6, 0, 0, 18.4, -1.15], [37.4, 0, 0, 18.4, 1.0], [38.4, 0, 0, 18.4, 1.0], [39.4, 0, 0, 18.4, .5], [46, 0, 0, 18.4, .3], [47.4, 0, 0, 18.4, .15], [48, 0, 0, 17.6, .3, 1], [51, 0, 0, 17, PI, 1], [54, 0, 4.2, 5.0, -.35, 1], [54.9, 0, 4.2, 4.5, -.5], [55.7, 0, 4.2, 3.9, -2.4], [59.1, -.35, 4.2, -1.5, 2.3], [59.9, -.35, 4.2, -1.5, 1.55], [62, -.35, 4.2, -1.5, 1.0], [66, -.35, 4.2, -1.5, .7], [72, -.35, 4.2, -1.5, .8], [73.4, -.35, 4.2, -1.5, .45], [75.4, -.35, 4.2, -1.5, .75], [78.2, -.35, 4.2, -1.5, -.1], [80.3, -.35, 4.2, -1.5, .3], [83, -.35, 4.2, -1.5, .25], [88, -.35, 4.2, -1.3, .1], [96, -.35, 4.2, -1.3, .05]];
const HIM = [[0, 1.3, 0, 14.75, .1], [12, 1.3, 0, 14.75, .1], [21, 1.3, 4.2, 8.1, -.2], [24, 1.3, 4.2, 7.4, 0], [36, 1.8, 0, 17.5, -.3, 1], [47.6, 1.8, 0, 17.5, .1], [48, 2.1, 0, 16.4, PI, 1], [51, 1.75, 0, 17.3, PI, 1], [54, 1.5, 4.2, 5.9, -2.6, 1], [58.6, .55, 4.2, -.6, -1.2], [61, .55, 4.2, -.6, 1.4], [62, .68, 4.2, -2.0, .6, 1], [70, .68, 4.2, -2.0, -.6], [71, .68, 4.2, -2.0, -1.35], [77, .68, 4.2, -2.0, -1.2], [78, .68, 4.2, -2.0, .2], [90, .68, 4.2, -2.0, .4], [91, 7.6, 17.6, -6, PI / 2, 1], [92.6, 16, 13.2, -6, PI / 2], [93, 17.1, 13.1, -5.6, 0], [94.9, 17.1, .3, 14, 0], [95.95, 4.4, 0, 23.4, -1.3], [96, 4.4, 0, 23.4, -1.3]];
const onDisc = (p, T) => { if (T >= LIFT.t0) p[1] += discY(T) - LIFT.y0; return p; };
export const herAt = T => { const p = onDisc(along(HER, T), T); return p; };
export const himAt = T => { const p = along(HIM, T); if (T >= 12 && T < 21) { const k = clamp((T - 12) / 8); p[1] = 4.2 * ease(k); p[2] = 14.75 - 6.65 * ease(k); } return T < 90.99 ? onDisc(p, T) : p; };
export const lights = T => clamp((T - LIT.t0) / (LIT.t1 - LIT.t0)) ** 2.1; // slowly at first: most of the lamps wait until all of the palace is in the picture
export const YOU = [1.8, 0, 24.5, PI], NIGHT = T => ease(T / 3) * (1 - ease((T - 93) / 3));
// ---- the shots: [from, to, still time inside, (k, T) => { e: eye, l: look, f: fov }]
const glide = (l, k) => { const n = l.length - 1, q = clamp(k) * n, i = min(n - 1, Math.floor(q)), t = q - i, p = j => l[clamp(j, 0, n)]; return [0, 1, 2].map(c => { const a = p(i - 1)[c], b = p(i)[c], d = p(i + 1)[c], e = p(i + 2)[c]; return b + .5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); }); }, poly = (l, k) => { const q = clamp(k) * (l.length - 1), i = min(l.length - 2, Math.floor(q)); return mix3(l[i], l[i + 1], q - i); }, head = (T, up = 1.45) => { const p = herAt(T); return [p[0], p[1] + up, p[2]]; }, SHAKE = [48, 49.5, 51], shake = T => SHAKE.reduce((a, t) => a + (T >= t && T < t + .35 ? .12 * (1 - (T - t) / .35) * sin((T - t) * 75) : 0), 0);
export const TOP = { y: 45 }; const S = LIFT.y1, tallness = () => TOP.y / 45; // how high the palace is: read from the palace itself
export const SHOTS = [
  // round the player's shoulder and quickly to her: at 8 s her face is large. Then down along her arm to the palm on the snow, and back to see the light run away
  [0, 12, 8, (k, T, tall) => { const a = clamp(T / 7.6), q = 1 - (1 - ease(a)) ** 1.35, d = ease((T - 8.3) / .9), o = ease((T - 9.9) / 1.6); return { e: mix3(mix3(poly([[5.2, 2.2, 27.9], [4.7, 1.75, 25.6], [3.0, 1.3, 23.7], [.92, .98, 22.4]], q), [1.3, 1.0, 22.95], d), [2.5, 1.35, 24.1], o), l: mix3(mix3(mix3([.6, 1.0, 21], [.06, .92, 21.1], q), [.1, .62, 21.2], d), [-.2, .8, 19.6], o), f: mix(mix(mix(44, 26, q), 34, d), tall ? 40 : 38, o) }; }],
  [12, 22.8, 15.2, (k, T, tall) => { const h = head(T, 1.05), up = ease((T - 19) / 3); return { e: mix3([-5.6, .95, 16.9], [-10.2, 2.2, 17.8], ease(k)), l: mix3(h, [-1.2, 2.3, 11.8], (tall ? .4 : 1) * (.2 * ease((T - 14.5) / 3) + .12 * up)), f: 34 }; }],
  // the wave, in three: her face and the arm that throws it; low beside her, the ice climbs behind the stair and bows; then all of it, and the lens goes in
  [22.8, 26, 25, (k, T) => ({ e: mix3([1.35, 1.25, 19.5], [1.0, 1.35, 19.15], ease(k * 1.3)), l: mix3([-.5, 1.42, 18], [-.5, 1.47, 18], k), f: mix(36, 31, k) })],
  [26, 30.6, 28.6, (k, T, tall) => ({ e: mix3([2.6, .75, 22.6], [1.7, .55, 20.6], ease(k)), l: mix3(tall ? [-1.9, 1.9, 14] : [-.1, 1.7, 14], tall ? [-2.7, 2.5, 13] : [1.6, 3.1, 8], ease(k)), f: 48 })],
  [30.6, 36, 33, (k, T, tall) => ({ e: mix3([16, 9.5, 37], [3.6, 3.4, 27.5], ease(k)), l: mix3(tall ? [-.5, 4, 11] : [0, 4, 0], [0, 3, 12], ease(k)), f: 44 })],
  [36, 43.2, 41, k => ({ e: mix3([.3, 1.1, 26], [.7, 1.45, 24], ease(k)), l: mix3([0, 5.3, 6], [.1, 4.3, 6], ease(k)), f: mix(42, 39, ease(k)) })],
  // near: she sings it to us, the last columns stand up behind her, and then the silence is on her face
  [43.2, 48, 45, k => { const a = mix(.42, .2, ease(k)), R = mix(1.75, 1.35, ease(k)); return { e: [R * sin(a), 1.4, 18.4 + R * cos(a)], l: [0, 1.5, 18.4], f: 32 }; }],
  // it breaks out: from the snow at her feet, she large before us, and behind her it shoots past the upper edge; the lens goes up with it. On the third stroke the whole of it
  [48, 51, 49.9, (k, T) => { const u = .5 * ease((T - 48) / .9) + .5 * ease((T - 49.5) / .9); return { e: mix3([-1.7, .5, 21.4], [-2.1, 1.25, 22.3], u), l: mix3([-.15, 1.75, 16], [.1, 4.1, 12], u), f: mix(50, 56, u), s: shake(T) }; }],
  [51, 54, 52, (k, T) => ({ e: mix3([-2.6, .8, 28.4], [-3.4, .8, 31.5], ease(k)), l: [0, 13, -4], f: 54, s: shake(T) })],
  // the hall: from its far end, high. She comes in through the gate and the floor opens like a flower under her feet
  [54, 57, 55.8, k => ({ e: mix3([3.4, 9.6, -5.4], [2.0, 8.0, -4.2], ease(k)), l: mix3([0, 4.6, 3.2], [-.1, 4.7, 2.2], ease(k)), f: 50 })],
  // round her while walls and windows come, and to her face: who I am, now I know
  [57, 62, 61.2, (k, T) => { const r = ease((T - 57) / 3.7), a = mix(-.35, 1.3, r), R = mix(6.3, 1.7, r); return { e: [-.35 * r + R * sin(a), mix(6.5, 5.65, r), -1.5 + R * cos(a)], l: head(T, mix(1.2, 1.46, r)), f: mix(46, 32, r) }; }],
  [62, 66, 64.8, (k, T) => ({ e: [4.5, mix(5.2, discY(T) + .5, ease(k * 2.5)), 3.3], l: head(T, 1.7 + .5 * ease(k * 2)), f: 50 })],
  // the roofs fold out; through the round opening she comes up into the night, and the lens comes to her
  [66, 72, 69.4, (k, T) => { const q = ease(k * 1.05); return { e: glide([[19, 25, 19], [13, 28.5, 14], [6.2, S + 3.4, 5.6], [2.7, S + 1.5, -.2]], q), l: mix3([0, 18, -1.5], head(T, 1.15), ease(k * 2.2)), f: mix(48, 36, q) }; }],
  // the feather: a slow quarter circle round the two, inside the rail
  [72, 75.4, 74.6, (k, T) => { const a = mix(1.05, .3, ease(k)), R = mix(3.1, 2.8, k); return { e: [.1 + R * sin(a), S + 1.3, -1.65 + R * cos(a)], l: head(T, 1.08), f: 38 }; }],
  // the dress: she turns one way, the lens goes the other way round her, light runs down the cloth
  [75.4, 80.3, 78.2, (k, T) => { const a = mix(-1.75, .7, 1 - (1 - ease(k)) ** 1.15), R = mix(2.75, 3.0, k), h = herAt(T); return { e: [h[0] + R * sin(a), S + mix(1.35, 1.0, ease(k)), h[2] + R * cos(a)], l: [h[0], S + mix(1.0, .92, k), h[2]], f: 39 }; }],
  // near: with all of you, this is home
  [80.3, 83.2, 81.6, (k, T) => { const h = herAt(T), a = mix(.5, .2, ease(k)), R = mix(1.55, 1.35, ease(k)); return { e: [h[0] + R * sin(a), S + 1.45, h[2] + R * cos(a)], l: [h[0], S + 1.5, h[2]], f: 31 }; }],
  // the last take, long: from her fingertip out and out until all of it stands there, lamp after lamp; it stays; and with the first light down to where you are
  [83.2, 96, 90.5, (k, T, tall) => { const q = ease((T - 83.4) / 6.4), c = ease((T - 88) / 5.5), d = ease((T - 92.9) / 3), far = [mix(-23, -20, c), mix(15, 13, c), (tall ? 92 : 80) - 3 * c]; return { e: mix3(glide([[1.5, S + .75, 1.55], [3.8, S + 3.2, 4.4], [3, S + 7, 18], [-5, S + 3, 42], far], q), [1.8, 2.75, 29.6], d), l: mix3(mix3([-.3, S + 2.5, -2.2], [1.5, TOP.y * .475, -2], ease(q * 1.25)), [1.8, 1.75, 20], d), f: mix(mix(46, 45, q), 50, d) }; }],
];
export const shotAt = T => SHOTS.find(s => T < s[1]) || SHOTS.at(-1);
export function eyeAt(T, still = false, tall = false) { const s = shotAt(clamp(T, 0, END)), t = still ? s[2] : clamp(T, s[0], s[1]); return s[3]((t - s[0]) / (s[1] - s[0]), t, tall); }

const CSS = `.snowfilm{position:absolute;inset:0;pointer-events:none;z-index:60;font-family:inherit;color:#f6fbff;user-select:none}.snowfilm p{position:absolute;left:6%;right:6%;bottom:max(3.2%,env(safe-area-inset-bottom));margin:0;text-align:center;text-shadow:0 1px 3px #0a1c38,0 0 12px #0a1c38cc;transition:none}.snowfilm b{display:block;font:600 clamp(17px,5.6vmin,30px)/1.2 "PingFang SC","Noto Sans SC","Microsoft YaHei",serif;letter-spacing:.12em}.snowfilm i{display:block;font:500 clamp(13px,4vmin,24px)/1.35 system-ui,-apple-system,'Segoe UI',sans-serif;opacity:.95}.snowfilm button{position:absolute;pointer-events:auto;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));min-width:44px;height:34px;padding:0 12px;border:1px solid #ffffff55;border-radius:17px;background:#0c203c88;color:#eef6ff;font:500 13px/1 inherit}.snowfilm s{position:absolute;inset:0;background:#050c18;opacity:0}`;
export function createFilm(K, { castle, far, land, eira, pal, cover, song }) {
  teach(); const { x: Hx, z: Hz } = K.places.H, w = K.w, cam = w.camera, P = eira.P, own = { tick: P.tick, fov: cam.fov, near: cam.near, move: P.move }, air = createAir(K), nop = () => {}, still = !!K.still;
  let on = false, held = false, last = null, done = null, box = null, heavy = 0, gone = 0, shown = '', lean = 0;
  const world = p => [p[0] + Hx, p[1], p[2] + Hz, p[3]];
  // a night one can read on a phone in the sun: a third more light than the night of the coast has, just before it is drawn (look.js makes its own values new; what is not ours is never made twice)
  const mine = { v: -1 }, MORE = [['rim', 1.4, 0], ['shade', 1.15, .015], ['up', 1.12, .01], ['down', 1.12, .008]]; // the front of the palace stands with its back to the moon: more light from everywhere, a little blue
  function bright() { const k = NIGHT(last ?? 0) * clamp(((w.look.U?.dark?.value ?? 1) - .25) / .5), R = w.renderer; if (R.toneMappingExposure !== mine.v) mine.base = R.toneMappingExposure; R.toneMappingExposure = mine.v = mine.base * (1 + .06 * k - .16 * (1 - NIGHT(last ?? 0)) * (last > 90 ? 1 : 0)); /* the snow of the morning is not to be a white hole */ for (const [n, f, add] of MORE) { const c = w.look.U?.[n]?.value; if (!c) continue; const m = mine[n] ||= { r: -1, c: c.clone() }; if (c.r !== m.r) m.c.copy(c); c.copy(m.c).multiplyScalar(1 + (f - 1) * k); c.r += add * k * .55; c.g += add * k * .85; c.b += add * k; m.r = c.r; } }
  function hold() { if (held) return; held = true; pal.quiet = true; TOP.y = castle.part('finial')?.box?.max.y ?? 45; own.fov = cam.fov; own.near = cam.near; own.move = P.move; own.render = w.renderer.render; w.renderer.render = function (...a) { bright(); return own.render.apply(this, a); }; /* w.render sets its own values first, so this sits below it */ own.torch = w.look.torch; if (own.torch) w.look.torch = nop; P.tick = nop; P.play('snowfilm'); P.look(null); }
  // her body has springs and feet that step. She lives on a fixed grid of 1/60 s, so the same moment is the same pose at every speed of the pictures and from wherever you come;
  // from the last point of the grid to T goes a small step that is forgotten again. After a jump, and at a cut, she begins 1.6 s earlier, standing in the first pose of the shot
  const GRID = 1 / 60, WARM = 96, saved = [], way = new Float32Array(128 * 6), note = n => { ['handR', 'handL'].forEach((h, i) => { const p = P.at(h), k = (((n % 128) + 128) % 128) * 6 + i * 3; way[k] = p.x; way[k + 1] = p.y; way[k + 2] = p.z; }); }, trail = (s, ago) => { const t = min(94, max(0, ago) / GRID), i = Math.floor(t), f = t - i, a = (((grid - i) % 128 + 128) % 128) * 6 + s * 3, b = (((grid - i - 1) % 128 + 128) % 128) * 6 + s * 3; return [mix(way[a], way[b], f), mix(way[a + 1], way[b + 1], f), mix(way[a + 2], way[b + 2], f)]; }; let grid = null;
  const parts = () => [P, P.sleeve, P.hang, ...P.F], keep = () => { let n = 0; for (const o of parts()) for (const k in o) { const v = o[k]; if (typeof v === 'number' || typeof v === 'boolean') { const s = saved[n] ||= {}; s.o = o; s.k = k; s.v = v; s.a = null; n++; } else if (v?.length && typeof v[0] === 'number') { const s = saved[n] ||= {}; if (!s.a || s.a.length !== v.length) s.a = new Float64Array(v.length); s.a.set(v); s.o = o; s.k = k; n++; } } saved.length = n; }, back = () => { for (const s of saved) if (s.a) for (let i = 0; i < s.a.length; i++) s.o[s.k][i] = s.a[i]; else s.o[s.k] = s.v; };
  function tick(t, dt, cut) { const q = max(t, cut), p = world(herAt(q)), b = world(herAt(max(q - .02, cut))); if (hypot(p[0] - P.x, p[2] - P.z) > .6 || abs(p[1] - P.y) > .9) P.born = true; for (const f of P.F) f.y += p[1] - P.y; /* the moon under her feet carries them along */ P.set(...p); P.vx = (p[0] - b[0]) / .02; P.vz = (p[2] - b[2]) / .02; P.film = t; const e = sees(t + .42); P.look(...(e ? world(e) : [null])); own.tick(dt); }
  function body(T) {
    const n = Math.floor(T / GRID + 1e-6), cut = HER.findLast(m => m[5] && m[0] <= T + 1e-5)?.[0] ?? -9, from = Math.ceil(cut / GRID - 1e-6); // she never walks over a cut
    if (grid === null || n < grid || n - grid > 18 || grid < from) { grid = (from > n - 240 ? from : n) - WARM; saved.length = 0; P.life = grid * GRID + 20; P.t = 0; P.fresh = true; P.hy = undefined; P.beat = P.fw = 0; P.mien = null; P.blink = 1.2; for (const o of [P.sleeve, P.hang]) { o.p.fill(0); o.v.fill(0); } P.sleeve.h[0] = P.sleeve.h[1] = 0; P.born = true; } else back();
    while (grid < n) { tick(++grid * GRID, GRID, cut); note(grid); } keep(); const rest = T - n * GRID; if (rest > 1e-4) tick(T, rest, cut); last = T;
  }
  // where she looks: to what she calls, to him, to us
  const PART = [[3.2, 7.7, () => [2.2, 2.0, 25.5]], [7.6, 11.4, () => [.25, 0, 21.6]], [11.4, 24, 'stair'], [22.4, 23.5, () => [6, 1.5, 24]], [23.5, 26, () => [5, 4.5, 17]], [26, 26.6, 'plinth'], [26.6, 30, 'falls'], [35.4, 37, 'queL'], [37, 38.7, 'queR'], [38.7, 43.2, 'cols'], [43.2, 47, () => eyeAt(45).e], [47.5, 50.6, () => [-2, 7, 26]], [50.6, 53.4, () => [0, 13, -6]], [53.4, 56, () => [0, 4.4, 1]], [56, 58.6, 'gallery'], [59.4, 60.4, () => [0, 9, -1.5]], [60.4, 62, () => eyeAt(61.9).e], [62, 71, T => { const p = herAt(T); return [p[0] + 1.5, p[1] + 6, p[2] + 2.5]; }], [71, 73, T => { const p = himAt(T); return [p[0], p[1] + .8, p[2]]; }], [76.6, 82.7, T => eyeAt(clamp(T, 77, 83)).e], [82.7, 85.8, () => [0, TOP.y - 1, -3]], [85.9, 89.5, () => [14, 18, 2]], [90, 96, () => [1.8, 1, 24.5]]];
  function sees(T) { const q = PART.find(o => T >= o[0] && T < o[1]); if (!q) return null; if (typeof q[2] === 'function') return q[2](T); const f = frontOf(castle.part(q[2]), q[2], T); return f ? [f.x - Hx, f.y, f.z - Hz] : null; }
  // Tuantuan lives on the same grid: his hat, his cord and his hops are springs too. No habits while she sings, only what stands here: [from, to, what, face]
  const HIS = [[0, 12, '', 'worried'], [12, 21, 'astonished'], [21, 24, '', 'happy'], [36, 38.7, '', 'glad'], [46.6, 48, 'bell'], [48, 51, 'sit', 'wow'], [51, 54, 'astonished'], [54, 58.6, '', 'happy'], [59.2, 61.9, '', 'wow'], [62, 66, '', 'wow'], [66, 69.6, '', 'happy'], [72.4, 78, '', 'glad'], [78, 82, '', 'happy'], [82, 84, '', 'wow'], [91, 94.9, 'slide', 'happy'], [95.2, 97, '', 'happy']];
  let pg = null, does = null;
  function step(t, cut) {
    const q = max(t, cut), p = world(himAt(q)), b = world(himAt(max(q - .05, cut))), h = HIS.find(o => q >= o[0] && q < o[1]) || null; /* his step is not measured over a cut */
    if (h !== does) { does = h; pal.face?.(null); if (h?.[2]) pal.do?.(h[2]); else pal.stop?.(); if (h?.[3]) pal.face?.(h[3]); }
    pal.place(...p); if (q < 21 && q >= 12 || q >= 91 && q < 94.9) { pal.ox = p[0]; pal.oz = p[2]; } // the stair and the slide carry him: no hops
    pal.bowl?.(keys(t, [69.6, 0], [70.4, 1], [73, 1], [74.4, 0])); pal.give?.(keys(t, [70.6, 0], [71.4, 1], [72.3, 1], [72.9, 0]), t > 72.3); pal.sing?.(t > 84 && t < 90 ? 1 : 0); const e = t < 12 || t > 54 && t < 90 ? herAt(q) : [0, t > 48 ? 14 : 3, t > 48 ? 0 : 12]; pal.lookAt?.(...world([e[0], e[1] + 1.3, e[2]])); pal.film?.(q, hypot(p[0] - b[0], p[2] - b[2]) / .05); pal.update(GRID);
  }
  function him(T) {
    const n = Math.floor(T / GRID + 1e-6), cut = HIM.findLast(m => m[5] && m[0] <= T + 1e-5)?.[0] ?? -9, from = Math.ceil(cut / GRID - 1e-6);
    if (pg === null || n < pg || n - pg > 18 || pg < from) { const h = HIS.find(o => T >= o[0] && T < o[1]); pg = min(n - WARM, h?.[2] === 'bell' ? Math.floor(h[0] / GRID) - 1 : n); pal.stop?.(); does = null; pal.place(0, -900, 0, 0); }
    while (pg < n) step(++pg * GRID, cut); pal.place(...world(himAt(T)));
  }
  function words(T, dark = 0) {
    if (!box) return; const l = LINES.find(q => T >= q[0] - .1 && T < q[1] - .1), id = l ? l[2] + l[0] : ''; if (id !== shown) { shown = id; box.b.textContent = l ? l[2] : ''; box.i.textContent = l ? l[4] : ''; } box.p.style.opacity = l ? clamp((T - l[0] + .1) / .4) * clamp((l[1] - .1 - T) / .4) : 0;
    if (still) { const s = shotAt(T); dark = max(dark, 1 - clamp(min(T - s[0], s[1] - T) / .35)); if (T < .35 || T > END - .35) dark = 0; } box.s.style.opacity = dark;
  }
  function pose(T) {
    T = clamp(T, 0, END); hold(); body(T); him(T); K.night(NIGHT(T)); const hood = keys(T, [23.7, 1], [24.7, 0]); /* the wind of her own great sweep takes the hood off her head: from here on one sees her face */ cover?.shown(T < 78.4 ? 1 : 0); cover?.hood(hood); cover?.fray(clamp((T - 75) / 3));
    const top = TOP.y, up = lights(T); castle.time(T); castle.lit(up); castle.view('film'); far?.show(0); land?.glow(clamp((T - 10.4) / 1.5) * (1 - clamp((T - 40) / 8))); land?.aurora(keys(T, [77.5, 0], [79.5, 1], [93, 1], [96, .25])); land?.light(T < 90 && !lean);
    const tall = cam.aspect < .85, c = eyeAt(T, still, tall), e = world(c.e), l = world(c.l); cam.position.set(e[0], e[1] + (still ? 0 : c.s || 0), e[2]); const fov = c.f * (tall ? mix(1.25, 1, ease((T - 93) / 3)) : 1); if (abs(cam.fov - fov) > 1e-6) cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(l[0], l[1] + (tall ? .4 * min(1, hypot(c.e[0] - c.l[0], c.e[2] - c.l[2]) / 9) ** 2 * (1 - ease((T - 93) / 3)) : 0), l[2]); cam.updateMatrixWorld();
    eira.update(0); cover?.update(0); // seen with the camera of this moment: after a cut nobody stands where he was
    const h = P.at('face'), dx = cam.position.x - h.x, dz = cam.position.z - h.z, q = max(.1, hypot(dx, dz)), sd = .5; own.torch?.(h.x + (dx + dz * sd) / q * 1.15, h.y + .35, h.z + (dz - dx * sd) / q * 1.15, keys(T, [0, .1], [3, .4], [8, .7], [22.7, .6], [22.8, 1], [26, 1], [26.1, .6], [43.1, .6], [43.2, 1.1], [47.9, 1.1], [48, .6], [58, .6], [60.5, 1.1], [62, .7], [80.2, .7], [80.3, 1.1], [83.2, 1.1], [84, .7], [93, .6], [96, .1])); // one warm light goes with her, between her and the lens
    air.pose(T, { hand: [P.at('handR'), P.at('handL')], trail, part: id => castle.part(id), top, eye: cam.position, her: { ...h, fx: sin(P.yaw), fz: cos(P.yaw) }, still }); words(T);
  }
  function release() { if (!held) return; held = false; last = grid = pg = null; pal.quiet = false; pal.face?.(null); pal.stop?.(); pal.bowl?.(0); pal.give?.(0); pal.sing?.(0); pal.lookAt?.(null); P.tick = own.tick; w.renderer.render = own.render; if (own.torch) { w.look.torch = own.torch; own.torch(0, -99, 0, 0); } P.play(own.move === 'snowfilm' ? 'idle' : own.move); P.look(null); cam.fov = own.fov; cam.near = own.near; cam.updateProjectionMatrix(); K.night(0); air.hide(); far?.show(0); castle.show ? castle.show(true) : castle.root && (castle.root.visible = true); castle.view('out'); }
  function curtain() { const d = document.createElement('div'); d.className = 'snowfilm'; d.innerHTML = `<style>${CSS}</style><s></s><p><b lang="zh"></b><i lang="en"></i></p><button type="button"></button>`; box = { d, p: d.querySelector('p'), b: d.querySelector('b'), i: d.querySelector('i'), s: d.querySelector('s') }; const b = d.querySelector('button'); b.textContent = K.t('skip'); b.addEventListener('click', () => F.skip()); (K.X.root || document.body).append(d); shown = ''; }
  function stop(how) { on = false; box?.d.remove(); box = null; song.stop(how === 'skip' ? .6 : 0); release(); K.hush(false, 'film'); castle.time(END); castle.lit(1); const f = done; done = null; gone = 0; f?.(how); }
  const F = {
    get on() { return on; }, get T() { return on ? song.T : last ?? 0; }, get calls() { return air.calls; }, get tris() { return air.tris; }, air,
    async play() { if (on) return 'skip'; on = true; heavy = lean = gone = 0; air.share = 1; K.hush(true, 'film'); curtain(); const end = new Promise(f => { done = f; }); await song.load(); if (on) song.play({ from: 0 }); return end; },
    words(k) { if (k && !box) curtain(); else if (!k && !on) { box?.d.remove(); box = null; } }, // the words without the clock, for a picture of one moment
    skip() { if (on && !gone) gone = 1e-6; },
    update(dt) {
      if (!on) return; const T = song.T; if (gone) { gone += dt; if (gone < .4) { pose(T); box.s.style.opacity = gone / .4; } else { pose(END); stop('skip'); } return; } if (T >= END) { pose(END); stop('end'); return; }
      heavy = dt > .028 ? heavy + dt : max(0, heavy - dt * 2); if (heavy > 2 && lean < 2) { heavy = 0; lean++; air.share = .5; } pose(T); // too slow for two seconds: half the points, then the guests on the beach rest. Never a shot, never the time
    },
    pose, release, dispose() { if (on) stop('skip'); release(); air.dispose(); },
  }; return F;
}
