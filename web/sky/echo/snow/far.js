// WOLKENTUIN, the palace of ice from far away (beyond 70 m, in the last wide picture of the film, and the one of a friend): the same outline in some thousand triangles, one stroke,
// and its lights in a second one. It grows, is lit and melts like the real one. The windows and the star on the crown shine through the haze.
// Seen from the other end of a great land (vista) the outline stands a little higher and clear of the haze, with one soft light behind it instead of its lamps.
//   createFar(K) -> { vista(metres), show(k) 0..1 thin to whole, melt(k), lit(k), time(T), update(), calls, tris, dispose() }
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { builder, clamp, mix } from './shapes.js';
import { FINE, PALE, RAW, WARM, TAU, SIDES } from './castle_kit.js';
import { createIce } from './ice.js';
import { halos } from './halo.js';
import { H as MID } from './places.js';
const { sin, cos, PI, max, abs } = Math, NEAR = 120, WIDE = 320, TALL = .8; // metres from where to where it grows, and by how much

// a tower: [foot y, top y, radius, roof radius]
function tower(m, id, x, z, c, tiers, from, to) {
  tiers.forEach(([y0, y1, r, R], i) => { const N = tiers.length, t = k => mix(from, to, (i + k) / N), up = tiers[i + 1], h = y1 - y0; m.ink(FINE).fx(0, .75).piece(id, t(0), [x, y0 - .2, z]); m.lathe(x, z, c, [[r, y0], [r * .93, y1]], { flat: true, turn: PI / c });
    m.ink(WARM).fx(1, 0).piece(id, t(.3), [x, y0, z]); for (let j = 0; j < c; j++) { const a = PI / c + (j + .5) / c * TAU, q = r * cos(PI / c) + .05, w = r * sin(PI / c) * .55, p = (u, y) => [x + sin(a) * q + cos(a) * u, y, z + cos(a) * q - sin(a) * u]; m.quad(p(-w, y0 + h * .25), p(w, y0 + h * .25), p(w, y0 + h * .78), p(-w, y0 + h * .78)); }
    const e = R * .16, top = up ? up[2] : r * .3, y2 = y1 + (R - r) * .62; m.ink(PALE).fx(0, .1).piece(id, t(.5), [x, y1, z]); m.lathe(x, z, c * 2, [[R, y1 + e], [mix(R, top, .5), y1 + e * .9], [top, y2 + .2]], { turn: PI / c }); m.ink(RAW).fx(.2, .3); m.lathe(x, z, c * 2, [[r * .9, y1 - .1], [R, y1 + e]], { turn: PI / c }); });
}
const roof = (m, id, r, x, z, ix, iz, ox, oz, y0, y1) => { const P = (a, b, w) => [x + a * mix(ox, ix, w), mix(y0, y1, w ** 1.5) + (w ? 0 : Math.abs(a * b) > .9 ? 1.5 : 0), z + b * mix(oz, iz, w)], C = [[1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]]; m.piece(id, r, [x, y1, z]);
  for (let i = 0; i < 8; i++) { const [a, b] = C[i], [c, d] = C[(i + 1) % 8]; m.ink(PALE).fx(0, .1); for (let k = 0; k < 3; k++) m.quad(P(c, d, k / 3), P(a, b, k / 3), P(a, b, (k + 1) / 3), P(c, d, (k + 1) / 3)); m.ink(RAW).fx(.2, .3); const u = (s, t) => [x + s * ix, y0 - .1, z + t * iz]; m.quad(u(c, d), u(a, b), P(a, b, 0), P(c, d, 0)); } };
