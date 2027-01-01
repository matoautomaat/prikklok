// The light and the floor of The Dancing Ladle, worked out once: a floor of old wood in a fishbone with a path of painted tiles, pools of lamplight on it, and the same light on walls and furniture.
//   floorOf(low) -> a texture for the whole floor      shine(geometry, from, much)  darker away from the lamps, warmer near them      beams() -> cones of light under the lamps, one mesh
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { BAR, COUNTER, DEEP, DESK, FLOOR, SNACKS, TABLE, TABLES, WAIT, WIDE, at, back } from '../../places/hotpot_plan.js';
const { PI, min, max, exp, hypot, abs, sin } = Math, TAU = PI * 2;
// a, b, how far the light goes, how strong
export const LAMPS = [...TABLES.map(t => [t.a, t.b, 2.5, 1]), [BAR.a, BAR.b - 1, 2.3, .8], [BAR.a, BAR.b + 1, 2.3, .8], [-1.9, COUNTER.b - .9, 2.2, .8], [1.9, COUNTER.b - .9, 2.2, .8], [0, 2.2, 2.6, .85], [WAIT.a, 1.9, 2.4, .8], [-3.7, 5.2, 1.5, .45], [3.7, 5.2, 1.5, .45], [-3.7, 9.4, 1.5, .45], [3.7, 9.4, 1.5, .45]];
export function floorOf(low) {
  const K = low ? 52 : 96, W = WIDE * 2 * K, H = DEEP * K, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), X = a => (a + WIDE) * K, Y = b => b * K; // left to right: a, top to bottom: b
  // wood, laid as a fishbone
  c.fillStyle = '#9a6238'; c.fillRect(0, 0, W, H); const L = 1.0 * K, w = .25 * K, tone = ['#b97f4c', '#ad7243', '#c48a55', '#a66b3d', '#bd8450']; let n = 0;
  for (const s of [1, -1]) { c.save(); for (let i = -2; i < W / (L * .7071) + 2; i++) { if ((i & 1) !== (s > 0 ? 0 : 1)) continue; for (let j = -3; j < H / (w * 1.4142) + 3; j++) { const x = i * L * .7071, y = j * w * 1.4142; c.setTransform(.7071, s * .7071, -s * .7071, .7071, x, y + (s > 0 ? 0 : L * .7071)); n = (i * 7 + j * 13 + 400) % 5; c.fillStyle = tone[n]; c.fillRect(0, 0, L - 1.2, w - 1.2); c.fillStyle = 'rgba(90,48,22,.16)'; c.fillRect(L * .08, w * (.25 + .1 * (n % 3)), L * .8, max(1, w * .05)); c.fillRect(L * .2, w * (.62 + .06 * (n % 2)), L * .6, max(1, w * .04)); } } c.restore(); }
  c.setTransform(1, 0, 0, 1, 0, 0);
  // painted tiles round the sauce bar and before the kitchen: a flower in a square, teal and red on cream
  const t = .5, tile = (a, b, k) => { const x = X(a), y = Y(b), q = t * K; c.fillStyle = k ? '#f0e0bd' : '#e8d3a8'; c.fillRect(x, y, q - 1, q - 1); c.save(); c.translate(x + q / 2, y + q / 2); c.fillStyle = k ? '#2f6c6f' : '#b0453a'; for (let i = 0; i < 4; i++) { c.rotate(PI / 2); c.beginPath(); c.ellipse(0, -q * .22, q * .10, q * .19, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(q * .5, q * .5, q * .2, PI, PI * 1.5); c.lineTo(q * .5, q * .5); c.fill(); } c.fillStyle = '#e0a548'; c.beginPath(); c.arc(0, 0, q * .09, 0, TAU); c.fill(); c.restore(); };
  for (let a = -2; a < 2; a += t) for (let b = 5; b < 10.5; b += t) tile(a, b, (round(a / t) + round(b / t)) & 1); for (let a = -4.5; a < 4.5; a += t) for (let b = 10.5; b < 12.5; b += t) tile(a, b, (round(a / t) + round(b / t)) & 1);
  c.strokeStyle = '#6d2a2c'; c.lineWidth = .09 * K; c.beginPath(); c.moveTo(X(-2), Y(5)); c.lineTo(X(2), Y(5)); c.lineTo(X(2), Y(10.5)); c.lineTo(X(4.5), Y(10.5)); c.lineTo(X(4.5), Y(12.6)); c.moveTo(X(-2), Y(5)); c.lineTo(X(-2), Y(10.5)); c.lineTo(X(-4.5), Y(10.5)); c.lineTo(X(-4.5), Y(12.6)); c.stroke();
  // the red runner from the door, with a border
  c.fillStyle = '#a8382f'; c.fillRect(X(-1.15), Y(.1), 2.3 * K, 4.9 * K); c.strokeStyle = '#e0a548'; c.lineWidth = .05 * K; c.strokeRect(X(-1.03), Y(.22), 2.06 * K, 4.66 * K); for (let b = .7; b < 4.8; b += .58) { c.beginPath(); c.moveTo(X(0), Y(b - .2)); c.lineTo(X(.2), Y(b)); c.lineTo(X(0), Y(b + .2)); c.lineTo(X(-.2), Y(b)); c.closePath(); c.stroke(); }
  // the dark of the room, soft under what stands there, and open where a lamp hangs
  const night = document.createElement('canvas'); night.width = W / 4; night.height = H / 4; const d = night.getContext('2d'); d.scale(.25, .25); d.fillStyle = 'rgba(52,18,20,.50)'; d.fillRect(0, 0, W, H); d.globalCompositeOperation = 'destination-out';
  const pool = (g, [a, b, r, k], from, to) => { const q = g.createRadialGradient(X(a), Y(b), 0, X(a), Y(b), r * K); q.addColorStop(0, from(k)); q.addColorStop(.45, from(k * .8)); q.addColorStop(1, to); g.fillStyle = q; g.beginPath(); g.arc(X(a), Y(b), r * K, 0, TAU); g.fill(); };
  for (const l of LAMPS) pool(d, l, k => `rgba(0,0,0,${k})`, 'rgba(0,0,0,0)'); d.globalCompositeOperation = 'source-over'; const foot = (a, b, ha, hb) => { d.save(); d.filter = 'blur(6px)'; d.fillStyle = 'rgba(40,14,14,.55)'; d.fillRect(X(a - ha), Y(b - hb), ha * 2 * K, hb * 2 * K); d.restore(); };
  for (const q of TABLES) { foot(q.a, q.b, .5, .35); for (const s of [-1, 1]) foot(q.a, q.b + s * 1.18, 1.05, .36); } for (const q of [BAR, DESK, WAIT, SNACKS, COUNTER]) foot(q.a, q.b, q.ha + .1, q.hb + .1); c.imageSmoothingQuality = 'high'; c.drawImage(night, 0, 0, W, H);
  c.globalCompositeOperation = 'lighter'; for (const l of LAMPS) pool(c, l, k => `rgba(92,54,18,${(k * .62).toFixed(2)})`, 'rgba(92,54,18,0)'); const x = new T.CanvasTexture(cv); x.colorSpace = T.SRGBColorSpace; x.anisotropy = low ? 4 : 8; return x;
}
const round = v => Math.round(v);
export function shine(g, dark = .62, much = .6) {
  const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const [a, b] = back(p.getX(i), p.getZ(i)), y = p.getY(i) - FLOOR; let k = 0; for (const [u, v, r, s] of LAMPS) { const d = hypot(a - u, b - v, (y - 1.5) * .8) / r; k += s * exp(-d * d * 1.1); } k = min(1.12, dark + much * k); const warm = min(1, k); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * (.90 + .10 * warm), c.getZ(i) * k * (.82 + .16 * warm)); } c.needsUpdate = true; return g;
}
export function beams() { // soft at the sides (the more you look along the cone, the less) and gone before the table: no edge anywhere
  const l = []; for (const t of TABLES) { const [x, z] = at(t.a, t.b), g = new T.CylinderGeometry(.40, 1.2, 1.5, 24, 6, true).translate(x, FLOOR + 1.6, z); g.deleteAttribute('uv'); l.push(g); }
  const g = T.mergeGeometries(l); for (const q of l) q.dispose(); const o = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { k: { value: 1 }, y: { value: FLOOR + .85 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: 'uniform float y; varying vec3 n, v; varying float h; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; h = (position.y - y) / 1.5; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float k; varying vec3 n, v; varying float h; void main() { float f = max(0., dot(normalize(n), normalize(v))), u = clamp(h, 0., 1.); gl_FragColor = vec4(vec3(1., .86, .64) * .17 * k * f * f * u * u * (3. - 2. * u), 1.); }' })); o.name = 'hotpot light'; o.renderOrder = 3; return o;
}
