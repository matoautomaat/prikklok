// The finale of 58 Thunder Wyrm: seen only when it ends a giant. The storm itself becomes the beast: a black, quiet sky; single far flashes; bolts that creep towards one point and join into a spine,
// ribs and claws; last of all two red eyes open. It roars, goes once round its prey, climbs, and falls on it; the ground is lit from below.
// Everything here is a function of time alone: draw(t) and lens(t) give the same picture for the same t, whatever was drawn before, so it can be skipped, held or played slowly. Seconds from the first picture.
//   const S = sceneOf({ foe: { x, y, z, r, h }, me: { x, z }, ground: (x, z, y) => height, ...roomOf({ C, scene, foe }) })     how far one sees, and how high the roof is: worked out once
//   const film = createFinale(kit, S, W?)     W: the dragon of view_more_thunder.js, when there is one already
//   film.draw(t): between kit.start() and kit.finish(), every picture     film.done(): it is gone     lens(t, S, aspect, eye, to): where the lens stands and what it looks at; returns how hard it shakes, 0..1; S.wide: how much wider the lens must see (tan of half the angle of the camera, times this)
//   LONG: how long · HIT: its head is on the prey, now the giant goes · CUTS: when the lens jumps · CUES: [seconds, sound of 58, how loud]
// It never touches the fight, the look of the land or the lens by itself: dark(t) says how black the day is ([k, hot] for look.eclipse), who directs does the rest.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { clear } from '../camera.js';
import { createWyrm } from './spell_wyrm.js';
import './view_more_thunder.js'; // its mark for the cracks

const { sin, cos, PI, min, max, exp, abs, floor, hypot } = Math, TAU = PI * 2, V = () => new T.Vector3(), Y = new T.Vector3(0, 1, 0), BLUE = 0x1c6cff, SKY = 0x7fd4ff, WHITE = 0xffffff;
const span = (t, a, b) => smooth((t - a) / (b - a)), bump = (t, a, b) => t <= a || t >= b ? 0 : sin(PI * (t - a) / (b - a));
export const HIT = 9.9, LONG = 11.8, JOIN = 2.4, SKIN = 4.7, EYES = 5.45, ROAR = 5.95, RIDE = 6.75, TOP = 9.3;
export const FLASHES = [[.75, -.8, .5, 1], [1.35, .75, .62, .8], [1.9, -.15, .8, 1.15], [2.35, .45, .5, .7]]; // when, how far aside and how high in the sky, how bright
export const CUES = [[.8, 'dark', .5], [2.3, 'thread', .4], [3.4, 'thread', .45], [EYES, 'eyes', .55], [ROAR, 'roar', .8], [HIT - (209 - 184) / 60, 'dive', .7], [HIT, 'crack', 1], [HIT, 'storm', .5], [HIT + .07, 'roll', .85], [HIT + .5, 'tail', .35]];

// The way it goes, from the tip of its tail to deep under its prey: side, height, forward, seen from you (you stand at the back, minus). The first eight are how it hangs there when it is born.
const WAY = [[-26, 20, 36], [-8, 24, 33], [12, 22, 29], [17, 16.5, 22], [5, 13, 18], [-10, 15.5, 16], [-9, 20.5, 11], [0, 18.6, 6.5],
  [7, 13.5, 0], [6.5, 9, -6], [-2.5, 7, -7.2], [-8.6, 7, -2.6], [-8, 8.2, 5], [0, 10.5, 9], [8, 13.5, 5], [8.5, 17.5, -2], [2.5, 22, -4.5], [0, 23.2, -1.2], [0, 18, 0], [0, 8, 0], [0, 0, 0], [0, -30, 0], [0, -70, 0]];
