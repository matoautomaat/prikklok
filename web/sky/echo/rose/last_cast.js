// WOLKENTUIN, the hundred-year night, film 3: who plays. You (any hero, kneeling), Magda on the chair, her shadow that never sat down, the guests with their hats and their sewn smiles.
//   const A = await createCast(K, S, lens)   S: the room (last_room.js)   A.you, A.magda, A.shadow, A.guests, A.hats, A.smiles   A.update(dt) once a picture
import { THREE, V, C, createClay, CLOTH, WOOD, PLAIN, CAST } from './last_room.js';
import { piece, create as giant } from './figure.js';
import { createFolk } from '../folk.js';
import { DATA } from '../folk_draw.js';
import { pose as body } from '../dance_body.js';
import { fresh } from '../dances.js';
const { sin, cos, PI, min, max } = Math, mix = (a, b, k) => a + (b - a) * k, blend = (a, b, k) => { const o = fresh(); for (const n in o) o[n] = Array.isArray(o[n]) ? o[n].map((v, i) => mix(a[n][i] ?? v, b[n][i] ?? v, k)) : mix(a[n], b[n], k); return o; };
const P = o => ({ ...fresh(), ...o });
export const STAND = P({}), KNEEL = P({ y: -.43, z: -.02, tip: .06, chest: [.14, 0, 0], head: [-.16, 0, 0], l: [.13, .085, .26, 0, .1], r: [-.12, .13, -.42, 1.15, 0], L: [.16, .92, .30], R: [-.20, .80, .14] }); // on one knee, the hands in front
export const ALL = [['lady', 0], ['butler', 0], ['lady', 1], ['visitor', 0], ['keeper', 2], ['visitor', 5], ['visitor', 3], ['lantern', 0], ['imp', 0], ['imp', 1], ['lantern', 1]]; // first the seven as they really are (grown people, grey for a hundred years), then the funny ghosts you know them by
const GREY = ['#dfe6f2', '#39404f', '#5c6a86', '#8a94a8', '#444e66', '#2c3142', '#aab4c8', '#7d8698'];
// one of the arms that only her shadow has: shoulder at 0, up and out, down again, and three long fingers. In the plane of x and y, 1 long
function armShape() { const A = createClay(), tube = (l, r, n = 14) => { const c = new THREE.CatmullRomCurve3(l.map(q => V(...q))), g = new THREE.TubeGeometry(c, n, 1, 5), p = g.attributes.position, a = V(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, a); const k = mix(r[0], r[1], i / n) * (1 + .25 * sin(i * 2.4)); for (let j = 0; j <= 5; j++) { const o = i * 6 + j; p.setXYZ(o, a.x + (p.getX(o) - a.x) * k, a.y + (p.getY(o) - a.y) * k, a.z + (p.getZ(o) - a.z) * k); } } A.put(g, '#000', PLAIN); };
  tube([[0, 0, 0], [.22, .20, 0], [.50, .30, 0]], [.062, .042]); tube([[.50, .30, 0], [.66, .20, 0], [.80, -.04, 0]], [.046, .028]); for (const [x, y] of [[.98, -.30], [.86, -.42], [.72, -.36], [1.02, -.14]]) tube([[.79, -.03, 0], [mix(.79, x, .5) + .05, mix(-.03, y, .4), 0], [x, y, 0]], [.026, .004], 8); return A.make(); }

