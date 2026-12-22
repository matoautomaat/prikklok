// WOK WARS: the mountain under the course. One ridge from the rice terraces to
// the summit, a stream below the route, trees on the banks, and peaks and
// clouds far away. Everything here is scenery: nobody ever touches it.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { STREAM, BANK, WIDE, rng } from './course.js';

const TAU = Math.PI * 2;
// grass, bank, rock and water of the six zones
const LAND = [
  { grass: ['#8DC653', '#7AB648', '#A3D05E'], rock: '#A58B63', water: '#4FC3D9' },
  { grass: ['#5FA84E', '#4F9A48', '#74B858'], rock: '#8D8A66', water: '#36B0B4' },
  { grass: ['#86B77C', '#78AB74', '#9CC58A'], rock: '#8F8F86', water: '#5CD0B4' },
  { grass: ['#D08A3E', '#C4752F', '#DDA24A'], rock: '#8E5B43', water: '#E2452A' },
  { grass: ['#F4F9FF', '#E6F0FA', '#FFFFFF'], rock: '#93A6BC', water: '#8FDCF7' },
  { grass: ['#FFF4DC', '#F9E9C4', '#FFFBEF'], rock: '#C2A277', water: '#FFD56B' },
];
// what grows there: [model, how many, nearest and farthest from the route, smallest and largest]
const GROW = [
  [['riceplant', 150, 15, 34, 0.9, 1.5], ['blossom', 9, 21, 48, 0.9, 1.3], ['rock', 5, 18, 40, 0.5, 1.1]],
  [['bamboostand', 30, 19, 50, 0.8, 1.25], ['rock', 6, 17, 34, 0.5, 1]],
  [['pine', 18, 20, 52, 0.8, 1.3], ['rock', 9, 17, 36, 0.6, 1.3], ['stonelantern', 6, 16, 18, 1, 1.2], ['teapot', 1, 24, 28, 1, 1.2], ['steamerstack', 1, 24, 28, 1, 1.2]],
  [['maple', 26, 19, 50, 0.8, 1.35], ['rock', 7, 17, 34, 0.5, 1.2], ['chili', 2, 22, 30, 0.9, 1.3]],
  [['pinesnow', 24, 19, 52, 0.8, 1.35], ['rocksnow', 9, 17, 38, 0.6, 1.4]],
  [['pinesnow', 6, 26, 40, 0.8, 1.1], ['stonelantern', 6, 16, 17, 1.1, 1.3], ['blossom', 8, 20, 30, 0.9, 1.2]],
];
const RAD = { bamboostand: 3, pine: 3, pinesnow: 3, maple: 3.4, blossom: 3, rock: 1.8, rocksnow: 1.8, teapot: 6, steamerstack: 5, chili: 5, stonelantern: 1, riceplant: 0.35 };