const HEAD = 7, PEAK = 17, PREY = 20;
// What stands round the prey: walls and hills (as the lens knows them), and also the thin trunks it looks through in a fight; and the roof of a cave: a few rays straight up (a fight does not tell whether there is one).
export function roomOf({ C, scene, foe }) {
  const posts = new Set(); for (let i = -32; i <= 32; i += 2) for (let j = -32; j <= 32; j += 2) for (const s of C.near(foe.x + i, foe.z + j)) if (s.kind === 'cyl' && s.r < 1.2 && s.h > 1.8 && s.y > foe.y + 1 && s.y - s.h < foe.y + 2.5) posts.add(s);
  const free = (a, b) => { let u = clear(C, a.x, a.y, a.z, b.x, b.y, b.z); const x = b.x - a.x, z = b.z - a.z, l = hypot(x, z) || 1; for (const s of posts) { const p = s.x - a.x, q = s.z - a.z, along = (p * x + q * z) / l, off = abs(p * z - q * x) / l; if (off < s.r + .5 && along > 0 && along < l + 1) u = min(u, max(0, (along - s.r - .6) / l)); } return u; };
  let roof = 99; if (scene) { const ray = new T.Raycaster(), up = new T.Vector3(0, 1, 0), all = []; ray.far = 45; scene.traverseVisible(o => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.first) all.push(o); }); for (const [x, z] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) { ray.set(new T.Vector3(foe.x + x, foe.y + 5, foe.z + z), up); const h = ray.intersectObjects(all, false)[0]; if (h) roof = min(roof, h.distance + 5); } }
  return { free, roof };
}
export function sceneOf({ foe, me, ground = (x, z, y) => y, free = () => 1, roof = 99 }) {
  const L = clamp(max((foe.h || 4) / 4.5, ((foe.r || 2.5) + 5) / 8.5), .85, 1.9), yaw = Math.atan2(foe.x - me.x, foe.z - me.z), s = sin(yaw), c = cos(yaw), S = { foe, L, yaw, ground, top: (foe.h || 4) * .8 };
  const flat = clamp((roof / L - 9) / 18, .12, 1); // under a roof everything above 6 lies lower
  S.flat = flat; S.put = (x, y, z, out) => out.set(foe.x + (x * c + z * s) * L, foe.y + (y > 6 ? 6 + (y - 6) * flat : y) * L, foe.z + (-x * s + z * c) * L); // (its own right hand side of you is -x)
  const curve = new T.CatmullRomCurve3(WAY.map(p => S.put(...p, V())), false, 'centripetal'), N = 640, pts = Array.from({ length: N + 1 }, (_, i) => curve.getPoint(i / N, V())), far = [0]; for (let i = 1; i <= N; i++) far.push(far[i - 1] + pts[i].distanceTo(pts[i - 1]));
  S.long = far[N]; S.at = (d, out) => { d = clamp(d, 0, S.long); let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; if (far[m] <= d) a = m; else b = m; } return out.copy(pts[a]).lerp(pts[b], (d - far[a]) / (far[b] - far[a] || 1)); };
  const mark = i => far[Math.round(i / (WAY.length - 1) * N)]; S.born = mark(HEAD); S.peak = mark(PEAK); S.hit = mark(PREY) - 1.35 * 3.1 * L;
  // Every shot from its freer side (as written, or mirrored) and as far off as one sees freely from the prey: S.room, times the distance as written. Worked out once, before the film.
  const e = V(), o = V(), q = V(), reach = (j, m) => { const [x, y, z] = SHOTS[j][1].eye, l = SHOTS[j][1].to; S.put(x * m, y, z, e); S.put(l[0] * m, l[1], l[2], o); e.sub(o).multiplyScalar(FAR).add(o); if (y < 5) { e.y = max(foe.y + y * L, ground(e.x, e.z, foe.y) + 1.1); o.set(foe.x, e.y, foe.z); } let k = free(o, e); const w = 2.4 * L; for (const j of [-w, w]) { q.set(o.x + c * j, o.y, o.z - s * j); k = min(k, free(q, e)); } return clamp(FAR * k - .06, NEAR, FAR); }; // to its middle and to both its sides: no tree half before it
  S.wide = 1; S.side = []; S.room = []; for (let i = 0; i < SHOTS.length;) { let n = i + 1; while (n < SHOTS.length && !SHOTS[n][1].cut) n++; const of = m => SHOTS.slice(i, n).map((_, j) => reach(i + j, m)), a = of(1), b = of(-1), m = min(...a) + .1 >= min(...b) ? 1 : -1; for (const k of m > 0 ? a : b) { S.side.push(m); S.room.push(k); } i = n; }
  return S;
}
// How far along its way its head is.
export function headAt(t, S) {
  const near = S.born + .9 * S.L * span(t, SKIN, RIDE); if (t <= RIDE) return near; if (t <= TOP) { const u = (t - RIDE) / (TOP - RIDE); return mix(near, S.peak, u * u * (2.1 - 1.1 * u)) ; }
  if (t <= HIT) { const u = (t - TOP) / (HIT - TOP); return mix(S.peak, S.hit, .3 * u + .7 * u * u * u); } return S.hit + max(0, t - HIT - .05) * 118 * S.L;
}
// How black the day is, and how much cold light there is.
export function dark(t, calm = false) { let hot = .16 * span(t, 3.4, SKIN) * (.6 + .4 * noise(floor(t * 9))) * (1 - span(t, SKIN, EYES)); for (const [at, , , k] of FLASHES) hot = max(hot, .3 * k * flash(t - at)); hot = max(hot, .28 * bump(t, ROAR, ROAR + .8)); if (t > HIT) hot = max(hot, .95 * exp(-(t - HIT) * 5), .22 * (1 - span(t, HIT + .6, LONG - .5))); return [span(t, 0, .45) * (1 - span(t, LONG - 1, LONG)), hot * (calm ? .4 : 1)]; }
const flash = q => q < 0 ? 0 : q < .05 ? q / .05 : max(exp(-(q - .05) * 13), .75 * exp(-abs(q - .17) * 26)); // twice, as they do

