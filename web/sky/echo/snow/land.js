// WOLKENTUIN, the snow quest: the frost headland of Ebbstone Coast. A shelf of old turtle plates under clear ice, three long drifts with a lip of wind, a frozen
// fall, nine ice plums, a lantern half sunk in the snow, and an open round place where something is missing. Everything is made here, nothing to fetch.
//   const L = createLand(K)   L.set({ stage: 'bare' | 'castle' | 'melt', k })   L.glow(k)   L.aurora(k)   L.light(on)   L.prints(who, x, z, yaw, dt)
//   L.figures.tove   L.update(dt)   L.calls   L.tris   L.dispose()
// "Local" is metres from the middle of the castle H, +z to the front. A direction a: x = sin a, z = cos a (0 is south, to the beach; 270 degrees is west).
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, spot, box, pole, ball, turned, lights, gem, hex, blend, ease, clamp, O } from '../tales/shapes.js';
import { bench, clearing } from '../habitat/shapes_a.js';
import { plumsOf } from './plants.js';
import { H as MID } from './places.js';
const { sin, cos, PI, min, max, hypot, abs, atan2, sqrt, floor } = Math, TAU = PI * 2, RAD = PI / 180;
export const H = { x: MID.x, z: MID.z }, SHELF = 19, CLEAR = { x: 0, z: 17, r: 7 };
export const FALL = { from: 252 * RAD, to: 281 * RAD }; // the frozen fall in the west: 9 m wide
const V = (x, y, z) => new THREE.Vector3(x, y, z), step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, some = n => (n = sin(n * 127.1) * 43758.5453, n - floor(n)), turn = a => atan2(sin(a), cos(a));
const wave = (x, z) => sin(x * .31 + z * .17) * .5 + sin(x * .13 - z * .29 + 1.7) * .5; // slow, soft, -1..1

// the brink runs from the south-west over west and north to the north-east; there the old land begins
const brink = a => step(338 * RAD, 322 * RAD, a) * step(118 * RAD, 142 * RAD, a); // 0..1, a in 0..2 PI
// three drifts beyond the edge you can walk to: [middle, half its length, how high], in degrees
export const DRIFTS = [[222, 24, 2.5], [180, 14, 1.35], [303, 15, 1.9]];
const crest = a => { let h = 0; for (const [m, w, t] of DRIFTS) { const d = abs(turn(a - m * RAD)) / (w * RAD); if (d < 1) h = max(h, t * (1 - d * d) ** 1.3); } return h; };
// how far the land goes in that direction, and where the snow ends to the south, where it runs out into the grass
const out = a => { const b = brink(a), s = 21.3 + .9 * sin(a * 7 + 1) + .5 * sin(a * 13); return b * s + (1 - b) * (31 + 9 * max(0, cos(a)) ** 2 + 2.6 * sin(a * 5 + .6) + 1.5 * sin(a * 11)); };

export function heightAt(ground, lx, lz) { // the snow under your feet and beside them, local
  const r = hypot(lx, lz), a = (atan2(lx, lz) + TAU) % TAU, b = brink(a), g = r < SHELF - .5 && b > .3 ? 0 : max(-.3, ground(lx + H.x, lz + H.z)) * (1 - b), c = crest(a), open = hypot(lx - CLEAR.x, lz - CLEAR.z);
  let y = g + .05 + .12 * step(38, 27, r) + .09 * (wave(lx * 2.2, lz * 2.2) + 1) * step(0, 3, max(abs(lx) - 17, lz - 14, -14 - lz)) * step(CLEAR.r, CLEAR.r + 6, open) * step(41, 24, r);
  if (c > 0) { const k = r < 20.3 ? step(14.5, 20.3, r) ** 2.1 : 1 - .9 * step(20.3, 21.9, r); y += c * k * (r < 19 ? min(1, .34 / max(.01, c * step(14.5, 19, r) ** 2.1)) : 1) ** 1; }
  if (r > 20.4 && b > .4) y -= step(20.4, 22.6, r) * 1.1; return y;
}