export function buildMountain({ C, Q, A, G, many, manyGeo, matrix, liquid }) {
  const R = rng(C.seed * 131 + 9), rand = (a, b) => a + (b - a) * R(), own = m => { m.userData.own = true; G.add(m); return m; };
  const F = C.finish, top = F.z - 78, foot = 46;
  const ripple = (x, z) => Math.sin(x * 0.21 + z * 0.13) * 0.5 + Math.sin(x * 0.11 - z * 0.19 + 2) * 0.5; // -1..1

  // the height of the mountain itself, next to the stream
  function ground(x, z) {
    const a = Math.abs(x), over = Math.max(0, a - (WIDE + 3)), n = ripple(x, z);
    let y = C.level(z) + BANK + Math.min(1, Math.max(0, a - WIDE) / 5) * (0.5 + n * 0.7) - over * over * 0.0105 - over * 0.12;
    if (z < top) y -= (top - z) ** 1.55 * 0.35; // past the temple it drops away
    if (z > 14) y -= (z - 14) ** 1.3 * 0.12;
    return y + n * Math.min(5, over * 0.1);
  }
  const zoneMix = z => { const k = C.zoneAt(0, z), r = C.zones.find(q => q.k === k), u = (r.z1 - z), w = 9; return u < w && k ? [k - 1, k, 0.5 + u / w / 2] : [k, k, 1]; };
  const col = LAND.map(l => ({ grass: l.grass.map(c => new THREE.Color(c)), rock: new THREE.Color(l.rock), water: new THREE.Color(l.water) }));

  // ------------------------------------------------------------ the ridge
  { const pos = [], colr = [], c = new THREE.Color(), d = new THREE.Color(), A0 = new THREE.Vector3(), B0 = new THREE.Vector3(), N0 = new THREE.Vector3();
    const xs = [WIDE - 0.5, WIDE, WIDE + 3, WIDE + 7.5, 28, 38, 52, 72, 100, 140, 190], zs = []; for (let z = foot; z > top - 90; z -= z > top ? 4.5 : 9) zs.push(z);
    const at = (i, j, s) => { const z = zs[j], jig = i > 2 ? ripple(i * 9, z * 3) * 1.6 : 0, x = (xs[i] + jig) * s; return i ? [x, ground(x, z), z] : [x, C.level(z) + STREAM - 1, z]; };
    const face = (p, q, r) => {
      A0.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); B0.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); N0.crossVectors(A0, B0).normalize();
      const z = (p[2] + q[2] + r[2]) / 3, [k0, k1, u] = zoneMix(z), n = Math.floor(R() * 3), steep = N0.y < 0.62;
      c.copy(steep ? col[k0].rock : col[k0].grass[n]).lerp(d.copy(steep ? col[k1].rock : col[k1].grass[n]), u); if (steep) c.multiplyScalar(0.92 + R() * 0.16);
      for (const v of [p, q, r]) { pos.push(...v); colr.push(c.r, c.g, c.b); }
    };
    for (const s of [-1, 1]) for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
      const a = at(i, j, s), b = at(i + 1, j, s), e = at(i, j + 1, s), f = at(i + 1, j + 1, s);
      if (s > 0) { face(a, b, e); face(b, f, e); } else { face(a, e, b); face(b, e, f); }
    }
    // the top itself, behind the last terrace, and the meadow at the foot
    const flat = (z1, z0, step) => { for (let z = z1; z > z0; z -= step) for (let x = -WIDE; x < WIDE; x += 7) { const h = (x, z) => [x, ground(Math.sign(x || 1) * Math.max(WIDE, Math.abs(x)), z), z], a = h(x, z), b = h(x + 7, z), e = h(x, z - step), f = h(x + 7, z - step); face(a, b, e); face(b, f, e); } };
    flat(F.z - 18, top - 80, 9); flat(foot, 13, 4.5);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.computeVertexNormals();
    const m = own(new THREE.Mesh(g, A.plain('#FFFFFF', { vertexColors: true, roughness: 0.95 }))); m.receiveShadow = true; }

  // ------------------------------------------------------------ the stream, from the summit down
  { const z1 = 13, z0 = F.z - 20, n = Math.round((z1 - z0) / 2.2), g = new THREE.PlaneGeometry(WIDE * 2, z1 - z0, 4, n).rotateX(-Math.PI / 2).translate(0, 0, (z0 + z1) / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), white = new THREE.Color('#FFFFFF'), q = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), [k0, k1, u] = zoneMix(z), fall = Math.min(1, Math.max(0, (C.level(z - 1) - C.level(z + 1)) / 2 - 0.25) * 1.6); p.setY(i, C.level(z) + STREAM); q.copy(col[k0].water).lerp(col[k1].water, u).lerp(white, fall * 0.38).toArray(c, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); own(new THREE.Mesh(g, liquid)); }

  // ------------------------------------------------------------ what stands on it
  const by = {}, placed = [];
  for (const r of C.zones) for (const [name, count, a, b, s0, s1] of GROW[r.k]) {
    if (!A.has(name)) continue;
    const n = Math.max(1, Math.round(count * (count > 2 ? Q.decor : 1) * (r.z1 - r.z0) / 65)), z1 = Math.min(r.z1, 30), z0 = Math.max(r.z0, top + 6);
    for (let i = 0, tries = 0; i < n && tries < n * 12; tries++) {
      const s = R() < 0.5 ? -1 : 1, x = s * (a + (b - a) * R() ** 1.5), z = rand(z0, z1), sc = rand(s0, s1), rad = RAD[name] * sc;
      if (Math.abs(x) - rad < WIDE + 0.6 || placed.some(p => Math.hypot(p.x - x, p.z - z) < p.r + rad)) continue;
      placed.push({ x, z, r: rad * 0.8 }); (by[name] ||= []).push([x, ground(x, z) - 0.25, z, rand(0, TAU), sc]); i++;
    }
  }
  if (A.has('stonelantern')) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) (by.stonelantern ||= []).push([F.x + s * 9.6, F.y, F.z - 1 - i * 4, s * Math.PI / 2, 1.2]); // a row on the last terrace
  for (const [name, l] of Object.entries(by)) { const m = many(name, l.length, { cast: name !== 'riceplant' && !Q.lite, receive: false }); l.forEach((q, i) => m.set(i, matrix(...q))); }

  // the temple on the summit: big enough to see from the first step, so you always know where you are going
  if (A.has('pagoda')) { const p = A.make('pagoda', { cast: false }); p.scale.setScalar(2.3); p.position.set(F.x, F.y - 0.6, F.z - 50); G.add(p); }

  // ------------------------------------------------------------ far away
  if (A.has('karst')) {
    const l = []; for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, u = (i + rand(0, 1)) / 16, z = 10 + (F.z - 120) * u, sc = rand(1, 1.9); l.push([s * rand(150, 270), Math.min(F.y - 88 * sc, C.level(z) - rand(70, 95)), z, rand(0, TAU), sc]); }
    const m = many('karst', l.length, { cast: false, receive: false }); l.forEach((q, i) => m.set(i, matrix(...q)));
  }
  { // a sea of clouds along both sides
    const g = new THREE.IcosahedronGeometry(1, 1), l = []; for (let i = 0, n = Math.round(70 * Q.decor); i < n; i++) { const s = i % 2 ? 1 : -1, z = 60 + (F.z - 130) * (i / n), sc = rand(9, 20); l.push([s * rand(62, 150), C.level(z) - rand(24, 40), z, rand(0, TAU), sc, sc * rand(0.32, 0.45), sc * rand(0.7, 1)]); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI + Math.PI, sc = rand(12, 22); l.push([Math.cos(a) * 75, F.y - rand(16, 26), F.z - 60 + Math.sin(a) * 40, rand(0, TAU), sc, sc * 0.4, sc * 0.8]); }
    const m = manyGeo(g, A.plain('#FFFFFF', { roughness: 1, emissive: '#C9D6E2', emissiveIntensity: 0.55 }), l.length, { receive: false }); l.forEach((q, i) => m.setMatrixAt(i, matrix(...q))); }
  return { ground };
}
