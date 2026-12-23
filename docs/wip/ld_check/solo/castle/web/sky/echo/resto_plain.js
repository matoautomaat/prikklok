// CHEN'S GARDEN from far away: a simple shape made from the plan, one mesh, nothing to fetch. It is what you see from the meadow, and
// what stands there while the real house comes over the line. plainIn: tables and walls for as long as there is no inside.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

// triangles with a colour each, in metres of the site
function bricks() {
  const pos = [], nor = [], col = [], c = new THREE.Color(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  const face = (color, ...p) => { c.set(color); a.fromArray(p[1]).sub(n.fromArray(p[0])); b.fromArray(p[2]).sub(n); n.crossVectors(a, b).normalize(); for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i], p[i + 1]]) { pos.push(...q); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); } };
  const box = (x0, z0, x1, z1, y0, y1, wall, top = wall) => { face(wall, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); face(wall, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]); face(wall, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); face(wall, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); face(top, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); };
  const mesh = m => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  return { face, box, mesh };
}
export function plainFar(look, { HOUSE, FLOOR }, { GROUND, PAVILION, POND, HEDGES, SIGNS }) {
  const B = bricks(), { box, face } = B, flat = ([a, b, c, d], y, color) => face(color, [a, y, d], [c, y, d], [c, y, b], [a, y, b]);
  for (const q of GROUND.tar) flat(q, 0.02, '#8A8C90'); flat(GROUND.road, 0.03, '#6E7176'); flat(GROUND.terrace, 0.02, '#B9B2A6');
  const f = HOUSE.front; box(f[0], f[1], f[2], f[3], 0, f[4], '#5C6E78', '#D9D6CC'); box(f[2] - 0.1, f[1], f[2] + 0.25, f[3], f[4] - 0.5, f[4] + 0.35, '#F1EDE2'); // the glass front with its white edge
  const m = HOUSE.main, x = -9.4, y = 8.6; box(m[0], m[1], m[2], m[3], 0, m[4], '#B2674C'); face('#4C535E', [m[2] + 0.4, m[4] - 0.2, m[3] + 0.4], [m[2] + 0.4, m[4] - 0.2, m[1] - 0.4], [x, y, m[1] - 0.4], [x, y, m[3] + 0.4]); face('#4C535E', [m[0] - 0.4, m[4] - 0.2, m[1] - 0.4], [m[0] - 0.4, m[4] - 0.2, m[3] + 0.4], [x, y, m[3] + 0.4], [x, y, m[1] - 0.4]); face('#B2674C', [m[0], m[4], m[3]], [m[2], m[4], m[3]], [x, y - 0.3, m[3]]); face('#B2674C', [m[2], m[4], m[1]], [m[0], m[4], m[1]], [x, y - 0.3, m[1]]);
  for (const z of [-5.6, -2.2, 1.2]) for (const s of [-1, 1]) box(x + s * 2.2 - 0.9, z - 0.8, x + s * 2.2 + 0.9, z + 0.8, 5, 7.1, '#E9E4D8', '#4C535E'); // dormers
  const v = HOUSE.veranda; box(v[0], v[1], v[2], v[3], 0, v[4], '#DDE4E4', '#A9C1C9'); box(...HOUSE.wing.slice(0, 4), 0, HOUSE.wing[4], '#B2674C', '#5A5D63'); box(...HOUSE.annex.slice(0, 4), 0, HOUSE.annex[4], '#EDE9DF', '#E6E3DA');
  box(...PAVILION.bar.slice(0, 4), PAVILION.bar[4] - 0.25, PAVILION.bar[4], '#8A6A48', '#5B4A3A'); box(...PAVILION.lounge.slice(0, 4), PAVILION.lounge[4] - 0.25, PAVILION.lounge[4], '#8A6A48', '#5B4A3A'); flat(POND.box, 0.3, '#4D8A8F');
  for (const [a, b, c, d, h, leaf] of HEDGES) box(a, b, c, d, 0, h, leaf === 'red' ? '#8E4A34' : '#4F7C3C', leaf === 'red' ? '#A55A3C' : '#5F9147');
  const t = SIGNS.tower; box(t[0] - 0.2, t[1] - 0.9, t[0] + 0.2, t[1] + 0.9, 0, 5.4, '#C8372B'); const o = B.mesh(look.toon({ kind: 'plain', vertexColors: true })); o.name = 'resto:far'; return o;
}
export function plainIn(look, { TABLES, KINDS, SEATS, TABLE_H, SEAT_H, FLOOR, ROOMS, BAR }) {
  const B = bricks(), { box } = B; for (const k in ROOMS) { const [a, b, c, d] = ROOMS[k].box; box(a, b, c, d, 0, FLOOR, ROOMS[k].floor === 'red' ? '#9C3B30' : '#E9E4DA'); }
  for (const [, , x, z, turn, kind] of TABLES) { const q = KINDS[kind], s = Math.abs(Math.sin(turn)) > 0.5, a = q.r || (s ? q.hz : q.hx), b = q.r || (s ? q.hx : q.hz); box(x - a, z - b, x + a, z + b, FLOOR + TABLE_H - 0.05, FLOOR + TABLE_H, '#F4F0E6'); box(x - 0.08, z - 0.08, x + 0.08, z + 0.08, FLOOR, FLOOR + TABLE_H, '#4A3428'); }
  for (const s of SEATS) box(s.x - 0.2, s.z - 0.2, s.x + 0.2, s.z + 0.2, FLOOR, FLOOR + SEAT_H, '#6B4430'); box(...BAR.box, FLOOR, FLOOR + BAR.h, '#EDEAE4');
  const o = B.mesh(look.toon({ kind: 'plain', vertexColors: true })); o.name = 'resto:plain'; return o;
}
