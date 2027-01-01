// What stands on your table in The Dancing Ladle: the broths in the pot and their bubbles, your plates, your sauce bowl, each piece in the pot and on its way.
//   const K = createThings({ w })     K.pour(table, broths)  broths of any table ([]: empty)     K.lay(table, plates)  K.bowl(seat, colour | null)
//   K.slot(i, id | null)  K.cook(i, 0..2)  K.spot(i) -> [x, y, z]   K.fly(id, from, to, then)   K.tray(on, [x, y, z], yaw)   K.plateAt(id)   K.update(dt, t, night)   K.dispose()
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { FLOOR, SEATS, TABLE, TABLES, at } from '../../places/hotpot_plan.js';
import { BROTHS, DISHES, POTFUL, partsOf } from './food.js';
import { puffs } from './steam.js';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2, TOP = FLOOR + TABLE.h, LEVEL = TOP + .145, POT = .33;
export const seatAt = s => { const [x, z] = at(s.a, s.b - Math.sign(s.b - TABLES.find(t => t.id === s.table).b) * .1); return { id: s.id, table: s.table, x, y: FLOOR, z, yaw: s.yaw, h: .46, top: TABLE.h, far: .59 }; }; // you sit at the edge of the bench, near your bowl
export const bowlAt = s => [s.x + sin(s.yaw) * s.far, TOP + .02, s.z + cos(s.yaw) * s.far];
export const SPOTS = [15, 195, 135, 315, 75, 255].map(g => [g * PI / 180, .232]).map(([a, r]) => /* in a ring, never on a wall of the pot */ [cos(a) * r, sin(a) * r]);
const mid = id => { const t = TABLES.find(q => q.id === id); return at(t.a, t.b); };
// where the plates stand: three at each end of the table
const PLATE = [[.74, -.33], [.74, 0], [.74, .33], [-.74, -.33], [-.74, 0], [-.74, .33]];
const tint = (g, c, k = 1) => { const q = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3), nr = g.attributes.normal; for (let i = 0; i < n; i++) { const s = k * (.86 + .14 * nr.getY(i)); a[i * 3] = q.r * s; a[i * 3 + 1] = q.g * s; a[i * 3 + 2] = q.b * s; } g.setAttribute('color', new T.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
const join = l => { const g = T.mergeGeometries(l); for (const q of l) q.dispose(); return g; };
const SHAPE = { // about 9 cm, lying on y = 0; white with its shades: the colour comes by how far it is cooked
  slice() { const g = new T.PlaneGeometry(.11, .07, 8, 3).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .014 * sin(p.getX(i) * 75) + .012 * sin(p.getZ(i) * 50)); g.computeVertexNormals(); const b = g.clone().rotateY(.9).translate(.01, .014, .008); return [[g, 1], [b, 1.12]]; },
  leaf() { const g = new T.SphereGeometry(.05, 9, 5); g.scale(1.1, .22, .72); return [[g, 1], [new T.BoxGeometry(.1, .012, .012).translate(0, .01, 0), 1.25], [new T.SphereGeometry(.034, 7, 4).scale(1, .3, .8).translate(.03, .016, .02), .9]]; },
  curl() { return [[new T.TorusGeometry(.03, .016, 6, 10, PI * 1.5).rotateX(-PI / 2).translate(0, .014, 0), 1], [new T.ConeGeometry(.018, .03, 5).rotateX(PI / 2).translate(0, .014, -.04), 1.15]]; },
  ball() { return [[new T.SphereGeometry(.033, 10, 7).translate(0, .024, 0), 1]]; },
  cube() { return [[new T.BoxGeometry(.055, .04, .055).translate(0, .02, 0), 1]]; },
  wheel() { const l = [[new T.CylinderGeometry(.044, .044, .016, 14).translate(0, .012, 0), 1]]; for (let i = 0; i < 6; i++) l.push([new T.CylinderGeometry(.0075, .0075, .002, 6).translate(cos(i * TAU / 6) * .025, .0215, sin(i * TAU / 6) * .025), .62]); return l; },
  bunch() { const l = []; for (let i = 0; i < 7; i++) { const x = (i - 3) * .008; l.push([new T.CylinderGeometry(.0042, .0042, .085, 5).rotateX(PI / 2).rotateY((i - 3) * .07).translate(x, .012 + (i % 2) * .007, 0), 1 - (i % 2) * .08], [new T.SphereGeometry(.0085, 5, 4).translate(x * 1.7, .014 + (i % 2) * .007, -.045), 1.1]); } return l; },
  moon() { const l = [[new T.SphereGeometry(.045, 10, 6, 0, TAU, 0, PI / 2).scale(1, .75, .62), 1]]; for (let i = 0; i < 5; i++) l.push([new T.SphereGeometry(.009, 5, 4).translate((i - 2) * .018, .033 - Math.abs(i - 2) * .006, 0), 1.15]); return l; },
};
const made = {}, shape = k => (made[k] ||= join(SHAPE[k]().map(([g, s]) => tint(g, 0xffffff, s)))), RGB = [new T.Color(), new T.Color(), new T.Color(0x6a5a4c)];
function colour(g, base, id, k) { const d = DISHES[id], [a, b, c] = RGB; a.set(d.raw).lerp(b.set(d.done), min(1, k)); if (k > 1) a.lerp(c, (k - 1) * .75); const p = g.attributes.color, q = base.attributes.color.array; for (let i = 0; i < p.count; i++) p.setXYZ(i, a.r * q[i * 3], a.g * q[i * 3 + 1], a.b * q[i * 3 + 2]); p.needsUpdate = true; }
export function createThings({ w }) {
  const root = new T.Group(), mat = w.look.toon({ kind: 'plain', vertexColors: true, glow: .3, gloss: .4, rim: .2 }), soup = w.look.toon({ kind: 'plain', vertexColors: true, glow: .45, gloss: .7 }), empty = new T.BufferGeometry(); root.name = 'hotpot table'; w.scene.add(root); let here = null;
  const mesh = (m = mat, own = true) => { const o = new T.Mesh(empty, m); o.castShadow = false; o.receiveShadow = false; o.visible = false; o.userData.own = own; root.add(o); return o; }, set = (o, g) => { if (o.geometry !== empty && o.userData.own) o.geometry.dispose(); o.geometry = g || empty; o.visible = !!g; };
  // ---- the broths, of every table that has some
  const pots = new Map();
  function pour(table, broths) {
    let q = pots.get(table); const key = broths.join(); if (!q) { if (!key) return; pots.set(table, q = { o: mesh(soup), key: '', k: 0, mid: mid(table), table }); q.o.name = 'hotpot broth'; } if (q.key === key) return; const was = q.key; q.key = key; if (!key) { set(q.o, null); steam(); return; } if (!was) q.k = 0;
    const l = []; partsOf(broths).forEach((id, i) => { const c = BROTHS[id].c, a = i * PI / 2 + .03, A = PI / 2 - .06; l.push(tint(new T.CircleGeometry(POT - .012, 9, a, A).rotateX(-PI / 2), c, 1)); for (let j = 0; j < 7; j++) { const u = a + A * ((j * .37) % 1 * .8 + .1), r = .09 + (j * .61) % 1 * .2; l.push(tint(new T.CircleGeometry(.008 + (j % 3) * .006, 6).rotateX(-PI / 2).translate(cos(u) * r, .003, -sin(u) * r), BROTHS[id].hot ? 0xf7a14a : 0xfff3cf, BROTHS[id].hot ? 1 : .95)); } });
    set(q.o, join(l)); q.o.position.set(q.mid[0], LEVEL - .1, q.mid[1]); steam();
  }
  let fog = null; function steam() { fog?.mesh.removeFromParent(); fog?.dispose(); fog = null; const l = [...pots.values()].filter(q => q.key).map(q => [q.mid[0], LEVEL + .05, q.mid[1], .24]); if (l.length) { fog = puffs({ n: w.tier === 'low' ? 7 : 10, spots: l, size: .3, rise: 1.1, name: 'hotpot your pot' }); root.add(fog.mesh); } }
  // ---- bubbles in your own pot
  const N = 14, bub = new T.InstancedMesh(new T.SphereGeometry(.013, 7, 4, 0, TAU, 0, PI / 2), new T.MeshBasicMaterial({ color: 0xfff6dd, transparent: true, opacity: .55, depthWrite: false }), N), M4 = new T.Matrix4(); bub.frustumCulled = false; bub.visible = false; bub.name = 'hotpot bubbles'; root.add(bub);
  // ---- plates and bowls
  const plates = mesh(), bowls = new Map(); let list = [];
  const ware = (x, y, z, r, c, rim) => [tint(new T.CylinderGeometry(r, r * .7, .016, 16).translate(x, y + .01, z), c), tint(new T.TorusGeometry(r, .006, 4, 18).rotateX(PI / 2).translate(x, y + .019, z), rim)];
  function plateAt(id) { const i = list.findIndex(p => p.id === id), [x, z] = mid(here), q = PLATE[max(0, i)]; return [x + q[1], TOP + .035, z + q[0]]; }
  function lay(table, l) { here = table; list = l; if (!table || !l.length) return set(plates, null); const g = [], [x, z] = mid(table); l.forEach((p, i) => { const q = PLATE[i], u = x + q[1], v = z + q[0]; g.push(...ware(u, TOP, v, .115, 0xfaf1de, 0xb5372f)); const d = DISHES[p.id], s = shape(d.shape); for (let j = 0; j < p.left; j++) { const a = j / d.n * TAU + i, r = d.n > 1 ? .05 : 0, c = s.clone(); c.rotateY(a * 1.7).translate(u + cos(a) * r, TOP + .022 + (j === 3 ? .02 : 0), v + sin(a) * r); colour(c, s, p.id, 0); g.push(c); } }); set(plates, join(g)); }
  function bowl(seat, c) { let o = bowls.get(seat.id); if (c == null) { if (o) set(o, null); return; } if (!o) bowls.set(seat.id, o = mesh()); const [x, y, z] = bowlAt(seat); set(o, join([tint(new T.CylinderGeometry(.062, .036, .05, 14, 1, true).translate(x, y + .02, z), 0xf7ecd6), tint(new T.CircleGeometry(.056, 14).rotateX(-PI / 2).translate(x, y + .036, z), c), tint(new T.TorusGeometry(.062, .005, 4, 16).rotateX(PI / 2).translate(x, y + .045, z), 0xb5372f)])); }
  // ---- what cooks
  const slots = Array.from({ length: POTFUL }, () => ({ o: mesh(), id: '', k: -1 })), spot = i => { const [x, z] = mid(here); return [x + SPOTS[i][0], LEVEL + .012, z + SPOTS[i][1]]; };
  function slot(i, id) { const s = slots[i]; s.id = id || ''; s.k = -1; set(s.o, id ? shape(DISHES[id].shape).clone() : null); if (id) { s.o.position.set(...spot(i)); s.o.rotation.y = i * 1.3; cook(i, 0); } }
  function cook(i, k) { const s = slots[i]; if (!s.id || Math.abs(k - s.k) < .04) return; s.k = k; colour(s.o.geometry, shape(DISHES[s.id].shape), s.id, k); s.o.scale.setScalar(k > 1 ? 1 - .35 * (k - 1) : 1.08); }
  const flying = []; function fly(id, from, to, then, k = 0, high = .25) { const o = mesh(), s = shape(DISHES[id].shape); set(o, s.clone()); colour(o.geometry, s, id, k); flying.push({ o, from, to, then, t: 0, high }); o.position.set(...from); }
  const tr = mesh(); let held = -1; function tray(n, p, yaw = 0) { if (n !== held) { held = n; const g = n < 0 ? null : [tint(new T.CylinderGeometry(.22, .2, .02, 18), 0x8a4a2c), tint(new T.TorusGeometry(.22, .012, 5, 20).rotateX(PI / 2).translate(0, .012, 0), 0xe6b04a)]; if (g) for (let i = 0; i < min(3, n); i++) g.push(...ware(cos(i * 2.1) * .11, .012, sin(i * 2.1) * .11, .085, 0xfaf1de, 0xb5372f), tint(new T.SphereGeometry(.045, 7, 4).scale(1.2, .5, 1).translate(cos(i * 2.1) * .11, .045, sin(i * 2.1) * .11), [0xd8545a, 0xa9c878, 0xf7d257][i])); if (g && !n) g.push(tint(new T.CylinderGeometry(.035, .035, .14, 10).rotateZ(PI / 2).translate(0, .04, .03), 0xfffdf6), tint(new T.CylinderGeometry(.035, .035, .14, 10).rotateZ(PI / 2).translate(0, .04, -.05), 0xf2e6d2)); set(tr, g && join(g)); } if (p && tr.visible) { tr.position.set(...p); tr.rotation.y = yaw; } }
  const api = { root, pour, lay, bowl, slot, cook, spot, fly, tray, plateAt, get table() { return here; }, broths: id => pots.get(id)?.key || '', seat(table) { here = table; },
    update(dt, t, night = 0) {
      for (const q of pots.values()) if (q.key) { q.k = min(1, q.k + dt / 1.6); const e = q.k * q.k * (3 - 2 * q.k); q.o.position.y = LEVEL - .11 * (1 - e) + .0012 * sin(t * 5); q.o.scale.setScalar(.9 + .1 * e); } fog?.update(t, night);
      const P = here && pots.get(here); bub.visible = !!P?.key; if (bub.visible) { for (let i = 0; i < N; i++) { const u = (t * (.9 + (i % 4) * .15) + i * .37) % 1, n = Math.floor(t * (.9 + (i % 4) * .15) + i * .37), a = (n * 2.4 + i * 1.7) % TAU, r = .07 + (n * .618 + i * .31) % 1 * .22, s = sin(u * PI) * (.7 + (i % 3) * .4) * P.k; M4.makeScale(s || 1e-4, s || 1e-4, s || 1e-4).setPosition(P.mid[0] + cos(a) * r, LEVEL, P.mid[1] + sin(a) * r); bub.setMatrixAt(i, M4); } bub.instanceMatrix.needsUpdate = true; }
      slots.forEach((s, i) => { if (!s.id) return; const q = spot(i); s.o.position.set(q[0] + .008 * sin(t * 1.7 + i), q[1] - .012 + .008 * sin(t * 4.3 + i * 2), q[2] + .008 * cos(t * 1.3 + i * 3)); s.o.rotation.set(.13 * sin(t * 2.3 + i), i * 1.3 + .3 * sin(t * .8 + i), .13 * cos(t * 2.9 + i)); });
      for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t = min(1, f.t + dt / .42); const k = f.t * f.t * (3 - 2 * f.t); f.o.position.set(f.from[0] + (f.to[0] - f.from[0]) * k, f.from[1] + (f.to[1] - f.from[1]) * k + sin(k * PI) * f.high, f.from[2] + (f.to[2] - f.from[2]) * k); f.o.rotation.set(k * 2, k * 3, 0); if (f.t >= 1) { flying.splice(i, 1); f.o.geometry.dispose(); f.o.removeFromParent(); f.then?.(); } }
    },
    clear() { for (const f of flying.splice(0)) { f.o.geometry.dispose(); f.o.removeFromParent(); } slots.forEach((_, i) => slot(i, null)); lay(null, []); tray(-1); },
    dispose() { api.clear(); fog?.dispose(); for (const o of [...root.children]) if (o.userData.own && o.geometry !== empty) o.geometry.dispose(); bub.geometry.dispose(); bub.material.dispose(); bub.dispose(); empty.dispose(); root.removeFromParent(); },
  }; return api;
}
export const seats = () => SEATS.filter(s => !TABLES.find(t => t.id === s.table).guests).map(seatAt);
