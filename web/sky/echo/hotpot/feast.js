// The dishes on a table of The Dancing Ladle: the kit (shapes, colours, plates) and what the house puts on by itself, so that a table is never bare. Your own plates: things.js.
//   dish(list, id, x, z, n, turn, y)  a plate with n pieces      fill(list, x, z, from)  the places after `from` of the six at the ends      base(list, x, z, wall)  what always stands there; wall: -1 | 1, the side (z) of the wall
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { FLOOR, TABLE } from '../../places/hotpot_plan.js';
import { DISHES } from './food.js';
// lite(true, f): what f makes is of the same shapes with fewer corners (the lightest setting: all tables of the house together were 38 000 triangles, in pieces of a few millimetres)
let L = false; export const lite = (on, f) => { const was = L; L = !!on; try { return f(); } finally { L = was; } };
const bead = (r, a, b) => (L ? new T.OctahedronGeometry(r) : new T.SphereGeometry(r, a, b)), rod = (a, b, h, n) => (L ? new T.CylinderGeometry(a, b, h, 3, 1, true) : new T.CylinderGeometry(a, b, h, n));
const { sin, cos, PI, min } = Math, TAU = PI * 2, TOP = FLOOR + TABLE.h;
// where the plates stand: three at each end of the table
export const PLATE = [[.85, -.33], [.85, 0], [.85, .33], [-.85, -.33], [-.85, 0], [-.85, .33]];
export const tint = (g, c, k = 1) => { const q = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3), nr = g.attributes.normal; for (let i = 0; i < n; i++) { const s = k * (.86 + .14 * nr.getY(i)); a[i * 3] = q.r * s; a[i * 3 + 1] = q.g * s; a[i * 3 + 2] = q.b * s; } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
export const join = l => { const g = T.mergeGeometries(l); for (const q of l) q.dispose(); return g; };
const SHAPE = { // about 9 cm, lying on y = 0; white with its shades: the colour comes by how far it is cooked
  slice() { const g = new T.PlaneGeometry(.11, .07, L ? 5 : 8, L ? 2 : 3).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .014 * sin(p.getX(i) * 75) + .012 * sin(p.getZ(i) * 50)); g.computeVertexNormals(); const b = g.clone().rotateY(.9).translate(.01, .014, .008); return [[g, 1], [b, 1.12]]; },
  leaf() { const g = new T.SphereGeometry(.05, L ? 7 : 9, L ? 4 : 5); g.scale(1.1, .22, .72); return [[g, 1], [new T.BoxGeometry(.1, .012, .012).translate(0, .01, 0), 1.25], [new T.SphereGeometry(.034, L ? 5 : 7, L ? 3 : 4).scale(1, .3, .8).translate(.03, .016, .02), .9]]; },
  curl() { return [[new T.TorusGeometry(.03, .016, L ? 4 : 6, L ? 7 : 10, PI * 1.5).rotateX(-PI / 2).translate(0, .014, 0), 1], [new T.ConeGeometry(.018, .03, 5).rotateX(PI / 2).translate(0, .014, -.04), 1.15]]; },
  ball() { return [[new T.SphereGeometry(.033, L ? 7 : 10, L ? 5 : 7).translate(0, .024, 0), 1]]; },
  cube() { return [[new T.BoxGeometry(.055, .04, .055).translate(0, .02, 0), 1]]; },
  wheel() { const l = [[new T.CylinderGeometry(.044, .044, .016, L ? 10 : 14).translate(0, .012, 0), 1]]; for (let i = 0; i < 6; i++) l.push([(L ? new T.CircleGeometry(.0075, 5).rotateX(-PI / 2) : new T.CylinderGeometry(.0075, .0075, .002, 6)).translate(cos(i * TAU / 6) * .025, .0215, sin(i * TAU / 6) * .025), .62]); return l; },
  bunch() { const l = []; for (let i = 0; i < 7; i++) { const x = (i - 3) * .008; l.push([rod(.0042, .0042, .085, 5).rotateX(PI / 2).rotateY((i - 3) * .07).translate(x, .012 + (i % 2) * .007, 0), 1 - (i % 2) * .08], [bead(.0085, 5, 4).translate(x * 1.7, .014 + (i % 2) * .007, -.045), 1.1]); } return l; },
  moon() { const l = [[new T.SphereGeometry(.045, L ? 8 : 10, L ? 4 : 6, 0, TAU, 0, PI / 2).scale(1, .75, .62), 1]]; for (let i = 0; i < 5; i++) l.push([bead(.009, 5, 4).translate((i - 2) * .018, .033 - Math.abs(i - 2) * .006, 0), 1.15]); return l; },
};
const made = {}; export const shape = k => (made[L ? k + '~' : k] ||= join(SHAPE[k]().map(([g, s]) => tint(g, 0xffffff, s)))); const RGB = [new T.Color(), new T.Color(), new T.Color(0x6a5a4c)];
export function colour(g, base, id, k) { const d = DISHES[id], [a, b, c] = RGB; a.set(d.raw).lerp(b.set(d.done), min(1, k)); if (k > 1) a.lerp(c, (k - 1) * .75); const p = g.attributes.color, q = base.attributes.color.array; for (let i = 0; i < p.count; i++) p.setXYZ(i, a.r * q[i * 3], a.g * q[i * 3 + 1], a.b * q[i * 3 + 2]); p.needsUpdate = true; }
export const ware = (x, y, z, r, c, rim) => [tint(new T.CylinderGeometry(r, r * .7, .016, L ? 12 : 16).translate(x, y + .01, z), c), tint(new T.TorusGeometry(r, .006, L ? 3 : 4, L ? 12 : 18).rotateX(PI / 2).translate(x, y + .019, z), rim)];
export function dish(g, id, u, v, left, i = 0, y = TOP, k = 1) {
  const d = DISHES[id], s = shape(d.shape); if (d.shape === 'slice') { // thin meat lies like a flower on a wooden board
    g.push(tint(new T.CylinderGeometry(.13 * k, .122 * k, .03, L ? 12 : 18).translate(u, y + .015, v), 0x9a6238), tint(new T.CylinderGeometry(.116 * k, .116 * k, .002, L ? 12 : 18).translate(u, y + .031, v), 0xc78d57));
    for (let j = 0; j < left * 3; j++) { const out = j < left * 2, a = j * TAU / (out ? left * 2 : left) + i, r = (out ? .078 : .036) * k, c = s.clone(); c.scale(.72 * k, .9, .78 * k).rotateX(-.35).rotateY(-a + PI / 2).translate(u + cos(a) * r, y + (out ? .04 : .052), v + sin(a) * r); colour(c, s, id, 0); g.push(c); } return; }
  g.push(...ware(u, y, v, .115 * k, 0xfaf1de, i % 2 ? 0x2e7f80 : 0xb5372f)); for (let j = 0; j < left; j++) { const a = j / Math.max(left, d.n) * TAU + i, r = left > 1 || d.n > 1 ? .05 * k : 0, c = s.clone(); c.scale(k, k, k).rotateY(a * 1.7).translate(u + cos(a) * r, y + .022 + (j % 4 === 3 ? .02 : 0), v + sin(a) * r); colour(c, s, id, 0); g.push(c); }
}
const sprouts = (g, u, v) => { const put = (q, c, k) => g.push(tint(q, c, k)); ((u, v) => { put(new T.BoxGeometry(.17, .07, .17).translate(u, TOP + .035, v), 0x9a6238); put(new T.BoxGeometry(.15, .01, .15).translate(u, TOP + .07, v), 0x5a4030); for (let i = 0; i < 16; i++) { const a = u + ((i % 4) - 1.5) * .036 + .006 * sin(i * 5), b = v + (Math.floor(i / 4) - 1.5) * .036, h = .07 + .03 * ((i * 7) % 5) / 5; put(rod(.003, .004, h, 4).translate(a, TOP + .07 + h / 2, b), 0xa6cf7a); put(bead(.014, 5, 3).scale(1.3, .5, 1).translate(a, TOP + .072 + h, b), i % 3 ? 0x6cae4e : 0x8cc765); } })(u, v); };
const dough = (g, u, v) => { const put = (q, c, k) => g.push(tint(q, c, k)); ((u, v) => { g.push(...ware(u, TOP, v, .115, 0xfaf1de, 0xb5372f)); for (let i = 0; i < 5; i++) put(new T.CapsuleGeometry(.016, .11, L ? 2 : 3, L ? 5 : 7).rotateZ(PI / 2).rotateY(.5 + (i % 2) * .5).translate(u - .01 + (i % 2) * .012, TOP + .036 + Math.floor(i / 2) * .024, v + (i - 2) * .02), i % 2 ? 0xe5a23f : 0xd98f2e); put(new T.CylinderGeometry(.034, .024, .03, 12).translate(u + .06, TOP + .04, v + .06), 0xfaf1de); put(new T.CircleGeometry(.029, 12).rotateX(-PI / 2).translate(u + .06, TOP + .0565, v + .06), 0xc42f22); })(u, v); };
const melon = (g, u, v) => { const put = (q, c, k) => g.push(tint(q, c, k)); ((u, v) => { g.push(...ware(u, TOP, v, .105, 0xfaf1de, 0x2e7f80)); for (let i = 0; i < 4; i++) { const q = new T.CylinderGeometry(.07, .07, .02, 10, 1, false, 0, PI).rotateX(PI / 2).rotateY(i * .22 - .3).translate(u, TOP + .024, v + (i - 1.5) * .034); put(q, i % 2 ? 0xe8475a : 0xee6a72); } })(u, v); };
const HOUSE = [sprouts, (g, u, v) => dish(g, 'dumpling', u, v, 5, 1), dough, (g, u, v) => dish(g, 'lamb', u, v, 4, 2), melon, (g, u, v) => dish(g, 'corn', u, v, 5, 3)];
export function fill(g, x, z, n, turn = 0) { PLATE.forEach(([a, b], i) => { if (i >= n) HOUSE[(i + turn) % 6](g, x + b, z + a); }); }
export function base(g, x, z, wall) {
  const put = (q, c, k) => g.push(tint(q, c, k));
  for (const s of [-1, 1]) { // tea and a little bowl beside the pot, chopsticks on their rest at every place
    put(new T.CylinderGeometry(.03, .022, .045, 10).translate(x + s * .47, TOP + .023, z + s * .12), 0x2e7f80); put(new T.CircleGeometry(.025, 10).rotateX(-PI / 2).translate(x + s * .47, TOP + .0465, z + s * .12), 0xd9a24a); put(new T.CylinderGeometry(.034, .024, .026, 10).translate(x + s * .47, TOP + .013, z - s * .12), 0xfaf1de); put(new T.CircleGeometry(.029, 10).rotateX(-PI / 2).translate(x + s * .47, TOP + .0265, z - s * .12), s > 0 ? 0xc42f22 : 0x6a9a48);
    for (const e of [-1, 1]) { put(new T.BoxGeometry(.03, .012, .05).translate(x + s * .40, TOP + .006, z + e * .575), 0x2e7f80); for (const q of [-.008, .008]) put(rod(.0035, .003, .19, 5).rotateZ(PI / 2).translate(x + s * .36, TOP + .016, z + e * .575 + q), 0x8c3a26); }
  }
  // on the side of the wall a stand with three floors, on the side of the room two small dishes
  const q = z + wall * .64; put(new T.CylinderGeometry(.006, .006, .44, 6).translate(x, TOP + .22, q), 0xe6b04a); put(new T.SphereGeometry(.016, 7, 5).translate(x, TOP + .45, q), 0xe6b04a); ['shrimp', 'ball', 'lotus'].forEach((id, i) => dish(g, id, x, q, [7, 6, 3][i], i, TOP + .02 + i * .14, [1.12, .9, .66][i]));
  const r = z - wall * .62; dish(g, 'tofu', x - .14, r, 5, 1, TOP, .72); dish(g, 'cabbage', x + .14, r, 4, 2, TOP, .72);
}
