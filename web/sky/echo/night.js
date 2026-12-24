// ECHO ISLES: light in the dark. At dusk the lamps go on one after another, in the morning they go out again; you carry a small paper
// lantern; fire, mushrooms, crystals, kilns and the restaurant give their own light, and that of the restaurant is seen from far.
//   createNight({ w, C, look, you, resto, save, ui, t }) -> { update(dt), lights, dispose() }
//     you: the hero of people.js; resto(): the restaurant or null (inside it your lantern is put away); duel(): in a fight your light hangs above the field
// One call for all glows together, one for your lantern. No real lamps: what is lit, is lit by look.js (glows, torch).
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { AT, toWorld } from '../places/resto_plan.js';
import { SIGNS } from '../places/resto_yard.js';
import { LAMPS, PANES } from '../places/resto_front.js';

const WARM = [1, 0.56, 0.22], FIRE = [1, 0.46, 0.14], JADE = [0.20, 0.78, 0.62], CLEAR = [0.38, 0.52, 1.0], ROOM = [1, 0.66, 0.34];
// what shines in the dark: colour, how high (of size 1), round glow [size, power], light on the ground [radius, power]
const SHINE = {
  campfire: [FIRE, 0.7, [5.2, 0.62], [9.5, 1.5]], kiln: [FIRE, 0.9, [3.4, 0.5], [6.5, 1.0]], kiln_s: [FIRE, 0.55, [2.2, 0.45], [4.5, 0.8]],
  lantern_float: [WARM, 0, [2.0, 0.28], [5, 0.30]], lantern_stone: [WARM, 1.2, [2.2, 0.5], [5, 0.8]],
  shroom_l: [JADE, 2.2, [4, 0.16], [6.5, 0.45]], shroom_m: [JADE, 1.2, [2.6, 0.18], [4.6, 0.4]], shroom_s: [JADE, 0.35, [1.3, 0.26], [2.4, 0.4]],
  gem_l: [CLEAR, 1.2, [3.4, 0.24], [4.8, 0.42]], gem_m: [CLEAR, 0.7, [2.2, 0.24], [3.4, 0.36]], gem_s: [CLEAR, 0.35, [1.2, 0.24], [2.2, 0.3]],
};
export const turnOf = (i, n) => 0.16 + 0.50 * (((i * 0.61803) % 1) * 0.5 + (i / Math.max(1, n)) * 0.5); // how dark it must be for lamp i: one after another, a little out of order