// The lens: [from, { eye, to }] in the same measure as WAY; between two of one shot it glides, a new shot begins with cut.
export const SHOTS = [
  [0, { cut: 1, eye: [-3.4, 1.5, -14.5], to: [.5, 5.4, 4] }], [2.3, { eye: [-2.9, 1.3, -13.6], to: [.5, 8.6, 5] }],
  [2.3, { cut: 1, eye: [-7.6, 1.6, -15], to: [-3, 14.4, 12] }], [5.3, { eye: [-6.4, 1.9, -13.6], to: [-2.6, 15.8, 11] }],
  [5.3, { cut: 1, eye: [-3.8, 12.6, -8.2], to: [.2, 18.3, 5.5] }], [RIDE + .1, { eye: [-3, 13.4, -6.4], to: [.4, 18.2, 5.5] }],
  [RIDE + .1, { cut: 1, eye: [7.5, 2.6, -20], to: [0, 9.6, 0] }], [TOP - .15, { eye: [3.5, 2.2, -21.5], to: [.3, 12, 0] }],
  [TOP - .15, { cut: 1, eye: [-6.8, 1.5, -13.8], to: [0, 16, -.5] }], [TOP + .2, { eye: [-6.7, 1.5, -13.9], to: [0, 14.5, 0] }], [HIT, { eye: [-6.5, 1.6, -14.2], to: [0, 4, 0] }], [LONG, { eye: [-6.2, 3.4, -14.9], to: [0, 3, 0] }]];