const TOP = hex('#c3d1e2'), WARM = hex('#dcd2cb'), BLUE = hex('#84a6d2'), DEEP = hex('#6a90c4'), PLATE = hex('#1f4d55'), PLATE2 = hex('#2f6c70'), ICE = hex('#8fcfe4'), CLEARICE = hex('#d5f1f8');
function snowOf(ground, far) {
  const nu = far ? 44 : 112, RR = far ? [0, .3, .62, .8, .885, .95, 1] : [0, .1, .2, .3, .4, .5, .59, .67, .74, .795, .835, .87, .9, .925, .948, .972, 1], pos = [], col = [], cov = [], idx = [], c = new THREE.Color(), e = .35;
  for (let j = 0; j < RR.length; j++) for (let i = 0; i < nu; i++) {
    const a = i / nu * TAU, R = out(a), b = brink(a), r = RR[j] * R, x = sin(a) * r, z = cos(a) * r, y = heightAt(ground, x, z), nx = (heightAt(ground, x + e, z) - heightAt(ground, x - e, z)) / (2 * e), nz = (heightAt(ground, x, z + e) - heightAt(ground, x, z - e)) / (2 * e);
    const lee = clamp(.35 + (nx * .8 + nz * .6) * 1.1), rip = .5 + .5 * sin((x * .5 + z * 1.15) * 1.5 + 2.2 * wave(x, z)); c.copy(TOP).lerp(BLUE, clamp(lee * .95 + .42 * rip - .3)).lerp(WARM, .3 * (1 - rip)); if (crest(a) > .3 && r > 20.4) c.lerp(DEEP, .55);
    pos.push(x, y, z); col.push(c.r, c.g, c.b); cov.push(b > .5 ? 1 : 1 - step(R * .60, R * .99, r)); }
  for (let j = 0; j + 1 < RR.length; j++) for (let i = 0; i < nu; i++) { const a = j * nu + i, b = j * nu + (i + 1) % nu; if (j) idx.push(a, a + nu, b); idx.push(b, a + nu, b + nu); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aCov', new THREE.Float32BufferAttribute(cov, 1)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// the side of the shelf: dark plates of the turtle, each a little before or behind the next, under clear ice; icicles at the lip; the frozen fall; floes in the air below
const BR = [118, 338]; // degrees between which there is a side
function sideOf(far, low) {
  const m = maker(), n = far ? 22 : low ? 40 : 56, rows = far ? [0, 5, 15] : [0, 1.3, 3.4, 6.2, 10, 15], P = [], q = V();
  const face = new THREE.BufferGeometry(), pos = [], idx = []; for (let j = 0; j < rows.length; j++) for (let i = 0; i <= n; i++) { const a = (BR[0] + (BR[1] - BR[0]) * i / n) * RAD, k = floor(i / 3.5) + j * 7, d = rows[j], R = min(21.9, out(a) + .3) - .5 * (j === 0) - d * .62 - (d / 15) ** 2 * 5 + (j ? 1.1 * (some(k) - .5) : 0); pos.push(sin(a) * R, (j ? -d + .5 * (some(k + 3) - .5) : -.85), cos(a) * R); }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } face.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); face.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); face.setIndex(idx); const flat = face.toNonIndexed(); face.dispose(); flat.computeVertexNormals();
  m.add(flat, (x, y, z) => { const s = some(floor(atan2(x, z) * 9) + floor(y / 3) * 5); return blend(blend(PLATE, PLATE2, s), ICE, clamp(.62 + y * .06 + .25 * sin(x * 1.3 + y * .8) * sin(z * 1.1)) * .75); }); void P; void q;
  // the lip of ice
  if (!far) for (let i = 0; i < (low ? 34 : 56); i++) { const a = (BR[0] + 6 + (BR[1] - BR[0] - 12) * (i + some(i)) / (low ? 34 : 56)) * RAD, R = min(21.9, out(a)) - .25, s = .28 + .5 * some(i + 40), l = 1.2 + 3 * some(i + 9) ** 2; m.add(gem(.42, 5), (x, y, z, r) => blend(CLEARICE, ICE, r.y * .8), { at: [sin(a) * R, -.35, cos(a) * R], size: [s, l, s], turn: [PI, i, 0] }); }
  // the fall: ribs of ice that ran together, thick at the top, some of them broken off
  const nf = far ? 7 : low ? 15 : 21; for (let i = 0; i < nf; i++) { const k = i / (nf - 1), a = FALL.from + (FALL.to - FALL.from) * k, R = 21.7 + .5 * sin(i * 2.1), s = (far ? 1.15 : .55) + .3 * some(i + 5), l = 9 + 6.5 * sin(PI * (.15 + .7 * k)) - 3 * some(i + 2), top = .15 - .2 * some(i);
    const G = new THREE.CylinderGeometry(s, s * .32, l, far ? 4 : 6, far ? 1 : 4, true), Q = G.attributes.position; for (let j = 0; j < Q.count; j++) { const h = Q.getY(j) / l + .5, w = 1 + .22 * sin(h * 17 + i * 3); Q.setX(j, Q.getX(j) * w); Q.setZ(j, Q.getZ(j) * w - 0); } G.computeVertexNormals(); m.add(G, (x, y, z, r) => blend(blend(ICE, hex('#5fb2d4'), .5 + .5 * sin(i * 1.9)), CLEARICE, clamp((r.y / l + .5) * 1.1 - .1 + .2 * sin(y * 2.3 + i))), { at: [sin(a) * (R - .1), top - l / 2, cos(a) * (R - .1)] });
    if (!far && i % 2) ball(m, O, '#f7fcff', [sin(a) * (R - .5), .12, cos(a) * (R - .5)], [.95, .35, .95], { n: 7 }); }
  // floes that broke off, still in the air round the turtle, with snow on them
  const floes = [[196, 28, -5, 2.4], [214, 33, -8.5, 3.4], [240, 27, -9, 1.8], [292, 28, -6.5, 2.2], [306, 33, -10, 3], [164, 29, -7, 2.6], [268, 34, -13, 3.6]]; for (const [d, r, y, s] of far ? floes.filter((_, i) => i !== 5) : floes) { const a = d * RAD, x = sin(a) * r, z = cos(a) * r; m.add(new THREE.CylinderGeometry(1, .82, .3, 7), (X, Y, Z, R) => blend(TOP, BLUE, .2 + .3 * R.x), { at: [x, y, z], size: [s, 1, s * .8], turn: [0, d, 0] }); m.add(new THREE.ConeGeometry(.86, 1, 7), (X, Y, Z, R) => blend(ICE, PLATE2, clamp(.3 + R.y)), { at: [x, y - .1 - s * .5, z], size: [s, s * .9, s * .8], turn: [PI, -d, 0] }); }
  return m.done();
}
// the lantern: an old stone one, sunk to its waist, leaning
function lanternOf(at) { const m = maker(), S = spot([at.x - H.x, at.z - H.z], .5, 0), st = '#7f8c98', dk = '#5e6b78', lean = .09; void lean;
  turned(m, S, dk, [[.5, -.2], [.46, .25], [.3, .5], [.62, .62], [.7, .78], [.42, .84]], [0, 0, 0], 1, 6); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; pole(m, S, st, [sin(a) * .4, .82, cos(a) * .4], [sin(a) * .4, 1.36, cos(a) * .4], .065, .055, 5); }
  turned(m, S, st, [[.5, 1.34], [.95, 1.42], [1.02, 1.56], [.6, 1.74], [.28, 1.98], [.12, 2.05]], [0, 0, 0], 1, 6); ball(m, S, st, [0, 2.17, 0], [.13, .17, .13], { n: 7 }); turned(m, S, '#f6fbff', [[1, 1.55], [.93, 1.68], [.55, 1.86], [.2, 2.04], [0, 2.07]], [0, .02, 0], 1, 10); ball(m, S, '#eef6ff', [.25, .02, .15], [1.15, .34, 1.05], { n: 10 }); ball(m, S, '#a9e6ff', [0, 1.07, 0], [.13, .24, .13], { n: 6 }); return m; }

