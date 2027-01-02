// WOLKENTUIN, the long road to Warlord Ashyoke: his forge fortress 熔角堡 as you see it from far away, in its sea of lava, with the smoke of its chimneys. Only a picture: nobody walks here.
//   const F = await createFarFortress(look, { x, y, z, yaw, size, sea: { x, z, r } })   F.group   F.update(t)   F.dispose()      (x, y, z): the lava under the middle of the crag; yaw 0: he looks to +z; sea: the lava, its middle and half its width
//   F.models: the whole pack (geo, paint), so that whoever draws the road loads it once
// Four things to draw: the stone, the bowl of the sea, the lava, the smoke.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { loadGate } from './peak_gate_models.js';
import { createBed } from './keep/lava.js';
import { out, outAt } from '../places/peak_turn.js';
const PACK = './assets/peak/cowroad.pack', { sin, cos } = Math;
export const loadRoad = look => loadGate(look, PACK, 'cowroad');

// plumes: [x, y, z, how wide it begins, how high it stands], in the measure of the world
const EACH = 9;
function smoke(look, plumes) {
  const n = plumes.length * EACH, P = new Float32Array(n * 12), S = new Float32Array(n * 16), I = []; let v = 0;
  plumes.forEach(([x, y, z, wide, high], p) => { for (let i = 0; i < EACH; i++) for (let c = 0; c < 4; c++, v++) { P.set([x, y, z], v * 3); S.set([c % 2 * 2 - 1, c > 1 ? 1 : -1, (i + p * .37) / EACH, Math.floor(wide * 10) / 10 + high / 10000], v * 4); if (c === 0) I.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('puff', new THREE.BufferAttribute(S, 4)); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...plumes[0].slice(0, 3)), 400);
  const U = look.U, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, fogN: U.fogN, fogCol: U.fogCol, low: U.skyLow }, vertexShader: `attribute vec4 puff; uniform float time; varying vec4 k; varying float far; varying float seed; varying float hot;
void main() { float wide = floor( puff.w * 10.0 + 0.01 ) / 10.0, high = ( puff.w - wide ) * 10000.0, a = fract( puff.z + time * 0.022 ); hot = high < 40.0 ? 2.2 : 9.0; /* steam over lava stays lit */ seed = floor( puff.z * 9.0 + 0.5 ) * 2.4 + position.x;
  vec3 p = position; p.y += high * a; p.x += high * 0.75 * a * a + sin( a * 7.0 + seed ) * wide * 0.35; float r = wide * ( 0.9 + 2.6 * a ), t = seed + a * 1.2; vec4 q = modelViewMatrix * vec4( p, 1.0 );
  q.xy += mat2( cos( t ), sin( t ), - sin( t ), cos( t ) ) * puff.xy * r; k = vec4( puff.xy, a, r ); far = length( q.xyz ); gl_Position = projectionMatrix * q; }`,
  fragmentShader: `uniform vec4 fogN; uniform vec3 fogCol, low; varying vec4 k; varying float far; varying float seed; varying float hot;
void main() { float l = length( k.xy ), w = sin( k.x * 5.0 + seed ) * sin( k.y * 5.0 + seed * 1.7 ) * 0.10, o = smoothstep( 1.0, 0.45, l + w ) * smoothstep( 0.0, 0.10, k.z ) * smoothstep( 1.0, 0.45, k.z ) * 0.62; if ( o < 0.01 ) discard;
  float f = clamp( ( far - fogN.x ) / ( fogN.y - fogN.x ), 0.0, 1.0 ); vec3 c = mix( vec3( 0.045, 0.034, 0.045 ), vec3( 0.95, 0.24, 0.045 ), exp( - k.z * hot ) * 0.9 ); c = mix( c, fogCol, 0.10 + 0.55 * f * k.z ); gl_FragColor = vec4( c, o );
  #include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'cowroad-smoke'; mesh.renderOrder = 6; return mesh;
}
// The same paint for far away: less haze than the game would lay over it (it is the thing you walk towards), and the light of the sea on whatever looks down or stands low
function farPaint(paint, x, y, z, bowl, haze = .42, warm = 1) {
  const m = paint.clone(), first = paint.onBeforeCompile, key = paint.customProgramCacheKey; m.name = 'cowroad-far';
  m.onBeforeCompile = function (s, r) { first.call(this, s, r); s.uniforms.seaAt = { value: new THREE.Vector4(x, y, z, bowl) }; s.uniforms.haze = { value: new THREE.Vector2(haze, warm) }; s.fragmentShader = 'uniform vec4 seaAt; uniform vec2 haze;\n' + s.fragmentShader.replace('vec3 outgoingLight = skFog( col, skW );', `{ vec3 q = skW - seaAt.xyz; float h = max( q.y, 0.0 ), l = length( q.xz ), face = mix( 1.0, smoothstep( 0.0, 0.8, - dot( N.xz, q.xz ) / l ), seaAt.w ); // the bowl only shines on its inside
    col += alb * vec3( 3.0, 0.50, 0.08 ) * ( exp( - h / 9.0 ) + 0.42 * exp( - h / 34.0 ) ) * clamp( 0.62 - 0.62 * N.y, 0.0, 1.0 ) * face * haze.y; }
  vec3 outgoingLight = mix( col, skFog( col, skW ), haze.x );`); };
  m.customProgramCacheKey = function () { return key.call(this) + '|far'; }; return m;
}
// For what stands on the road itself (gates, rocks, hammers): the same light from below, the haze of the game. y: how high the lava lies
export const roadPaint = (models, y) => farPaint(models.paint, 0, y, 0, 0, 1, .24);

// The current of so wide a sea: dark crust that creeps, and bright rivers from his mouth to the lip. x, z: where he stands in it (-1 to 1); S, C: the way he looks
function current(t, { x, z, S, C }) {
  const d = t.image.data, n = t.image.width, h = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, soft = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return (h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4, a = (i + .5) / n * 2 - 1 - x, b = (j + .5) / n * 2 - 1 - z, on = a * S + b * C, side = a * C - b * S; let hot = 0, turn = 0;
    for (const [o, w, wave, wide] of [[0, .10, 3.1, .085], [.34, .16, 2.3, .05], [-.42, .13, 2.7, .06]]) { const m = o * Math.min(1, Math.max(0, on) * 1.6) + w * sin(on * wave * 1.7 + o * 5), g = Math.exp(-(((side - m) / wide) ** 2)); if (g > hot) { hot = g; turn = w * wave * 1.7 * cos(on * wave * 1.7 + o * 5); } }
    if (on < 0) hot *= Math.exp(on * 9); const mouth = Math.exp(-(on * on + side * side) / .05), v = (.10 + .55 * hot) * 95; d[k] = 127.5 + (S + C * turn) * v; d[k + 1] = 127.5 + (C - S * turn) * v; d[k + 2] = 255 * Math.min(.95, .20 + .30 * soft(a * 7 + 9, b * 7 + 9) + .62 * hot + .4 * mouth); }
  t.needsUpdate = true;
}
// Where the sea runs over its lip: thick, slow tongues that lean over the edge, part and fall into the clouds. [across, half as wide, how deep, how far out it begins to fall]; none in the middle: there the old yard and the road begin
const TONGUES = [[-.44, 7.5, 34, 5], [-.25, 10, 32, 6], [.20, 6, 30, 8], [.33, 11, 34, 4], [.48, 7, 32, 6]];
const tongue = (sea, y, S, C, [q, wide, deep, out], i) => [[-14, .1, 1], [-5, .2, 1], [0, .1, 1.04], [out * .55, -1.6, 1.05], [out, -deep * .26, 1], [out + 1.6, -deep * .55, .9], [out + 2.4, -deep * .8, .78], [out + 3, -deep, .6]].map(([f, h, w], k) => {
  const side = q * sea.r + sin(k * 1.3 + i * 2) * .5 * k * .5, on = sea.r * Math.sqrt(Math.max(0, 1 - q * q)) + f; return [sea.x + S * on + C * side, y + h, sea.z + C * on - S * side, wide * w, 0, Math.max(0, (k - 4) / 5), .1, .25, .3, .2, .1]; });

// What runs out of his mouth: one thick flow over the sill, two thin ones beside it. [across, half as wide, how far it spreads below], all in the measure of the fortress
const MOUTH = [[0, 7.2, 1.3], [-6.6, 2., 1.35], [6.8, 2.3, 1.25]];
const drool = (x, y, z, S, C, size, [q, wide, more], i) => [[15, 18.9, 1], [20, 18.7, 1], [25.6, 18.4, 1], [28.3, 16.2, 1.03], [29.4, 11.6, 1.06], [30.2, 6.6, .5 + more * .5], [31, 2.4, more], [32.5, .25, more * 1.1], [37, .05, more * 1.25]].map(([f, h, w], k) => {
  const side = (q * (k > 2 ? 1 : .9) + sin(k * 1.7 + i * 2.3) * .07 * k) * size, on = f * size; return [x + S * on + C * side, y + h * size, z + C * on - S * side, wide * w * size, 0, i ? 0 : Math.max(0, Math.min(.22, (k - 4) / 14)), .12, .3, .42, .26, .1]; });

export async function createFarFortress(look, { x, y, z, yaw = 0, size = 1.5, sea = { x, z, r: 98 }, light = look.tier === 'low' }) {
  const models = await loadRoad(look), S = sin(yaw), C = cos(yaw), R = sea.r, paint = farPaint(models.paint, x, y, z, 0, .36, 1.35), stone = farPaint(models.paint, sea.x, y, sea.z, 1), group = new THREE.Group(), body = new THREE.Mesh(models.geo('fortress', light), paint), bowl = new THREE.Mesh(models.geo('caldera', light), stone);
  const lips = TONGUES.map((q, i) => tongue(sea, y, S, C, q, i)), mouth = MOUTH.map((q, i) => drool(x, y, z, S, C, size, q, i)), bed = createBed(look, { x: sea.x, y, z: sea.z, r: R, rivers: lips.concat(mouth) }), at = ([a, b, c, w, h]) => [x + (C * a + S * c) * size, y + b * size, z + (C * c - S * a) * size, w * size, h * size];
  const puffs = smoke(look, [[0, 69, -8, 5.2, 74], [6.5, 60, -9, 3.4, 46], [-12.6, 54, -13, 3.4, 50], [-8.5, .2, 33, 1.5, 6], [8.5, .2, 33.5, 1.4, 5.4]].map(at).concat(lips.map(l => { const q = l[l.length - 1]; return [q[0], q[1] + 3, q[2], Math.abs(q[3]) * .9, 24]; }))); // and the steam, lit from below, where the tongues and his mouth's flow land
  bed.mesh.material.uniforms.fogN = { value: new THREE.Vector4(140, 900, -1e4, -1e4) }; current(bed.mesh.material.uniforms.flow.value, { x: (x - sea.x) / R, z: (z - sea.z) / R, S, C });
  body.position.set(x, y, z); body.rotation.y = yaw; body.scale.setScalar(size); bowl.position.set(sea.x, y, sea.z); bowl.rotation.y = yaw; bowl.scale.set(R / 98, 1, R / 98); group.add(body, bowl, bed.mesh, puffs); group.name = 'cowroad-far';
  const calm = [[sea.x, sea.z], [x, z], [sea.x + S * R * .6, sea.z + C * R * .6]].map(([a, b]) => { const o = new THREE.Object3D(); o.position.set(a, y + 6, b); return o; }); // give these to look.part([...lands, ...calm]): the clouds in front of it bow down
  // From his yard nothing may hang beside his head. alone(lands, on): the groups of the lands far away that stand there go out of sight. Do it where nobody sees the sky, at the last gate
  const alone = (lands, on) => { for (const l of lands) { const a = l.position.x - x, b = l.position.z - z, d = Math.hypot(a, b) || 1; if ((a * S + b * C) / d < -.55) l.visible = !on; } };
  return { group, models, calm, alone, update(t) { bed.update(t); puffs.material.uniforms.time.value = t % 5000; }, dispose() { group.removeFromParent(); bed.dispose(); puffs.geometry.dispose(); puffs.material.dispose(); paint.dispose(); stone.dispose(); models.dispose(); } };
}
// Where it all is in the land of the giants, agreed with the road (places/peak_road.js): createFarFortress(look, HIS_PLACE)
export const HIS_PLACE = { ...outAt({ x: -358, z: -30, yaw: Math.PI / 2 }), y: -4.2, size: 1.5, sea: (([x, z]) => ({ x, z, r: 152 }))(out(-236, -12)) };
