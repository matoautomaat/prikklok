// WOLKENTUIN: what of a training camp comes together with the land, before the first picture: the marked round of sand and the straw figures. All else (tent, racks,
// flags, the drill master) comes after, camp/build.js. Few scripts and two things to draw.     layCamp({ land, w, C }) -> { root, stand, dispose() } or null
// stand: the figures until those you can hit are there (combat/practice.js); they stand in the very same places, so you never see them change.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { floorAt } from '../../sim.js';
import { figure } from '../../combat/straw.js';
import { FIGURES, RADIUS, campOf, spotsOf } from './plan.js';
const { sin, cos, hypot, max, PI } = Math;
export function layCamp({ land, w, C }) {
  const c = campOf(land); if (!c) return null;
  const low = w.tier === 'low', floor = (x, z) => { const f = floorAt(C, x, z, 60); return f > -1e8 ? f : 0; }, y = floor(...c.at), s = sin(c.yaw), k = cos(c.yaw), up = (x, z) => floor(c.at[0] + x * k + z * s, c.at[1] - x * s + z * k) - y;
  const pos = [], col = [], idx = [], d1 = new T.Color(c.sand[0]), d2 = new T.Color(c.sand[1]), q = new T.Color();
  const add = (g, x, z, lift, paint) => { const p = g.attributes.position, n = pos.length / 3; for (let i = 0; i < p.count; i++) { const X = x + p.getX(i), Z = z - p.getY(i); pos.push(X, up(X, Z) + lift(X, Z), Z); paint(X, Z); col.push(q.r, q.g, q.b); } for (const i of g.index.array) idx.push(n + i); g.dispose(); };
  // it follows the land, darker where many feet went, a painted ring under each figure and a line round it all
  add(new T.RingGeometry(0, RADIUS, low ? 36 : 48, low ? 9 : 12), 0, 0, (x, z) => .05 - .035 * (hypot(x, z) / RADIUS) ** 3, (x, z) => { const a = .55 + .3 * sin(x * 2.3 + sin(z * 1.7)) * cos(z * 2.1) + .15 * sin(x * 9) * sin(z * 8); q.copy(d1).lerp(d2, a - .25 * max(0, 1 - hypot(x, z) / 3)); });
  const ring = (x, z, r, b, color, n = 30) => add(new T.RingGeometry(r - b, r, n, 1), x, z, () => .065, () => q.set(color));
  ring(0, 0, RADIUS - .25, .13, c.b, 54); for (const f of FIGURES) if (f.drill) { ring(f.x, f.z, 1.15, .16, '#c8473c'); ring(f.x, f.z, .72, .1, c.b, 22); } else if (!f.move) ring(f.x, f.z, .78 * f.k, .1, c.b, 22);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const root = new T.Group(), ground = new T.Mesh(g, w.look.toon({ vertexColors: true, kind: 'plain', glow: .08, gloss: 2 })); root.name = 'camp ground'; ground.receiveShadow = true; ground.position.set(c.at[0], y, c.at[1]); ground.rotation.y = c.yaw;
  const body = figure(), spots = spotsOf(c, (x, z) => floorAt(C, x, z, 30)), stand = new T.InstancedMesh(body, w.look.toon({ kind: 'cloth', vertexColors: true, color: '#ffffff' }), spots.length), o = new T.Object3D();
  spots.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.y = p.yaw; o.scale.setScalar(p.k); o.updateMatrix(); stand.setMatrixAt(i, o.matrix); }); stand.computeBoundingSphere(); stand.castShadow = stand.receiveShadow = true; stand.name = 'camp stand'; w.look.outline?.(stand, 1);
  root.add(ground, stand); w.look.opens?.(ground); w.look.opens?.(stand); w.scene.add(root);
  return { root, stand, away() { if (!stand.parent) return; stand.removeFromParent(); stand.dispose(); body.dispose(); }, dispose() { this.away(); root.removeFromParent(); g.dispose(); } };
}
