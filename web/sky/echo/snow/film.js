// WOLKENTUIN, the snow quest: the film in the game itself, on the sea. Eira sings, and her hands make a palace of ice out of dark water.
// One clock: song.T. Camera, places, hands, light and air are functions of T alone; pose(T) puts everything in the state of T, from whatever state it comes.
//   const F = createFilm(K, { castle, far, land, eira, pal, cover, song })     F.play({ again }) -> 'end' | 'skip'     F.update(dt)  after the figures, camera last
//   play({ until }) the last second of it (LAST)   play({ begin }) in the dark: the clock starts when all of the first picture is really drawn, the sea too (7 s at most), and then this is called   play({ close }) called once, with the seconds that are left to go dark
//   play({ at }) a moment of the service clock: with friends of your party it begins then, and whoever is later comes in later
//   F.pose(T)   F.release()  gives everybody back to himself   F.on  F.T  F.skip()  F.dispose()
import { OUT, HOLD, sceneOf, filmOf, createEnd, createSounds } from './film_end.js';
import { END, LIFT, LINES } from './cues.js';
import { teach, keys } from './moves.js';
import { createAir } from './fx.js';
import { createProps } from './film_props.js';
import { createSea, snowAt, STEPS } from './film_sea.js';
import { createLight, SUN, keyOf } from './film_light.js';
const { sin, cos, min, max, abs, atan2, hypot, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = k => (k = clamp(k)) * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const discY = T => LIFT.y0 + (LIFT.y1 - LIFT.y0) * ease((T - LIFT.t0) / (LIFT.t1 - LIFT.t0));
// The palace keeps the times of its own table (cues.js: GROW), in its own order. The film tells it when: [second of the film, second of the palace]
const WARP = [[65.6, 10.4], [66, 12], [70.7, 21], [72.2, 24], [74.2, 33], [75.2, 37.5], [77.5, 45.5], [78, 48], [78.9, 55], [79.4, 66], [79.8, 75], [80.7, 82.9], [83.4, 83.4], [84.4, 87], [86, 95.9]];
export const palace = T => { if (T <= WARP[0][0]) return 0; for (let i = 1; i < WARP.length; i++) if (T < WARP[i][0]) { const [a, x] = WARP[i - 1], [b, y] = WARP[i]; return x + (y - x) * (T - a) / (b - a); } return END; };
export const lights = T => .35 * ease((T - 79.6) / 2) + .65 * ease((T - 83.3) / 3.4);
// along marks [T, x, y, z, yaw]; a mark with a sixth number is a cut: nobody walks to it
function along(marks, T) { let i = 0; while (i < marks.length - 1 && T >= marks[i + 1][0]) i++; const a = marks[i], b = marks[i + 1]; if (!b || b[5]) return a.slice(1, 5); const k = ease((T - a[0]) / (b[0] - a[0])), turn = Math.atan2(sin(b[4] - a[4]), cos(b[4] - a[4])); return [mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k), a[4] + turn * k]; }
// she: on the shore, over the water, before the ring, up with the stair, on the highest terrace. A mark with a sixth number is a cut
const S = LIFT.y1, DAWN = atan2(SUN.x, SUN.z), HER = [[0, 0, 0, 31.2, PI], [20, -8.2, 0, 31.3, PI / 2, 1], [21, -7.9, 0, 31.3, PI / 2], [32.6, .1, 0, 31.1, PI / 2], [33.5, 0, 0, 31.1, PI, 1], [41, 0, 0, 31.2, PI / 2 - .5, 1], [46.9, 0, -.17, 30.36, PI, 1], [49.5, 0, 0, 30.62, PI, 1], [50.4, 0, 0, 30.7, PI, 1], [55, 0, 0, 26.6, PI, 1], [58, 0, 0, 20.3, PI, 1], [60.4, 0, .1, 16.8, 0, 1], [64.4, 0, .1, 16.8, 0, 1], [65.6, 0, .1, 15.7, PI, 1], [66.6, 0, .1, 15.7, PI], [71.2, 0, 4.28, 8.4, PI], [72, 0, 4.24, 8.9, PI, 1], [74.4, 0, 4.24, 8.6, PI, 1], [77.6, 0, 4.24, 8.6, PI, 1], [86.4, -.42, S, -1.55, DAWN, 1], [88.6, -.2, S, -1.4, DAWN, 1], [90.6, -.2, S, -1.4, DAWN, 1]];
const HIM = [[0, 1.75, 0, 31.7, PI], [20, -10, 0, 31.75, PI / 2, 1], [21, -9.7, 0, 31.75, PI / 2], [32.9, -1.5, 0, 31.6, PI / 2], [33.5, -3.4, 0, 32, 2.2, 1], [41, 1.02, 0, 31.2, -PI / 2, 1], [46.9, 6, 0, 35.5, -2.6, 1], [50.4, 1.2, 0, 31.6, PI, 1], [55, .1, 0, 28.7, PI, 1], [58, 1.05, 0, 21.3, PI, 1], [60.4, 1.9, .1, 15.9, -.35, 1], [64.4, 1.9, .1, 15.9, -.8, 1], [65.6, 1.0, .1, 16.0, PI, 1], [66.6, 1.0, .1, 16.0, PI], [71.2, 1.0, 4.28, 8.7, PI], [72, 2.4, 4.24, 5, PI, 1], [74.4, 1.15, 4.24, 9.1, PI, 1], [77.6, 1.15, 4.24, 9.1, PI, 1], [81, -4.4, 17.5, 4.05, PI / 2, 1], [83.4, .5, 17.5, 4.05, PI / 2], [86.4, .62, S, -1.35, DAWN, 1], [88.6, .9, S, -.6, DAWN, 1]];
const LONGER = [55, 26.6, 2.05]; // over the feathers: long light steps, all the same
export const herAt = T => { const p = along(HER, T); if (T >= 55 && T < 58) { p[2] = LONGER[1] - LONGER[2] * (T - 55); p[1] += .05 * abs(sin((T - 55) * PI * 2.2)); } if (T >= 62.4 && T < 64.4) p[3] += 2 * PI * ease((T - 62.45) / 1.75); /* one turn */ if (T >= 32.6 && T < 33.5) p[2] = 31.1; return p; };
export const himAt = T => { const p = along(HIM, T); if (T >= 55 && T < 58) p[2] = 28.6 - 2.05 * (T - 55); if (T >= 81 && T < 83.4) p[0] = -4.4 + 2.05 * (T - 81); return p; };
export const YOU = [1.8, 0, 130.5, PI], NIGHT = T => ease(T / 3) * (1 - ease((T - 90.6) / 1.8));
// ---- the shots: [from, to, still time inside, (k, T) => { e: eye, l: look, f: fov, u: from above }]
const head = (T, up = 1.45) => { const p = herAt(T); return [p[0], p[1] + up, p[2]]; }, SHAKE = [48, 78, 79.5], shake = T => SHAKE.reduce((a, t) => a + (T >= t && T < t + .35 ? .05 * (1 - (T - t) / .35) * sin((T - t) * 75) : 0), 0);
export const TOP = { y: 61 };
export const HOME = 92.45; // here the stage of the film goes and the land is there again, in a blink of dark
export const LAST = filmOf(HOME) - .1; // whoever closes the curtain himself (run.js) ends here: under the title, before the land
export const SHOTS = [
  // 1 two small ones on the snow, the dark sea, a huge moon
  [0, 9, 5, (k, T, tall) => ({ e: mix3([2.9, 1.7, 43], [2.1, 1.65, 38.8], ease(k * .5) * 2), l: mix3([tall ? -2.6 : -.2, 4.2, 10], [tall ? -2.2 : -.4, 4.3, 10], k), f: tall ? 42 : 35 })],
  // 2 near: her face in the hood. She blinks, and looks up
  [9, 20, 17, () => ({ e: [.40, 1.63, 29.72], l: [.02, 1.585, 31.2], f: 20 })],
  // the long road: she walks, the sea walks along
  [20, 33.5, 27, (k, T, tall) => { const x = herAt(T)[0]; return { e: [x + mix(2.2, .5, k), 1.25, 38.2], l: [x + (tall ? .1 : mix(1.1, .4, k)), 1.75, 30], f: tall ? 34 : 30 }; }],
  // 3 her two hands, and a feather of light
  [33.5, 41, 38.6, k => ({ e: [.50, 1.66, mix(29.62, 29.72, k)], l: [0, 1.43, 30.86], f: 25 })],
  // 4 she kneels and shows it to him
  [41, 46.9, 45, (k, T, tall) => ({ e: mix3([1.0, 1.0, 34.9], [.9, .98, 34.5], ease(k)), l: [.50, .86, 31.2], f: tall ? 42 : 26 })],
  // 5 low: her hand on the shore. A quarter of a second nothing; a small ring; then it runs over the water
  [46.9, 49.5, 48.75, (k, T, tall) => ({ e: [tall ? 1.8 : 1.5, tall ? .7 : .52, 29.3], l: mix3([.06, .17, 30.02], [-.4, .06, 29.25], ease((T - 48) / 1.1)), f: mix(tall ? 36 : 25, tall ? 52 : 42, ease((T - 47.95) / 1)), s: shake(T) * .4 })],
  // 6 her face, wind from below: the shortest
  [49.5, 50.4, 49.95, () => ({ e: [-.55, .97, 28.8], l: [-.02, .90, 30.62], f: 20 })],
  // 7 straight from above: out of the small dark dot grow two wings. Then it stands still
  [50.4, 55, 54.6, (k, T, tall) => ({ e: [0, mix(80, 90, ease((T - 50.4) / 3.4)) * (tall ? 2.2 : 1), 9], l: [0, 0, 9], f: tall ? 57 : 44, u: true })],
  // 8 over the feathers
  [55, 58, 56.6, (k, T) => { const z = herAt(T)[2]; return { e: [mix(7.6, 7.2, k), 1.05, z - 2.6], l: [0, .82, z + .45], f: 27 }; }],
  // 9 the wave rises, comes round and stands: the gate
  [58, 60.4, 59.7, k => ({ e: mix3([2.7, 1.0, 28.6], [2.3, .95, 27.6], k), l: mix3([-1.6, 4.0, 7], [-.4, 4.9, 7], ease(k)), f: 50, s: 0 })],
  // 10 before the ring, her hands on her heart
  [60.4, 62.4, 61.6, k => ({ e: [mix(-.75, -.6, k), 1.22, 20.5], l: [0, 1.36, 16.8], f: 29 })],
  // 11 one turn: the rags become feathers
  [62.4, 64.4, 63.5, k => ({ e: [.7, 1.2, mix(21.9, 21.6, k)], l: [0, 1.02, 16.8], f: 27 })],
  // 12 near: the hood slides back, her eyes open
  [64.4, 65.6, 65.4, () => ({ e: [-.55, 1.64, 18.7], l: [0, 1.57, 16.8], f: 20 })],
  // 13 from behind: the stair rises under her and carries her, two round doors open; then near, in the gold
  [65.6, 72, 69.6, (k, T) => ({ e: mix3([2.0, 1.75, 23.2], [1.5, 5.9, 15.4], ease((T - 66.2) / 5.4)), l: mix3([0, 2.9, 8], [.1, 5.6, 6.6], ease((T - 66) / 5)), f: 42 })],
  [72, 74.4, 73.4, () => ({ e: [-.62, 5.76, 6.95], l: [.02, 5.70, 8.9], f: 21 })],
  // low over the water, from the side: the foot of frozen waves, and pillar after pillar comes up at her hands
  [74.4, 77.6, 76.6, (k, T, tall) => ({ e: mix3([15.5, 1.2, 25], [13.6, 2.6, 24], ease(k)), l: mix3([1.2, 4.6, 7.5], [.4, 7.0, 2], ease(k)), f: tall ? 58 : 46 })],
  // 14 up: it shoots out of the sea, the water runs off it, the roofs open, the tower races up
  [77.6, 81, 80.4, (k, T) => ({ e: mix3([4.6, .5, 25.5], [5.4, .9, 31], ease(k * 1.05)), l: mix3([0, 7.2, 6], [0, 25, -3], ease((T - 78.1) / 2.7)), f: mix(56, 60, k), s: shake(T) })],
  // 15 he runs along the terrace, window after window
  [81, 83.4, 82.4, (k, T) => { const x = himAt(T)[0]; return { e: [x + 3.9, 18.75, 2.75], l: [x - .6, 18.35, 4.2], f: 38 }; }],
  // 16 from the air, the first sun: and with her last line the long bridge runs out of her door, towards the land
  [83.4, 86.4, 85.6, k => { const c = ease(k); return { e: mix3([-78, 54, 112], [-64, 47, 116], c), l: mix3([-3, 20, 24], [-6, 18, 34], c), f: 46 }; }],
  // 17 both on the highest terrace, and the sun
  [86.4, 88.6, 87.6, k => ({ e: [mix(-2.75, -2.6, k), S + 1.72, mix(2.0, 1.8, k)], l: [.35, S + 1.2, -2.2], f: 36 })],
  // 18 her face in the first light
  [88.6, 90.6, 89.8, () => ({ e: [-.2 + 1.98 * sin(DAWN + .34), S + 1.56, -1.4 + 1.98 * cos(DAWN + .34)], l: [-.18, S + 1.49, -1.4], f: 20 })],
  // the last, long: all of it in the sea, and at the end down to where you are
  [90.6, HOME, 90.9, (k, T, tall) => ({ e: [mix(41, 38, k), 13, tall ? 106 : 94], l: [tall ? -1 : -7, TOP.y * .44, 3], f: 45 })],
  // and in the land itself, by daylight of the game: over the long bridge she made, to where you stand at its beginning
  [HOME, 96, 93.6, (k) => { const c = ease(k); return { e: mix3([3.4, 8.4, 143], [2.4, 3.4, 138], c), l: mix3([-4, 15, 30], [-3, 9, 70], c), f: 54 }; }],
];
// "less movement": the lens of a shot stands still, but they walk on. Where that would lead them out of the picture it stands on their way and looks along it: far and near are then almost the same direction
export const CALM = {
  20: tall => ({ e: [9, 1.5, 34.2], l: [-3, tall ? 1.5 : 1.3, 31.35], f: tall ? 34 : 26 }),
  46.9: tall => tall ? { e: [1.5, .75, 28.3], l: [.05, .1, 29.9], f: 44 } : null, // upright: her hand above, the light below it
  55: () => ({ e: [2.3, 1.25, 13.4], l: [.1, .95, 22.6], f: 27 }),
  65.6: () => ({ e: [2.2, 2.3, 26], l: [.1, 3.3, 9], f: 40 }),
  81: () => ({ e: [4.7, 18.8, 2.9], l: [-1.4, 18.3, 4.15], f: 38 }),
};
export const shotAt = T => SHOTS.find(s => T < s[1]) || SHOTS.at(-1);
export function eyeAt(T, still = false, tall = false) { const s = shotAt(clamp(T, 0, END)), t = still ? s[2] : clamp(T, s[0], s[1]); const c = still && CALM[s[0]]?.(tall); return c || s[3]((t - s[0]) / (s[1] - s[0]), t, tall); }

