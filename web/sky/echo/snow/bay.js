// WOLKENTUIN, the snow quest: the picture of the round bay in which the palace of ice rises. Dark moving water with a mirror that costs nothing, the edge of
// the snowy shore, and floes that drift. On the open side the water runs to the edge of the island and falls into the clouds. What you stand on: places/skerry_bay.js. The foot of the palace and the
// bridge of feathers grow with the palace itself (castle_sea.js). Used by land.js.
//   createBay({ B, look, low, U, ice }) -> { update(dt, T, near), castle(k), dispose() }     U: the shared values of land.js
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { maker, hex, blend, clamp } from '../tales/shapes.js';
import { LEVEL, LAND, brim, shore } from '../../places/skerry_bay.js';
const { sin, cos, PI, min, max, hypot, abs, floor } = Math, TAU = PI * 2, RAD = PI / 180;
export const FALL = { from: 170 * RAD, to: 300 * RAD }; // where the spray of the fall is seen best
const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, some = n => (n = sin(n * 127.1) * 43758.5453, n - floor(n));
const PLATE2 = hex('#2f6c70'), ICE = hex('#8fcfe4'), CLEAR = hex('#d5f1f8'), SNOW = hex('#dfeaf4'), BLUE = hex('#84a6d2');

// a sheet of nu x nv pieces; `out` says which side you see
function sheet(nu, nv, f, out) {
  const pos = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv)); const p = k => pos.slice(k * 3, k * 3 + 3);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; for (const t of [[a, b, c], [b, d, c]]) { const [q, r, s] = t.map(p), x = r[0] - q[0], y = r[1] - q[1], z = r[2] - q[2], X = s[0] - q[0], Y = s[1] - q[1], Z = s[2] - q[2], n = [y * Z - z * Y, z * X - x * Z, x * Y - y * X], o = out(...q); idx.push(...(n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? [t[0], t[2], t[1]] : t)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// ---------------------------------------------------------------- the edge of the shore
const inward = (x, y, z) => [-x, 4, -z];
export function edgeOf(low) {
  const m = maker(), n = low ? 54 : 84;
  // the small cliff: a lip of snow that hangs over, blue ice under it, wet and dark at the water line
  const L = [[.35, .17], [-.12, .13], [-.3, -.02], [-.12, -.22], [.02, -.7], [-.16, -1.02], [-.1, -1.5]];
  const g = sheet(n, L.length - 1, (u, w) => { const a = LAND.from - .03 + (LAND.to - LAND.from + .06) * u, k = Math.round(w * (L.length - 1)), [r, y] = L[k], R = shore(a) + r + (k > 2 ? .28 * (some(floor(u * n / 2) + k * 13) - .5) : .06 * sin(u * 90)); return [sin(a) * R, y + (k === 1 || k === 2 ? .07 * sin(u * 71) : 0), cos(a) * R]; }, inward).toNonIndexed(); g.computeVertexNormals();
  m.add(g, (x, y, z) => (y > -.1 ? SNOW : blend(blend(CLEAR, ICE, clamp(-y * 1.6)), PLATE2, clamp((-y - .55) * 1.3) * .8 + .15 * some(floor(x * 2) + floor(z * 2) * 7))));
  for (let i = 0; i < (low ? 26 : 44); i++) { const a = LAND.from + (LAND.to - LAND.from) * (i + some(i)) / (low ? 26 : 44), R = shore(a) - .2, l = .35 + .55 * some(i + 9) ** 2; m.add(new THREE.ConeGeometry(.07 + .06 * some(i + 4), l, 5), (x, y, z, r) => blend(ICE, CLEAR, .5 + r.y), { at: [sin(a) * R, -.05 - l / 2, cos(a) * R], turn: [PI, i, 0] }); }
  // on the open side old shelves of ice stand in the line where the water falls: it breaks on them
  for (const [d, n, s] of SHELVES) for (let i = 0; i < n; i++) { const q = some(i * 7 + d), a = (d + (i - (n - 1) / 2) * 2 * s) * RAD, R = brim(a) - .2 - 1.2 * some(i * 3 + d), mid = 1 - abs(i - (n - 1) / 2) / n, h = s * (.6 + 3.6 * mid * mid * (.45 + .55 * q)), r = s * (1.5 + 1.3 * some(i + d * 2)), g = new THREE.CylinderGeometry(r * (.12 + .4 * some(i * 11 + d)), r * 1.2, h + 7, 5, 1); // broken needles, leaning out over the fall
    g.translate(0, (h - 7) / 2 + LEVEL, 0); g.scale(1, 1, .7); g.rotateY(i * 2.1 + d); g.rotateX(.1 + .3 * some(i * 5 + d)); g.rotateY(a); g.translate(sin(a) * R, 0, cos(a) * R); const f = g.toNonIndexed(); f.computeVertexNormals(); m.add(f, (x, y, z) => blend(blend(ICE, BLUE, .5 * some(floor(x + z * 2))), CLEAR, clamp((y - LEVEL) / h) * .8)); }
  return m.done();
}
const SHELVES = [[147, 5, .9], [-168, 4, 1.25], [-124, 5, 1], [-86, 4, .8], [-60, 3, .7]]; // [direction, how many, how big]
// ---------------------------------------------------------------- the water: a round sheet, aS = metres to the shore (far from it 9), aF = how far it has fallen (below zero: hundreds of metres before the edge)
const DROP = [[.35, -.12], [.9, -.9], [1.3, -4.2], [1.7, -9.5], [2.2, -17]]; // over the edge: so far out, so deep
function sheetOfWater(low) {
  const n = low ? 112 : 160, RR = [0, .18, .36, .52, .66, .78, .87, .94, 1.04], pos = [], nor = [], s = [], f = [], idx = [], rows = RR.length;
  for (let j = 0; j < rows + DROP.length; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU, S = shore(a), B = brim(a), o = clamp((B - S) / 8), d = j < rows ? null : DROP[j - rows], r = d ? B + d[0] * o : (RR[j] > 1 ? 1.04 - .04 * o : RR[j]) * B; pos.push(sin(a) * r, d ? d[1] * o : 0, cos(a) * r); const u = d ? clamp(-d[1]) : 0; nor.push(sin(a) * u, 1 - u * .8, cos(a) * u); s.push(max(S - r, 0) + 9 * o * (r > S - 6 ? 1 : 0)); f.push(d ? -d[1] / 17 * o : -(B - r) / 100 - (1 - o) * .2); }
  for (let j = 0; j + 1 < rows + DROP.length; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; if (j >= rows - 1 && brim(i / n * TAU) - shore(i / n * TAU) < .05 && brim((i + 1) / n * TAU) - shore((i + 1) / n * TAU) < .05) continue; if (j) idx.push(a, a + n, b); idx.push(b, a + n, b + n); }
  const g = new THREE.BufferGeometry(), put = (k, l, c) => g.setAttribute(k, new THREE.Float32BufferAttribute(l, c)); put('position', pos, 3); put('normal', nor, 3); put('uv', new Float32Array(s.length * 2), 2); put('aS', s, 1); put('aF', f, 1); g.setIndex(idx); return g;
}
const SWELL = 'float swell(vec2 p, float t) { float r = length(p); return sin(r * .55 - t * .9 + 1.4 * sin(p.x * .13 + p.y * .09)) * .7 + .3 * sin(p.x * .31 - p.y * .24 + t * .7); }\n'; // long soft waves that run out to the edge
function waterPaint(look, U) { // no second picture of the world: the sky from the colours of the hour, and the palace as a tall soft shape that the waves tear up into streaks
  const m = look.toon({ kind: 'plain', color: '#ffffff' }).clone(), make = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) { make.call(this, s, r); Object.assign(s.uniforms, { uC: U.castle, uUp: U.up, uAu: U.aurora });
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aS, aF; varying float vS, vF; varying vec2 vL;\nvoid main() { vS = aS; vF = aF; vL = position.xz;').replace('#include <begin_vertex>', `#include <begin_vertex>\n{ float sw = smoothstep(-.17, -.02, aF) * smoothstep(3., 9., aS); transformed.y += sw * .42 * swell(position.xz, skTime); }`).replace('void main() {', `${SWELL}void main() {`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', SWELL + 'uniform float uC, uUp, uAu; varying float vS, vF; varying vec2 vL;\nfloat w2(vec2 p) { return sin(p.x * 1.7 + 1.3 * sin(p.y * 1.1)) * sin(p.y * 1.9 + 1.1 * sin(p.x * .8 + 2.0)); }\nvoid main() {')
      .replace('vec3 outgoingLight = skFog( col, skW );', `{ vec2 p = vL; float t = skTime, far = length(skW - cameraPosition);
        vec2 g = .5 * vec2(cos(p.x * .8 + t * .7 + 1.4 * sin(p.y * .6 + t * .3)), cos(p.y * 1.0 - t * .6 + 1.3 * sin(p.x * .7 - t * .25))) + .32 * vec2(cos(p.x * 2.6 + p.y * 1.4 + t * 1.3), cos(p.y * 3.0 - p.x * 1.2 - t * 1.1)) + .2 * vec2(w2(p * 2.6 + t * .5), w2(p.yx * 2.9 - t * .45));
        vec3 n = normalize(vec3(g.x, 0.0, g.y) * mix(.13, .045, smoothstep(6.0, 60.0, far)) + vec3(0.0, 1.0, 0.0)), R = reflect(-E, n); R.y = abs(R.y); float fr = .03 + .97 * pow(1.0 - clamp(dot(E, n), 0.0, 1.0), 4.0);
        vec3 deep = mix(vec3(.006, .052, .118), vec3(.014, .135, .225), .5 + .5 * w2(p * .13 + t * .02)) * mix(1.0, .42, skNight), sky = mix(skFogCol, skUp, smoothstep(.02, .55, R.y)) * mix(vec3(.66, .84, .98), vec3(.8), skNight); col = mix(deep, sky, clamp(fr * .62 + .03, 0.0, .5));
        col += mix(vec3(.030, .105, .150), vec3(.010, .030, .050), skNight) * smoothstep(.25, .95, w2(p * .42 + g * .5 + t * .07) * .6 + .5 * w2(p.yx * .9 - g * .4 - t * .05)); // light that moves over it
        float far_ = smoothstep(-.20, -.03, vF) * smoothstep(3.0, 9.0, vS); if (far_ > .001) { float sw = swell(p, t); col += far_ * (smoothstep(.1, .95, sw) * mix(vec3(.05, .12, .15), vec3(.012, .03, .05), skNight) - .02 * smoothstep(-.2, -.9, sw)); }
        if (uC > .002) { vec2 q = vec2(0.0, -2.0) - p; float D = length(q), rd = dot(R.xz, q / D); if (rd > .015) { float k = D / rd, h = R.y * k - 1.1, u = abs(R.x * q.y - R.z * q.x) / D * k, w = h < 4.2 ? 13.0 : h < 14.0 ? 14.5 : h < 18.0 ? 11.0 : h < 27.0 ? 6.5 : 4.6 * (1.0 - (h - 27.0) / 38.0), sf = .8 + 11.0 * E.y, body = smoothstep(sf, -sf, u - w) * (1.0 - smoothstep(12.0, 34.0, h) * smoothstep(.12, .4, E.y)), side = smoothstep(.6, -.6, abs(u - 13.5) - 2.7 * (1.0 - h / 34.0)) * step(h, 29.0);
            float in_ = max(body, side) * step(0.0, h) * smoothstep(1.0, -2.0, h - uUp) * uC, tear = .55 + .45 * w2(vec2(p.x * 1.4 + p.y * .6, p.y * 5.0) + t * .6); vec3 ice = mix(vec3(.20, .42, .66), vec3(.52, .78, .95), .5 + .5 * w2(vec2(u * .5, h * .35))) * mix(1.0, .55, skNight);
            float pane = smoothstep(.32, .5, abs(fract(u * .36) - .5)) * smoothstep(.2, .42, abs(fract(h * .2 + .1) - .5)); ice += pane * vec3(1.0, .62, .26) * mix(.35, .95, skNight) * step(4.0, h); col = mix(col, ice, in_ * mix(.35, 1.0, tear) * clamp(.34 * pow(1.0 - E.y, 1.8) + fr * .9, 0.0, .8)); } }
        col += uAu * skNight * fr * mix(vec3(.05, .26, .27), vec3(.13, .15, .36), .5 + .5 * w2(p * .11 + vec2(t * .03, R.x * 1.6))) * .26;
        col += skSunCol * smoothstep(.985, .999, dot(normalize(R + vec3(g.x, 0.0, g.y) * .05), skSun)) * mix(1.1, .5, skNight);
        float e = vS + .35 * w2(p * 1.1), skin = smoothstep(2.6, .4, e + .8 * w2(p * .7 + 3.0)), line = smoothstep(.34, .16, abs(e - .35 - .22 * sin(t * .8 + p.x * .4 + p.y * .3))); // thin new ice along the shore, and a slow line of foam
        if (uC > .002) { float f = length(p - vec2(0.0, -2.0)) - 18.4 + .3 * w2(p * 1.6), ok = uC * smoothstep(4.0, 9.0, uUp); skin = max(skin, ok * smoothstep(2.0, .2, f)); line = max(line, ok * max(smoothstep(.42, .12, abs(f - .7 - .55 * sin(t * .8 + p.x * .3 + p.y * .2))), .6 * smoothstep(.3, .1, abs(f - 2.1 - .6 * sin(t * .8 - 1.1 + p.x * .3 + p.y * .2))))); }
        vec3 frost = mix(vec3(.46, .66, .76), vec3(.70, .85, .92), .5 + .5 * w2(p * 2.1)) * mix(1.0, .34, skNight); col = mix(col, frost, skin * .38 + line * .42);
        float lip = smoothstep(-.085, .004, vF); if (lip > .001) { float a = atan(p.x, p.y) * 46.0, k = .5 + .5 * w2(vec2(a * 1.1 + 1.6 * sin(a * .23), vF * 22.0 - t * .9)); col = mix(col, frost * 1.12, lip * lip * (.35 + .5 * k)); col = mix(col, skFogCol * mix(vec3(.98, 1.0, 1.02), vec3(1.0), skNight), .7 * smoothstep(-.035, .004, vF) * (.6 + .4 * k)); } // faster and whiter towards the edge
        if (vF > .001) { float a = atan(p.x, p.y) * 46.0, v = pow(vF, .62), k = .5 + .5 * sin(a * 1.7 + 2.0 * sin(a * .31) - v * 3.0) * sin(a * .53 + 1.0), run = .5 + .5 * sin(v * 13.0 - t * 4.0 + 5.0 * sin(a * .47) + 3.0 * sin(a * 1.31)); if (vF > .34 + .62 * k * (.7 + .3 * run)) discard; // it falls in long threads, and the clouds take it
          col = mix(mix(col, frost, .25 + .45 * k * run), skFogCol * mix(vec3(.98, 1.0, 1.02), vec3(1.0), skNight), max(.42, smoothstep(.0, .55, vF))); } }
        vec3 outgoingLight = skFog( col, skW );`); };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|frostbay'; }; return m;
}
// ---------------------------------------------------------------- floes: [direction, how far, size]. With the palace there they lie outside its foot
const FLOES = [[-24, 21, 1.5], [-47, 27, 2.3], [-72, 20, 1.7], [-95, 28, 2.6], [-118, 22.5, 1.3], [-140, 29, 2.2], [178, 25, 2.8], [150, 22, 1.4], [128, 28.5, 2.1], [104, 23, 1.6], [72, 22, 2], [48, 21.5, 1.4], [-20, 9, 2.1], [35, 12, 1.5], [-85, 10, 2.7], [120, 9, 1.9], [175, 13, 2.2], [70, 5, 1.2], [-130, 15, 1.4], [-60, 14, 1.1],
  // on the open side, out to where the water falls
  [-64, 34, 2.4], [-88, 39, 3.1], [-110, 37, 1.8], [-131, 41, 2.7], [-152, 36, 2], [-171, 42, 3], [168, 37, 1.7], [149, 40, 2.6], [134, 35, 1.9]];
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
      FLOES.forEach(([deg, r, s], i) => { const w = (deg + 5 * sin(T * .045 + i * 2)) * RAD, inner = r < 19 ? 1 : 0, R = r + (inner ? (24 + 5 * some(i + 60) - r) * c : 0) + .7 * sin(T * .07 + i * 1.3), S = brim(w), D = min(R, S - s * 1.1 - .3), k = inner ? 1 - .85 * c * step(.2, .8, c) * (D < 19 + s ? 1 : 0) : 1, x = sin(w) * D, z = cos(w) * D, y = LEVEL + .035 * sin(T * .9 + i * 1.9) - (1 - k), t = i * 2.3 + T * .03 * (i % 2 ? 1 : -1), co = cos(t), si = sin(t), nx = .03 * sin(T * .8 + i), nz = .03 * cos(T * .7 + i * 1.4);
        for (let j = F.parts[i][0] * 3; j < F.parts[i][1] * 3; j += 3) { const u = b[j], v = b[j + 2], X = u * co + v * si, Z = v * co - u * si; a[j] = x + X; a[j + 1] = y + b[j + 1] + X * nx + Z * nz; a[j + 2] = z + Z; } }); pos.needsUpdate = true;
    },
  };
}
