// ECHO ISLES, Tuantuan: the living snowman. ONE gourd of packed snow with a rice bowl for a hat. To who leads him he is what a princess is who walks along
// (tales/figure.js), and he can do more. He never fights, he is nobody's target and he stands in no list.
//   const T = createPal(K)      there at once; his shape comes later (`await T.ready` -> did it?)
//   T.place(x, y, z, yaw) every picture: he hops when he is slow and rolls up when he has to be quick · T.update(dt) after it
//   T.do('look' | 'wave' | 'sit' | 'slide' | 'hide' | …, { then }) · T.stop() · T.face(name | null) · T.quiet = true: no habits (somebody speaks)
//   T.land = 'isles' | 'skerry' | 'peak' | …, T.warm = true: what he finds, and whether he makes iced tea
//   T.pop() -> Promise   T.ball(on | null)   T.sneeze()   T.offer('pebble' | 'leaf' | 'shell' | 'tea' | 'feather')   T.voice(name)
//   T.bowl(k) lifted off his head   T.give(k, gone) holds out the ice feather   T.sad(k)   T.sing(k)       0..1 each, from outside, without a memory
//   K: { w, look, audio, me, tier, still, land } (more is not needed)
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { bytes, once } from '../../fetch.js';
import { readPack } from '../beasts.js';
import { createSkin, shapeOf } from '../beasts/_skin.js';
import { Frame } from '../beasts/_move.js';
import { createFace } from './pal_face.js';
import { createThings, FINDS } from './pal_things.js';
import { ACTS, IDLES } from './pal_acts.js';
import { createVoice } from './pal_voice.js';

const here = p => new URL(p, import.meta.url).href, { sin, cos, PI, min, max, abs, hypot, exp } = Math, TAU = PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, wrap = a => a - TAU * Math.round(a / TAU);
// what his body can do. up/side/front: where the hips are; sq: flat and wide; arms: u up, f to the front, b c the same for the hands (l his left)
export const CH = ['up', 'side', 'front', 'pitch', 'roll', 'turn', 'sq', 'cp', 'cr', 'ct', 'hp', 'hr', 'ht', 'hd', 'hf', 'hb', 'hq', 'lu', 'lf', 'lb', 'lc', 'ru', 'rf', 'rb', 'rc', 'ly', 'lz', 'lp', 'ry', 'rz', 'rp', 'bu', 'bp', 'br', 'bt', 'big', 'twig', 'end'];
const AT = Object.fromEntries(CH.map((k, i) => [k, i])), N = CH.length;
export const FAST = 3.2, SLOW = 2.4, HEIGHT = 1.05; // from FAST on he rolls, below SLOW he stands up again
const R_BALL = .335; // as much snow as he has standing up