const CSS = `.snowfilm{position:absolute;inset:0;pointer-events:none;z-index:60;font-family:inherit;color:#f6fbff;user-select:none}.snowfilm p{position:absolute;left:6%;right:6%;bottom:max(3.2%,env(safe-area-inset-bottom));margin:0;text-align:center;text-shadow:0 1px 3px #0a1c38,0 0 12px #0a1c38cc;transition:none}.snowfilm b{display:block;font:600 clamp(24px,9vmin,54px)/1.2 "PingFang SC","Noto Sans SC","Microsoft YaHei",serif;letter-spacing:.12em}.snowfilm i{display:block;font:500 clamp(17px,6.4vmin,40px)/1.35 system-ui,-apple-system,'Segoe UI',sans-serif;opacity:.95}.snowfilm button{position:absolute;pointer-events:auto;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));min-width:44px;height:34px;padding:0 12px;border:1px solid #ffffff55;border-radius:17px;background:#0c203c88;color:#eef6ff;font:500 13px/1 inherit}.snowfilm s{position:absolute;inset:0;background:#050c18;opacity:0}`;
export function createFilm(K, { castle, far, land, eira, pal, cover, song, bridge = null }) {
  teach(); const { x: Hx, z: Hz } = K.places.H, w = K.w, cam = w.camera, P = eira.P, own = { tick: P.tick, fov: cam.fov, near: cam.near, move: P.move }, air = createAir(K), light = createLight(K), sea = createSea(K, light), props = createProps(K, light), sounds = createSounds(K), nop = () => {}, still = !!K.still;
  let on = false, held = false, last = null, after = 0, done = null, box = null, heavy = 0, gone = 0, shown = '', lean = 0, until = OUT, close = null, calm = null, drawn = 0, clear = 0;
  const world = p => [p[0] + Hx, p[1], p[2] + Hz, p[3]];
  // the film brings its own stage and its own light, and only for the moment in which a picture is drawn: whatever stands in the land here is away, and is there again right after it. Nothing has to be put back
  const seat = { p: cam.position.clone(), q: cam.quaternion.clone(), f: 50 }; // where the film put the lens: nothing of the game moves it before the picture is drawn
  const away = [], ours = o => o.isLight || o === sea.group || o === castle.root || o === pal.root || o.userData.film || o.isObject3D && !o.isMesh && !o.isGroup && !o.children.length || /^(sky|folk|snow air|snow light|feathers of the rags|poor clothes|palace of ice|Tuantuan|things)/.test(o.name), faceAt = { x: 0, y: 0, z: 0 };
  function draw(r, a) { if (a[0] !== w.scene || last === null) return own.render.apply(r, a); const land = last >= HOME; if (!cam.position.equals(seat.p) || !cam.quaternion.equals(seat.q) || cam.fov !== seat.f) { cam.position.copy(seat.p); cam.quaternion.copy(seat.q); cam.fov = seat.f; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); } if (land) return own.render.apply(r, a); for (const o of w.scene.children) if (o.visible && !ours(o)) { o.visible = false; away.push(o); } light.on(last, cam.position, faceAt, 1); try { return own.render.apply(r, a); } finally { light.off(); for (const o of away) o.visible = true; away.length = 0; } }
  // the lamp of the game is orange: on her face alone it makes brown of white. So most of her light is moonlight: her own paint is not touched, only how bright its shade is, and that is given back
  const skins = []; function moonlit(k) { if (!skins.length) w.scene.traverse(o => { const t = o.name === 'folk' && o.material?.sk?.u.skTint.value; if (t) skins.push([t, t.clone()]); }); for (const [t, was] of skins) t.set(was.x * (1 + 1.15 * k), was.y * (1 + 1.15 * k), was.z * (1 + 1.12 * k)); }
  function hold() { if (held) return; held = true; pal.quiet = true; TOP.y = castle.part('finial')?.box?.max.y ?? 45; own.fov = cam.fov; own.near = cam.near; own.move = P.move; own.render = w.renderer.render; w.renderer.render = function (...a) { return draw(this, a); }; /* w.render sets its own values first, so this sits below it */ own.torch = w.look.torch; if (own.torch) w.look.torch = nop; P.tick = nop; P.play('snowfilm'); P.look(null); }
  // her body has springs and feet that step. She lives on a fixed grid of 1/60 s, so the same moment is the same pose at every speed of the pictures and from wherever you come;
  // from the last point of the grid to T goes a small step that is forgotten again. After a jump, and at a cut, she begins 1.6 s earlier, standing in the first pose of the shot
  const GRID = 1 / 60, WARM = 96, saved = [], way = new Float32Array(128 * 6), note = n => { ['handR', 'handL'].forEach((h, i) => { const p = P.at(h), k = (((n % 128) + 128) % 128) * 6 + i * 3; way[k] = p.x; way[k + 1] = p.y; way[k + 2] = p.z; }); }, trail = (s, ago) => { const t = min(94, max(0, ago) / GRID), i = Math.floor(t), f = t - i, a = (((grid - i) % 128 + 128) % 128) * 6 + s * 3, b = (((grid - i - 1) % 128 + 128) % 128) * 6 + s * 3; return [mix(way[a], way[b], f), mix(way[a + 1], way[b + 1], f), mix(way[a + 2], way[b + 2], f)]; }; let grid = null;
  const parts = () => [P, P.sleeve, P.hang, ...P.F], keep = () => { let n = 0; for (const o of parts()) for (const k in o) { const v = o[k]; if (typeof v === 'number' || typeof v === 'boolean') { const s = saved[n] ||= {}; s.o = o; s.k = k; s.v = v; s.a = null; n++; } else if (v?.length && typeof v[0] === 'number') { const s = saved[n] ||= {}; if (!s.a || s.a.length !== v.length) s.a = new Float64Array(v.length); s.a.set(v); s.o = o; s.k = k; n++; } } saved.length = n; }, back = () => { for (const s of saved) if (s.a && s.o[s.k]?.length !== s.a.length) s.o[s.k] = Array.from(s.a); else if (s.a) for (let i = 0; i < s.a.length; i++) s.o[s.k][i] = s.a[i]; else s.o[s.k] = s.v; };
  function tick(t, dt, cut) { const q = max(t, cut), p = world(herAt(q)), b = world(herAt(max(q - .02, cut))); if (hypot(p[0] - P.x, p[2] - P.z) > .6 || abs(p[1] - P.y) > .9) P.born = true; const lift = q > 66.6 && q < 71.2; for (const f of P.F) { f.y += p[1] - P.y; if (lift) { f.x += p[0] - P.x; f.z += p[2] - P.z; } } /* the feather under her feet carries them along */ P.set(...p); P.vx = lift ? 0 : (p[0] - b[0]) / .02; P.vz = lift ? 0 : (p[2] - b[2]) / .02; P.film = t; const e = sees(t + .42); P.look(...(e ? world(e) : [null])); own.tick(dt); }
  function body(T) {
    const n = Math.floor(T / GRID + 1e-6), cut = HER.findLast(m => m[5] && m[0] <= T + 1e-5)?.[0] ?? -9, from = Math.ceil(cut / GRID - 1e-6); // she never walks over a cut
    if (grid === null || n < grid || n - grid > 18 || grid < from) { grid = (from > n - 240 ? from : n) - WARM; saved.length = 0; P.life = grid * GRID + 20; P.t = 0; P.fresh = true; P.hy = undefined; P.beat = P.fw = 0; P.mien = null; P.blink = 1.2; for (const o of [P.sleeve, P.hang]) { o.p.fill(0); o.v.fill(0); } P.sleeve.h[0] = P.sleeve.h[1] = 0; P.born = true; } else back();
    while (grid < n) { tick(++grid * GRID, GRID, cut); note(grid); } keep(); const rest = T - n * GRID; if (rest > 1e-4) tick(T, rest, cut); last = T;
  }
  // where she looks: to the moon, to the light in her hands, to him, to the sun
  const PART = [[-9, 9, () => [-4, 5, 0]], [9, 14.6, () => [.5, .55, 27]], [14.6, 20.4, () => [-3.4, 5.2, 18]], [20, 33.5, T => { const p = herAt(T); return [p[0] + 5, 1.2, 28.5]; }], [33.5, 41.2, () => [0, 1.12, 30.75]], [41.6, 46.9, () => [1.0, .8, 31.2]], [46.9, 49.4, () => [-.1, 0, 29.3]], [49.4, 50.6, () => [-.7, 1.1, 27]], [50.6, 55, () => [0, 3, 6]], [55, 58.2, T => { const p = herAt(T); return [0, .6, p[2] - 5]; }], [58, 60.6, T => [-6 + 6 * ease((T - 58) / 2), 5 + 3 * ease((T - 58.6) / 1.4), 7]], [60.6, 62.6, () => [-.6, 1.3, 20.4]], [64.4, 65.7, () => eyeAt(65).e], [65.7, 72, () => [0, 6, 6]], [72, 74.4, () => [-.2, 5.8, 5]], [74.4, 77.6, T => [T % 1.5 < .75 ? -4 : 4, 8, 0]], [77.6, 86, T => [0, 12 + 9 * (T - 77.6), 0]], [86.4, 91.5, () => [SUN.x * 60, S + 6, SUN.z * 60]]];
  function sees(T) { const q = PART.findLast(o => T >= o[0] && T < o[1]); return q ? q[2](T) : null; }
  // Tuantuan lives on the same grid: his hat, his cord and his hops are springs too. No habits while she sings, only what stands here: [from, to, what, face]
  const HIS = [[0, 9, '', 'worried'], [20, 33.5, '', 'happy'], [33.5, 41, '', 'glad'], [41, 46.9, '', 'wow'], [46.9, 50.4, '', 'worried'], [50.4, 55, '', 'wow'], [55, 58, '', 'happy'], [58, 60.4, 'astonished', 'wow'], [60.4, 65.6, '', 'glad'], [65.6, 72, '', 'wow'], [72, 74.4, '', 'happy'], [74.4, 77.6, '', 'wow'], [77.6, 81, 'astonished', 'wow'], [81, 83.4, '', 'happy'], [86.4, 97, '', 'glad']];
  let pg = null, does = null;
  function step(t, cut) {
    const q = max(t, cut), p = world(himAt(q)), b = world(himAt(max(q - .05, cut))), h = HIS.find(o => q >= o[0] && q < o[1]) || null; /* his step is not measured over a cut */
    if (h !== does) { does = h; pal.face?.(null); if (h?.[2]) pal.do?.(h[2]); else pal.stop?.(); if (h?.[3]) pal.face?.(h[3]); }
    pal.place(...p); if (q > 66.6 && q < 71.2) { pal.ox = p[0]; pal.oz = p[2]; } // the feather carries him: no hops
    pal.sing?.(t > 88.6 && t < 91 ? 1 : 0); const e = t > 74.4 && t < 77.6 ? [0, 9, 0] : t > 77.6 && t < 81 ? [0, 24, 0] : t > 81 && t < 83.4 ? [p[0] - Hx + 6, 18, 5] : t > 86.4 && t < 88.6 ? [SUN.x * 40, S + 3, SUN.z * 40] : t > 58 && t < 60.4 || t > 65.6 && t < 72 ? [0, 5, 7] : t < 9 ? [-3, 3, 8] : t > 50.4 && t < 58 ? [0, .3, herAt(q)[2] - 3] : t > 41 && t < 46.9 ? [.35, -.4, 31.2] : herAt(q); pal.lookAt?.(...world([e[0], e[1] + 1.3, e[2]])); pal.film?.(q, hypot(p[0] - b[0], p[2] - b[2]) / .05); pal.update(GRID);
  }
  function him(T) {
    const n = Math.floor(T / GRID + 1e-6), cut = HIM.findLast(m => m[5] && m[0] <= T + 1e-5)?.[0] ?? -9, from = Math.ceil(cut / GRID - 1e-6);
    if (pg === null || n < pg || n - pg > 18 || pg < from) { const h = HIS.find(o => T >= o[0] && T < o[1]); pg = min(n - WARM, h?.[2] ? Math.floor(h[0] / GRID) - 1 : n); pal.stop?.(); does = null; pal.place(0, -900, 0, 0); }
    while (pg < n) step(++pg * GRID, cut); pal.place(...world(himAt(T)));
  }
  function words(T, dark = 0) {
    if (!box) return; const l = LINES.find(q => T >= q[0] - .1 && T < q[1] - .1), id = l ? l[2] + l[0] : ''; if (id !== shown) { shown = id; box.b.textContent = l ? l[2] : ''; box.i.textContent = l ? l[4] : ''; } box.p.style.opacity = l ? clamp((T - l[0] + .1) / .4) * clamp((l[1] - .1 - T) / .4) : 0;
    if (still) { const s = shotAt(T); dark = max(dark, 1 - clamp(min(T - s[0], s[1] - T) / .35)); if (T < .35 || T > END - .35) dark = 0; } box.s.style.opacity = dark;
  }
  function pose(film) { // the moment of the film; T is the moment of the scene (film_end.js)
    film = clamp(film, 0, OUT); const T = sceneOf(film); hold(); body(T); him(T); K.night(NIGHT(T)); cover?.shown(T < 65.75 ? 1 : 0); cover?.hood(keys(T, [64.6, 1], [65.25, 0])); /* the wind of her own turn slides it back; her plait stays as it is */ cover?.fray(T < 64.4 ? .80 * clamp((T - 62.6) / 1.7) : .80 + .2 * clamp((T - 64.5) / .9));
    const top = TOP.y, up = lights(T), pt = palace(T); castle.time(pt); bridge?.time(pt); castle.lit(up); castle.view('film'); far?.show(0); land?.glow(0); land?.aurora(0); land?.light(false);
    const tall = cam.aspect < .85, c = eyeAt(T, still, tall), e = world(c.e), l = world(c.l); { const k = T >= 90.6 && T < HOME ? 1 : 0, q = hypot(e[0] - l[0], e[1] - l[1], e[2] - l[2]), m = k * (15 - 6 * clamp((film - 90) / 14)); for (let i = 0; i < 3; i++) e[i] -= (l[i] - e[i]) / q * m; l[1] -= (tall ? 13 : 9) * k; } /* under the title the palace stands higher and whole, and the lens never quite stands still */ cam.position.set(e[0], e[1] + (still ? 0 : c.s || 0), e[2]); const fov = c.f * (tall ? mix(1.25, 1, ease((T - 93) / 3)) : 1); if (abs(cam.fov - fov) > 1e-6) cam.fov = fov; cam.updateProjectionMatrix(); if (c.u) cam.up.set(0, 0, -1); cam.lookAt(l[0], l[1] + (tall ? .4 * min(1, hypot(c.e[0] - c.l[0], c.e[2] - c.l[2]) / 9) ** 2 * (1 - ease((T - 93) / 3)) : 0), l[2]); cam.up.set(0, 1, 0); cam.updateMatrixWorld(); seat.p.copy(cam.position); seat.q.copy(cam.quaternion); seat.f = cam.fov;
    eira.update(0); cover?.update(0); // seen with the camera of this moment: after a cut nobody stands where he was
    const h = P.at('face'), her = { x: h.x, y: h.y, z: h.z, fx: sin(P.yaw), fz: cos(P.yaw), foot: P.y }, hand = [P.at('handR'), P.at('handL')]; Object.assign(faceAt, { x: h.x, y: h.y, z: h.z }); moonlit(keys(T, [0, .25], [9, .25], [9.01, .75], [65.6, .75], [72, .45], [88, .15])); own.torch?.(0, -99, 0, 0);
    if (T < HOME) sea.pose(T, film, { hand, her, eye: cam.position }); else sea.hide(); props.pose(T, film); air.pose(film, { hand, trail, part: id => castle.part(id), top, eye: cam.position, her, him: himAt(T), still, palace: pt }); words(T, 1 - clamp(abs(T - HOME) / .4)); box?.end(film, still);
  }
  function release() { if (!held) return; held = false; last = grid = pg = null; pal.quiet = false; pal.face?.(null); pal.stop?.(); pal.bowl?.(0); pal.give?.(0); pal.sing?.(0); pal.lookAt?.(null); for (const [t, was] of skins) t.copy(was); skins.length = 0; P.tick = own.tick; w.renderer.render = own.render; if (own.torch) { w.look.torch = own.torch; own.torch(0, -99, 0, 0); } P.play(own.move === 'snowfilm' ? 'idle' : own.move); P.look(null); cam.fov = own.fov; cam.near = own.near; cam.updateProjectionMatrix(); K.night(0); air.hide(); sea.hide(); props.hide(); far?.show(0); castle.show ? castle.show(true) : castle.root && (castle.root.visible = true); castle.view('out'); }
  function curtain() { const d = document.createElement('div'); d.className = 'snowfilm'; d.innerHTML = `<style>${CSS}</style><s></s><p><b lang="zh"></b><i lang="en"></i></p><button type="button"></button>`; box = { d, p: d.querySelector('p'), b: d.querySelector('b'), i: d.querySelector('i'), s: d.querySelector('s'), end: createEnd(d) }; const b = d.querySelector('button'); b.textContent = K.t('skip'); b.addEventListener('click', () => F.skip()); (K.X.root || document.body).append(d); shown = ''; }
  let dusk = false; function shut(sec) { const f = close; close = null; if (!f) return; dusk = true; Promise.resolve(f(max(.1, sec))).then(() => { dusk = false; }); } // dusk: his black is on its way. Until it is really in the picture the film keeps its last one, whatever the clock says
  function stop(how) { on = false; calm?.(); calm = null; box?.d.remove(); box = null; song.stop(how === 'skip' ? .6 : 0); sounds.stop(); release(); K.hush(false, 'film'); castle.time(END); bridge?.time(END); castle.lit(1); const f = done; done = null; gone = 0; f?.(how); }
  const F = {
    get on() { return on; }, get T() { return on ? song.T + after : last ?? 0; }, get calls() { return air.calls + sea.calls; }, get tris() { return air.tris + sea.tris; }, air,
    async play({ until: to = OUT, begin = null, close: c = null, at = 0 } = {}) { if (on) return 'skip'; on = true; dusk = false; until = to; close = c; heavy = lean = gone = after = 0; air.share = 1; K.hush(true, 'film'); curtain(); const end = new Promise(f => { done = f; }); await Promise.all([song.load(), begin && new Promise(f => { calm = f; drawn = clear = 0; })]); if (at) await new Promise(f => setTimeout(f, max(0, min(8000, at - K.now())))); /* the friend beside you sees the same second of it */ if (!on) return end; if (!gone) begin?.(); song.play({ from: at ? clamp((K.now() - at) / 1000, 0, 20) : 0 }); return end; },
    words(k) { if (k && !box) curtain(); else if (!k && !on) { box?.d.remove(); box = null; } }, // the words without the clock, for a picture of one moment
    skip() { if (on && !gone) { gone = 1e-6; shut(.4); } },
    update(dt) {
      if (!on) return; if (calm) { pose(0); drawn += min(dt, .1); clear = K.look?.isWaiting?.(sea.group) ? 0 : clear + 1; if (drawn > .35 && clear > 3 || drawn > 7 || gone) { calm(); calm = null; } return; } const s = song.T; if (s >= END) after += dt; const T = s + after; if (until - T < 1.2) shut(until - T); sounds.pass(T); if (gone) { gone += dt; if (gone < .45) { pose(T); box.s.style.opacity = min(1, gone / .4); } else { pose(until); box.s.style.opacity = 1; if (!dusk) stop('skip'); } return; } if (T >= until) { pose(until); if (!dusk) stop('end'); return; }
      heavy = dt > .028 ? heavy + dt : max(0, heavy - dt * 2); if (heavy > 2 && lean < 2) { heavy = 0; lean++; air.share = .5; } pose(T); // too slow for two seconds: half the points, then the guests on the beach rest. Never a shot, never the time
    },
    pose, release, dispose() { if (on) stop('skip'); release(); air.dispose(); sea.dispose(); props.dispose(); },
  }; return F;
}
