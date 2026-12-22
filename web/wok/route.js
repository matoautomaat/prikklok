// WOK WARS: what you run on. The large surfaces of the route (terraces,
// stairs, ramps, bridges), what holds them up and what stands along them, and
// the helpers that give a shape its texture coordinates in metres.
// What a runner stands on has the size and height of course.js; everything
// else here is only to look at.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { rng } from './course.js';

// what the large surfaces are made of: [pictures, tint, edge]
export const SURF = {
  counter: ['flag', '#FFFFFF', 'stone'], start: ['timber', '#FFFFFF', 'wood'], cloth: ['cloth', '#FFFFFF', 'hem'], tiles: ['jade', '#FFFFFF', 'stone'],
  pin: ['pin', '#FFFFFF', null], chop: ['chop', '#FFFFFF', null], pan: ['steel', '#FFFFFF', 'iron'], shelf: ['timber', '#FFFFFF', 'wood'], shelfwall: ['weave', '#FFFFFF', null],
  ice: ['ice', '#FFFFFF', 'frost'], noodle: ['noodle', '#FFFFFF', null], floured: ['flour', '#FFFFFF', 'wood'], slide: ['steel', '#DCEBF2', 'iron'], finish: ['temple', '#FFFFFF', 'stone'], wood: ['walnut', '#FFFFFF', 'wood'],
  stairs: ['granite', '#FFFFFF', null], beam: ['oldwood', '#FFFFFF', null], bridge: ['oldwood', '#FFFFFF', null], rock: ['rock', '#FFFFFF', null],
  belt: ['belt', '#FFFFFF', 'iron'], beltback: ['belt', '#FF9A86', 'iron'],
};

// box-projected texture coordinates in metres, and a little shade downwards
export function dressGeo(g, size, { flip = false, shade = 0.5, h = 1 } = {}) {
  if (g.index) g = g.toNonIndexed();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), c = new Float32Array(p.count * 3), f = flip ? -1 : 1;
  for (let i = 0; i < p.count; i += 3) {
    const nx = Math.abs(n.getX(i) + n.getX(i + 1) + n.getX(i + 2)), ny = Math.abs(n.getY(i) + n.getY(i + 1) + n.getY(i + 2)), nz = Math.abs(n.getZ(i) + n.getZ(i + 1) + n.getZ(i + 2));
    for (let k = i; k < i + 3; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k), top = ny >= nx && ny >= nz;
      uv[k * 2] = (top ? x * f : nz >= nx ? x : z) / size; uv[k * 2 + 1] = (top ? -z * f : y) / size;
      const v = 1 - shade * Math.min(1, Math.max(0, -y / h)); c[k * 3] = c[k * 3 + 1] = c[k * 3 + 2] = v;
    }
  }
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
export const slab = (hx, h, hz, r = 0.16) => new THREE.RoundedBoxGeometry(hx * 2, h, hz * 2, 2, Math.min(r, h * 0.45, hx * 0.9, hz * 0.9)).translate(0, -h / 2, 0);

// ---------------------------------------------------------------- a heap of faces
// slope: how much y drops per metre of z, so a ramp is built flat and then leaned.
const WHITE = [1, 1, 1], sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
class Heap {
  constructor(size, slope = 0) { this.size = size; this.slope = slope; this.p = []; this.n = []; this.u = []; this.c = []; this.off = [0, 0]; }
  // along: the axis the grain of the picture (its v) follows
  vert(p, n, c, along) {
    const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]), s = this.size, k = this.slope;
    let u, v; const f = this.face || (ay >= ax && ay >= az ? 1 : ax >= az ? 0 : 2);
    if (along === 'x') { v = p[0]; u = f === 1 ? p[2] : f === 0 ? p[2] : p[1]; if (f === 0) v = p[1]; }
    else if (along === 'z') { v = -p[2]; u = f === 0 ? p[1] : p[0]; if (f === 2) v = p[1]; }
    else { u = f === 0 ? p[2] : p[0]; v = f === 1 ? -p[2] : p[1]; }
    this.p.push(p[0], p[1] - k * p[2], p[2]); this.u.push(u / s + this.off[0], v / s + this.off[1]); this.c.push(c[0], c[1], c[2]);
    const nz = n[2] + k * n[1], l = Math.hypot(n[0], n[1], nz) || 1; this.n.push(n[0] / l, n[1] / l, nz / l);
  }
  // corners counter-clockwise as you look at it; n and c: one for all, or one per corner
  quad(P, n, c = WHITE, along = 'y', only = 0) {
    const N = Array.isArray(n[0]) ? n : [n, n, n, n], K = Array.isArray(c[0]) ? c : [c, c, c, c], m = N[0].map((_, i) => N[0][i] + N[2][i]);
    this.face = Math.abs(m[1]) >= Math.abs(m[0]) && Math.abs(m[1]) >= Math.abs(m[2]) ? 1 : Math.abs(m[0]) >= Math.abs(m[2]) ? 0 : 2;
    for (const i of only ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) this.vert(P[i], N[i], K[i], along);
    this.face = undefined;
  }
  uvquad(P, n, c, U) { // with its own place on the picture
    const N = Array.isArray(n[0]) ? n : [n, n, n, n], K = Array.isArray(c[0]) ? c : [c, c, c, c];
    for (const i of [0, 1, 2, 0, 2, 3]) { this.vert(P[i], N[i], K[i], 'y'); const l = this.u.length; this.u[l - 2] = U[i][0]; this.u[l - 1] = U[i][1]; }
  }
  // A squared block with worn upper edges. b: width of the worn edge; top(x, z): bumps of the upper face;
  // tint(x, y, z, face): colour of a corner; skip: faces nobody sees (n: far, s: near, w, e, d: under)
  brick(x0, x1, y0, y1, z0, z1, { b = 0.04, along = 'y', tint = () => WHITE, top = () => 0, skip = 'd', split = 0 } = {}) {
    const has = f => !skip.includes(f), bw = has('w') ? b : 0, be = has('e') ? b : 0, bn = has('n') ? b : 0, bs = has('s') ? b : 0;
    const T = (x, z) => [x, y1 + top(x, z), z], E = (x, z) => [x, y1 - b + top(x, z), z], B = (x, z) => [x, y0, z], up = [0, 1, 0];
    const xa = x0 + bw, xb = x1 - be, za = z0 + bn, zb = z1 - bs, t = (x, z) => tint(x, y1, z, 't'), e = (x, z) => tint(x, y1 - b, z, 'e'), d = (x, z) => tint(x, y0, z, 'b');
    if (split) { const zm = za + split; this.quad([T(xa, zb), T(xb, zb), T(xb, zm), T(xa, zm)], up, [t(xa, zb), t(xb, zb), t(xb, zm), t(xa, zm)], along); this.quad([T(xa, zm), T(xb, zm), T(xb, za), T(xa, za)], up, [t(xa, zm), t(xb, zm), t(xb, za), t(xa, za)], along); }
    else this.quad([T(xa, zb), T(xb, zb), T(xb, za), T(xa, za)], up, [t(xa, zb), t(xb, zb), t(xb, za), t(xa, za)], along);
    const side = (X0, Z0, X1, Z1, xi0, zi0, xi1, zi1, n) => { // from corner 0 to corner 1, seen from outside
      this.quad([B(X0, Z0), B(X1, Z1), E(X1, Z1), E(X0, Z0)], n, [d(X0, Z0), d(X1, Z1), e(X1, Z1), e(X0, Z0)], along);
      if (b > 0) this.quad([E(X0, Z0), E(X1, Z1), T(xi1, zi1), T(xi0, zi0)], [n, n, up, up], [e(X0, Z0), e(X1, Z1), t(xi1, zi1), t(xi0, zi0)], along);
    };
    if (has('s')) side(x0, z1, x1, z1, xa, zb, xb, zb, [0, 0, 1]); if (has('n')) side(x1, z0, x0, z0, xb, za, xa, za, [0, 0, -1]);
    if (has('e')) side(x1, z1, x1, z0, xb, zb, xb, za, [1, 0, 0]); if (has('w')) side(x0, z0, x0, z1, xa, za, xa, zb, [-1, 0, 0]);
    if (has('d')) this.quad([B(x0, z0), B(x1, z0), B(x1, z1), B(x0, z1)], [0, -1, 0], [d(x0, z0), d(x1, z0), d(x1, z1), d(x0, z1)], along);
  }
  // a round bar from a to b; rings: [place 0..1, radius, shade]
  tube(a, b, rings, sides, { color = WHITE, rep = 0, cap = false } = {}) {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length(), d = D.clone().normalize(), e = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), U = e.clone().cross(d).normalize(), V = d.clone().cross(U);
    const at = (i, j) => { const w = j / sides * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), [t, r] = rings[i], n = [U.x * c + V.x * s, U.y * c + V.y * s, U.z * c + V.z * s]; return [[A.x + D.x * t + n[0] * r, A.y + D.y * t + n[1] * r, A.z + D.z * t + n[2] * r], n]; };
    const o = this.off;
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < sides; j++) {
      const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], k0 = dim(color, rings[i][2] ?? 1), k1 = dim(color, rings[i + 1][2] ?? 1), v0 = rings[i][0] * L / this.size + o[1], v1 = rings[i + 1][0] * L / this.size + o[1], u0 = j / sides * (rep || 1) + o[0], u1 = (j + 1) / sides * (rep || 1) + o[0];
      this.uvquad(q.map(x => x[0]), q.map(x => x[1]), [k0, k0, k1, k1], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    }
    if (cap) { const i = rings.length - 1, n = [d.x, d.y, d.z], k = dim(color, rings[i][2] ?? 1), m = [A.x + D.x * rings[i][0], A.y + D.y * rings[i][0], A.z + D.z * rings[i][0]]; for (let j = 0; j < sides; j++) this.quad([at(i, j)[0], at(i, j + 1)[0], m], n, k, 'y', 1); }
  }
  geo(x = 0, y = 0, z = 0, yaw = 0) {
    const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    if (yaw) g.rotateY(yaw); return g.translate(x, y, z);
  }
}