export function hatShape(stripes = ['#8e1c2e', '#cbb584']) { // a paper cone, bent by a hundred years; its foot at 0, .30 high
  const A = createClay(), bend = y => [.10 * y * y * 1.4, y * .30 - .03 * y * y, -.05 * y * y], g = new THREE.BufferGeometry(), n = 24, m = 10, at = [], N = [];
  for (let k = 0; k < 2; k++) { const p = [], ix = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const y = j / m, a = (i / n - j / m * .8) * 2 * PI, r = .115 * (1 - y) + .004 + .003 * sin(a * 3 + y * 7), b = bend(y); p.push(b[0] + cos(a) * r, b[1], b[2] + sin(a) * r); } // two colours: two shapes, cut along the spiral
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if ((Math.floor(i / n * 6) % 2) === k) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); for (let i = 0, w = q.attributes.normal; i < w.count; i++) { const a = ((i % (n + 1)) / n - Math.floor(i / (n + 1)) / m * .8) * 2 * PI; w.setXYZ(i, cos(a) * .93, .36, sin(a) * .93); } A.put(q, stripes[k], PLAIN); }
  A.put(new THREE.TorusGeometry(.118, .013, 6, 26), '#c08a2c', CLOTH, [0, .008, 0], [PI / 2, 0, 0]); A.put(new THREE.IcosahedronGeometry(.034, 1), '#d8a63c', CLOTH, bend(1.02)); return A.make();
}
export function smileShape() { // a smile sewn shut: one red thread through it, nine stitches across; 1 wide from corner to corner, it looks to +z
  const A = createClay(), red = '#d0142a', y = x => (4 * x * x - 1) * .22, z = x => -x * x * .42, line = []; for (let i = 0; i <= 16; i++) { const x = i / 16 - .5; line.push(V(x, y(x), z(x) + .02)); } A.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 26, .022, 5), '#4a0510', PLAIN);
  for (let i = 0; i < 9; i++) { const x = (i / 8 - .5) * 1.04, h = .10 + .02 * sin(i * 5), s = .035 * (i % 2 ? 1 : -1); A.put(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(x - s, y(x) + h, z(x) - .015), V(x, y(x), z(x) + .10), V(x + s, y(x) - h, z(x) - .015)), 5, .030, 5), red, PLAIN); } return A.make();
}
export async function createCast(K, S, lens, { live = false } = {}) { // live: without the ghosts and the people
  const GUESTS = live ? [] : ALL;
  const w = K.w, look = K.look, scene = S.scene, mat = S.paint.make({}, { side: THREE.DoubleSide }), all = { gone: false }, T = { t: 0 };
  // ---- you: whoever you play, on a figure of your own for the film
  const p = K.X.p, mine = p?.look ?? K.hero ?? {}, c = w.people.make('rose3', { ...mine }, { me: false }), run = { vx: 0, vy: 0, vz: 0, ground: { look: 'wood', cx: 0, cy: 0, cz: 0 }, air: 0, stun: 0, dead: 0 }, extra = { still: true, body: null, look: null, face: undefined }; c.busy = true; scene.add(c.root); c.root.traverse(o => o.layers.enable(CAST));
  const you = { c, x: 0, y: 0, z: 0, yaw: PI / 2, kneel: 0, hat: 0, eyes: null, face: undefined, on: true }; extra.body = q => { const o = blend(STAND, KNEEL, you.kneel), a = you.add; if (a) for (const n in a) if (Array.isArray(o[n])) a[n].forEach((v, i) => { o[n][i] += v; }); else o[n] += a[n]; body(q, 'x', 0, 1, o); }; // you.add: a little more or less of any part of the pose
  // ---- Magda, and what is on the wall behind her
  const magda = await piece(K, 'lady'); magda.root.traverse(o => { if (o.isMesh) { o.frustumCulled = false; } }); scene.add(magda.root);
  const shadow = giant(K); await shadow.ready; scene.add(shadow.root); shadow.root.traverse(o => { o.layers.set(CAST); if (o.isMesh) o.frustumCulled = false; }); shadow.play('idle');
  const arms = new THREE.InstancedMesh(S.keep(armShape()), S.black, 8); arms.frustumCulled = false; arms.layers.set(CAST); scene.add(arms); const armed = (at, yaw, size, k, t) => { for (let i = 0; i < 8; i++) { const s = i % 2 ? -1 : 1, j = i >> 1, a = [1.02, .52, .06, -.38][j] + .07 * sin(t * .9 + i * 1.7) - (1 - k) * 1.1, l = size * [1.05, 1.22, 1.15, .9][j] * mix(.5, 1, k); o.makeRotationY(yaw); m.makeRotationZ(s * a); o.multiply(m); m.makeScale(s * l, l, l); o.multiply(m); o.setPosition(at[0], at[1] - j * .07 * size, at[2]); arms.setMatrixAt(i, o); } arms.instanceMatrix.needsUpdate = true; };
  // ---- the guests
  const F = live ? null : await createFolk({ w: { scene, look, camera: lens, renderer: w.renderer }, look, kinds: [...new Set(GUESTS.map(g => g[0]))] }), head = F ? F.D.extras.bones.human.map(b => b[0]).indexOf('head') : 0, m = new THREE.Matrix4(), o = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V(1, 1, 1), grey = C('#fff');
  const guests = GUESTS.map(([k, v]) => { const a = F.make(k, { variant: v }); a.show(false); if (k === 'visitor' || k === 'keeper') { const R = a.row(); GREY.forEach((h, i) => { grey.set(h).multiplyScalar(.8 + .3 * ((v * 7 + i) % 3) / 2); R.set([grey.r, grey.g, grey.b], DATA + i * 4); }); } return a; }), N = GUESTS.length + 1, hats = S.mesh(hatShape(), mat, N), smiles = S.mesh(smileShape(), mat, N); for (const h of [hats, smiles]) { h.instanceMatrix.setUsage(THREE.DynamicDrawUsage); h.layers.enable(CAST); }
  // where a hat and a mouth sit on every kind, seen from the joint of the head: [up, forward, size, tilt], [up, forward, width]
  const ON = { lady: [[.285, -.02, 1.0, .1], [.048, .130, .10]], butler: [[.285, .0, .95, .1], [.048, .140, .10]], visitor: [[.24, -.01, .95, .1], [.052, .165, .115]], keeper: [[.24, -.01, .95, .1], [.052, .165, .115]], lantern: [[.30, 0, 1.0, .1], [-.09, .16, .16]], imp: [[.30, .0, 1.1, .1], [-.08, .16, .16]], you: [[.235, -.01, 1.05, .1], null] };
  const dress = i => { const g = guests[i], v = g.variant % 4, R = g.row(), e = head * 16, rest = F.D.extras.folk[g.kindKey].rest[head], [H, M] = ON[g.kind]; m.fromArray(R, e); m.elements[3] = m.elements[7] = m.elements[11] = 0; m.elements[15] = 1; const s = g.on && g.shown > .02 ? 1 : 1e-5; const put = (mesh, [up, out, size], tip) => { o.compose(V(rest[0], rest[1] + up, rest[2] + out), q.setFromEuler(new THREE.Euler(tip, 0, tip ? -.12 : 0)), one.clone().setScalar(size * s)); mesh.setMatrixAt(i, o.premultiply(m)); }; put(hats, H, H[3]); put(smiles, all.sewn ? M : [M[0], M[1], 1e-5], 0); };
  Object.assign(all, { you, magda, shadow, guests, hats, smiles, F, ON, sewn: true, mat, arms, armed,
    update(dt) { T.t += dt; c.root.visible = you.on; extra.look = you.eyes; extra.face = you.face; if (you.on) { w.people.pose(c, run, you.x, you.y, you.z, you.yaw, dt, T.t, extra); c.umb.visible = false; }
      F?.update(dt); for (let i = 0; i < guests.length; i++) dress(i); const b = c.bones.head; b.updateWorldMatrix(true, false); const H = ON.you[0]; o.compose(V(0, H[0], H[1]), q.setFromEuler(new THREE.Euler(-.10, 0, -.16)), one.clone().setScalar(you.on && you.hat ? H[2] : 1e-5)); hats.setMatrixAt(GUESTS.length, o.premultiply(b.matrixWorld)); m.makeScale(1e-5, 1e-5, 1e-5); smiles.setMatrixAt(GUESTS.length, m); hats.instanceMatrix.needsUpdate = smiles.instanceMatrix.needsUpdate = true; },
    dispose() { if (all.gone) return; all.gone = true; w.people.remove?.('rose3'); magda.dispose(); shadow.dispose(); F?.dispose(); mat.dispose(); } });
  return all;
}