export function buildFar() {
  const m = builder(); m.ink(RAW).fx(0, .8).piece('plinth', 0, [0, -.5, 0]); m.box(-13, -.4, -12.5, 13, 4.2, 8, 'b'); m.lathe(0, -2, 14, [[17, -2.2], [19, -1], [17.7, .05], [0, .1]]); m.ink(PALE).fx(0, .3).piece('stair', 0, [0, -.5, 14]); m.quad([-4, 0, 16.5], [4, 0, 16.5], [4, 4.2, 8], [-4, 4.2, 8]);
  for (const [x, z, h, r, s] of [[-12, -10.6, 36, 2.6, 3], [12, -10.6, 31, 2.6, 5], [16.5, -10, 22, 2.2, 7], [-16, -8, 17, 2.1, 9]]) { m.ink(RAW).fx(0, 1).piece('rear', 0, [x, -1, z]); m.shard(x, z, -.6, h, r, { n: 5, seed: s, lean: [.03 * Math.sign(x), -.02] }); }
  m.ink(FINE).fx(0, .55).piece('walls', 0, [0, 4, 0]); m.box(-10.4, 4.2, -9.9, 10.4, 13.6, 6.4, 'bt'); m.ink(RAW).fx(.75, .4).piece('gate', 0, [0, 4.1, 6.4]); for (let i = 0; i < 10; i++) { const P = j => { const a = (j / 10 * 2 - 1) * 2.2; return [sin(a) * 2.6, 5.73 + cos(a) * 2.6, 6.5]; }; m.tri(P(i + 1), P(i), [0, 4.2, 6.5]); }
  m.ink(WARM).fx(1, 0).piece('walls', .6, [0, 4.1, 0]); for (const s of SIDES) { for (const x of [3.3, 5.9, 8.5]) m.quad([s * x - .75, 11.2, 6.5], [s * x + .75, 11.2, 6.5], [s * x + .75, 12.7, 6.5], [s * x - .75, 12.7, 6.5]); m.grid(10, 1, (u, w) => [s * 6.75 + sin(u * TAU) * 1.2 * (1 - w), 6.9 + cos(u * TAU) * 1.2 * (1 - w), 6.5], { flip: true });
    for (let i = 0; i < 7; i++) for (const [a, b] of [[5.6, 8.4], [10.8, 12.7]]) { const z = 4.5 - i * 2.05, x = s * 10.5, q = [[x, a, z + .55 * s], [x, a, z - .55 * s], [x, b, z - .55 * s], [x, b, z + .55 * s]]; m.quad(...q); } }
  roof(m, 'eaves', .1, 0, -1.75, 10.3, 8.2, 12.3, 10.3, 9.1, 10.4); roof(m, 'eaves', .5, 0, -2.1, 7.05, 7.2, 12.6, 11.4, 13.4, 17.4); m.ink(PALE).fx(0, .2, 'ice').piece('terrace', .5, [0, 17.3, -2]); m.box(-7, 17.3, -9.3, 7, 18.4, 5, 'b');
  for (const s of SIDES) { const y = s < 0 ? 0 : -3.4; tower(m, s < 0 ? 'queL' : 'queR', s * 13.5, 6, 6, [[0, 8.4 + y * .3, 1.95, 3.6], [8.9 + y * .3, 14.2 + y * .6, 1.68, 3.2], [14.7 + y * .6, 19.2 + y * .8, 1.45, 2.8], [19.6 + y * .8, 23.4 + y, 1.2, 2.4], [23.8 + y, 28 + y, .92, 1.9]], 0, 1); tower(m, 'eaves', s * 9.3, -9.1, 5, [[13.6, 19.6, 1.35, 2.7], [20, 23.8, 1.12, 2.25], [24.2, 30, .8, 1.7]], .4, .95); }
  for (let i = 0; i < 6; i++) { const a = (30 + 60 * i) * PI / 180; m.ink(FINE).fx(0, .4).piece('pavilion', i / 12, [4 * sin(a), 17.4, -1.5 + 4 * cos(a)]); m.lathe(4 * sin(a), -1.5 + 4 * cos(a), 4, [[.3, 17.5], [.3, 25]], { flat: true }); }
  m.ink(PALE).fx(0, .1).piece('pavilion', .5, [0, 24, -1.5]); m.lathe(0, -1.5, 12, [[7.4, 25.3], [5.6, 25.2], [4, 26.4], [0, 26.6]], { turn: PI / 6 }); m.ink(RAW).fx(.3, .2); m.lathe(0, -1.5, 12, [[3.4, 24.3], [7.4, 25.3]], { turn: PI / 6 });
  m.ink(FINE).fx(0, .5).piece('crown', 0, [0, 26, -5]); m.lathe(0, -5, 6, [[2.4, 26.2], [.9, 31.2], [2.8, 33.6]], { flat: true }); tower(m, 'crown', 0, -5, 8, [[33.9, 38, 2.45, 4.7], [38.6, 42.2, 2.05, 4], [42.7, 45.9, 1.7, 3.35], [46.3, 49.1, 1.38, 2.75], [49.5, 51.9, 1.08, 2.2], [52.2, 54.2, .8, 1.7], [54.5, 56.1, .54, 1.2]], .2, .97); m.ink(PALE).fx(.2, 0).piece('crown', 1, [0, 57, -5]); m.lathe(0, -5, 5, [[.3, 56.4], [.12, 59.4], [.5, 60.1], [0, 61.3]]);
  { const S = [[7, 17.6, -6], [15.9, 13.3, -6], [17.1, 12.9, -4.6], [17.1, 8.9, 2.6], [18.4, 8.4, 4.1], [28.2, .1, 4.1]]; m.ink(PALE).fx(0, .2).piece('slide', .3, [7, 17, -6]); m.tube(15, t => { const k = t * 5, i = Math.min(4, Math.floor(k)); return S[i].map((v, j) => mix(v, S[i + 1][j], k - i)); }, .95, 5); }
  return m.done('snow far');
}
// the light behind it: one soft tall round that always looks at you, 30 m behind the towers so that they stand dark before it
function glow(look) {
  const U = look.U ?? { time: { value: 0 }, night: { value: 0 } }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: U.time, night: U.night, k: { value: 0 } },
    vertexShader: 'varying vec2 q; void main() { q = position.xy * 2.0; vec4 p = modelViewMatrix * vec4( 0.0, 58.0, 0.0, 1.0 ); p.xyz += normalize( p.xyz ) * 30.0; p.xy += position.xy * vec2( 150.0, 190.0 ); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float t, night, k; varying vec2 q; void main() { float r = length( q ), a = pow( max( 0.0, 1.0 - r ), 1.7 ) * ( 0.9 + 0.1 * sin( t * 0.7 ) ) * k * mix( 0.80, 0.62, night ); gl_FragColor = vec4( mix( mix( vec3( 1.0, 0.93, 0.74 ), vec3( 0.72, 0.90, 1.0 ), smoothstep( 0.0, 0.7, r ) ), vec3( 0.42, 0.72, 1.0 ), night * 0.7 ), a );\n#include <colorspace_fragment>\n}' }), o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  o.name = 'palace glow'; o.frustumCulled = o.visible = false; o.userData.always = true; o.renderOrder = -1; return o;
}
export function createFar(K) {
  const at = K.places?.H || MID, g = buildFar(), ice = createIce(K.look, { far: true }), o = new THREE.Mesh(g, ice.solid), root = new THREE.Group(); let k = 0, m = 0, l = 0, T = 999; root.name = 'palace of ice, far'; root.position.set(at.x, 0, at.z); root.visible = false; o.frustumCulled = false; o.userData.always = true; root.add(o);
  const h = halos(K, root, [[0, 60, -4.2, 9, 1], [0, 24.4, -1.5, 5, .7], [0, 6, 7.4, 5, .55], [-6.75, 6.9, 7, 3.4, .5], [6.75, 6.9, 7, 3.4, .5], [-13.5, 17, 6, 4.5, .4], [13.5, 15, 6, 4.5, .4], [0, 40, -5, 6, .4], [0, 48, -5, 4.5, .4]], true); K.w.scene.add(root); const v3 = glow(K.look); root.add(v3); let vk = 0;
  const set = () => h.set(l * 65, m, k * clamp((T - 76) / 4) * (1 - vk));
  const aura = () => { const a = vk * k * l * (1 - m); v3.material.uniforms.k.value = a; v3.visible = a > .01; };
  return { root, vista(d) { const v = clamp((d - NEAR) / (WIDE - NEAR)), q = v * v * (3 - 2 * v); if (abs(q - vk) > .004 || q !== vk && (q === 0 || q === 1)) { vk = q; o.scale.setScalar(1 + TALL * vk); ice.u.uVista.value = vk; set(); } aura(); }, show(v) { v = clamp(v); if (v === k) return; k = v; ice.u.uShow.value = k; root.visible = k > .01; set(); }, melt(v) { m = clamp(v); ice.u.uMelt.value = m; set(); }, lit(v) { v = clamp(v); if (v === l) return; l = v; ice.u.uLit.value = l * 65; set(); }, time(t) { if (t === T) return; T = t; ice.u.uT.value = t; set(); }, update() {}, get calls() { return root.visible ? 1 + h.on + (v3.visible ? 1 : 0) : 0; }, get tris() { return root.visible ? g.index.count / 3 : 0; }, dispose() { K.w.scene.remove(root); g.dispose(); ice.dispose(); h.dispose(); v3.geometry.dispose(); v3.material.dispose(); } };
}