export function createNight({ w, C, look, you, resto = () => null, duel = () => null, save, ui, t }) {
  const U = look.U, lights = [], dusk = { value: 0 }, group = new THREE.Group(); group.name = 'night';
  const add = (x, y, z, tone, glow, soft, turn, fire = 0) => lights.push({ x, y, z, tone, glow, soft, turn, fire });
  { let i = 0; const all = C.decor.filter(d => SHINE[d.name]); for (const d of all) { const [tone, h, glow, soft] = SHINE[d.name], s = d.s || 1, a = d.yaw || 0, out = /^kiln/.test(d.name) ? (d.name === 'kiln' ? 2.3 : 1.3) * s : 0; add(d.x + Math.sin(a) * out, d.y + h * s, d.z + Math.cos(a) * out, tone, glow.map((v, k) => (k ? v : v * s)), soft.map((v, k) => (k ? v : v * s)), 0.14 + 0.3 * ((i++ * 0.61803) % 1), tone === FIRE ? 1 : 0); } }
  if (C.areas.some(a => a.key === 'resto')) { // the house: its lamps, its windows, its name, and one wide warm glow that you see from the other isles
    const at = (x, y, z) => { const q = toWorld(x, y, z, AT); return [q.x, q.y, q.z]; };
    LAMPS.forEach(([x, y, z], i) => add(...at(x + 0.25, y, z), WARM, [1.7, 0.5], i % 2 ? null : [5.2, 0.7], 0.12 + 0.012 * i));
    Object.entries(PANES).forEach(([, l], j) => { const n = l.length, m = l.reduce((s, p) => [s[0] + (p[0] + p[2]) / 2 / n, s[1] + (p[1] + p[3]) / 2 / n], [0, 0]); if (m.some(v => !Number.isFinite(v))) return; add(...at(m[0], 1.7, m[1]), ROOM, [5.5, 0.12], [6.5, 0.36], 0.10 + 0.02 * j); });
    add(...at(SIGNS.letters[0] + 0.5, SIGNS.letters[1], SIGNS.letters[2]), WARM, [6, 0.14], null, 0.18); add(...at(SIGNS.tower[0], 2.4, SIGNS.tower[1]), WARM, [3.2, 0.3], [5, 0.6], 0.16); add(...at(-1, 3.4, 1.6), ROOM, [19, 0.17], null, 0.2);
  }
  // ---- the glows
  const g = new THREE.BufferGeometry(), put = (k, n, f) => g.setAttribute(k, new THREE.Float32BufferAttribute(lights.flatMap(f), n)); put('position', 3, l => [l.x, l.y, l.z]); put('k', 4, (l, i) => [l.glow[0], l.glow[1], l.turn, l.fire ? -1 - i : i]); put('tone', 3, l => l.tone);
  const mat = new THREE.ShaderMaterial({ name: 'glows', transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, uniforms: { dusk, skTime: U.time, skNight: U.dark, fogNear: U.fogNear, fogFar: U.fogFar, px: { value: 800 } },
    vertexShader: `attribute vec4 k; attribute vec3 tone; uniform float dusk, skTime, skNight, fogNear, fogFar, px; varying vec3 c; void main() { vec4 m = modelViewMatrix * vec4( position, 1.0 ); float d = max( 0.1, - m.z ), on = smoothstep( k.z, k.z + 0.05, dusk ), f = k.w < 0.0 ? 0.86 + 0.09 * sin( skTime * 9.0 + k.w * 3.0 ) + 0.07 * sin( skTime * 14.7 + k.w ) : 0.94 + 0.06 * sin( skTime * 1.3 + k.w * 2.0 );
      m.z += min( k.x * 0.22, 0.9 ); c = tone * ( on * f * k.y * skNight * smoothstep( 0.8, 2.0 + k.x * 1.6, d ) * ( 1.0 - 0.45 * smoothstep( fogNear, fogFar, d ) ) ); gl_Position = projectionMatrix * m; gl_PointSize = on * skNight > 0.004 ? max( 3.0, px * k.x / d ) : 0.0; }`,
    fragmentShader: `varying vec3 c; void main() { float r = length( gl_PointCoord - 0.5 ) * 2.0; if ( r > 1.0 ) discard; float a = pow( 1.0 - r, 2.4 ) * 0.8 + pow( max( 0.0, 1.0 - r * 3.4 ), 2.0 ) * 0.7; gl_FragColor = vec4( c * a, 1.0 );\n#include <colorspace_fragment>\n}` });
  const glows = new THREE.Points(g, mat); glows.frustumCulled = false; glows.renderOrder = 4; glows.name = 'glows'; group.add(glows);
  const SOFT = lights.filter(l => l.soft).map(l => ({ x: l.x, y: l.y, z: l.z, r: l.soft[0], power: l.soft[1], color: l.tone, get lit() { return dusk.value > l.turn; } })), extra = l => look.glows?.([...SOFT, ...l]); extra([]); // extra: the lanterns that you put down yourself (echo/light.js)
  // ---- your own lantern: red caps, warm paper, a tassel. It hangs from your left hand and swings along
  const P = [], N = [], K = [], I = []; const ring = (r, y, c, slope = 0) => { for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; P.push(Math.cos(a) * r, y, Math.sin(a) * r); const l = Math.hypot(1, slope); N.push(Math.cos(a) / l, slope / l, Math.sin(a) / l); K.push(...c); } }, RED = [0.10, 0.012, 0.006], PAPER = [1, 0.60, 0.24], PALE = [1, 0.74, 0.40];
  const LINES = [[0.004, 0, RED], [0.004, -0.13, RED], [0.034, -0.13, RED, 1], [0.042, -0.15, RED], [0.046, -0.15, PAPER, 0.8], [0.083, -0.19, PAPER, 0.4], [0.094, -0.235, PALE], [0.083, -0.28, PAPER, -0.4], [0.046, -0.32, PAPER, -0.8], [0.042, -0.32, RED], [0.032, -0.342, RED, -1], [0.010, -0.342, RED], [0.013, -0.42, RED], [0.001, -0.425, RED, -1]];
  LINES.forEach(([r, y, c, s], j) => { ring(r, y, c, s); if (j) for (let i = 0; i < 12; i++) { const a = (j - 1) * 13 + i, b = a + 13; I.push(a, a + 1, b, b, a + 1, b + 1); } });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); lg.setIndex(I);
  const lamp = new THREE.Mesh(lg, look.toon({ kind: 'plain', vertexColors: true, glow: 0.95, side: THREE.DoubleSide })); lamp.name = 'lantern'; lamp.visible = false; lamp.frustumCulled = false; lamp.castShadow = false; group.add(lamp); w.scene.add(group);
  const hand = new THREE.Vector3(), low = new THREE.Vector3(), was = new THREE.Vector3(), v = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), LONG = 0.3, over = new THREE.Vector3(); let on = 0, held = false, field = 0;
  function carry(dt) {
    const inside = resto()?.inside > 0, d = duel(), F = d?.on && d.site, want = !inside && U.dark.value > (held ? 0.22 : 0.3) && (you.root.visible || !!F); if (F) over.set(F.x, F.y + 2.1, F.z); field = Math.max(0, Math.min(1, field + (F ? dt : -dt) * 1.5)); held = want; on += ((want ? 1 : 0) - on) * Math.min(1, dt * 4); if (on < 0.01) { on = 0; lamp.visible = false; look.torch?.(0, -999, 0, 0); return; }
    const b = you.bones?.hand_l; if (!b) return; hand.setFromMatrixPosition(b.matrixWorld); const side = you.root.rotation.y; hand.x += Math.cos(side) * 0.05; hand.z -= Math.sin(side) * 0.05; hand.y -= 0.03;
    if (!lamp.visible || low.distanceToSquared(hand) > 4) { low.copy(hand).y -= LONG; was.copy(low); lamp.visible = true; }
    const h = Math.min(dt, 1 / 30); v.copy(low).sub(was).multiplyScalar(Math.exp(-h * 2.6)); was.copy(low); low.add(v); low.y -= 12 * h * h; v.copy(low).sub(hand); if (v.lengthSq() < 1e-6) v.copy(DOWN); v.normalize(); if (v.y > -0.25) { v.y = -0.25; v.normalize(); } low.copy(hand).addScaledVector(v, LONG); // a small weight on a thread
    lamp.position.copy(hand); lamp.quaternion.setFromUnitVectors(DOWN, v); lamp.scale.setScalar(on * on * (3 - 2 * on)); const f = 0.96 + 0.04 * Math.sin(U.time.value * 5.1) * Math.sin(U.time.value * 2.3); const r = field * field * (3 - 2 * field); lamp.visible = you.root.visible; look.torch?.(low.x + (over.x - low.x) * r, low.y + 0.25 + (over.y - low.y - 0.25) * r, low.z + (over.z - low.z) * r, (1.5 + 0.9 * r) * on * f * Math.min(1, U.dark.value * 1.4)); // the light hangs a little higher than the flame, so it falls on you too
  }
  // ---- the lamps along the ways, one after another. By day the ones you lit yourself burn until the next morning
  const L = C.lanterns, T = L.map((_, i) => turnOf(i, L.length)); let step = 0, last = 0;
  function lampsOn(dt) {
    if ((step -= dt) > 0) return; step = 0.12; const d = dusk.value = look.dusk ?? 0, up = d >= last; last = d;
    for (let i = 0; i < L.length; i++) { const l = L[i], moon = C.areaAt?.(l.x, l.z)?.mood === 'moon', want = moon || d > T[i]; if (want === !!l.eve) continue; l.eve = want; if (!want && !up) l.lit = false; }
  }
  // ---- the figures in the sky: found once, for good
  const names = { turtle: 1, wok: 1, dragon: 1 }; if (look.stars) look.stars.on = key => { if (!names[key] || save?.told?.('star.' + key)) return; save?.tell?.('star.' + key); ui?.say?.(t('star.' + key), { ms: 3600 }); };
  lampsOn(1);
  return { lights, extra, get on() { return on; }, update(dt) { lampsOn(dt); mat.uniforms.px.value = w.renderer.domElement.height * w.camera.projectionMatrix.elements[5] * 0.5; carry(dt); glows.visible = U.dark.value > 0.02; },
    dispose() { w.scene.remove(group); g.dispose(); mat.dispose(); lg.dispose(); look.glows?.([]); look.torch?.(0, -999, 0, 0); if (look.stars) look.stars.on = null; } };
}