// ---------------------------------------------------------------- paints of its own
const NOISE = 'float n2(vec2 p) { return sin(p.x * 1.7 + 1.3 * sin(p.y * 1.1)) * sin(p.y * 1.9 + 1.1 * sin(p.x * .8 + 2.0)); }\n';
function snowPaint(look, U) { // the snow: a coat that breaks up into patches at its edge, ripples of wind, small points of light, and what the castle throws on it
  const m = look.toon({ kind: 'stone', vertexColors: true, gloss: .5 }).clone(), make = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) { make.call(this, s, r); Object.assign(s.uniforms, { uC: U.castle, uW: U.wet, uGl: U.glow, uAu: U.aurora });
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aCov; varying float vCov; varying vec2 vL;\nvoid main() { vCov = aCov; vL = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float uC, uW, uGl, uAu; varying float vCov; varying vec2 vL;\n${NOISE}void main() { float sq = .5 + .30 * n2(vL * vec2(.55, .95)) + .20 * n2(vL * 2.3 + 3.0), sE = vCov - sq * .92; if (vCov < .995 && sE < 0.0) discard;`)
      .replace('vec3 outgoingLight = skFog( col, skW );', `{ float d = length(vL), rp = .5 + .5 * sin(dot(vL, vec2(1.3, 3.1)) + 2.4 * n2(vL * .5)), ln = smoothstep(.72, 1.0, rp) * smoothstep(3.0, 8.0, length(vL - vec2(0.0, 17.0))); col *= mix(vec3(.86, .885, .925), vec3(1.0), skNight); float dl = .5 + .5 * n2(vL * vec2(.16, .27) + 4.0); col = mix(col, col * vec3(.62, .78, 1.0), smoothstep(.35, 1.0, dl) * .42 * smoothstep(1.0, 9.0, length(vL - vec2(0.0, 17.0)))); col = mix(col, col * vec3(.80, .88, 1.0), ln * .5);
        col = mix(col, col * vec3(.72, .86, .98), smoothstep(.09, 0.0, sE) * step(vCov, .995) * .7);
        vec2 c = floor(vL * 7.0), f = fract(vL * 7.0) - .5; float h = fract(sin(dot(c, vec2(12.99, 78.23))) * 43758.5); float tw = step(.94, h) * smoothstep(.22, .05, length(f + (h - .98) * 9.0)) * pow(max(0.0, sin(skTime * 1.3 + h * 900.0 + dot(E.xz, vec2(31.0, 17.0)))), 6.0) * smoothstep(34.0, 8.0, length(skW - cameraPosition)); col += tw * mix(vec3(.9, .95, 1.0), vec3(.35, .5, .6), skNight);
        float ring = smoothstep(30.0, 14.0, d); vec3 honey = vec3(1.0, .72, .38), soft = vec3(.42, .68, 1.0); col += uC * ring * alb * mix(soft, honey, .5 + .5 * n2(vL * .22 + 1.0)) * mix(.06, .30, skNight);
        col += uAu * skNight * alb * mix(vec3(.10, .42, .30), vec3(.42, .16, .30), .5 + .5 * sin(vL.x * .09 + skTime * .11)) * .30; col += skNight * alb * vec3(.05, .085, .14);
        float w = uW * smoothstep(34.0, 6.0, d + 5.0 * n2(vL * .4)); vec3 R = reflect(-E, vec3(0.0, 1.0, 0.0)); col = mix(col, mix(vec3(.16, .36, .44), vec3(.75, .92, 1.0), pow(1.0 - nv, 2.0)) * mix(1.0, .35, skNight) + smoothstep(.94, 1.0, dot(normalize(R + .05 * vec3(n2(vL * 3.0), 0.0, n2(vL * 3.0 + 5.0))), skSun)) * skSunCol * .8, w * .85); }
        vec3 outgoingLight = skFog( col, skW );`); };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|frost'; }; return m;
}
function icePaint(look, U) { // ice: light goes in and comes out again, brighter where it is thin at its edges
  const m = look.toon({ kind: 'plain', vertexColors: true, gloss: 7 }).clone(), make = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) { make.call(this, s, r); s.uniforms.uC = U.castle; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uC;\nvoid main() {').replace('vec3 outgoingLight = skFog( col, skW );', `{ float ed = pow(1.0 - nv, 2.2), up2 = smoothstep(-9.0, 0.5, skW.y); vec3 g = mix(vec3(.30, .62, .70), vec3(.62, .88, .95), ed); col = mix(col, col + alb * g, .35 * up2 + .25 * ed) ; col += g * alb * skNight * (.16 + .22 * up2 + uC * .2); }\nvec3 outgoingLight = skFog( col, skW );`); };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|frostice'; }; return m;
}
const glowMat = (U, look, body, extra = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { t: look.U.time, night: look.U.night, ff: look.U.fogFar, k: U.glow, ...extra }, ...body });

// the seams: light under the snow, from where she kneels to the foot of the stair, and along the brink. aD: metres from `open`
function seamsOf(ground) {
  const pos = [], dat = [], idx = [], strip = (pts, w) => { let L = 0; pts.forEach(([x, z], i) => { const [a, b] = [pts[max(0, i - 1)], pts[min(pts.length - 1, i + 1)]], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1, o = pos.length / 3; if (i) L += hypot(x - pts[i - 1][0], z - pts[i - 1][1]); const thin = w * (.55 + .45 * sin(i * 1.7 + x) ** 2) * (i === pts.length - 1 ? .1 : 1); for (const s of [-1, 1]) { const X = x - dz / l * thin * s, Z = z + dx / l * thin * s; pos.push(X, max(heightAt(ground, X, Z), heightAt(ground, x, z)) + .05, Z); dat.push(hypot(x, z - 21), s, L); } if (i) idx.push(o - 2, o, o - 1, o - 1, o, o + 1); }); };
  const crooked = (x0, z0, x1, z1, n, s, w) => strip(Array.from({ length: n + 1 }, (_, i) => { const k = i / n, q = (i % n ? 1 : 0) * (some(i * 3 + s) - .5) * 1.5; return [x0 + (x1 - x0) * k + q * (abs(z1 - z0) > abs(x1 - x0) ? 1 : .3), z0 + (z1 - z0) * k + q * (abs(z1 - z0) > abs(x1 - x0) ? .3 : 1)]; }), w);
  crooked(0, 20.6, 0, 6, 9, 1, .22); crooked(0, 18, -9, 12, 7, 5, .14); crooked(0, 18, 9.5, 11, 7, 9, .14); crooked(-9, 12, -15, 2, 6, 13, .12); crooked(9.5, 11, 15.5, 1, 6, 17, .12); crooked(0, 13, -5, 7, 5, 21, .1); crooked(0, 13, 5.5, 7, 5, 25, .1); crooked(-1, 20, -7, 24, 5, 29, .1); crooked(1, 20, 8, 23, 5, 33, .1);
  strip(Array.from({ length: 40 }, (_, i) => { const a = (326 - i * 4.9) * RAD, r = 18.2 + .5 * sin(i * 2.3); return [sin(a) * r, cos(a) * r]; }), .15);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dat, 3)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
const SEAM = { vertexShader: 'attribute vec3 aD; varying vec3 d; varying float f; void main() { d = aD; vec4 m = modelViewMatrix * vec4(position, 1.0); f = -m.z; gl_Position = projectionMatrix * m; gl_Position.z -= 0.0006 * gl_Position.w; }',
  fragmentShader: `uniform float t, night, k, ff; varying vec3 d; varying float f; void main() { float on = smoothstep(0.0, 3.0, k * 46.0 - d.x), tip = exp(-abs(k * 46.0 - d.x) * 0.6) * step(0.01, k) * step(k, 0.99), e = 1.0 - abs(d.y), p = 0.72 + 0.28 * sin(d.z * 1.1 - t * 1.6); float a = (on * p + tip * 1.5) * (pow(e, 1.6) + 0.5 * smoothstep(0.55, 0.9, e)) * mix(0.75, 1.0, night) * smoothstep(ff, ff * 0.3, f); if (a < 0.004) discard; a = min(1.0, a); gl_FragColor = vec4(mix(mix(vec3(0.05, 0.42, 0.46), vec3(0.10, 0.72, 0.66), night), mix(vec3(0.45, 0.92, 0.92), vec3(0.75, 1.0, 0.95), night), smoothstep(0.6, 1.0, e)), 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * mix(0.95, 0.25, night));
  }` };
// the aurora: two long curtains high over the headland; with wide 1 they go over the whole coast
function auroraOf() { const pos = [], dat = [], idx = []; for (const c of [0, 1]) { const o = pos.length / 3, n = 40; for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) { pos.push(i / n * 2 - 1, j, c); dat.push(i / n, j, c); } for (let i = 0; i < n; i++) { const a = o + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(dat, 3)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(V(0, 60, -40), 400); return g; }
const AURORA = { vertexShader: `attribute vec3 aD; uniform float t, wide; varying vec3 d; void main() { d = aD; float u = aD.x * 6.283, s = aD.z; vec3 p; p.x = position.x * mix(95.0, 150.0, wide) + 9.0 * sin(u * 1.5 + t * 0.07 + s * 2.0); p.z = mix(-92.0, -40.0, wide * (0.55 + 0.45 * s)) - s * 34.0 + 17.0 * sin(u * 0.9 + t * 0.05 + s * 1.4) + 7.0 * sin(u * 2.3 - t * 0.09); p.y = 27.0 + s * 9.0 + 4.0 * sin(u * 1.2 + t * 0.06) + aD.y * (30.0 + 10.0 * sin(u * 1.7 + s)); vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9995); }`,
  fragmentShader: `uniform float t, night, k; varying vec3 d; void main() { float x = d.x * 60.0 + d.z * 17.0, ray = 0.55 + 0.45 * sin(x * 1.3 + 2.0 * sin(x * 0.31 + t * 0.16)) * sin(x * 0.47 - t * 0.21), fold = 0.62 + 0.38 * sin(d.x * 9.0 + t * 0.12 + d.z * 2.0), y = d.y, v = smoothstep(0.0, 0.10, y) * pow(1.0 - y, 1.7), a = k * v * (0.35 + 0.65 * ray) * fold * smoothstep(0.0, 0.14, d.x) * smoothstep(1.0, 0.86, d.x) * smoothstep(0.35, 0.9, night); if (a < 0.003) discard;
    vec3 jade = vec3(0.16, 0.78, 0.52), rose = vec3(0.92, 0.36, 0.58), c = mix(mix(jade, rose, smoothstep(0.15, 0.85, y)), mix(rose, vec3(0.55, 0.45, 0.95), y), d.z * 0.75); gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a * 0.8, 0.0);
  }` };
// snow that drifts low over the ground, along with the wind
function driftOf(n) { const p = [], s = []; for (let i = 0; i < n; i++) { p.push(some(i) * 52 - 26, some(i + 500) ** 2 * 1.6, some(i + 900) * 58 - 24); s.push(some(i + 50), .5 + some(i + 70)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2)); g.boundingSphere = new THREE.Sphere(V(0, 0, 5), 46); return g; }
const DRIFT = { vertexShader: `attribute vec2 aS; uniform float t; varying float a; void main() { vec3 p = position; float s = aS.y * 1.5; p.x = mod(p.x + 26.0 + t * s, 52.0) - 26.0; p.z = mod(p.z + 24.0 + t * s * 0.55, 58.0) - 24.0; p.y += 0.12 + 0.35 * abs(sin(t * 0.8 * aS.y + aS.x * 6.3)); float r = length(p.xz); a = smoothstep(34.0, 24.0, r) * (0.4 + 0.6 * sin(t * 1.4 + aS.x * 30.0) * 0.5 + 0.3); vec4 m = modelViewMatrix * vec4(p, 1.0); a *= smoothstep(40.0, 24.0, -m.z) * smoothstep(0.8, 2.2, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = clamp(aS.y * projectionMatrix[1][1] * 11.0 / max(0.6, -m.z), 1.0, 9.0); }`,
  fragmentShader: `uniform float night; varying float a; void main() { float r = length(gl_PointCoord - 0.5) * 2.0, q = smoothstep(1.0, 0.2, r) * a; if (q < 0.01) discard; gl_FragColor = vec4(mix(vec3(0.95), vec3(0.34, 0.46, 0.62), night), q * 0.85);
    #include <colorspace_fragment>
  }` };
// footprints: one drawing for all three, chosen by a number: 0 you, 1 her small foot, 2 his round one with a frost flower in it
const PRINT = { vertexShader: 'attribute vec4 iP; attribute vec3 iS; uniform float now; varying vec2 q; varying float w, a; void main() { q = position.xz; w = iS.x; a = clamp(1.0 - (now - iS.y) / 40.0, 0.0, 1.0) * step(iS.y, now); float s = sin(iP.w), o = cos(iP.w), k = iS.z; vec3 p = iP.xyz + vec3(o * q.x + s * q.y, 0.0, -s * q.x + o * q.y) * k; vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = a > 0.0 ? projectionMatrix * m : vec4(2.0, 2.0, 2.0, 1.0); gl_Position.z -= 0.0009 * gl_Position.w; }',
  fragmentShader: `uniform float night; varying vec2 q; varying float w, a; void main() { float d, f = 0.0; if (w < 1.5) { float sole = length(vec2(q.x * 2.7, (q.y - 0.24) * 1.9)), heel = length(vec2(q.x * 3.3, (q.y + 0.52) * 3.0)); d = min(sole, heel); } else { d = length(q) * 1.1; float an = atan(q.x, q.y), r = length(q); f = smoothstep(0.10, 0.02, abs(sin(an * 3.0)) * r) * smoothstep(0.72, 0.6, r) + smoothstep(0.07, 0.0, abs(abs(sin(an * 3.0)) * r - (r - 0.32) * 0.6)) * step(0.32, r) * smoothstep(0.62, 0.55, r); }
    float in_ = smoothstep(1.0, 0.72, d), rim = smoothstep(1.25, 1.0, d) * (1.0 - in_); if (in_ + rim < 0.02) discard; vec3 c = mix(vec3(0.56, 0.71, 0.88), vec3(1.0), rim * 0.8); c = mix(c, vec3(0.97, 1.0, 1.0), clamp(f, 0.0, 1.0)); c *= mix(1.0, 0.36, night); gl_FragColor = vec4(c, (in_ * 0.62 + rim * 0.3 + f * 0.4) * min(1.0, a * 2.0));
    #include <colorspace_fragment>
  }` };

// The rim of the turtle's shell stands up where the headland comes: it goes under it (as in echo/peak_yard.js). What it gives puts every point back.
function lower(scene) {
  const own = [], v = V(), back = new THREE.Matrix4(); let turtle = null; scene.traverse(o => { if (o.name === 'turtle') turtle ||= o; }); if (!turtle) return own; turtle.updateMatrixWorld(true);
  for (const name of ['lt_shell', 'lt_growth']) for (const m of turtle.getObjectByName(name)?.children || []) {
    const P = m.geometry?.attributes.position; if (!P) continue; const was = []; back.copy(m.matrixWorld).invert();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const x = v.x - H.x, z = v.z - H.z, d = hypot(x, z), a = (atan2(x, z) + TAU) % TAU, k = 1 - clamp((d - 24 - 9 * step(70 * RAD, 100 * RAD, a)) / 11); if (!k || v.y < -1.6 || d > 19 && (a < 55 * RAD || a > 345 * RAD)) continue; was.push(i, P.getX(i), P.getY(i), P.getZ(i)); v.y += (-3.2 - v.y) * k * k * (3 - 2 * k); v.applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); }
    if (!was.length) continue; P.needsUpdate = true; own.push(() => { for (let i = 0; i < was.length; i += 4) P.setXYZ(was[i], was[i + 1], was[i + 2], was[i + 3]); P.needsUpdate = true; });
  }
  return own;
}
// what you stand on and against: the shelf, and the drifts, so that nobody walks through the snow into the air
export function solidsOf(lantern = { x: -87.5, z: -201 }) {
  const l = [{ kind: 'cyl', look: 'none', name: 'frost shelf', x: H.x, z: H.z, y: 0, r: SHELF, h: 6 }], put = (a, r, R, y, name) => l.push({ kind: 'cyl', look: 'none', name, x: H.x + sin(a) * r, z: H.z + cos(a) * r, y, r: R, h: y + 1 });
  for (const [m, w, t] of DRIFTS) for (let d = -w * .72; d <= w * .721; d += w * .72 / 3) put((m + d) * RAD, 20.6, 1.5, max(.9, t * .8), 'snow drift'); l.push({ kind: 'cyl', look: 'none', name: 'frost lantern', x: lantern.x, z: lantern.z, y: 1.9, r: .6, h: 2.1 }); return l;
}
const PRINTS = 48, STRIDE = [.62, .5, .55], SIZE = [.17, .13, .24];

export function createLand(K) {
  const { w, look, low, C, me } = K, LU = look.U, at = K.places?.lantern ?? { x: -87.5, z: -201 }, dune = K.places?.tove ?? { x: -15.4, z: 34.6 }, ground = (x, z) => C.ground(x, z), B = bench({ row: { id: 'frost' }, look, ground: () => 0 }), G = B.G; G.name = 'frost land'; G.position.set(H.x, 0, H.z);
  const U = { castle: { value: 0 }, wet: { value: 0 }, glow: { value: 0 }, aurora: { value: 0 } }, own = q => (B.own.push(q), q), snowM = own(snowPaint(look, U)), iceM = own(icePaint(look, U));
  const both = (a, b, mat, name, shadow) => { const o = B.mesh(a, { mat, name, shadow }); B.own.push(b); B.still(o); return { o, a: o.geometry, b, far(f) { const g = f ? b : o.userData.near ??= this.a; if (o.geometry !== g) o.geometry = g; } }; };
  const snow = both(snowOf(ground, false), snowOf(ground, true), snowM, 'frost snow', false), side = both(sideOf(false, low), sideOf(true, low), iceM, 'frost side', false); side.o.receiveShadow = false;
  const plums = plumsOf({ ground, H, heightAt, low }), trees = both(plums.near, plums.far, clearing(look, look.toon({ kind: 'stone', vertexColors: true, gloss: 1, glow: .05, side: THREE.DoubleSide })), 'ice plums', !low), stone = B.mesh(lanternOf(at), { mat: look.toon({ kind: 'plain', vertexColors: true }), name: 'frost lantern', shadow: false }); B.still(stone);
  const add = (g, m, name, order) => { const o = new THREE.Mesh(own(g), own(m)); o.name = name; o.renderOrder = order; o.frustumCulled = name !== 'aurora'; G.add(o); return o; }, wide = { value: 0 }, seam = add(seamsOf(ground), glowMat(U, look, SEAM), 'frost seams', 4), sky = add(auroraOf(), glowMat({ glow: U.aurora }, look, AURORA, { wide }), 'aurora', 1);
  const drift = new THREE.Points(own(driftOf(low ? 200 : 340)), own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: LU.time, night: LU.night }, ...DRIFT }))); drift.name = 'snow drift'; drift.renderOrder = 5; G.add(drift);
  const pg = own(new THREE.InstancedBufferGeometry()); pg.setAttribute('position', new THREE.Float32BufferAttribute([-1.3, 0, -1.3, 1.3, 0, -1.3, 1.3, 0, 1.3, -1.3, 0, 1.3], 3)); pg.setIndex([0, 2, 1, 0, 3, 2]); const iP = new THREE.InstancedBufferAttribute(new Float32Array(PRINTS * 4), 4).setUsage(THREE.DynamicDrawUsage), iS = new THREE.InstancedBufferAttribute(new Float32Array(PRINTS * 3).fill(-99), 3).setUsage(THREE.DynamicDrawUsage); pg.setAttribute('iP', iP); pg.setAttribute('iS', iS); pg.instanceCount = PRINTS;
  const now = { value: 0 }, feet = new THREE.Mesh(pg, own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { now, night: LU.night }, ...PRINT }))); feet.name = 'footprints'; feet.frustumCulled = false; feet.renderOrder = 3; G.add(feet);
  const N = 18, L = lights(B, LU, N); L.mesh.name = 'frost light'; L.mesh.renderOrder = 6; w.scene.add(G);
  const rim = lower(w.scene), solid = K.solids?.add(solidsOf(at));

  // Tove on her dune, with the few things she has there
  const T0 = maker(), P = spot([dune.x, dune.z], 0, ground(dune.x, dune.z)); ball(T0, P, '#a98a5a', [1, .14, -.35], [.32, .2, .26]); pole(T0, P, '#7a5a3c', [.72, .3, -.35], [1.28, .3, -.35], .02); ball(T0, P, '#7fb0c0', [1, .33, -.35], [.24, .08, .18]); box(T0, P, '#8a6a4a', [-.95, .2, -.3], [.8, .08, .36]); for (const x of [-1.25, -.65]) box(T0, P, '#7a5a3c', [x, .08, -.3], [.07, .2, .3]);
  const things = B.mesh(T0, { mat: look.toon({ kind: 'plain', vertexColors: true }), name: 'her things' }); things.position.set(-H.x, 0, -H.z); B.still(things); const figures = { tove: null }; let count = 0, folk = null, coming = null, dead = false, wave_ = 6, T = 0, lit = 1, au = 0, auTo = 1, wideTo = 0, stage = 'bare', castle = 0, wet = 0, gl = .16, calls = 0;
  const last = {}; let next = 0;
  async function people() { const { people } = await import('../tales/looks.js'), { createFolk } = await import('../folk.js'), F = await people({ createFolk, w, look, kinds: ['tove'] }); if (dead) return F.dispose(); const p = F.make('tove'), y = ground(dune.x, dune.z); p.show(true); p.set(dune.x, y, dune.z - .3, .2); p.mood('open'); folk = F; p.P = p; figures.tove = p; } // (P: so the conductor finds her voice)

  const A = {
    calls: 0, tris: 0, group: G, figures, H,
    set(s) { if (s.stage) { stage = s.stage; const k = s.k ?? 1; castle = stage === 'castle' ? k : 0; wet = stage === 'melt' ? sin(PI * clamp(k)) ** .7 : 0; if (figures.tove) figures.tove.mood(stage === 'castle' ? 'happy' : 'open'); } return A; },
    glow(k) { gl = clamp(k); return A; }, // 0..1: how far the light has run from where she kneels
    aurora(k) { wideTo = clamp(k); return A; }, // 0: over the headland, at night. 1: over the whole coast
    light(on) { lit = on === false ? 0 : +on; return A; },
    prints(who, x, z, yaw, dt = 0) { // call it in every picture for everybody who walks here: it puts a foot down where one is due
      const i = who === 'pal' || who === 2 ? 2 : who === 'eira' || who === 1 ? 1 : 0, lx = x - H.x, lz = z - H.z; if (hypot(lx, lz) > 30 && lz < 60 || hypot(lx, lz) > 36) return A; const q = last[i] ??= { x: 1e9, z: 0, s: 1 }, d = hypot(x - q.x, z - q.z); if (d < STRIDE[i]) return A; q.x = x; q.z = z; q.s = -q.s; if (d > 4) return A; void dt;
      const side_ = i === 2 ? 0 : q.s * (i ? .09 : .12), X = lx + cos(yaw) * side_, Z = lz - sin(yaw) * side_, n = next++ % PRINTS; iP.array.set([X, heightAt(ground, X, Z) + .035, Z, yaw], n * 4); iS.array.set([i, T, SIZE[i]], n * 3); iP.needsUpdate = iS.needsUpdate = true; return A;
    },
    update(dt) {
      if (dead) return; T += dt; now.value = T; const x = me.x - H.x, z = me.z - H.z, d = hypot(x, z), far = d > 52, night = LU.night.value, near = d < 46, dT = hypot(me.x - dune.x, me.z - dune.z);
      snow.far(far); side.far(far); trees.far(far); stone.visible = d < 60; drift.visible = near && !K.still; feet.visible = d < 40 && next > 0; trees.o.castShadow = !low && !far; things.visible = dT < 46;
      auTo = max(wideTo, night > .35 ? 1 : 0); au += (auTo - au) * min(1, dt * .5); U.aurora.value = au * (K.still ? .8 : 1); wide.value += (wideTo - wide.value) * min(1, dt * .4); sky.visible = au * night > .02 && (d < 150 || wideTo > 0);
      U.castle.value += (castle - U.castle.value) * min(1, dt * 1.5); U.wet.value = wet; U.glow.value = gl; seam.visible = gl > .001 && d < 70;
      if (d < 38 || me.y > -3) A.prints(0, me.x, me.z, me.yaw ?? 0, dt);
      // lights: the cold flame, two columns that still drip, mist at the foot of the fall
      let j = 0; const put = q => L.set(j++, q), fx = at.x - H.x, fz = at.z - H.z, f = lit * (.8 + .12 * sin(T * 5.3) + .08 * sin(T * 8.1)); L.mesh.visible = d < 75; put({ x: fx, y: 1.12, z: fz, s: .55, c: '#dff6ff', kind: 0, a: f }); put({ x: fx, y: 1.1, z: fz, s: 1.9, c: '#7fcfff', kind: 0, a: f * (.32 + .3 * night) }); put({ x: fx, y: .12, z: fz, s: 2.6, c: '#8fd8ff', kind: 2, a: f * (.16 + .42 * night) });
      for (let i = 0; i < 3; i++) { const u = (T * .5 + i / 3) % 1; put({ x: fx + .1 * sin(T * 3 + i * 2), y: 1.1 + u * .5, z: fz + .1 * cos(T * 2.6 + i), s: .13 * (1 - u), c: '#e8fbff', kind: 0, a: f * .8 * (1 - u) }); }
      for (let i = 0; i < 4; i++) { const a = FALL.from + (FALL.to - FALL.from) * (i < 2 ? .3 : .72), u = (T * .62 + i * .5 + (i > 1 ? .23 : 0)) % 1; put({ x: sin(a) * 22.3, y: -3 - 9 * u * u, z: cos(a) * 22.3, s: .2, c: '#e6fbff', kind: 0, a: .9 * (1 - u) }); } for (let i = 0; i < 4; i++) { const a = FALL.from + (FALL.to - FALL.from) * (i + .5) / 4; put({ x: sin(a) * 22.5, y: -13.5 + .5 * sin(T * .4 + i), z: cos(a) * 22.5, s: 4.2 + .5 * sin(T * .3 + i * 2), c: '#e4f4fb', kind: 0, a: .2 }); }
      while (j < N) put({ a: 0 });
      if (dT < 44 && !figures.tove && !coming) coming = people().catch(e => { console.warn('sky: snow, she is not there', e?.message); }); const v = figures.tove; if (v) { v.show(dT < 50); if (dT < 50) { if (dT < 9) v.look(me.x, me.y + 1.5, me.z); else v.look(null); if ((wave_ -= dt) < 0) { wave_ = stage === 'castle' ? 7 : 24; if (dT < 22 || stage === 'castle') v.play('wave', { once: true }); } folk.update(dt); } }
      if (count-- > 0) return; count = 20; let c = 0, t = 0; G.traverseVisible(o => { if (o.isMesh || o.isPoints) { c++; if (o.isMesh) t += (o.geometry.index?.count ?? 0) / 3 * (o.geometry.isInstancedBufferGeometry ? o.geometry.instanceCount : 1); } }); A.calls = c; A.tris = t; void calls;
    },
    dispose() { if (dead) return; dead = true; if (solid !== undefined) K.solids.drop(solid); for (const f of rim) f(); if (figures.tove) { figures.tove.show(false); folk.dispose(); figures.tove = null; } G.removeFromParent(); L.mesh.dispose?.(); B.dispose(); },
  };
  A.update(0); return A;
}
