// WOK WARS: what you run on. The large surfaces of the route (terraces,
// stairs, ramps, bridges), the posts that hold them up, and the helpers that
// give a shape its texture coordinates in metres.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';

// what the large surfaces are made of, and their edge
export const SURF = {
  counter: ['tile', '#FFFFFF', 'red'], start: ['walnut', '#FFFFFF', 'red'], cloth: ['cloth', '#FFFFFF', 'gold'], tiles: ['jade', '#FFFFFF', 'gold'],
  pin: ['bamboo', '#FFFFFF', null], chop: ['lacquer', '#FFFFFF', null], pan: ['steel', '#FFFFFF', 'dark'], shelf: ['lacquer', '#FFFFFF', 'gold'], shelfwall: ['weave', '#FFFFFF', null],
  ice: ['ice', '#FFFFFF', 'frost'], noodle: ['noodle', '#FFFFFF', null], floured: ['flour', '#FFFFFF', 'gold'], slide: ['steel', '#BFE9FF', 'gold'], finish: ['lacquer', '#B08E8A', 'gold'], wood: ['walnut', '#FFFFFF', null],
  stairs: ['tile', '#E9DFCF', null],
  belt: ['belt', '#FFFFFF', 'dark'], beltback: ['belt', '#FF9A86', 'dark'],
};
const EDGE = { red: ['#B3202A', 0.35, 0], gold: ['#E0A63A', 0.3, 1], dark: ['#33363C', 0.45, 0.8], frost: ['#E9F8FF', 0.25, 0.1] };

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


// Everything that never moves is collected per material, and becomes one mesh.
export function createKit({ A, C, STREAM }) {
  const groups = new Map(), below = (x, z) => C.level(z) + STREAM - 1; // where a leg stands
  const put = (key, material, g) => { if (!groups.has(key)) groups.set(key, { material, list: [] }); groups.get(key).list.push(g); };
  const bar = new THREE.CylinderGeometry(1, 1, 1, 8, 1).translate(0, 0.5, 0);
  const pole = (key, material, size, x, y0, y1, z, r) => put(key, material, dressGeo(bar.clone().scale(r, y1 - y0, r).translate(0, y0 - y1, 0), size, { shade: 0.35, h: y1 - y0 }).translate(x, y1, z));
  const edge = k => A.plain(EDGE[k][0], { roughness: EDGE[k][1], metalness: EDGE[k][2], vertexColors: true });
  return { groups, put, pole, edge, below };
}

export function buildRoute({ C, A, kit }) {
  const { put, pole, edge, below } = kit;
  for (const s of C.solids) {
    const sf = SURF[s.look];
    if (!sf) continue;
    if (s.look === 'stairs') { steps(s, sf); continue; }
    const m = A.mat(sf[0], { color: sf[1], vertexColors: true, ...(s.look === 'slide' ? { rough: 0.35 } : {}), ...(s.look === 'belt' || s.look === 'beltback' ? { name: s.look } : {}) });
    const long = Math.max(s.lhx, s.lhz);
    let g = slab(s.lhx, s.h, s.lhz, s.look === 'pin' ? 0.42 : s.look === 'noodle' ? 0.5 : 0.18);
    if (s.kind === 'ramp') g = tilt(g, s);
    g = dressGeo(g, m.userData.size, { flip: s.look === 'beltback', h: s.h });
    put(s.look, m, turn(g, s));
    if (sf[2]) { let e = slab(s.lhx + 0.13, 0.42, s.lhz + 0.13, 0.14).translate(0, -0.2, 0); if (s.kind === 'ramp') e = tilt(e, s); put('edge' + sf[2], edge(sf[2]), turn(dressGeo(e, 4, { shade: 0.2, h: 0.6 }), s)); }
    // what holds it up
    const by = (s.kind === 'ramp' ? Math.min(s.y0, s.y1) : s.y) - s.h;
    if (long > 1.5 && !['chop', 'shelfwall'].includes(s.look)) for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = i * Math.max(0, s.lhx - 0.9), lz = j * Math.max(0, s.lhz - 0.9), ca = Math.cos(s.yaw), sa = Math.sin(s.yaw);
      const topY = s.kind === 'ramp' ? (j > 0 ? s.y0 : s.y1) - s.h : by;
      pole('leg', A.mat('lacquer', { vertexColors: true }), 5, s.x + lx * ca + lz * sa, below(0, s.z + lz), topY + 0.2, s.z - lx * sa + lz * ca, Math.min(0.55, s.lhx * 0.6));
    }
  }
  // a stair: treads on the slope the runners feel, on a solid block, with a red rail to each side
  function steps(s, sf) {
    const n = Math.round((s.y1 - s.y0) / 0.42), up = (s.y1 - s.y0) / n, l = s.hz * 2 / n, m = A.mat(sf[0], { color: sf[1], vertexColors: true });
    for (let i = 0; i < n; i++) { const y = s.y0 + (i + 0.72) * up, h = up + 0.9; put('stairs', m, dressGeo(new THREE.BoxGeometry(s.hx * 2, h, l + 0.06).translate(0, -h / 2, 0), 3, { shade: 0.55, h: up * 1.6 }).translate(s.x, y, s.z + s.hz - (i + 0.5) * l)); }
    for (const k of [-1, 1]) {
      put('rail0', A.mat('lacquer', { vertexColors: true }), dressGeo(tilt(new THREE.BoxGeometry(0.5, 1.7, s.hz * 2, 1, 1, 1).translate(0, -0.3, 0), s), 4, { shade: 0.2 }).translate(s.x + k * (s.hx + 0.27), 0, s.z));
      put('edgegold', edge('gold'), dressGeo(tilt(new THREE.BoxGeometry(0.62, 0.14, s.hz * 2, 1, 1, 1).translate(0, 0.6, 0), s), 4, { shade: 0 }).translate(s.x + k * (s.hx + 0.27), 0, s.z));
      for (const e of [-1, 1]) { const y = e > 0 ? s.y0 : s.y1, z = s.z + e * (s.hz - 0.4); pole('leg', A.mat('lacquer', { vertexColors: true }), 5, s.x + k * (s.hx - 0.4), below(0, z), y - 0.5, z, 0.45); }
    }
  }
  function turn(g, s) { return g.rotateY(s.yaw).translate(s.x, s.kind === 'ramp' ? 0 : s.y, s.z); }
  function tilt(g, s) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + s.y0 + (s.y1 - s.y0) * (0.5 - p.getZ(i) / (2 * s.lhz))); g.computeVertexNormals(); return g; }
}