export const FAR = 1.5, NEAR = .62, CUTS = SHOTS.filter(s => s[1].cut).map(s => s[0]);
const q0 = V(), q1 = V();
export function lens(t, S, aspect, eye, to) {
  let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1][0] <= t) i++; const a = SHOTS[i], b = SHOTS[i + 1], m = S.side[i], at = ([x, y, z], out) => S.put(x * m, y, z, out); at(a[1].eye, eye); at(a[1].to, to);
  if (b && !b[1].cut) { const u = clamp((t - a[0]) / (b[0] - a[0])), k = b[0] === HIT ? u * u : smooth(u); eye.lerp(at(b[1].eye, q0), k); to.lerp(at(b[1].to, q0), k); }
  const full = 1 + (FAR - 1) * clamp((1.2 - aspect) / .75), room = mix(S.room[i], b && !b[1].cut ? S.room[i + 1] : S.room[i], b ? clamp((t - a[0]) / (b[0] - a[0])) : 0), k = min(full, room); S.wide = min(1.8, full / k); // a tall picture from further off; what there is no room for, a wider angle makes up
  if (k !== 1) { const y = eye.y; q1.subVectors(eye, to); eye.copy(to).addScaledVector(q1, k); if (y < S.foe.y + 5 * S.L) eye.y = y; }
  const least = S.ground(eye.x, eye.z, S.foe.y) + 1.1; if (eye.y < least) eye.y = least;
  return max(.35 * bump(t, ROAR, ROAR + .85), .22 * bump(t, TOP + .2, HIT + .1), t >= HIT ? exp(-(t - HIT) * 3.2) : 0);
}

