// The straw figure: straw, sackcloth and a red band on a wooden post. Only its shape, so that a training camp can show it together with the land
// (echo/camp/first.js), long before the fight is there (practice.js, stage.js).
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
export const STRAW = 0xe0b458, PALE = 0xf3d78c, SACK = 0xc99f66, WOOD = 0x7b5234, BAND = 0xb8433a, INK = 0x33231c;
export function join(parts) { // one body of many pieces, each with its own colour: one thing to draw
  const pos = [], nor = [], col = [], c = new T.Color();
  for (const [g, hex, m] of parts) {
    const q = g.index ? g.toNonIndexed() : g; q.applyMatrix4(m); c.set(hex);
    pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array); for (let i = 0; i < q.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  return out;
}
export const put = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
export function figure() { // BAG: the living stage has the same straw figures
  const parts = [], add = (g, c, ...a) => parts.push([g, c, put(...a)]), tuft = (y, r, long, n, c, tip) => {
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, w = .8 + (i * 7 % 5) * .1; add(new T.ConeGeometry(.05, long * w, 4), i % 3 ? c : PALE, Math.sin(a) * r, y - long * w / 2, Math.cos(a) * r, 0, a, 0); parts.at(-1)[2].multiply(put(0, 0, 0, Math.PI + tip, 0, 0)); }
  };
  add(new T.CylinderGeometry(.055, .075, 1.72, 7), WOOD, 0, .86, 0);
  add(new T.CylinderGeometry(.045, .045, 1.16, 6), WOOD, 0, 1.12, 0, 0, 0, Math.PI / 2);
  add(new T.LatheGeometry([[0, .44], [.2, .47], [.29, .66], [.27, .92], [.31, 1.12], [.2, 1.27], [0, 1.3]].map(([x, y]) => new T.Vector2(x, y)), 12), STRAW, 0, 0, 0);
  for (const y of [.62, .8, 1.16]) add(new T.TorusGeometry(y > 1 ? .3 : .285, .016, 5, 14), WOOD, 0, y, 0, Math.PI / 2);
  add(new T.CylinderGeometry(.302, .29, .13, 12), BAND, 0, .96, 0);
  add(new T.SphereGeometry(.2, 12, 9), SACK, 0, 1.52, 0, 0, 0, 0, 1, 1.08, 1); add(new T.TorusGeometry(.12, .024, 5, 12), BAND, 0, 1.33, 0, Math.PI / 2);
  for (const s of [-1, 1]) { // stitched eyes: a small cross each; sleeves of straw
    for (const r of [.78, -.78]) add(new T.BoxGeometry(.085, .017, .012), INK, s * .075, 1.555, .188, -.05, s * .36, r);
    add(new T.CylinderGeometry(.085, .115, .34, 8), SACK, s * .36, 1.12, 0, 0, 0, Math.PI / 2 * -s);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; add(new T.ConeGeometry(.035, .2, 4), i % 2 ? STRAW : PALE, s * .6, 1.12 + Math.sin(a) * .055, Math.cos(a) * .055, 0, 0, Math.PI / 2 * -s); }
  }
  add(new T.BoxGeometry(.13, .016, .012), INK, 0, 1.46, .193, .1);
  tuft(.52, .19, .3, 11, STRAW, -.32); tuft(1.36, .13, .13, 9, PALE, -.9);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(new T.ConeGeometry(.032, .2, 4), i % 2 ? STRAW : PALE, Math.sin(a) * .05, 1.8, Math.cos(a) * .05, Math.cos(a) * .4, 0, -Math.sin(a) * .4); }
  return join(parts);
}