async function openPack(raw) {
  let b = new Uint8Array(raw); if (b[0] === 0x1f && b[1] === 0x8b) b = typeof DecompressionStream === 'function' ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : THREE.gunzipSync(b); return readPack(b).find(Boolean);
}
// big soft pats of snow: the light runs over his two bellies as over two balls, whatever the triangles do
const BELLY = { head: [0, .745, .004, .234, .208, .224, .72], hips: [0, .305, -.003, .336, .290, .317, .62] };
const PRESS = [[.205, .335, .215, .125, .013], [-.150, .215, .255, .110, .012], [-.285, .400, -.090, .125, .013], [.120, .300, -.275, .130, .014]]; // where a big hand pressed him (made/snow_pal.py): the light must feel it too
function round(f) {
  const { P, N, J, M } = f.geo; for (let i = 0; i < P.length / 3; i++) { const b = BELLY[f.bones[J[i * 4]]?.[0]]; if (!b || M[i * 4 + 1] > 8) continue; let x = (P[i * 3] - b[0]) / b[3], y = (P[i * 3 + 1] - b[1]) / b[4], z = (P[i * 3 + 2] - b[2]) / b[5]; if (hypot(x, y, z) > 1.35) continue; x /= b[3]; y /= b[4]; z /= b[5]; const l = hypot(x, y, z) || 1, k = b[6], X = N[i * 3] / 127 * (1 - k) + x / l * k, Y = N[i * 3 + 1] / 127 * (1 - k) + y / l * k, Z = N[i * 3 + 2] / 127 * (1 - k) + z / l * k;
    for (const [cx, cy, cz, r, d] of PRESS) { const u = P[i * 3] - cx, v = P[i * 3 + 1] - cy, w = P[i * 3 + 2] - cz, s = 3.2 * 4 * d / (r * r) * exp(-2 * (u * u + v * v + w * w) / (r * r)); X -= u * s; Y -= v * s; Z -= w * s; } const m = 127 / (hypot(X, Y, Z) || 1); N[i * 3] = X * m; N[i * 3 + 1] = Y * m; N[i * 3 + 2] = Z * m; }
}
// where every point lies when he is rolled up (pal_face.js, MOVE): straight out from his middle onto the ball
function ballOf(f, g) {
  const { P, J, W } = f.geo, n = P.length / 3, o = new Float32Array(n * 8), name = i => f.bones[i][0]; for (let i = 0; i < n; i++) {
    const a = name(J[i * 4]), x = P[i * 3], y = P[i * 3 + 1] - .42, z = P[i * 3 + 2], l = hypot(x, y, z) || 1, mark = a === 'chest' && W[i * 4 + 1] === 1 && name(J[i * 4 + 1]) === 'hips'; let limb = false; for (let k = 0; k < 3; k++) if (W[i * 4 + k] && name(J[i * 4 + k])[0] === 'p') limb = true;
    const kind = a === 'x_bowl' || a === 'x_twig' ? 0 : a === 'hl1' || a === 'hr1' ? 3 : limb || a === 'x_nose' ? 2 : mark || a === 'x_bell' || a === 'x_end' ? 4 : 1, r = kind === 1 ? R_BALL : kind === 4 ? R_BALL + clamp((l - (mark ? .245 : .262)) * .5, .001, .030) : 0, t = [x / l * r, .30 + y / l * r, z / l * r, kind]; o.set(t, i * 4); o.set(t, (n + i) * 4);
  } g.setAttribute('pfT', new THREE.BufferAttribute(o, 4)); return g;
}
async function pictureOf(web) { const b = await createImageBitmap(new Blob([web], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; once(t).needsUpdate = true; return t; }

export function createPal(K, { get = bytes, picture = pictureOf } = {}) {
  const look = K.look || K.w.look, scene = K.w.scene, root = new THREE.Group(), body = new THREE.Group(), things = createThings(look, scene), voice = createVoice(K); root.name = 'Tuantuan'; root.add(body); scene.add(root);
  const P = new Float32Array(N), carry = new Float32Array(N), out = new Float32Array(N), add = (k, v) => { P[AT[k]] += v; }, me = () => K.me?.p || K.me?.at || K.me?.position || K.me || null;
  let form = null, mesh = null, mat = null, face = null, frame = null, level = 0, line = true, dead = false, veil = 1, B = null, bones = 0, moved = false;
  // where he is, how fast, what swings behind
  let px = 0, py = 0, pz = 0, yaw = 0, v = 0, asked = 0, phase = 0, going = 0, fresh = true, t = Math.random() * 20, breath = 0, dyaw = 0, lean = 0;
  const lag = [{ k: 230, c: 11, o: new Float64Array(6) }, { k: 95, c: 3.6, o: new Float64Array(6) }], L = [0, 0, 0], M = [0, 0, 0];
  let rolling = 0, boots = 0, ballOn = null, inBall = false, angle = 0, spin = 0, spinV = 0, lastHop = 0;
  // what he does
  let act = null, name = '', time = 0, then = null, loop = false, blend = .12, feel = '', forced = null, seen = null, mood = '', floats = false, floatK = 0, sadK = 0, bowlK = 0, giveK = 0, gone = false, singK = 0, quiet = false, wait = 9 + Math.random() * 7, idle = 3, last = '', tell = [], stood = 0, sx = 0, sz = 0, flower = null;
  const bowl = { w: 0, x: 0, y: 0, z: 0, q: new THREE.Quaternion(), px: 0, py: 0, pz: 0, pq: new THREE.Quaternion(), hold: 0, ox: 0, oy: 0, oz: 0, oq: new THREE.Quaternion() }, held = { id: '', w: 0, x: 0, y: 0, z: 0, s: 1, r: 0 }, tail = { w: 0 };
  const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), W = new THREE.Vector3(), MX = new THREE.Matrix4(), MY = new THREE.Matrix4(), S1 = new THREE.Vector3(1, 1, 1);

  const S = { // what an action gets
    get t() { return t; }, add, both(u, f = 0, b = 0, c = 0) { add('lu', u); add('ru', u); add('lf', f); add('rf', f); add('lb', b); add('rb', b); add('lc', c); add('rc', c); },
    face(n, k = 1) { feel = n; S.much = k; }, much: 1, look: null, still: !!K.still, dir: 1, id: '',
    bowl(w, x, y, z, a = 0, b = 0, c = 0) { bowl.w = w; bowl.x = x; bowl.y = y; bowl.z = z; bowl.q.setFromEuler(E.set(a, b, c)); },
    hold(id, w, x = 0, y = 0, z = 0, s = 1, r = 0) { held.id = id; held.w = w; held.x = x; held.y = y; held.z = z; held.s = s; held.r = r; }, // w 1: between his hands, 0: at x y z
    tail(w) { tail.w = w; }, voice: n => voice.say(n, root.position), puff(x, y, z, n, o) { const s = sin(yaw), c = cos(yaw); if (veil > .5) things.puff(px + x * c + z * s, py + y, pz - x * s + z * c, n, o); }, shift(ax) { angle = ax; },
  };
  function start(k, o = {}) { const a = ACTS[k]; if (!a) return false; stop(); act = a; name = k; time = 0; then = o.then || null; loop = !!a.loop; S.id = o.id || ''; S.dir = o.dir || (Math.random() < .5 ? -1 : 1); blend = a.blend || .12; S.said = 0; return true; }
  function stop() { const f = then; for (let i = 0; i < N; i++) carry[i] = out[i]; carry[AT.turn] = wrap(carry[AT.turn]); moved = true; if (bowl.hold < .01 && act) { bowl.hold = 1; bowl.ox = bowl.px; bowl.oy = bowl.py; bowl.oz = bowl.pz; bowl.oq.copy(bowl.pq); } act = null; name = ''; then = null; feel = ''; S.look = null; S.hold('', 0); f?.(); }

  // ---------------------------------------------------------------- one picture of his body
  function pose(dt) {
    P.fill(0); bowl.w = 0; tail.w = 0; held.id = ''; feel = ''; S.look = null; breath += dt * (1.5 + sadK * .4); const b = sin(breath); add('sq', b * .012); add('hd', b * .004); add('lu', b * .03 - .05); add('ru', b * .03 - .05); add('hr', sin(t * .53) * .02);
    // hop and shuffle: both boots, one a little before the other; the weight goes from side to side
    const w = going * (1 - rolling); if (w > .001) {
      const u = phase % 1, side = (phase | 0) % 2 ? 1 : -1, air = clamp((u - .20) / .62), hop = 4 * air * (1 - air), big = clamp(v / 2.6, .28, 1), crouch = u < .20 ? sin(u / .20 * PI) : u > .82 ? sin((u - .82) / .18 * PI) * .7 : 0;
      add('up', w * (hop * .115 * big - crouch * .030 * big)); add('sq', w * (crouch * .16 * big - hop * .05)); add('roll', w * side * hop * -.10); add('pitch', w * (.05 + .10 * big) * (.5 + .5 * hop)); add('turn', w * side * hop * .09); add('hr', w * side * hop * .12);
      const k = (q, y) => { const a = clamp((u - q) / .60), h = sin(a * PI); add(y + 'y', w * h * .055 * big); add(y + 'z', w * (a < 1 && a > 0 ? cos(a * PI) * -.075 * big : 0)); add(y + 'p', w * (h * .35 * big)); }; k(side > 0 ? .12 : .22, 'l'); k(side > 0 ? .22 : .12, 'r');
      S.both(w * (.25 + hop * .55 * big), w * -.1, w * hop * .3); if (u < lastHop && w > .5 && v > 1.2) S.puff(0, .02, .05, 2, { size: .035, up: .4, wide: .5, life: .4 }); lastHop = u;
    }
    if (floatK > .001) { const f = floatK, s = sin(t * 1.7); add('up', f * .10); S.both(f * 1.62, f * .30, f * .50, f * .1); add('bu', f * .115); add('roll', f * s * .10); add('pitch', f * -.06); add('ly', f * -.02 + f * .02 * sin(t * 5)); add('ry', f * -.02 - f * .02 * sin(t * 5)); add('lp', f * .5); add('rp', f * .5); add('br', f * -s * .06); S.face('glad'); }
    if (act) { act.f(time, S); if (S.said < (act.ev?.length || 0) && time >= act.ev[S.said][0]) act.ev[S.said++][1](S); }
    // from outside
    if (singK > .001) { const k = singK, s = sin(t * 2.1); add('roll', k * s * .05); add('hr', k * s * .10); add('hp', k * -.16); S.both(k * (.45 + .12 * sin(t * 4.2)), k * .55); if (!feel || k > .5) S.face('sing'); }
    if (bowlK > .001) { const k = soft(bowlK), o = soft(bowlK * 2.4); add('bu', k * .17); S.both(o * 1.75, o * .22, o * .35); add('hp', k * -.05); add('bp', k * -.10); if (!feel) S.face(k > .3 ? 'proud' : 'calm'); }
    if (giveK > .001) { const k = soft(giveK); S.both(k * .32, k * 1.12, k * .10, k * .25); add('pitch', k * .06); add('hp', k * -.12); if (!gone) S.hold('feather', soft(giveK * 1.6), 0, 1.0, .02, clamp(giveK * 4), 0); if (!feel || feel === 'calm') S.face('glad'); }
    if (sadK > .001) { const k = soft(sadK); add('big', -.13 * k); add('sq', .10 * k); add('hp', .13 * k); add('hd', -.008 * k); add('bu', -.040 * k); add('bp', .13 * k); add('br', .05 * k); add('lu', -.30 * k); add('ru', -.30 * k); add('lf', .55 * k); add('rf', .55 * k); add('twig', .75 * k); add('lz', .012 * k); if (k > .4 && !['sneeze', 'pop'].includes(name)) S.face('sad', k); }
    // he looks at somebody
    const g = S.look || seen; let gx = sin(t * .31) * .25, gy = 0, on = 0; if (g) { const X = g[0] - px, Z = g[2] - pz, s = sin(yaw), c = cos(yaw), x = X * c - Z * s, z = X * s + Z * c, d = hypot(x, z); if (d > .2) { gx = Math.atan2(x, z); gy = clamp(Math.atan2(g[1] - py - .78, d), -.8, .9); on = 1; } }
    if (!on && !act && !w) { const m = me(); if (m) { const X = m.x - px, Z = m.z - pz, d = hypot(X, Z); if (d < 7 && d > .3) { const s = sin(yaw), c = cos(yaw); gx = Math.atan2(X * c - Z * s, X * s + Z * c); gy = Math.atan2(max(.5, (m.y ?? py) - py + 1.35) - .78, d); on = .8; } } }
    if (abs(gx) > 2.2) { gx = 0; gy = 0; } const ht = clamp(gx, -.95, .95) * (on || .5) * (1 - rolling), hp = -clamp(gy, -.45, .55) * on * (1 - rolling), q = 1 - exp(-dt * 7); L[0] += (ht - L[0]) * q; L[1] += (hp - L[1]) * q; add('ht', L[0] * .72); add('ct', L[0] * .22); add('hp', L[1] * .8);
    if (face) { face.gaze[0] += (clamp((gx - L[0]) * .03 + L[0] * .004, -.0095, .0095) - face.gaze[0]) * min(1, dt * 16); face.gaze[1] += (clamp((gy * on + L[1]) * .03 + gy * .006 - sadK * .004, -.009, .009) - face.gaze[1]) * min(1, dt * 16); }
    // what he did before ebbs away
    if (moved) { for (let i = 0; i < N; i++) carry[i] -= P[i]; moved = false; } const e = exp(-dt / blend); for (let i = 0; i < N; i++) { carry[i] *= e; out[i] = P[i] + carry[i]; } bowl.hold *= exp(-dt * 9);
  }
  function swing(dt) { // the small belly comes a little later than the big one; bell, cord and twig later still
    const c = cos(yaw), s = sin(yaw), y = py + out[AT.up], f = [px, y, pz], n = dt > .02 ? 3 : 2, h = dt / n; lag.forEach((l, j) => { const o = l.o; if (fresh || hypot(o[0] - px, o[2] - pz) > .6) { o[0] = px; o[1] = y; o[2] = pz; o[3] = o[4] = o[5] = 0; } for (let k = 0; k < n; k++) for (let i = 0; i < 3; i++) { const a = -l.k * (o[i] - f[i]) - l.c * (o[i + 3] - vel[i]); o[i + 3] += a * h; o[i] += o[i + 3] * h; } const x = o[0] - px, z = o[2] - pz, r = j ? M : L3; r[0] = clamp(x * c - z * s, -.09, .09); r[1] = clamp(o[1] - y, -.07, .07); r[2] = clamp(x * s + z * c, -.09, .09); });
  }
  const L3 = [0, 0, 0], vel = [0, 0, 0]; let was = 0;
  const gq = [], gp = [], gs = [], qq = [];
  function limb(u, f, s) { return Q.setFromEuler(E.set(0, -f * s, u * s, 'YZX')); }
  function skeleton() {
    const o = out, A = AT, r = rolling, big = 1 + o[A.big]; body.scale.setScalar(big); const sq = o[A.sq] * (1 - r), wide = 1 + sq * .55, tall = 1 - sq, HB = 1 + o[A.hb];
    for (let i = 0; i < bones; i++) {
      const [n, p] = B[i], g = gp[i], q = qq[i], s = gs[i]; q.identity(); V.set(0, 0, 0); s.set(1, 1, 1); let sign = n[1] === 'l' ? 1 : -1;
      if (n === 'hips') { q.setFromEuler(E.set(o[A.pitch] * (1 - r) + angle, o[A.turn], o[A.roll] * (1 - r), 'YXZ')); V.set(o[A.side], o[A.up] * (1 - r) - (1 - tall) * .27 * (1 - r), o[A.front]); s.set(wide, tall, wide); }
      else if (n === 'chest') { q.setFromEuler(E.set(o[A.cp] * (1 - r), o[A.ct], o[A.cr], 'YXZ')); V.set(0, r * -.105, 0); s.set(1 + r * .52 + sq * .3, 1 + r * .2, 1 + r * .52 + sq * .3); }
      else if (n === 'head') { const k = 1 - r; q.setFromEuler(E.set((o[A.hp] + L3[2] * 2.6) * k, o[A.ht] * k, (o[A.hr] - L3[0] * 2.6) * k, 'YXZ')); V.set(0, (o[A.hd] + L3[1] * .55) * k - r * .245, o[A.hf] * k + r * .055); const hq = o[A.hq] - L3[1] * 1.6 * k; s.set((HB + hq * .5) * (1 + r * .22), (HB - hq) * (1 + r * .10), (HB + hq * .5) * (1 + r * .22)); }
      else if (n === 'x_bowl') { q.setFromEuler(E.set(o[A.bp], o[A.bt], o[A.br], 'YXZ')); V.set(0, o[A.bu], 0); }
      else if (n === 'x_twig') { q.setFromEuler(E.set(o[A.twig] - M[2] * 4, 0, M[0] * 5 + sin(t * 1.9) * .03, 'YXZ')); }
      else if (n[0] === 'p' && n[2] === '1') { q.copy(limb(o[A[n[1] + 'u']] * (1 - r), o[A[n[1] + 'f']] * (1 - r) + r * .9, sign)); const k = max(.001, 1 - r); s.set(k, k, k); V.set(-sign * r * .12, 0, 0); }
      else if (n[0] === 'p') { q.copy(limb(o[A[n[1] + 'b']] * (1 - r) + L3[1] * 3 * (1 - r), o[A[n[1] + 'c']] * (1 - r), sign)); const k = max(.001, 1 - r), far = clamp((o[A[n[1] + 'u']] - 1.15) / .55) * .15 * (1 - r); s.set(k, k, k); V.set(sign * .84, -.50, .22).multiplyScalar(far); } // packed snow gives: to reach his hat his arm grows a little
      else if (n[0] === 'h') { q.setFromEuler(E.set(o[A[n[1] + 'p']] * (1 - r), 0, 0, 'YXZ')); V.set(0, o[A[n[1] + 'y']] * (1 - r) * 1, o[A[n[1] + 'z']] * (1 - r)); const k = max(.001, 1 - boots); s.set(k, k, k); }
      else if (n === 'x_bell') q.setFromEuler(E.set(min(.06, -M[2] * 5) * (1 - r), 0, M[0] * 6 * (1 - r), 'YXZ')); // forward it swings free, inward lies his belly
      else if (n === 'x_end') q.setFromEuler(E.set((-M[2] * 5 - going * .25 + o[A.end]) * (1 - r), 0, M[0] * 5 * (1 - r), 'YXZ'));
      if (p < 0) { g.copy(rest[i]).add(V); gq[i].copy(q); if (n === 'hips' && r > 0) { g.y += (R_BALL - .30) * r; } }
      else { g.copy(rest[i]).sub(rest[p]); g.multiply(gs[p]); g.add(V).applyQuaternion(gq[p]).add(gp[p]); gq[i].copy(gq[p]).multiply(q); }
      if (n[0] === 'h' && n !== 'hips' && n !== 'head' && !r) { // boots stay on the ground when his body only leans, bends or turns
        const k = clamp(1 - o[A.up] * 6) * (floats || name === 'slide' ? 0 : 1); W.copy(rest[i]).add(V); g.lerp(W, k); gq[i].slerp(q, k);
      }
      if (n === 'x_bowl') {
        let k = bowl.w; if (k > 0) { g.lerp(W.set(bowl.x, bowl.y, bowl.z), k); gq[i].slerp(bowl.q, k); }
        if (r > 0) { spinQ.setFromEuler(E.set(sin(spin * 1.3) * .07, spin, cos(spin * 1.1) * .07 - .06, 'YXZ')); const u = soft(r * 1.7), lift = sin(PI * min(1, r)) * .17; g.lerp(W.set(L3[0] * .5, .566 + max(0, sin(angle * 2)) * .012 + abs(L3[1]) * .3, -.02 + L3[2] * .4), u); g.y += lift; gq[i].slerp(spinQ, u); } // while he tucks in his hat hops up: the snow never swallows it
        if (bowl.hold > .002) { g.lerp(W.set(bowl.ox, bowl.oy, bowl.oz), bowl.hold); gq[i].slerp(bowl.oq, bowl.hold); } bowl.px = g.x; bowl.py = g.y; bowl.pz = g.z; bowl.pq.copy(gq[i]);
      }
      if (n === 'x_end' && tail.w > 0) { g.lerp(W.set(.335, .012, .10), tail.w); gq[i].slerp(Q2.setFromEuler(E.set(1.42, 1.9, 0, 'YXZ')), tail.w); }
      MX.compose(g, gq[i], s); MY.makeTranslation(-rest[i].x, -rest[i].y, -rest[i].z); MX.multiply(MY).toArray(frame.boneMatrices, i * 16);
    }
    frame.fresh = true;
  }
  const spinQ = new THREE.Quaternion(), rest = [];
  function hand(i, V) { V.set(i ? -.40 : .40, .405, .125).sub(rest[ix[i ? 'pr2' : 'pl2']]).applyQuaternion(gq[ix[i ? 'pr2' : 'pl2']]).add(gp[ix[i ? 'pr2' : 'pl2']]); return V; }
  const ix = {}, H1 = new THREE.Vector3(), H2 = new THREE.Vector3(); let shown = null;
  function carryThing() {
    const id = held.id; if (shown && shown.name !== 'snow ' + id) { shown.visible = false; shown = null; } if (!id || !bones) return; shown = things.get(id, body); shown.visible = held.s > .02 && veil > .4; hand(0, H1); hand(1, H2); H1.lerp(H2, .5); const w = held.w; H1.z += .035; H1.y += id === 'tea' ? .045 : id === 'feather' ? -.065 * w : .035; if (id === 'feather') H1.z += .05;
    shown.position.set(held.x + (H1.x - held.x) * w, held.y + (H1.y - held.y) * w, held.z + (H1.z - held.z) * w); shown.rotation.set(id === 'tea' ? 0 : -.25 * w, held.r + (id === 'feather' ? sin(t * .9) * .25 : 0), id === 'feather' ? -.62 * w : 0); shown.scale.setScalar(max(.001, held.s) * (id === 'feather' ? 1.5 : 1.3));
  }

  const T = {
    root, r: .34, h: HEIGHT, id: 'pal', name: 'Tuantuan', get yaw() { return yaw; }, get busy() { return !!act && !act.calm; }, get what() { return name; }, get floats() { return floats; }, get rolls() { return inBall; }, get there() { return !!mesh; }, get speed() { return v; }, land: K.land || '', warm: false,
    get quiet() { return quiet; }, set quiet(on) { quiet = !!on; if (quiet && act?.habit) stop(); }, get next() { return wait; }, set next(s) { wait = s; }, // when his next habit comes
    get calls() { if (!mesh || !body.visible || veil < .01) return things.count()[0]; return 1 + things.count()[0]; }, get tris() { const c = things.count()[1]; if (!mesh || !body.visible || veil < .01) return c; const r = form.ranges[min(level, form.ranges.length - 1)]; return c + (line ? r[2] : r[1]) / 3; }, get level() { return level; },
    place(x, y, z, a = yaw) { if (hypot(x - px, z - pz) > 3 || abs(y - py) > 4) fresh = true; px = x; py = y; pz = z; yaw = a; root.position.set(x, y, z); root.rotation.y = a; return T; },
    walk(s = 0) { asked = s || 0; return T; }, fade(k) { veil = clamp(k); body.visible = veil > .01; if (mat) mat.eb.ebFade.value = veil; return T; }, glow() { return T; },
    lookAt(x, y, z) { seen = x === null || x === undefined ? null : [x, y, z]; return T; }, mood(m) { mood = m === 'worried' || m === 'happy' || m === 'sad' ? m : ''; return T; }, face(n) { forced = n || null; return T; },
    do(k, o = {}) { if (k === 'idle' || k === 'stand') { stop(); o.then?.(); return T; } if (k === 'call') k = 'wave'; if (!start(k, o)) { o.then?.(); return T; } S.id ||= ''; return T; }, stop() { if (act) stop(); return T; },
    float(on) { on = !!on; if (floats !== on) { floats = on; if (act) stop(); } return T; }, cheer() { if (!act) start(Math.random() < .5 ? 'happy' : 'clap'); return T; },
    pop() { return new Promise(ok => { start('pop', { then: () => ok(T) }); }); }, ball(on) { ballOn = on === null || on === undefined ? null : !!on; return T; }, sneeze() { return new Promise(ok => { if (!start('sneeze', { then: () => ok(T) })) ok(T); }); },
    offer(id) { return new Promise(ok => { const k = things.has(id) ? id : 'pebble'; start(k === 'tea' ? 'tea' : 'offer', { id: k, then: () => ok(T) }); }); },
    bowl(k) { bowlK = clamp(k || 0); return T; }, give(k, away = false) { giveK = clamp(k || 0); gone = !!away; return T; }, sad(k) { k = clamp(k || 0); if (k > .6 && sadK <= .6) voice.say('sad', root.position); sadK = k; if (k > .3 && act?.habit) stop(); return T; }, sing(k) { singK = clamp(k || 0); return T; },
    voice(n) { return voice.say(n, root.position, true); }, get talking() { return voice.talking; },
    update(dt) {
      if (dead) return; dt = min(.1, max(0, dt || 0)); t += dt; const idt = dt > 1e-4 ? 1 / dt : 0; if (fresh) { T.ox = px; T.oy = py; T.oz = pz; was = yaw; }
      const dx = px - T.ox, dz = pz - T.oz, dist = hypot(dx, dz), now = idt ? min(12, dist * idt) : v; T.ox = px; T.oy = py; T.oz = pz; v += (max(now, 0) - v) * (1 - exp(-dt * 10)); vel[0] = dx * idt; vel[1] = clamp((out[AT.up] + py - (vel.y ?? py)) * idt, -6, 6); vel.y = out[AT.up] + py; vel[2] = dz * idt;
      dyaw = wrap(yaw - was); was = yaw; going += ((v > .12 || abs(dyaw) * idt > .9 ? 1 : 0) - going) * (1 - exp(-dt * 11)); phase += dist / clamp(.26 + v * .155, .26, .72) + (v < .2 ? abs(dyaw) * .55 : 0);
      // quick: he rolls up
      const free = !act || act.calm, want = floats ? false : ballOn ?? (free && giveK < .01 && (inBall ? v > SLOW : v > FAST)); if (want && !inBall) { inBall = true; if (act) stop(); spinV = 9; S.puff(0, .1, 0, 5, { size: .05 }); }
      if (inBall) { if (want) { angle += dist / R_BALL; rolling = min(1, rolling + dt * 6); boots = min(1, boots + dt * 9); if (angle > TAU * 8) angle -= TAU * 8; if (v > 2 && (T.dust = (T.dust || 0) + dt) > .09) { T.dust = 0; S.puff(0, .03, -.2, 1, { size: .055, dir: [-vel[0] * .15, 0, -vel[2] * .15], up: .7, wide: .4, life: .55 }); } } else { const end = Math.ceil(angle / TAU - .02) * TAU; angle = min(end, angle + dt * max(3.2, min((end - angle) * 7, max(8, v / R_BALL)))); if (end - angle < .95) rolling = max(0, rolling - dt * 5); if (end - angle < .40 && rolling < .4) boots = max(0, boots - dt * 8); /* boots come out when he is nearly upright, soles to the ground */ if (angle >= end - 1e-3 && rolling <= 0) { inBall = false; angle = 0; if (!act && !floats) start('dizzy'); } } }
      spinV += ((inBall && want && !S.still ? 5 + v * 1.4 : 0) - spinV) * min(1, dt * 1.6); spin += spinV * dt; if (!inBall) { spin = 0; boots = max(0, boots - dt * 8); } floatK += clamp((floats ? 1 : 0) - floatK, -dt * 4, dt * 4);
      if (act) { time += dt; if (!loop && time >= act.long) stop(); else if (loop && act.long && time >= act.long * 1e3) time = 0; }
      // his habits, and small things in between
      const calm = !act && !inBall && !floats && v < .35 && sadK < .3 && bowlK + giveK + singK < .01 && !forced; if (!quiet && calm) { wait -= dt; idle -= dt; if (wait <= 0) habit(); else if (idle <= 0) { idle = 3.5 + Math.random() * 4; let k = IDLES[Math.random() * IDLES.length | 0]; if (k === last) k = IDLES[(IDLES.indexOf(k) + 1) % IDLES.length]; last = k; start(k); } } else if (!quiet && wait > 2) wait -= dt * .5;
      pose(dt); swing(dt); fresh = false;
      if (face) { let f = forced || feel || (inBall ? 'happy' : mood === 'sad' ? 'sad' : mood === 'worried' ? 'worried' : mood === 'happy' ? 'glad' : v > 1.6 ? 'glad' : 'calm'); face.set(f, forced || !feel ? 1 : S.much); if (f === 'sing') face.put('open', .25 + .5 * abs(sin(t * 5.3)) * (.5 + .5 * sin(t * 1.7))); face.sad = sadK; face.ball = soft(rolling); face.boots = soft(boots); face.step(dt); }
      if (mesh && body.visible) { skeleton(); } carryThing();
      // where he stands long a small frost flower grows; he never leaves anything wet
      if (hypot(px - sx, pz - sz) > .25 || inBall || floats || root.position.y < -900) { sx = px; sz = pz; stood = 0; } else stood += dt; if (!flower && stood > 9 && veil > .9 && name !== 'hide') { const o = things.get('flower'), s = sin(yaw), c = cos(yaw), q = [.34, .22]; o.position.set(px + q[0] * c + q[1] * s, py + .004, pz - q[0] * s + q[1] * c); o.rotation.y = yaw; flower = { o, k: 0, t: 0 }; o.visible = true; }
      if (flower) { flower.t += dt; const far = hypot(px - flower.o.position.x, pz - flower.o.position.z) > 7 || flower.t > 75; flower.k = clamp(flower.k + (far ? -dt / 2 : dt / 3.2)); flower.o.scale.setScalar(max(.001, soft(flower.k) * 1.5)); if (far && flower.k <= 0) { flower.o.visible = false; flower = null; stood = 0; } }
      things.update(dt); return T;
    },
    end() { T.dispose(); }, dispose() { if (dead) return; dead = true; const f = then; then = null; act = null; f?.(); root.removeFromParent(); things.dispose(); voice.dispose(); if (mesh) { mesh.geometry.dispose(); mat.dispose(); frame.dispose(); form.picture?.image?.close?.(); form.picture?.dispose(); } mesh = null; },
    _: { out, AT, get face() { return face; }, get angle() { return angle; }, get stood() { return stood; }, set stood(s) { stood = s; } }, // for the test and the workbench
  };
  const LIST = ['sneeze', 'offer', 'tea']; let past = '';
  function habit() { wait = 12 + Math.random() * 8; let k = LIST.filter(k => k !== past && (k !== 'tea' || T.warm)); k = k[Math.random() * k.length | 0] || 'sneeze'; past = k; const l = FINDS[T.land] || FINDS.other; start(k, { id: k === 'tea' ? 'tea' : l[Math.random() * l.length | 0] }); }

  T.ready = (async () => {
    const f = await openPack(await get(here('../../assets/snow_pal.pack'), { more: { priority: 'low' } })); if (dead) return false; f.picture = await picture(f.web); f.web = null; if (dead) { f.picture?.dispose?.(); return false; }
    round(f); form = { ...f, r: .34, h: f.h ?? 1.2, face: {}, glow: .5, line: .95 }; const g = ballOf(f, shapeOf({ ...f.geo, h: 1.25, r: .4 })); form.ranges = g.userData.ranges; form.geo = null; B = f.bones; bones = B.length; B.forEach((b, i) => { ix[b[0]] = i; rest.push(new THREE.Vector3(b[2], b[3], b[4])); gp.push(new THREE.Vector3()); gs.push(new THREE.Vector3(1, 1, 1)); gq.push(new THREE.Quaternion()); qq.push(new THREE.Quaternion()); });
    mat = createSkin(look).make(form, 'plain'); face = createFace(mat); face.still = S.still; mat.eb.ebFade.value = veil; frame = new Frame(bones); if (!frame.boneMatrices) frame.boneMatrices = new Float32Array(bones * 16); mesh = new THREE.SkinnedMesh(g, mat); mesh.name = 'Tuantuan'; mesh.bindMode = THREE.DetachedBindMode; mesh.bind(frame, new THREE.Matrix4()); mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.9); mesh.receiveShadow = true; mesh.castShadow = true; mesh.userData.always = true;
    const end = form.ranges.length - 1; line = look.Q?.outline ?? K.tier !== 'low';
    mesh.onBeforeRender = (r, s, cam) => { V.setFromMatrixPosition(cam.matrixWorld).sub(root.position); const d = V.length() * 1.9 / (cam.projectionMatrix?.elements[5] || 1.9), k = K.tier === 'low' ? .7 : 1; line = look.Q?.outline ?? K.tier !== 'low'; level = d < 7.5 * k ? 0 : d < 19 * k ? 1 : end; const q = form.ranges[min(level, end)]; g.setDrawRange(q[0], line ? q[2] : q[1]); }; mesh.onBeforeShadow = () => { const q = form.ranges[end]; g.setDrawRange(q[0], q[1]); };
    if (look.Q && look.Q.shadow === false) mesh.castShadow = false; skeleton(); body.add(mesh); body.visible = veil > .01; return true;
  })().catch(e => { console.warn('snow: Tuantuan', e); return false; });
  return T;
}