export function createFinale(kit, S, given = null) {
  const W = given || createWyrm(kit), L = S.L, a = V(), b = V(), c = V(), d = V(), e = V(), u = V(), v = V(), look = V(), side = V(), up = V(), chest = V(), line = Array.from({ length: 34 }, V), rib = Array.from({ length: 7 }, V), spine = Array.from({ length: 65 }, V), fork = Array.from({ length: 6 }, V), pull = p => { const E = kit.camera.position, m = p.distanceTo(E); if (m > W.near) p.sub(E).multiplyScalar(W.near / m).add(E); return min(1, W.near / m); };
  W.load(); let head = 0; const place = (q, out) => S.at(head - q, out);
  // ---- a crooked line that creeps: only its part up to `grown` is there, its point the brightest
  function bolt(A, B, seed, w, k, grown = 1, twigs = 2, wild = 1) {
    if (k < .02 || grown <= .01) return; d.subVectors(B, A); const l = d.length() || 1; u.set(-d.z, .001, d.x).normalize(); v.crossVectors(d, u).normalize(); const n = max(6, min(kit.low ? 18 : 32, Math.round(l * .7) + 5)), amp = min(2.4 * L, .1 + l * .075) * wild; let m = 0;
    for (let i = 0; i < n; i++) { const q = i / (n - 1) * grown, y = min(1, min(q, 1 - q) * 6), z = i % 2 ? .35 : -.35; line[i].copy(A).addScaledVector(d, q).addScaledVector(u, y * amp * (noise(seed + i * 1.3) - .5 + z)).addScaledVector(v, y * amp * (noise(seed * 1.7 + i * 2.1) - .5)); }
    for (let j = 0; j < twigs; j++) { const i = 2 + floor(noise(seed + j * 5) * (n - 4)), h = noise(seed * 2 + j) * TAU, r = l * (.08 + .1 * noise(seed + j * 3)); a.copy(line[i]); b.set(a.x + sin(h) * r, a.y + (noise(seed + j) - .75) * r, a.z + cos(h) * r); for (let x = 0; x < 6; x++) { fork[x].lerpVectors(a, b, x / 5); if (x && x < 5) fork[x].y += (noise(seed + j * 7 + x) - .5) * r * .4; } for (const p of fork) pull(p); kit.style(BLUE, SKY, .7 * k, .8).ribbon('line', fork, 6, x => w * 1.6 * (1 - x * .8)); }
    let f = 1; for (let i = 0; i < n; i++) f = pull(line[i]); w *= f; kit.style(BLUE, BLUE, .32 * k, .85).ribbon('line', line, n, () => w * 8); kit.style(BLUE, SKY, .95 * k, .65).ribbon('line', line, n, () => w * 2.8); kit.style(SKY, WHITE, k, .85).ribbon('line', line, n, () => w * 1.2);
    if (grown < .995) { kit.style(BLUE, SKY, .6 * k, .9).board('glow', line[n - 1], 3.2 * L * f); kit.style(SKY, WHITE, k, .9).board('dot', line[n - 1], 1 * L * f); }
  }
  // ---- the clouds: heavy and dark; what flashes lights them from inside
  function clouds(t, k) {
    const n = kit.low ? 8 : 13; for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * 44, y = 19 + 13 * noise(i * 3.3) - abs(x) * .16, big = (15 + 8 * noise(i + 5)) * L; S.put(x + sin(t * .2 + i) * 1.4, y, 40 + 6 * noise(i), a); let hot = 0; for (const [at, fx, , p] of FLASHES) hot += p * flash(t - at) * exp(-(((x / 44 - fx) / .28) ** 2)); hot = min(1, hot + .3 * span(t, 3, SKIN) * noise(i + floor(t * 7)) + .5 * exp(-max(0, t - HIT) * 4) * (t > HIT ? 1 : 0));
      const f = pull(a); kit.style(0x070b14, 0x1a2438, .75 * k, 0).board('puff', a, big * 1.6 * f, big * .8 * f, (noise(i) - .5) * .5); if (hot > .03) kit.style(0x2b5fc0, 0xcfeaff, .6 * hot * k, .85).board('puff', a, big * 1.1 * f, big * .55 * f, noise(i)); }
  }
  // ---- single far flashes: one line from the cloud to behind the hills, there for a blink
  function far(t) { FLASHES.forEach(([at, x, h, p], i) => { const k = flash(t - at); if (k < .03) return; S.put(x * 36, 26 * h + 10, 44, c); S.put(x * 36 + (noise(i) - .5) * 14, -2, 46, e); bolt(c.clone(), e.clone(), i * 17 + 3 + (t - at > .11 ? 40 : 0), .2 * L * p, k * p, 1, 3); }); }
  // ---- from all sides of the sky towards one point: where its breast will be
  function creep(t) {
    const n = kit.low ? 6 : 9, k0 = 1 - span(t, SKIN - .3, SKIN + .4); if (t < JOIN || k0 < .02) return; place(13 * L, chest);
    for (let i = 0; i < n; i++) { const from = JOIN + i * .15, g = clamp((t - from) / 1.25); if (g <= 0) continue; const h = i / n * TAU + .5 * noise(i), r = 21 + 9 * noise(i + 3); S.put(sin(h) * r * 1.25, 16 + cos(h) * r * .62, 24 + 12 * noise(i + 7), c); const beat = floor(t * (g < 1 ? 5 : 11) + i * .37), blink = g < 1 ? 1 : .35 + .65 * noise(beat + i * 9); bolt(c.clone(), chest, i * 13.7 + (g < 1 ? 0 : beat % 5), .13 * L, k0 * blink, g * g * (1.6 - .6 * g), g < 1 ? 1 : 2, .9); }
    const lit = span(t, JOIN + 1, JOIN + 1.7) * k0; if (lit > .02) { a.copy(chest); const f = pull(a); kit.style(BLUE, SKY, .7 * lit, .9).board('glow', a, (7 + 2 * noise(floor(t * 13))) * L * f); kit.style(SKY, WHITE, lit, .9).board('star', a, 5 * L * f, undefined, floor(t * 9)); }
  }
  // ---- bones of light: first the spine both ways from the breast, then ribs out of it, legs with claws, the skull
  function frame(q) { place(q - .6, a); place(q + .6, b); d.subVectors(a, b).normalize(); side.crossVectors(Y, d); if (side.lengthSq() < 1e-3) side.set(1, 0, 0); side.normalize(); up.crossVectors(d, side); }
  function bones(t) {
    const gone = 1 - span(t, SKIN + .15, EYES + .1); if (t < 3.35 || gone < .02) return; const beat = floor(t * 12), g = smooth((t - 3.35) / .95), from = 13 * L * (1 - g), end = mix(13 * L, W.long * .96, g), n = kit.low ? 40 : 60, s = 2.1 * L, lit = gone * (.75 + .25 * noise(beat));
    for (let i = 0; i < n; i++) { const q = mix(from, end, i / (n - 1)); frame(q); place(q, spine[i]).addScaledVector(up, (.5 + .55 * (noise(i * 1.7 + beat % 4) - .5)) * s * .6).addScaledVector(side, .5 * s * (noise(i * 2.9 + beat % 4) - .5)); } let f = 1; for (let i = 0; i < n; i++) f = min(f, pull(spine[i]));
    kit.style(BLUE, BLUE, .4 * lit, .85).ribbon('line', spine, n, x => 2.6 * L * f * (1 - .7 * x)); kit.style(BLUE, SKY, lit, .7).ribbon('line', spine, n, x => .8 * L * f * (1 - .7 * x)); kit.style(SKY, WHITE, lit, .9).ribbon('line', spine, n, x => .32 * L * f * (1 - .7 * x));
    const arc = (q, w, grown, seed) => { for (const m of [-1, 1]) { frame(q); place(q, c); for (let j = 0; j < 7; j++) { const x = j / 6 * grown * 2.5; rib[j].copy(c).addScaledVector(side, m * s * w * (sin(x) + .12 * (noise(seed + j + beat % 3) - .5))).addScaledVector(up, s * w * (.55 * cos(x) + .1 * (noise(seed * 2 + j) - .5))).addScaledVector(d, -.35 * s * x * w); } let r = 1; for (const p of rib) r = pull(p); kit.style(BLUE, SKY, .9 * lit, .75).ribbon('line', rib, 7, x => .34 * L * r * (1 - .75 * x)); kit.style(SKY, WHITE, .9 * lit, .9).ribbon('line', rib, 7, x => .13 * L * r * (1 - .75 * x)); } };
    const many = kit.low ? 11 : 17; for (let i = 0; i < many; i++) { const q = (4.5 + i * (kit.low ? 3 : 1.95)) * L, r = smooth((t - 3.8 - abs(q - 13 * L) * .022) / .4); if (r > .02 && q < W.long * .8) arc(q, 1.15 * (1 - .55 * q / W.long), r, i * 3); }
    const claw = smooth((t - 4.35) / .4); if (claw > .02) for (const q of [.25, .56]) for (const m of [-1, 1]) { frame(q * W.long); place(q * W.long, c); const w = s * (1.25 - .5 * q), knee = e.copy(c).addScaledVector(side, m * w * 1.5).addScaledVector(up, -w * .9).addScaledVector(d, -.5 * w); bone(c, knee, claw * 2, .3, lit, q + m); if (claw > .5) { const paw = look.copy(knee).addScaledVector(side, m * w * .35).addScaledVector(up, -w * 1.05).addScaledVector(d, w * 1.1); bone(knee, paw, claw * 2 - 1, .24, lit, q * 3 + m); if (claw > .9) for (let j = -1; j < 2; j++) { b.copy(paw).addScaledVector(side, j * w * .42).addScaledVector(up, -w * .45).addScaledVector(d, w * .6); bone(paw, b.clone(), 1, .16, lit, j); } } }
    const face = smooth((t - 4.3) / .45); if (face > .02) skull(t, face, lit);
  }
  function bone(A, B, grown, w, k, seed) { const n = 5; grown = clamp(grown); for (let j = 0; j < n; j++) { const x = j / (n - 1); rib[j].lerpVectors(A, B, x * grown); if (j && j < n - 1) rib[j].addScaledVector(up, .25 * L * (noise(seed + j * 3) - .5)); } let f = 1; for (let j = 0; j < n; j++) f = pull(rib[j]); kit.style(BLUE, SKY, .9 * k, .75).ribbon('line', rib, n, x => w * L * f * (1 - .5 * x)); kit.style(SKY, WHITE, k, .9).ribbon('line', rib, n, x => w * .4 * L * f * (1 - .5 * x)); }
  const SKULL = [[[0, .5, -.5], [0, .42, .5], [0, .1, 1.35]], [[.34, .3, .1], [.36, .12, .7], [.1, -.05, 1.35]], [[.36, -.1, 0], [.3, -.52, .5], [.08, -.62, 1.15]], [[.3, .5, -.1], [.62, 1.05, -.45], [.95, 1.75, -.6]], [[.36, .3, -.2], [.85, .5, -.7], [1.3, .75, -1.2]]]; // brow, cheek, jaw, antler, crest; in sizes of its head
  function skull(t, g, k) { eyeline(t, look); side.crossVectors(Y, look).normalize(); up.crossVectors(look, side); place(0, c); for (const l of SKULL) for (const m of l[0][0] ? [-1, 1] : [1]) { const p = l.map(([x, y, z]) => V().copy(c).addScaledVector(side, m * x * W.size).addScaledVector(up, y * W.size).addScaledVector(look, z * W.size)); bone(p[0], p[1], g * 2, .24, k, x0(l)); if (g > .5) bone(p[1], p[2], g * 2 - 1, .18, k, x0(l) + 4); } }
  const x0 = l => l[1][1] * 9;
  // ---- where it looks: at you while it is born and roars, along its way from then on; its head bends down the way before the rest does
  function eyeline(t, out) { S.at(head + 1.2 * L, u); S.at(head - .8 * L, v); u.sub(v).normalize(); const own = 1 - span(t, RIDE - .1, RIDE + .5); if (own > 0) { lens(min(t, RIDE), S, kit.camera.aspect || 1, e, v); e.sub(place(0, v)).normalize(); e.y -= .12 * bump(t, ROAR - .35, ROAR + .1); u.lerp(e, own); } return out.copy(u).normalize(); }
  // ---- the blow, and the ground that is lit from below
  function blow(t) {
    const q = t - HIT; if (q < 0) return; const f = S.foe, x = f.x, y = f.y, z = f.z, calm = kit.reduced ? .45 : 1, open = span(q, 0, .14), die = 1 - span(q, 1.15, 1.8), r = 9.5 * L, beat = floor(t * 14), pulse = .7 + .3 * sin(q * 21) * exp(-q) + .15 * (noise(beat) - .5);
    kit.style(0x020306, 0x05070c, .95 * die, 0).flat('t_crack', x, y, z, r * mix(.3, 1, open), 1.3, .06); kit.style(BLUE, 0xd8f7ff, die * pulse, .85, .3).flat('t_crack', x, y, z, r * mix(.3, 1, open), 1.3, .09); kit.style(BLUE, SKY, .7 * die * pulse, .85).flat('glow', x, y, z, 11 * L * open, 0, .05);
    const n = kit.low ? 7 : 12; for (let i = 0; i < n; i++) { const h = i / n * TAU + .4 * noise(i), l = (1.6 + 5.6 * noise(i + 4)) * L, k = die * span(q, .04 + .05 * noise(i), .2 + .1 * noise(i)) * (.55 + .45 * noise(beat + i * 3)); a.set(x + sin(h) * l, 0, z + cos(h) * l); a.y = kit.ground(a.x, a.z, y); b.copy(a); b.x += sin(h) * 1.2 * L; b.z += cos(h) * 1.2 * L; b.y += (5 + 7 * noise(i + 8)) * L * (1 - .3 * span(q, .3, 1.4)); kit.style(BLUE, 0xbfeaff, .5 * k * calm, .9).beam('streak', a, b, 1.1 * L, 2.6 * L); } // light that stands up out of the cracks
    const o = clamp(q / .7), w = 17 * L * (1 - (1 - o) ** 2) + .4; if (o < 1) { kit.style(BLUE, WHITE, 1 - o, .8).hoop('wave', x, y, z, max(.1, w - 2.4 * L), w, { h0: .06, h1: 1.1 * L * (1 - o) + .06, times: 7, from: 1 }); kit.style(SKY, WHITE, .9 * (1 - o), .85).hoop('line', x, y, z, max(.05, w - .4), w + .1, { times: 5 }); }
    const white = exp(-q * 11) * calm; if (white > .02) { a.set(x, y + 2 * L, z); kit.style(0xbfe6ff, WHITE, .9 * white, .8).board('glow', a, 17 * L); } if (q < .45) { a.set(x, y + 1 * L, z); kit.style(SKY, WHITE, exp(-q * 7) * calm, .9).board('star', a, 11 * L * (.8 + q), undefined, .4); }
    const down = 9.8 * 1.3, m = kit.low ? 12 : 24; for (let i = 0; i < m; i++) { const h = i * 2.399, s = (3 + 5 * noise(i)) * L, vy = (7 + 7 * noise(i + 9)) * L ** .5; const py = 1 + vy * q - .5 * down * q * q; if (py < 0 && q > .3) continue; a.set(x + sin(h) * (1.2 * L + s * q), y + py, z + cos(h) * (1.2 * L + s * q)); kit.style(0x141a26, 0x6fa0d0, die, 0).board('b_rock', a, (.35 + .55 * noise(i + 3)) * L, undefined, i + q * 5); } // stones, their undersides lit
    for (let i = 0; i < (kit.low ? 5 : 9); i++) { const h = i / 9 * TAU * (kit.low ? 1.8 : 1), l = (2 + 6 * (1 - exp(-q * 2.2))) * L; a.set(x + sin(h) * l, y + (.8 + .9 * q) * L, z + cos(h) * l); kit.style(0x101827, 0x55729c, .42 * die * span(q, 0, .15), .1).board('puff', a, (3 + 3.4 * q) * L, undefined, i + q * .3); }
    kit.light(0x74c4ff, .9 * die, a.set(x, y + .4, z), .15);
  }
  function draw(t) {
    if (t < 0 || t >= LONG) return done(); head = headAt(t, S); const cam = kit.camera.position; W.near = hypot(cam.x - S.foe.x, cam.y - S.foe.y - S.top, cam.z - S.foe.z) + 3 * L * mix(1, 5.2, span(t, RIDE - .3, RIDE)); if (S.flat < 1 && t < RIDE + .6) W.near = min(W.near, 7 * L); /* as far as its prey, and round it: it goes behind the giant, but stands before hills and roofs */
    W.size = 3.1 * L; W.thick = 1.8 * L; W.long = 56 * L; const k = dark(t)[0]; clouds(t, k); far(t); creep(t); bones(t); if (t > SKIN - .05) {
      const beat = noise(floor(t * 12)), fall = span(t, TOP, HIT); eyeline(t, look); W.lay((q, out) => S.at(head - q, out), look, t, t >= HIT ? S.foe.y - .05 : -1e5); W.wave = (.35 + .65 * span(t, SKIN, SKIN + 1)) * (1 - .85 * fall);
      W.k = span(t, SKIN, EYES + .1); W.eyes = span(t, EYES, EYES + .28) * (1 + .2 * bump(t, ROAR, ROAR + .8)); W.lit = span(t, SKIN, SKIN + .3) * (.65 + .35 * beat) + .7 * bump(t, ROAR, ROAR + .9) + .8 * fall; W.hot = .5 * exp(-abs(t - SKIN - .5) * 3) + .6 * bump(t, ROAR, ROAR + .9) + fall; W.jaw = t > ROAR - .25 && t < RIDE + .3 ? .95 * span(t, ROAR - .2, ROAR + .08) * (1 - span(t, RIDE - .1, RIDE + .3)) + .04 * sin(t * 47) * bump(t, ROAR, ROAR + .8) : .7 * span(t, TOP - .1, TOP + .2) * (1 - span(t, HIT - .1, HIT)); W.step(0);
    } else W.hide();
    if (t > ROAR && t < ROAR + .9 && !kit.reduced) for (let i = 0; i < 3; i++) { const q = (t - ROAR - i * .14) / .5; if (q <= 0 || q >= 1) continue; eyeline(t, look); place(0, a).addScaledVector(look, (3 + 5 * q) * L); const f = pull(a); kit.style(BLUE, SKY, .32 * (1 - q), .8).board('glow', a, (5 + 14 * q) * L * f); } // its breath
    blow(t);
  }
  function done() { W.clear(); }
  return { draw, done, get wyrm() { return W; }, get ready() { return W.ready; }, dispose() { if (given) W.clear(); else W.dispose(); } };
}
