// WOLKENTUIN, the snow quest: the picture of the round bay in which the palace of ice rises. Dark moving water with a mirror that costs nothing, the edge of
// the snowy shore, a rim of breakers that froze as they fell, and floes that drift. What you stand on: places/skerry_bay.js. The foot of the palace and the
// bridge of feathers grow with the palace itself (castle_sea.js). Used by land.js.
//   createBay({ B, look, low, U, ice }) -> { update(dt, T, near), castle(k), dispose() }     U: the shared values of land.js
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, hex, blend, clamp } from '../tales/shapes.js';
import { LEVEL, LAND, WIDE, shore } from '../../places/skerry_bay.js';
const { sin, cos, PI, min, max, hypot, abs, floor } = Math, TAU = PI * 2, RAD = PI / 180;
export const FALL = { from: 250 * RAD, to: 282 * RAD }; // in the west the water once ran over the rim
const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, some = n => (n = sin(n * 127.1) * 43758.5453, n - floor(n));
const PLATE = hex('#1f4d55'), PLATE2 = hex('#2f6c70'), ICE = hex('#8fcfe4'), CLEAR = hex('#d5f1f8'), SNOW = hex('#dfeaf4'), BLUE = hex('#84a6d2');

// a sheet of nu x nv pieces; `out` says which side you see
function sheet(nu, nv, f, out) {
  const pos = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv)); const p = k => pos.slice(k * 3, k * 3 + 3);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; for (const t of [[a, b, c], [b, d, c]]) { const [q, r, s] = t.map(p), x = r[0] - q[0], y = r[1] - q[1], z = r[2] - q[2], X = s[0] - q[0], Y = s[1] - q[1], Z = s[2] - q[2], n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X], o = out(...q); idx.push(...(n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? [t[0], t[2], t[1]] : t)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// ---------------------------------------------------------------- the edge of the shore, and the rim
const inward = (x, y, z) => [-x, 4, -z], away = (x, y, z) => [x, 0, z];
export function edgeOf(low) {
  const m = maker(), n = low ? 54 : 84;
  // the small cliff: a lip of snow that hangs over, blue ice under it, wet and dark at the water line
  const L = [[.35, .17], [-.12, .13], [-.3, -.02], [-.12, -.22], [.02, -.7], [-.16, -1.02], [-.1, -1.5]];
  const g = sheet(n, L.length - 1, (u, w) => { const a = LAND.from - .03 + (LAND.to - LAND.from + .06) * u, k = Math.round(w * (L.length - 1)), [r, y] = L[k], R = shore(a) + r + (k > 2 ? .28 * (some(floor(u * n / 2) + k * 13) - .5) : .06 * sin(u * 90)); return [sin(a) * R, y + (k === 1 || k === 2 ? .07 * sin(u * 71) : 0), cos(a) * R]; }, inward).toNonIndexed(); g.computeVertexNormals();
  m.add(g, (x, y, z) => (y > -.1 ? SNOW : blend(blend(CLEAR, ICE, clamp(-y * 1.6)), PLATE2, clamp((-y - .55) * 1.3) * .8 + .15 * some(floor(x * 2) + floor(z * 2) * 7))));
  for (let i = 0; i < (low ? 26 : 44); i++) { const a = LAND.from + (LAND.to - LAND.from) * (i + some(i)) / (low ? 26 : 44), R = shore(a) - .2, l = .35 + .55 * some(i + 9) ** 2; m.add(new THREE.ConeGeometry(.07 + .06 * some(i + 4), l, 5), (x, y, z, r) => blend(ICE, CLEAR, .5 + r.y), { at: [sin(a) * R, -.05 - l / 2, cos(a) * R], turn: [PI, i, 0] }); }
  // the rim: a breaker that froze as it fell inwards, now high, now low, behind the palace so low that the water runs on into the sky; dark plates of the turtle under it
  const A = LAND.to - 5 * RAD, E = TAU + LAND.from + 5 * RAD, N = low ? 60 : 92, S = [[-1.9, -1.7], [-.9, -.75], [-.1, .1], [.35, .8], [.1, 1.5], [-.55, 1.62], [-.95, 1.25], [-.6, 1.95], [.5, 2.05], [1.6, 1.1], [2.5, -.4], [2.9, -2.4]], top = S.length - 1;
  const high = a => step(A, A + .22, a) * step(E, E - .25, a) * (.5 + .26 * sin(a * 5 + .4) + .22 * sin(a * 11 + 2) + .14 * sin(a * 23)) * (1 - .85 * step(.75, .25, Math.abs(a - 3.25))) * (1 - .8 * step(FALL.from - .12, FALL.from + .04, a) * step(FALL.to + .12, FALL.to - .04, a));
  m.add(sheet(N, top, (u, w) => { const a = A + (E - A) * u, k = Math.round(w * top), [r, y] = S[k], h = max(.12, high(a)), R = WIDE + .4 + r * (.55 + .5 * h) + .22 * sin(a * 31 + k * 1.7), Y = y > 0 ? y * h * 1.35 : y; return [sin(a) * R, Y + (k > 3 && k < 9 ? .16 * sin(a * 57 + k) * h : 0), cos(a) * R]; }, (x, y, z) => (hypot(x, z) > WIDE + 1 ? away(x, y, z) : inward(x, y, z))),
    (x, y, z) => { const r = hypot(x, z), c = blend(ICE, CLEAR, clamp(.35 + y * .5)); return y > .9 && r > WIDE ? blend(c, SNOW, .75) : y < -.6 ? blend(ICE, PLATE2, .55) : blend(c, BLUE, clamp(.5 - .5 * sin(r * 5 + y * 3)) * .4); });
  const rows = [-2.2, -4.4, -7.4, -11, -15.5], q = sheet(N / 2, 4, (u, w) => { const a = A + (E - A) * u, j = Math.round(w * 4), d = rows[j], k = floor(u * N / 7) + j * 7, R = WIDE + 2.4 + d * .5 - (d / 15) ** 2 * 5 + 1.6 * (some(k) - .5); return [sin(a) * R, d + .6 * (some(k + 3) - .5) * (j ? 1 : 0), cos(a) * R]; }, (x, y, z) => [x, -8, z]).toNonIndexed(); q.computeVertexNormals();
  m.add(q, (x, y, z) => blend(blend(PLATE, PLATE2, some(floor(Math.atan2(x, z) * 9) + floor(y / 3) * 5)), ICE, clamp(.5 + y * .05 + .25 * sin(x * 1.3 + y * .8) * sin(z * 1.1)) * .7));
  const nf = low ? 13 : 19; for (let i = 0; i < nf; i++) { const k = i / (nf - 1), a = FALL.from + (FALL.to - FALL.from) * k, R = WIDE + 2.6 + .5 * sin(i * 2.1), s = .7 + .4 * some(i + 5), l = 9 + 6.5 * sin(PI * (.15 + .7 * k)) - 3 * some(i + 2), t = -.2 * some(i);
    const G = new THREE.CylinderGeometry(s, s * .32, l, 6, 3, true), Q = G.attributes.position; for (let j = 0; j < Q.count; j++) { const h = Q.getY(j) / l + .5, w = 1 + .22 * sin(h * 17 + i * 3); Q.setX(j, Q.getX(j) * w); Q.setZ(j, Q.getZ(j) * w); } G.computeVertexNormals(); m.add(G, (x, y, z, r) => blend(blend(ICE, hex('#5fb2d4'), .5 + .5 * sin(i * 1.9)), CLEAR, clamp((r.y / l + .5) * 1.1 - .1)), { at: [sin(a) * R, t - l / 2, cos(a) * R] }); }
  return m.done();
}
// ---------------------------------------------------------------- the water: a round sheet, aS = metres to its edge
function sheetOfWater(low) {
  const n = low ? 72 : 112, RR = [0, .18, .36, .52, .66, .78, .87, .94, 1.04], pos = [], s = [], idx = []; for (let j = 0; j < RR.length; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU, R = shore(a), r = RR[j] * R; pos.push(sin(a) * r, 0, cos(a) * r); s.push(R - r); }
  for (let j = 0; j + 1 < RR.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (j) idx.push(a, a + n, b); idx.push(b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(s.length * 2), 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(idx); return g;
}
function waterPaint(look, U) { // no second picture of the world: the sky from the colours of the hour, and the palace as a tall soft shape that the waves tear up into streaks
  const m = look.toon({ kind: 'plain', color: '#ffffff' }).clone(), make = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) { make.call(this, s, r); Object.assign(s.uniforms, { uC: U.castle, uUp: U.up, uAu: U.aurora });
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aS; varying float vS; varying vec2 vL;\nvoid main() { vS = aS; vL = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uC, uUp, uAu; varying float vS; varying vec2 vL;\nfloat w2(vec2 p) { return sin(p.x * 1.7 + 1.3 * sin(p.y * 1.1)) * sin(p.y * 1.9 + 1.1 * sin(p.x * .8 + 2.0)); }\nvoid main() {')
      .replace('vec3 outgoingLight = skFog( col, skW );', `{ vec2 p = vL; float t = skTime, far = length(skW - cameraPosition);
        vec2 g = .5 * vec2(cos(p.x * .8 + t * .7 + 1.4 * sin(p.y * .6 + t * .3)), cos(p.y * 1.0 - t * .6 + 1.3 * sin(p.x * .7 - t * .25))) + .32 * vec2(cos(p.x * 2.6 + p.y * 1.4 + t * 1.3), cos(p.y * 3.0 - p.x * 1.2 - t * 1.1)) + .2 * vec2(w2(p * 2.6 + t * .5), w2(p.yx * 2.9 - t * .45));
        vec3 n = normalize(vec3(g.x, 0.0, g.y) * mix(.13, .045, smoothstep(6.0, 60.0, far)) + vec3(0.0, 1.0, 0.0)), R = reflect(-E, n); R.y = abs(R.y); float fr = .03 + .97 * pow(1.0 - clamp(dot(E, n), 0.0, 1.0), 4.0);
        vec3 deep = mix(vec3(.006, .040, .078), vec3(.012, .105, .150), .5 + .5 * w2(p * .13 + t * .02)) * mix(1.0, .42, skNight), sky = mix(skFogCol, skUp, smoothstep(.02, .55, R.y)) * mix(.85, .8, skNight); col = mix(deep, sky, clamp(fr * .62 + .03, 0.0, .5));
        if (uC > .002) { vec2 q = vec2(0.0, -2.0) - p; float D = length(q), rd = dot(R.xz, q / D); if (rd > .015) { float k = D / rd, h = R.y * k - 1.1, u = abs(R.x * q.y - R.z * q.x) / D * k, w = h < 4.2 ? 13.0 : h < 14.0 ? 14.5 : h < 18.0 ? 11.0 : h < 27.0 ? 6.5 : 4.6 * (1.0 - (h - 27.0) / 38.0), body = smoothstep(.8, -.8, u - w), side = smoothstep(.6, -.6, abs(u - 13.5) - 2.7 * (1.0 - h / 34.0)) * step(h, 29.0);
            float in_ = max(body, side) * step(0.0, h) * smoothstep(1.0, -2.0, h - uUp) * uC, tear = .55 + .45 * w2(vec2(p.x * 1.4 + p.y * .6, p.y * 5.0) + t * .6); vec3 ice = mix(vec3(.20, .42, .66), vec3(.52, .78, .95), .5 + .5 * w2(vec2(u * .5, h * .35))) * mix(1.0, .55, skNight);
            float pane = smoothstep(.32, .5, abs(fract(u * .36) - .5)) * smoothstep(.2, .42, abs(fract(h * .2 + .1) - .5)); ice += pane * vec3(1.0, .62, .26) * mix(.35, .95, skNight) * step(4.0, h); col = mix(col, ice, in_ * mix(.35, 1.0, tear) * clamp(.28 + fr * .9, 0.0, .8)); } }
        col += uAu * skNight * fr * mix(vec3(.05, .26, .27), vec3(.13, .15, .36), .5 + .5 * w2(p * .11 + vec2(t * .03, R.x * 1.6))) * .26;
        col += skSunCol * smoothstep(.985, .999, dot(normalize(R + vec3(g.x, 0.0, g.y) * .05), skSun)) * mix(1.1, .5, skNight);
        float e = vS + .35 * w2(p * 1.1), skin = smoothstep(2.6, .4, e + .8 * w2(p * .7 + 3.0)), line = smoothstep(.34, .16, abs(e - .35 - .22 * sin(t * .8 + p.x * .4 + p.y * .3))); // thin new ice along the shore, and a slow line of foam
        if (uC > .002) { float f = length(p - vec2(0.0, -2.0)) - 18.4 + .3 * w2(p * 1.6), ok = uC * smoothstep(4.0, 9.0, uUp); skin = max(skin, ok * smoothstep(2.0, .2, f)); line = max(line, ok * smoothstep(.3, .1, abs(f - .5 - .25 * sin(t * .7 + p.x * .5)))); }
        vec3 frost = mix(vec3(.46, .66, .76), vec3(.70, .85, .92), .5 + .5 * w2(p * 2.1)) * mix(1.0, .34, skNight); col = mix(col, frost, skin * .38 + line * .42); }
        vec3 outgoingLight = skFog( col, skW );`); };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|frostbay'; }; return m;
}
// ---------------------------------------------------------------- floes: [direction, how far, size]. With the palace there they lie outside its foot
const FLOES = [[-24, 21, 1.5], [-47, 27, 2.3], [-72, 20, 1.7], [-95, 28, 2.6], [-118, 22.5, 1.3], [-140, 29, 2.2], [178, 25, 2.8], [150, 22, 1.4], [128, 28.5, 2.1], [104, 23, 1.6], [72, 22, 2], [48, 21.5, 1.4], [-20, 9, 2.1], [35, 12, 1.5], [-85, 10, 2.7], [120, 9, 1.9], [175, 13, 2.2], [70, 5, 1.2], [-130, 15, 1.4], [-60, 14, 1.1]];
function floesOf() {
  const m = maker(), parts = []; let from = 0; FLOES.forEach(([, , s], i) => { const n = 7, P = Array.from({ length: n }, (_, j) => { const a = (j + .5 * some(i * 9 + j)) / n * TAU, r = s * (.72 + .4 * some(i * 5 + j * 3)); return [sin(a) * r, cos(a) * r]; }), pos = [], at = (j, k, y) => { const [x, z] = P[j % n]; pos.push(x * k, y, z * k); }; const h = .16 + .1 * some(i);
    for (let j = 0; j < n; j++) { pos.push(0, h + .05, 0); at(j, .8, h); at(j + 1, .8, h); at(j, .8, h); at(j, 1, h - .09); at(j + 1, 1, h - .09); at(j, .8, h); at(j + 1, 1, h - .09); at(j + 1, .8, h); at(j, 1, h - .09); at(j, .86, -.35); at(j + 1, .86, -.35); at(j, 1, h - .09); at(j + 1, .86, -.35); at(j + 1, 1, h - .09); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); m.add(g, (x, y) => (y > h - .02 ? blend(SNOW, BLUE, .18 * some(i + 3)) : y > 0 ? CLEAR : ICE)); parts.push([from, from += pos.length / 3]); });
  const g = m.done(); return { g, parts, base: g.attributes.position.array.slice() };
}

export function createBay({ B, look, low, U, ice }) {
  const own = q => (B.own.push(q), q), G = B.G, edge = B.mesh(edgeOf(low), { mat: ice, name: 'frost edge', shadow: false }); B.still(edge); edge.receiveShadow = false;
  const water = new THREE.Mesh(own(sheetOfWater(low)), own(waterPaint(look, U))); water.name = 'snow sea'; water.position.y = LEVEL; water.receiveShadow = false; G.add(water);
  const F = floesOf(), floes = B.mesh(F.g, { mat: ice, name: 'floes', shadow: false }); floes.receiveShadow = false; const pos = floes.geometry.attributes.position; pos.setUsage(THREE.DynamicDrawUsage); let tick = 0;
  return {
    water, floes, edge,
    update(dt, T, d) { // they turn and rock, each in its own time
      floes.visible = d < 90; if (!floes.visible || (tick -= dt) > 0) return; tick = d > 45 ? .1 : 0; const a = pos.array, b = F.base, c = U.castle.value;
      FLOES.forEach(([deg, r, s], i) => { const w = (deg + 5 * sin(T * .045 + i * 2)) * RAD, inner = r < 19 ? 1 : 0, R = r + (inner ? (24 + 5 * some(i + 60) - r) * c : 0) + .7 * sin(T * .07 + i * 1.3), S = shore(w), D = min(R, S - s * 1.1 - .3), k = inner ? 1 - .85 * c * step(.2, .8, c) * (D < 19 + s ? 1 : 0) : 1, x = sin(w) * D, z = cos(w) * D, y = LEVEL + .035 * sin(T * .9 + i * 1.9) - (1 - k), t = i * 2.3 + T * .03 * (i % 2 ? 1 : -1), co = cos(t), si = sin(t), nx = .03 * sin(T * .8 + i), nz = .03 * cos(T * .7 + i * 1.4);
        for (let j = F.parts[i][0] * 3; j < F.parts[i][1] * 3; j += 3) { const u = b[j], v = b[j + 2], X = u * co + v * si, Z = v * co - u * si; a[j] = x + X; a[j + 1] = y + b[j + 1] + X * nx + Z * nz; a[j + 2] = z + Z; } }); pos.needsUpdate = true;
    },
  };
}