// Everything that never moves is collected per material, and becomes one mesh.
export function createKit({ A, C, STREAM }) {
  const groups = new Map(), below = (x, z) => C.level(z) + STREAM - 1; // where a leg stands
  // one mesh per material; only the belts stay apart, because their pictures move
  const put = (key, material, g) => { const k = key === 'belt' || key === 'beltback' ? key : material; if (!groups.has(k)) groups.set(k, { material, list: [] }); groups.get(k).list.push(g); };
  // a round post from y0 up to y1, darker under what it carries and at its foot
  const pole = (key, material, size, x, y0, y1, z, r) => {
    const s = material.userData.size || size, H = y1 - y0, h = new Heap(s), a = Math.min(0.4, 0.7 / H); h.off = [x * 0.37 % 1, z * 0.23 % 1];
    h.tube([0, 0, 0], [0, H, 0], [[0, r * 1.04, 0.5], [a, r, 0.95], [1 - a, r * 0.98, 1], [1, r * 0.98, 0.6]], r > 0.2 ? 8 : 6, { rep: Math.max(1, Math.round(r * 6.28 / s)) });
    put(key, material, h.geo(x, y0, z));
  };
  const trim = A.plain('#FFFFFF', { vertexColors: true, roughness: 0.82 }); trim.userData.far = 100; // small things with a colour of their own: rope, moss, iron
  return { groups, put, pole, below, trim };
}

// One mesh out of what the kit collected for a material, its pieces in order along
// the route. Only the stretch the camera sees is drawn, and in the shadow picture
// only the stretch its box holds: most of a long course costs nothing.
const VIEW = new THREE.Frustum(), LENS = new THREE.Matrix4(), EYE = new THREE.Vector3();
export function bake({ material, list }) {
  const l = list.map(g => { g.computeBoundingBox(); const b = g.boundingBox; return { g, b, z: (b.min.z + b.max.z) / 2, n: (g.index || g.attributes.position).count }; }).sort((a, b) => b.z - a.z);
  const m = new THREE.Mesh(THREE.mergeGeometries(l.map(q => q.g)), material), parts = [], far = material.userData.far || Infinity; let at = 0;
  for (const q of l) { let p = parts[parts.length - 1]; if (!p || p.z - q.z > 9) parts.push(p = { z: q.z, box: new THREE.Box3(), from: at }); p.box.union(q.b); p.to = at += q.n; }
  const clip = (cam, near) => {
    VIEW.setFromProjectionMatrix(LENS.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); EYE.setFromMatrixPosition(cam.matrixWorld);
    let a = 0, b = 0, any = false; for (const p of parts) if (VIEW.intersectsBox(p.box) && (!near || p.box.distanceToPoint(EYE) < near)) { if (!any) a = p.from; any = true; b = p.to; }
    m.geometry.setDrawRange(a, b - a);
  };
  m.onBeforeRender = (r, s, cam) => clip(cam, far); m.onBeforeShadow = (r, o, cam, sun) => clip(sun);
  m.castShadow = m.receiveShadow = true; m.userData.own = true;
  return m;
}

const ROPE = [0.52, 0.40, 0.22], IRON = [0.12, 0.115, 0.11], MOSS = [[0.16, 0.23, 0.05], [0.22, 0.29, 0.07], [0.12, 0.17, 0.04]], SNOW = [0.86, 0.91, 0.98], BRASS = [0.46, 0.31, 0.10];

export function buildRoute({ C, Q = {}, A, kit }) {
  const { put, pole, below, trim } = kit, R = rng(C.seed * 613 + 5), rand = (a, b) => a + (b - a) * R();
  const fine = !Q.lite || Q.shadow > 0, M = {}, mat = k => M[k] ||= A.mat(k, { vertexColors: true });
  const zone = k => C.zones.find(q => q.k === k), cold = zone(4)?.z1 ?? -1e5; // from here on there is snow
  { const w = zone(1), e = zone(3); A.land?.set(w ? w.z1 : -1e5, e ? e.z0 : -1e5, cold, zone(4) ? 1 : 0); }
  const heap = (k, slope = 0) => { const h = new Heap(k ? mat(k).userData.size : 1, slope); h.done = (x = 0, y = 0, z = 0, yaw = 0) => { if (h.p.length) put(k, k ? mat(k) : trim, h.geo(x, y, z, yaw)); }; return h; };
  const shuffle = h => { h.off = [R(), R()]; };
  const tone = (a = 0.84, b = 1.06) => { const k = rand(a, b), w = rand(-0.03, 0.03); return [k * (1 + w), k, k * (1 - w)]; };
  // cut a length into pieces of about this long
  const cuts = (a, b, len, wild = 0.25) => { const n = Math.max(1, Math.round((b - a) / len)), l = [a]; for (let i = 1; i < n; i++) l.push(a + (b - a) * (i + rand(-wild, wild)) / n); l.push(b); return l; };

  const BUILD = { stairs: steps, cloth: table, pin: bar, chop: bar, ice: floe, noodle: noodles, shelfwall: screen, beam: trunk, bridge, rock: ledge, finish: terrace };
  for (const s of C.solids) {
    const sf = SURF[s.look]; if (!sf) continue;
    const hx = s.lhx ?? s.r, hz = s.lhz ?? s.r, slope = s.kind === 'ramp' ? (s.y1 - s.y0) / (2 * hz) : 0, y = s.kind === 'ramp' ? (s.y0 + s.y1) / 2 : s.y;
    const o = { s, hx, hz, h: s.h, slope, y, yaw: s.yaw, at: z => y - slope * z };
    (BUILD[s.look] || deck)(o, sf);
  }

  // ---------------------------------------------------------------- what holds things up
  // a red post on a stone foot in the stream, with a bracket under the beam
  function leg(x, top, z, r) {
    const y0 = below(x, z); if (top - y0 < 0.8) return;
    const foot = Math.min(1.55, (top - y0) * 0.5), f = heap('granite'), w = heap('oldwood'); shuffle(f); shuffle(w);
    f.tube([0, 0, 0], [0, foot, 0], [[0, r * 1.9, 0.45], [1, r * 1.55, 1]], 7, { cap: true }); f.done(x, y0, z);
    pole('leg', mat('lacquer'), 4, x, y0 + foot - 0.05, top - 0.3, z, r);
    const t = (px, py, pz, q) => q === 'b' ? [0.62, 0.62, 0.62] : [0.5, 0.5, 0.5];
    if (fine) w.brick(-r * 1.5, r * 1.5, -0.32, -0.14, -r * 1.5, r * 1.5, { b: 0, tint: t, skip: '' }); w.brick(-r * 2.6, r * 2.6, -0.15, 0, -r * 0.8, r * 0.8, { b: 0, along: 'x', tint: t, skip: '' }); w.done(x, top, z);
  }
  // beams across under a floor, their heads just outside it, and the legs
  function under(o, { r = 0.34, legs = true, inset = 0.75, out = 0.22 } = {}) {
    const { s, hx, hz, h, at } = o, w = heap('oldwood', o.slope), n = Math.max(2, Math.round(hz * 2 / 2.6)), deep = 0.3;
    w.quad([[-hx + 0.1, -h, -hz + 0.1], [hx - 0.1, -h, -hz + 0.1], [hx - 0.1, -h, hz - 0.1], [-hx + 0.1, -h, hz - 0.1]], [0, -1, 0], [0.42, 0.42, 0.42], 'x');
    for (let i = 0; i < n; i++) { const z = -hz + inset + (hz - inset) * 2 * i / (n - 1), c = tone(0.7, 0.95); shuffle(w); w.brick(-hx - out, hx + out, -h - deep, -h, z - 0.15, z + 0.15, { b: 0, along: 'x', skip: 't', tint: (x, py, pz, q) => dim(c, Math.abs(x) > hx ? 0.95 : 0.62) }); }
    w.done(s.x, o.y, s.z, o.yaw);
    if (!legs) return;
    const m = Math.max(2, Math.round(hz * 2 / 9) + 1), ca = Math.cos(o.yaw), sa = Math.sin(o.yaw);
    for (let i = 0; i < m; i++) for (const k of hx > 1.4 ? [-1, 1] : [0]) { const lz = -hz + inset + (hz - inset) * 2 * i / (m - 1), lx = k * (hx - inset * 0.9); leg(s.x + lx * ca + lz * sa, at(lz) - h - deep + 0.02, s.z - lx * sa + lz * ca, r); }
  }
  // a rope from a to b that hangs through
  function rope(t, a, b, sag, r, color = ROPE) {
    const n = fine ? 4 : 3, p = i => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; };
    for (let i = 0; i < n; i++) t.tube(p(i), p(i + 1), [[0, r, i % 2 ? 0.9 : 1.08], [1, r, i % 2 ? 0.8 : 1]], fine ? 4 : 3, { color });
  }
  // a tuft of moss, or a lump of snow higher up
  function tuft(t, x, y, z, r, wz) {
    const snow = wz < cold - 6, c = snow ? SNOW : MOSS[Math.floor(R() * 3)], n = 6, w0 = R() * 6, long = rand(1, 1.7);
    if (!snow && R() < 0.4) for (let i = 0; i < 4; i++) { // a few blades of grass
      const a = w0 + i * 1.7, q = r * 0.2, l = r * rand(1.2, 2), dx = Math.cos(a), dz = Math.sin(a), k = [dim(c, 0.7), dim(c, 0.7), dim(c, 1.5)], P = [[x - dz * q, y, z + dx * q], [x + dz * q, y, z - dx * q], [x + dx * l * 0.6, y + l, z + dz * l * 0.6]];
      t.quad(P, [0, 1, 0.2], k, 'y', 1); t.quad([P[1], P[0], P[2]], [0, 1, 0.2], k, 'y', 1);
    }
    const at = i => { const w = w0 + (i % n) / n * 6.283, q = r * (0.85 + 0.3 * Math.sin((i % n) * 2.4 + w0)); return [[x + Math.cos(w) * q, y - 0.03, z + Math.sin(w) * q * long], [Math.cos(w) * 0.6, 0.8, Math.sin(w) * 0.6]]; };
    for (let i = 0; i < n; i++) { const [p, np] = at(i), [q, nq] = at(i + 1); t.quad([q, p, [x, y + r * 0.38, z]], [nq, np, [0, 1, 0]], [dim(c, 0.5), dim(c, 0.5), c], 'y', 1); }
  }

  // ---------------------------------------------------------------- a floor with an edge
  function deck(o, sf) {
    const { s, hx, hz, h, slope } = o, edge = sf[2], w = { stone: 0.44, wood: 0.32, iron: 0.14 }[edge] || 0, H = { stone: 0.34, wood: 0.4, iron: 0.3 }[edge] || 0;
    const set = sf[0], own = s.look === 'belt' || s.look === 'beltback', m = own || sf[1] !== '#FFFFFF' ? A.mat(set, { color: sf[1], vertexColors: true, ...(own ? { name: s.look } : {}) }) : mat(set), f = new Heap(m.userData.size, slope), flip = s.look === 'beltback';
    if (flip) f.uvquad([[-hx, 0, hz], [hx, 0, hz], [hx, 0, -hz], [-hx, 0, -hz]], [0, 1, 0], WHITE, [[hx, -hz], [-hx, -hz], [-hx, hz], [hx, hz]].map(q => q.map(v => v / f.size)));
    else { // darker along the edges: that is where the dirt stays
      const a = hx - w + (w ? 0.05 : 0), b = hz - w + (w ? 0.05 : 0), q = Math.min(0.5, a * 0.3), k = [0.74, 0.74, 0.72], xs = [-a, -a + q, a - q, a], zs = [b, b - q, -b + q, -b], c = (i, j) => i % 3 && j % 3 ? WHITE : k;
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const g = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; f.quad(g.map(([p, r]) => [xs[p], 0, zs[r]]), [0, 1, 0], g.map(([p, r]) => w ? c(p, r) : WHITE), set === 'temple' ? 'z' : 'y'); }
    }
    put(s.look, m, f.geo(s.x, o.y, s.z, o.yaw));
    if (edge === 'stone') stoneEdge(o, w, H); else if (edge === 'wood') woodEdge(o, w, H); else if (edge === 'iron') ironEdge(o, w, H);
    if (Math.max(hx, hz) > 1.5) under(o);
  }
  // the four sides under an edge: [set, how far in, from, to]
  function skirt(o, set, d, y0, y1, along = 'y') {
    const { s, hx, hz } = o, f = heap(set, o.slope), x = hx - d, z = hz - d, ym = Math.max(y1, y0 - 0.45), a = [0.45, 0.45, 0.45], b = [0.86, 0.86, 0.86], c = [0.6, 0.6, 0.6];
    for (const [p, q, n] of [[[-x, z], [x, z], [0, 0, 1]], [[x, z], [x, -z], [1, 0, 0]], [[x, -z], [-x, -z], [0, 0, -1]], [[-x, -z], [-x, z], [-1, 0, 0]]]) for (const [t, u, kt, ku] of [[y0, ym, a, b], [ym, y1, b, c]]) if (t - u > 0.01) f.quad([[p[0], u, p[1]], [q[0], u, q[1]], [q[0], t, q[1]], [p[0], t, p[1]]], n, [ku, ku, kt, kt], along);
    f.done(s.x, o.y, s.z, o.yaw);
  }
  // hewn blocks around a terrace, a wall of flagstones below them
  function stoneEdge(o, w, H) {
    const { s, hx, hz } = o, f = heap('granite', o.slope), g = heap(null, o.slope), X = hx + 0.03, Z = hz + 0.03, low = (x, z) => 0.006 * Math.sin(x * 2.1 + z * 1.7);
    const run = (a, b, len, one) => { const l = cuts(a, b, len); for (let i = 0; i + 1 < l.length; i++) { shuffle(f); const c = tone(0.82, 1.06); one(l[i] + 0.008, l[i + 1] - 0.008, (x, y, z, q) => dim(c, q === 'b' ? 0.66 : q === 'e' ? 1.06 : 1)); } };
    for (const k of [-1, 1]) {
      run(-X, X, 1.7, (a, b, tint) => k > 0 ? f.brick(a, b, -H, 0.012, Z - w, Z, { b: 0.045, tint, top: low, skip: 'nd' }) : f.brick(a, b, -H, 0.012, -Z, -Z + w, { b: 0.045, tint, top: low, skip: 'sd' }));
      run(-Z + w, Z - w, 1.7, (a, b, tint) => k > 0 ? f.brick(X - w, X, -H, 0.012, a, b, { b: 0.045, tint, top: low, skip: 'wd' }) : f.brick(-X, -X + w, -H, 0.012, a, b, { b: 0.045, tint, top: low, skip: 'ed' }));
    }
    if (fine) for (let i = 0; i < (hx + hz) * 0.7; i++) { const k = R() < 0.5 ? -1 : 1, side = R() < hz / (hx + hz); tuft(g, side ? k * (hx - rand(0.04, 0.3)) : rand(-hx, hx), 0.01, side ? rand(-hz, hz) : k * (hz - rand(0.04, 0.2)), rand(0.06, 0.14), s.z); }
    f.done(s.x, o.y, s.z, o.yaw); g.done(s.x, o.y, s.z, o.yaw); skirt(o, 'flag', 0.1, -H, -o.h);
  }
  // squared beams around a wooden floor, boards below
  function woodEdge(o, w, H) {
    const { s, hx, hz } = o, f = heap('oldwood', o.slope), g = heap(null, o.slope), X = hx + 0.05, Z = hz + 0.05;
    const run = (a, b, one) => { const l = cuts(a, b, 6, 0.12); for (let i = 0; i + 1 < l.length; i++) { shuffle(f); const c = tone(0.86, 1.08); one(l[i] + 0.006, l[i + 1] - 0.006, (x, y, z, q) => dim(c, q === 'b' ? 0.6 : q === 'e' ? 1.08 : 1)); } };
    for (const k of [-1, 1]) {
      run(-X - 0.16, X + 0.16, (a, b, tint) => f.brick(a, b, -H, 0.015, k > 0 ? Z - w : -Z, k > 0 ? Z : -Z + w, { b: 0.035, tint, along: 'x', skip: 'd' }));
      run(-Z + w, Z - w, (a, b, tint) => f.brick(k > 0 ? X - w : -X, k > 0 ? X : -X + w, -H, 0.01, a, b, { b: 0.035, tint, along: 'z', skip: k > 0 ? 'wdns' : 'edns' }));
      for (const j of [-1, 1]) g.brick(k * (X - w / 2) - w * 0.62, k * (X - w / 2) + w * 0.62, -H * 0.72, -H * 0.42, j * (Z - w / 2) - w * 0.62, j * (Z - w / 2) + w * 0.62, { b: 0, tint: () => IRON, skip: 'd' }); // iron around the corners
    }
    f.done(s.x, o.y, s.z, o.yaw); g.done(s.x, o.y, s.z, o.yaw); skirt(o, 'timber', 0.1, -H, -o.h);
  }
  // a frame of black iron with rivets
  function ironEdge(o, w, H) {
    const { s, hx, hz } = o, f = heap('steel', o.slope), g = heap(null, o.slope), X = hx + 0.05, Z = hz + 0.03, tint = (x, y, z, q) => q === 'b' ? [0.5, 0.5, 0.5] : q === 'e' ? [1.15, 1.12, 1.1] : [0.85, 0.85, 0.85];
    for (const k of [-1, 1]) { f.brick(-X, X, -H, 0.012, k > 0 ? Z - w : -Z, k > 0 ? Z : -Z + w, { b: 0.03, tint, along: 'x' }); f.brick(k > 0 ? X - w : -X, k > 0 ? X : -X + w, -H, 0.012, -Z + w, Z - w, { b: 0.03, tint, along: 'z', skip: 'dns' }); if (fine) for (let z = -hz + 0.6; z < hz; z += 1.2) g.brick(k * X - 0.05, k * X + 0.05, -H * 0.62, -H * 0.36, z - 0.05, z + 0.05, { b: 0.02, tint: () => BRASS }); }
    f.done(s.x, o.y, s.z, o.yaw); g.done(s.x, o.y, s.z, o.yaw); skirt(o, 'steel', 0.12, -H, -o.h);
  }

  // ---------------------------------------------------------------- the shapes with a story of their own
  // hewn steps on the slope the runners feel, a low wall and a rope to each side
  function steps({ s, hx, hz, slope, y, at }) {
    const n = Math.round((s.y1 - s.y0) / 0.42), up = (s.y1 - s.y0) / n, l = hz * 2 / n, f = heap('granite'), t = heap(null), c = heap('granite', slope), w = heap('flag'), wood = heap('oldwood', slope), red = heap('lacquer');
    const bed = [0.16, 0.16, 0.13], low = up * 0.5 + 0.12; c.quad([[-hx, -low, hz - 0.05], [hx, -low, hz - 0.05], [hx, -low, -hz], [-hx, -low, -hz]], [0, 1, 0], bed);
    for (let i = 0; i < n; i++) {
      const Y = s.y0 - y + (i + 0.72) * up, zf = hz - i * l, xs = cuts(-hx, hx, fine ? 2.5 : 3.4, 0.28);
      for (let k = 0; k + 1 < xs.length; k++) {
        const a = xs[k], b = xs[k + 1], q = tone(0.84, 1.07), dy = rand(-0.012, 0.012), side = x => sm(0.55, 1, Math.abs(x) / hx), worn = x => Math.exp(-((x / 1.7) ** 2)); shuffle(f);
        f.brick(a + 0.005, b - 0.005, Y - up - 0.2, Y + dy, zf - l - 0.05, zf + rand(-0.018, 0.014), { b: 0.045, split: 0.22, skip: 'n' + (k ? 'w' : '') + (k + 2 < xs.length ? 'e' : '') + 'd', top: x => -0.018 * worn(x),
          tint: (x, py, z, e) => { const g = side(x), v = (e === 'b' ? 0.5 : e === 'e' ? 1.22 : z < zf - l + 0.02 ? 0.52 : z < zf - 0.2 ? 0.94 : 1.1) * (1 + 0.12 * worn(x)); return [q[0] * v * (1 - 0.18 * g), q[1] * v * (1 - 0.1 * g), q[2] * v * (1 - 0.24 * g)]; } });
      }
      if (fine) for (const k of [-1, 1]) if (R() < 0.32) tuft(t, k * (hx - rand(0.02, 0.3)), Y + 0.01, zf - l + rand(0.03, 0.2), rand(0.07, 0.15), s.z + zf);
    }
    for (const k of [-1, 1]) {
      const x0 = k > 0 ? hx + 0.01 : -hx - 0.43, x1 = x0 + 0.42, out = k * (hx + 0.36), z = cuts(-hz, hz, 2.3, 0.1), a = [0.4, 0.4, 0.4], b = [0.9, 0.9, 0.9], d = [0.6, 0.6, 0.6];
      for (let i = 0; i + 1 < z.length; i++) { const q = tone(); shuffle(c); c.brick(x0, x1, -0.42, 0.13 + rand(-0.01, 0.01), z[i] + 0.008, z[i + 1] - 0.008, { b: 0.05, along: 'z', skip: 'd' + (i ? 'n' : '') + (i + 2 < z.length ? 's' : ''), tint: (x, py, pz, e) => dim(q, e === 'b' ? 0.6 : 1) }); }
      const wall = (z0, z1, d0, d1, kt, kb) => { const P = [[out, at(z1) - y - d1, z1], [out, at(z0) - y - d1, z0], [out, at(z0) - y - d0, z0], [out, at(z1) - y - d0, z1]]; if (k > 0) w.quad(P, [1, 0, 0], [kb, kb, kt, kt]); else w.quad([P[1], P[0], P[3], P[2]], [-1, 0, 0], [kb, kb, kt, kt]); };
      wall(-hz, hz, 0.4, 0.85, a, b); wall(-hz, hz, 0.85, s.h, b, d);
      // posts with a cap, and a rope that hangs between them
      const m = Math.max(2, Math.round(hz * 2 / 3.3) + 1), px = k * (hx + 0.22), P = []; for (let i = 0; i < m; i++) P.push(hz - 0.2 - (hz - 0.2) * 2 * i / (m - 1));
      P.forEach((pz, i) => { const y0 = at(pz) - y + 0.08, big = i === 0 || i === m - 1, r = big ? 0.12 : 0.085, H = big ? 1.12 : 0.92; shuffle(red);
        red.brick(px - r, px + r, y0, y0 + H, pz - r, pz + r, { b: 0.02, tint: (x, py, z, e) => e === 'b' ? [0.45, 0.45, 0.45] : WHITE });
        t.brick(px - r - 0.03, px + r + 0.03, y0 + H - 0.02, y0 + H + 0.12, pz - r - 0.03, pz + r + 0.03, { b: 0.075, tint: (x, py, z, e) => e === 'b' ? IRON : BRASS });
        if (i) rope(t, [px, at(P[i - 1]) - y + 0.86, P[i - 1]], [px, at(pz) - y + 0.86, pz], 0.2, 0.034); });
    }
    wood.quad([[-hx - 0.3, -s.h, -hz], [hx + 0.3, -s.h, -hz], [hx + 0.3, -s.h, hz], [-hx - 0.3, -s.h, hz]], [0, -1, 0], [0.42, 0.42, 0.42], 'x');
    for (const k of [-1, 0, 1]) { shuffle(wood); wood.brick(k * (hx - 0.6) - 0.2, k * (hx - 0.6) + 0.2, -s.h - 0.34, -s.h, -hz + 0.05, hz - 0.05, { b: 0, along: 'z', skip: 't', tint: () => [0.66, 0.66, 0.66] }); }
    for (const z of [hz - 0.18, -hz + 0.2]) { shuffle(wood); wood.brick(-hx - 0.55, hx + 0.55, -s.h - 0.3, -s.h + 0.02, z - 0.17, z + 0.17, { b: 0.02, along: 'x', skip: '', tint: (x, py, pz, e) => dim(WHITE, e === 'b' ? 0.6 : 0.9) }); }
    { shuffle(c); c.brick(-hx, hx, -s.h, -0.35, hz - 0.3, hz - 0.02, { b: 0, skip: 'tnd', tint: (x, py, z, e) => dim(WHITE, e === 'b' ? 0.55 : 0.4) }); }
    f.done(s.x, y, s.z); t.done(s.x, y, s.z); c.done(s.x, y, s.z); w.done(s.x, y, s.z); wood.done(s.x, y, s.z); red.done(s.x, y, s.z);
    for (const e of [-1, 1]) for (const k of [-1, 1]) { const z = e * (hz - 0.6); leg(s.x + k * (hx - 0.6), at(z) - s.h - 0.32, s.z + z, 0.34); }
  }

  // a long table under a red and white cloth that hangs over its sides
  function table(o, sf) {
    const { s, hx, hz, h, slope } = o, f = heap('cloth', slope), n = Math.round(hz * 2 / 0.62), X = hx, wave = (i, k) => 0.05 + 0.05 * Math.sin(i * 1.9 + k) + 0.03 * Math.sin(i * 0.83 + k * 2), drop = (i, k) => 0.62 + 0.06 * Math.sin(i * 0.7 + k * 3) + (i % 2 ? 0.05 : 0);
    f.quad([[-X, 0, hz], [X, 0, hz], [X, 0, -hz], [-X, 0, -hz]], [0, 1, 0]);
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) {
      const p = j => { const z = hz - j * hz * 2 / n, a = wave(j, k); return [[k * X, 0, z], [k * (X + a), -drop(j, k), z], Math.cos(j * 1.9 + k) * 0.5]; }, a = p(i), b = p(i + 1), c0 = [1, 1, 1], c1 = v => dim(WHITE, 0.72 + 0.2 * v);
      const P = [a[1], b[1], b[0], a[0]], N = [[k, 0.1, a[2]], [k, 0.1, b[2]], [k * 0.7, 0.7, 0], [k * 0.7, 0.7, 0]], K = [c1(a[2]), c1(b[2]), c0, c0]; if (k > 0) f.quad(P, N, K, 'z'); else f.quad([P[1], P[0], P[3], P[2]], [N[1], N[0], N[3], N[2]], [K[1], K[0], K[3], K[2]], 'z');
    }
    for (const [z, k] of [[hz, 1], [-hz, -1]]) f.quad(k > 0 ? [[-X, -0.45, z + 0.02], [X, -0.45, z + 0.02], [X, 0, z], [-X, 0, z]] : [[X, -0.45, z - 0.02], [-X, -0.45, z - 0.02], [-X, 0, z], [X, 0, z]], [0, 0, k], [[0.7, 0.7, 0.7], [0.7, 0.7, 0.7], WHITE, WHITE]);
    f.done(s.x, o.y, s.z, o.yaw); skirt(o, 'timber', 0.14, -0.1, -h); under(o, { inset: 1 });
  }

  // a round wooden bar: the rolling pin and the chopstick
  function bar(o, sf) {
    const { s, hx, hz, h } = o, set = sf[0], f = heap(set, o.slope), n = 14, pow = s.look === 'pin' ? 0.62 : 0.4, P = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, c = Math.cos(a), q = Math.sin(a); P.push([Math.sign(c) * Math.abs(c) ** pow * hx, -h / 2 + Math.sign(q) * Math.abs(q) ** pow * h / 2, c, q]); }
    const size = f.size; let u = 0;
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], du = Math.hypot(b[0] - a[0], b[1] - a[1]), N = p => [p[2], p[3], 0], k = p => dim(WHITE, 0.5 + 0.5 * sm(-1, 0.4, p[3])); f.uvquad([[a[0], a[1], hz], [b[0], b[1], hz], [b[0], b[1], -hz], [a[0], a[1], -hz]].reverse(), [N(a), N(b), N(b), N(a)].reverse(), [k(a), k(b), k(b), k(a)].reverse(), [[u, -hz], [u + du, -hz], [u + du, hz], [u, hz]].map(q => q.map(v => v / size)).reverse()); u += du; }
    for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], z = k * hz, q = [[a[0], a[1], z], [b[0], b[1], z], [0, -h / 2, z]]; f.quad(k > 0 ? q : [q[1], q[0], q[2]], [0, 0, k], [0.8, 0.8, 0.8], 'y', 1); }
    f.done(s.x, o.y, s.z, o.yaw);
    if (s.look === 'chop') { const g = heap(null, o.slope); for (const z of [0.7, 1, 1.5]) g.brick(-hx - 0.015, hx + 0.015, -h - 0.01, 0.012, hz - z - 0.09, hz - z + 0.09, { b: 0.05, tint: () => BRASS, skip: '' }); g.done(s.x, o.y, s.z, o.yaw); }
    for (const e of [-1, 1]) leg(s.x, o.at(e * (hz - 1.2)) - h + 0.02, s.z + e * (hz - 1.2), Math.min(0.32, hx * 0.5)); // a trestle at each end
  }

  // a floe: broken edges, icicles, a rim of snow
  function floe(o, sf) {
    const { s, hx, hz, h } = o, f = heap('ice', o.slope), g = heap(null, o.slope), E = []; let n = 0;
    const walk = (x0, z0, x1, z1) => { const l = cuts(0, 1, 1.1 / Math.hypot(x1 - x0, z1 - z0), 0.3); for (let i = 0; i + 1 < l.length; i++) E.push([x0 + (x1 - x0) * l[i], z0 + (z1 - z0) * l[i]]); };
    walk(-hx, hz, hx, hz); walk(hx, hz, hx, -hz); walk(hx, -hz, -hx, -hz); walk(-hx, -hz, -hx, hz); n = E.length;
    const q = 0.28, inn = E.map(([x, z]) => [Math.max(-hx + q, Math.min(hx - q, x)), Math.max(-hz + q, Math.min(hz - q, z))]), out = E.map(([x, z]) => { const a = rand(0.02, 0.2); return [x + (Math.abs(x) > hx - 0.01 ? Math.sign(x) * a : 0), z + (Math.abs(z) > hz - 0.01 ? Math.sign(z) * a : 0)]; }), low = E.map(([x, z]) => { const a = rand(0.05, 0.4); return [x * (1 - a / hx), z * (1 - a / hz)]; }), deep = E.map(() => -h * rand(0.75, 1.15));
    f.quad([[-hx + q, 0, hz - q], [hx - q, 0, hz - q], [hx - q, 0, -hz + q], [-hx + q, 0, -hz + q]], [0, 1, 0]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, N = [E[j][1] - E[i][1], 0, E[i][0] - E[j][0]].map(v => -v), l = Math.hypot(...N) || 1, no = [N[0] / l, 0.12, N[2] / l], up = [0, 1, 0], a = [1, 1, 1], b = [0.62, 0.72, 0.8];
      g.quad([[out[i][0], -0.03, out[i][1]], [out[j][0], -0.03, out[j][1]], [inn[j][0], 0.014, inn[j][1]], [inn[i][0], 0.014, inn[i][1]]], [no, no, up, up], [dim(SNOW, 0.86), dim(SNOW, 0.86), SNOW, SNOW]);
      f.quad([[low[i][0], deep[i], low[i][1]], [low[j][0], deep[j], low[j][1]], [out[j][0], -0.03, out[j][1]], [out[i][0], -0.03, out[i][1]]], no, [b, b, a, a]);
      if (R() < 0.8) { const x = (low[i][0] + out[i][0]) / 2, z = (low[i][1] + out[i][1]) / 2, L = rand(0.4, 1.3), r = rand(0.07, 0.15); f.tube([x, deep[i] + 0.35, z], [x + rand(-0.04, 0.04), deep[i] - L, z], [[0, r, 0.8], [1, 0.01, 1.15]], 4); }
    }
    f.quad([[-hx + 0.3, -h * 0.9, -hz + 0.3], [hx - 0.3, -h * 0.9, -hz + 0.3], [hx - 0.3, -h * 0.9, hz - 0.3], [-hx + 0.3, -h * 0.9, hz - 0.3]], [0, -1, 0], [0.5, 0.6, 0.68]);
    f.done(s.x, o.y, s.z, o.yaw); g.done(s.x, o.y, s.z, o.yaw); under({ ...o, h: h * 0.9 }, { out: -0.5 });
  }

  // a wall of fresh noodles hanging over a rack
  function noodles(o, sf) {
    const { s, hx, hz, h } = o, f = heap('noodle', 0), r = 0.42, n = 4, prof = []; // from the foot of the near side, over the top, down the far side
    prof.push([hz, -h, 0.55]); prof.push([hz, -h * 0.6, 0.9]); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; prof.push([hz - r + Math.cos(a) * r, -r + Math.sin(a) * r, 1]); } for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i / n * Math.PI / 2; prof.push([-hz + r + Math.cos(a) * r, -r + Math.sin(a) * r, 1]); } prof.push([-hz, -h, 0.5]);
    let v = 0; for (let i = 0; i + 1 < prof.length; i++) { const [z0, y0, k0] = prof[i], [z1, y1, k1] = prof[i + 1], d = Math.hypot(z1 - z0, y1 - y0), nn = (z, y) => y > -r - 0.01 ? [0, (y + r) / r, z > 0 ? (z - hz + r) / r : (z + hz - r) / r] : [0, 0, Math.sign(z)], N0 = nn(z0, y0), N1 = nn(z1, y1), U = u => u / f.size;
      f.uvquad([[-hx, y0, z0], [hx, y0, z0], [hx, y1, z1], [-hx, y1, z1]], [N0, N0, N1, N1], [dim(WHITE, k0), dim(WHITE, k0), dim(WHITE, k1), dim(WHITE, k1)], [[U(-hx), U(v)], [U(hx), U(v)], [U(hx), U(v + d)], [U(-hx), U(v + d)]]); v += d; }
    for (const k of [-1, 1]) for (let i = 0; i + 1 < prof.length; i++) { // the two ends
      const [z0, y0, k0] = prof[i], [z1, y1, k1] = prof[i + 1], a = [k * hx, y0, z0], b = [k * hx, y1, z1], m0 = [k * hx, y0, 0], m1 = [k * hx, y1, 0];
      if (Math.abs(y1 - y0) > 0.001) f.quad(k > 0 ? [m1, b, a, m0] : [b, m1, m0, a], [k, 0, 0], [k1, k1, k0, k0].map(v => dim(WHITE, v * 0.94)));
    }
    for (let i = 0; i < (fine ? hx * 4 : 6); i++) { const x = rand(-hx, hx), a = rand(0.4, h * 0.55), z = hz + 0.02, rr = rand(0.05, 0.075); shuffle(f); let p = [x, -a, z]; const m = 3, L = rand(1, Math.max(1.2, h - a)); for (let j = 1; j <= m; j++) { const q = [x + rand(-0.12, 0.12), -a - L * j / m, z + 0.02 + rand(0, 0.05)]; f.tube(p, q, [[0, rr, 1], [1, rr, 0.92]], 4); p = q; } } // loose ones
    f.done(s.x, o.y, s.z, o.yaw); under({ ...o, h: h }, { inset: 0.9 });
  }

  // a rack of woven bamboo in a wooden frame
  function screen(o, sf) {
    const { s, hx, hz, h } = o, f = heap('weave'), w = heap('oldwood'); f.brick(-hx, hx, -h, 0, -hz, hz, { b: 0, skip: 't', tint: (x, y) => dim(WHITE, y < -h + 0.1 ? 0.6 : 0.85) }); f.done(s.x, o.y, s.z, o.yaw);
    for (let i = 0; i <= 4; i++) { const x = -hx + hx * 2 * i / 4; shuffle(w); w.brick(x - 0.14, x + 0.14, -h, 0, -hz - 0.06, hz + 0.08, { b: 0, skip: 'nt', tint: (a, y) => dim(WHITE, y < -h + 0.1 ? 0.5 : 0.8) }); } w.done(s.x, o.y, s.z, o.yaw);
  }

  // an old trunk, squared with an axe
  function trunk(o, sf) {
    if (o.hx > o.hz) return trunk({ ...o, hx: o.hz, hz: o.hx, slope: 0, yaw: o.yaw + Math.PI / 2, at: () => o.y }, sf); // it lies across
    const { s, hx, hz, h } = o, f = heap('oldwood', o.slope), g = heap(null, o.slope), n = Math.max(3, Math.round(hz * 2 / 2)), b = Math.min(0.12, hx * 0.3), R0 = Array.from({ length: n + 1 }, () => [rand(-0.03, 0.05), rand(-0.05, 0.02), rand(0.8, 1.15), rand(0, 0.06), rand(0.88, 1.06)]);
    const ring = i => { const z = hz - hz * 2 * i / n, [a, c, q, d, k] = R0[i], B = b * q; return { k, z, P: [[-hx + B, 0.012 - d * 0.2, z], [hx - B, 0.012 - d * 0.2, z], [hx + a, -B, z], [hx + c, -h + 0.08, z], [hx - 0.1, -h - d, z], [-hx + 0.1, -h - d, z], [-hx - c, -h + 0.08, z], [-hx - a, -B, z]], K: [1, 1, 1.02, 0.7, 0.5, 0.5, 0.7, 1.02] }; };
    const N = [[-0.15, 1, 0], [0.15, 1, 0], [0.8, 0.5, 0], [1, -0.1, 0], [0.3, -1, 0], [-0.3, -1, 0], [-1, -0.1, 0], [-0.8, 0.5, 0]];
    for (let i = 0; i < n; i++) { const a = ring(i), c = ring(i + 1); for (let j = 0; j < 8; j++) { const e = (j + 1) % 8; f.quad([a.P[j], a.P[e], c.P[e], c.P[j]], [N[j], N[e], N[e], N[j]], [dim(WHITE, a.K[j] * a.k), dim(WHITE, a.K[e] * a.k), dim(WHITE, c.K[e] * c.k), dim(WHITE, c.K[j] * c.k)], 'z'); } }
    for (const [i, k] of [[0, 1], [n, -1]]) { const P = ring(i).P; for (let j = 1; j < 7; j++) f.quad(k > 0 ? [P[0], P[j + 1], P[j]] : [P[0], P[j], P[j + 1]], [0, 0, k], [1.12, 1.02, 0.86], 'y', 1); }
    for (const z of hz > 2 ? [hz - 0.6, -hz + 0.6] : []) g.brick(-hx - 0.06, hx + 0.06, -h - 0.07, 0.018, z - 0.09, z + 0.09, { b: 0.02, tint: () => IRON, skip: '' });
    if (fine) for (let i = 0; i < hz * 1.5; i++) { const k = R() < 0.5 ? -1 : 1; tuft(g, k * (hx - 0.03), -0.03, rand(-hz, hz), rand(0.06, 0.12), s.z); }
    f.done(s.x, o.y, s.z, o.yaw); g.done(s.x, o.y, s.z, o.yaw);
    const ca = Math.cos(o.yaw), sa = Math.sin(o.yaw); for (const e of [-1, 1]) { const z = e * (hz - Math.min(1, hz * 0.4)); leg(s.x + z * sa, o.at(z) - h + 0.03, s.z + z * ca, Math.min(0.32, hx * 0.6 + 0.1)); }
  }

  // planks on two ropes, with a rope to hold on to on both sides
  function bridge(o, sf) {
    const { s, hx, hz, h } = o, f = heap('oldwood', o.slope), g = heap(null, o.slope), n = Math.max(2, Math.round(hz * 2 / 0.44)), l = hz * 2 / n;
    for (let i = 0; i < n; i++) { const z = hz - i * l, c = tone(0.72, 1.08), a = rand(0, 0.09), b = rand(0, 0.09), tilt = rand(-0.007, 0.007); shuffle(f); f.brick(-hx - a, hx + b, -0.1, rand(-0.006, 0.01), z - l + rand(0.022, 0.034), z - rand(0.022, 0.034), { b: 0.018, along: 'x', skip: '', top: x => x * tilt, tint: (x, y, pz, e) => dim(c, e === 'b' ? 0.55 : e === 'e' ? 1.06 : 1) }); }
    const m = Math.max(1, Math.round(hz * 2 / 4.4)), X = hx + 0.2, P = Array.from({ length: m + 1 }, (_, i) => hz - hz * 2 * i / m), red = heap('lacquer');
    for (const k of [-1, 1]) {
      for (const x of [k * (hx - 0.25), k * (hx + 0.02)]) g.tube([x, -0.16, hz + 0.1], [x, -0.16, -hz - 0.1], [[0, 0.055, 0.8], [1, 0.055, 0.8]], 5, { color: ROPE });
      P.forEach((z, i) => { const end = i === 0 || i === m, H = end ? 1.3 : 1.02, r = end ? 0.13 : 0.07; shuffle(red); const y0 = -0.35 - o.slope * z; const q = red; q.brick(k * X - r, k * X + r, y0, y0 + 0.35 + H, z - r, z + r, { b: 0.025, tint: (x, y, pz, e) => dim(WHITE, e === 'b' ? 0.5 : 1) });
        if (i) { const z0 = P[i - 1]; rope(g, [k * X, 0.96, z0], [k * X, 0.96, z], 0.24, 0.036); for (let j = 1, c = Math.round((z0 - z) / 0.9); j < c; j++) { const u = j / c, zz = z0 + (z - z0) * u; g.tube([k * X, 0.96 - 0.96 * u * (1 - u), zz], [k * (hx + 0.03), -0.14, zz], [[0, 0.016, 1], [1, 0.016, 0.8]], 3, { color: ROPE }); } } });
    }
    f.done(s.x, o.y, s.z, o.yaw); g.done(s.x, o.y, s.z, o.yaw); red.done(s.x, o.y, s.z, o.yaw);
    const ca = Math.cos(o.yaw), sa = Math.sin(o.yaw), e = Math.max(0, hz - 0.3); for (const k of [-1, 1]) for (const z of [e, -e]) { const x = k * X; leg(s.x + x * ca + z * sa, o.at(z) - 0.3, s.z - x * sa + z * ca, 0.2); }
  }

  // a ledge of living rock: flat where you walk, rough all around, narrower below
  function ledge(o, sf) {
    const { s, hx, hz, h } = o, f = heap('rock', o.slope), g = heap(null, o.slope), n = Math.max(12, Math.round((hx + hz) * 4 / 1.3)), per = [], L = (hx + hz) * 4, down = Math.max(h, 1.4);
    for (let i = 0; i < n; i++) { let d = i / n * L; let x, z; if (d < hx * 2) { x = -hx + d; z = hz; } else if ((d -= hx * 2) < hz * 2) { x = hx; z = hz - d; } else if ((d -= hz * 2) < hx * 2) { x = hx - d; z = -hz; } else { d -= hx * 2; x = -hx; z = -hz + d; } per.push([x, z]); }
    const rows = [[-0.3, 0, 0.012], [0, 0.05, -0.05], [0.14, 0.22, -0.38], [0.02, 0.3, -0.75], [-0.5, 0.4, -1]]; // [how far out, how rough, how deep (part of the height)]
    const V = rows.map(([a, j, d], r) => per.map(([x, z]) => { const l = Math.hypot(x / hx, z / hz) || 1, q = Math.min(s.name === 'wall' ? -0.02 : 9, a + rand(-j, j) * (r > 1 ? 1 : 0.6)), nx = Math.abs(x) >= hx - 0.01 ? Math.sign(x) : x / hx * 0.3, nz = Math.abs(z) >= hz - 0.01 ? Math.sign(z) : z / hz * 0.3; return [x + nx * q, r < 2 ? d + rand(-0.008, 0.008) : d * down * rand(0.88, 1.1), z + nz * q]; }));
    f.quad([[-hx + 0.3, 0.012, hz - 0.3], [hx - 0.3, 0.012, hz - 0.3], [hx - 0.3, 0.012, -hz + 0.3], [-hx + 0.3, 0.012, -hz + 0.3]], [0, 1, 0]);
    const inn = per.map(([x, z]) => [Math.max(-hx + 0.3, Math.min(hx - 0.3, x)), 0.012, Math.max(-hz + 0.3, Math.min(hz - 0.3, z))]); V[0] = inn;
    const K = [1, 1.02, 0.9, 0.66, 0.42], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, P = [V[r + 1][i], V[r + 1][j], V[r][j], V[r][i]]; a.set(...P[1]).sub(c.set(...P[0])); b.set(...P[3]).sub(c); a.cross(b).normalize(); const N = [a.x, a.y, a.z], k0 = dim(WHITE, K[r + 1]), k1 = dim(WHITE, K[r]); f.quad(P, N, [k0, k0, k1, k1]); }
    if (fine) for (let i = 0; i < n; i++) if (R() < 0.6) tuft(g, per[i][0] * 0.98, 0, per[i][1] * 0.98, rand(0.08, 0.2), s.z + per[i][1]);
    f.done(s.x, o.y, s.z, o.yaw); g.done(s.x, o.y, s.z, o.yaw);
    const foot = heap('rock'), y0 = below(s.x, s.z), top = o.at(0) - down * 0.9; if (top - y0 > 0.5) { const r = Math.min(hx, hz) * 0.72; foot.tube([0, 0, 0], [0, top - y0, 0], [[0, r * 1.25, 0.4], [0.35, r * 0.95, 0.8], [0.7, r * 0.84, 0.8], [1, r * 1.12, 0.42]], 9, { rep: Math.max(1, Math.round(r * 1.6)) }); foot.done(s.x, y0, s.z); }
  }

  // the last terrace: dark red boards, and a carpet to the gate
  function terrace(o, sf) {
    deck(o, sf); const { s, hx, hz } = o, f = heap('carpet'), w = 2.2, y = 0.016, t = f.size, c = dim(WHITE, 1);
    f.uvquad([[-w, y, hz - 0.1], [w, y, hz - 0.1], [w, y, -hz + 0.1], [-w, y, -hz + 0.1]], [0, 1, 0], c, [[0, 0], [1, 0], [1, (hz * 2 - 0.2) / t], [0, (hz * 2 - 0.2) / t]]); f.done(s.x, o.y, s.z, o.yaw);
  }
}
