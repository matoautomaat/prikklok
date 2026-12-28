// WOLKENTUIN: the training ground at the foot of the giants' mountain. Six posts, a straw man, and a soldier whose helmet is too big. ../rules/tales.js
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { coarse } from '../cells.js';
import { maker, spot, box, pole, ball, turned, lights, hex, blend, sheet, O, PI } from './shapes.js';
const { sin, cos } = Math;
export function build({ row, U, ground, solid, B, low }) {
  const [cx, cz] = row.at, y = ground(cx, cz), S = spot(row.at, 2.6, y), m = maker(), R = row.steps[0], red = '#b8392f', wood = '#9a7048', jade = '#4f9a82';
  m.add(new THREE.CircleGeometry(4.2, 30), (x, k, z, r) => blend(hex('#c9ad84'), hex('#dcc6a0'), .5 + .5 * sin(r.x * 5) * cos(r.y * 6)), { at: [cx, y + .03, cz + .2], turn: [-PI / 2, 0, 0] });
  R.points.forEach((q, i) => { const g = ground(...q), h = R.tops[i], P = spot(q, i, g); pole(m, P, wood, [0, -.3, 0], [0, h - .06, 0], .46, .42, 12); m.add(new THREE.CylinderGeometry(.45, .45, .1, 14), (x, k, z, r) => blend(hex('#e9cf9c'), hex('#b98a56'), .5 + .5 * sin(Math.hypot(r.x, r.z) * 42)), { at: P.at(0, h - .05, 0) }); m.add(new THREE.TorusGeometry(.44, .035, 5, 16), red, { at: P.at(0, h * .62, 0), turn: [PI / 2, 0, 0] }); solid({ x: q[0], z: q[1], r: .46, y: g + h, h: h + .4, look: 'wood' }); });
  // the straw man, the rack, the drum, the bundle that says somebody lives light here
  const M = [2.3, .2]; pole(m, S, wood, [M[0], -.2, M[1]], [M[0], 1.75, M[1]], .07); pole(m, S, wood, [M[0] - .7, 1.25, M[1]], [M[0] + .7, 1.32, M[1]], .05); ball(m, S, '#dcbf72', [M[0], 1.05, M[1]], [.27, .42, .22]); ball(m, S, '#e6cd86', [M[0], 1.68, M[1]], [.19, .21, .19]); for (const h of [.85, 1.2]) m.add(new THREE.TorusGeometry(.25, .025, 5, 14), red, { at: S.at(M[0], h, M[1]), turn: [PI / 2, 0, 0] });
  for (const x of [-3.2, -1.7]) pole(m, S, wood, [x, -.1, -.9], [x, 1.35, -.9], .06); for (const h of [.35, 1.2]) pole(m, S, wood, [-3.3, h, -.9], [-1.6, h, -.9], .045);
  for (let i = 0; i < 4; i++) { const x = -3 + i * .38; pole(m, S, '#b98a56', [x, 0, -.7], [x + .06, 2.1, -.98], .025); m.add(new THREE.ConeGeometry(.055, .3, 4), '#d5dde2', { at: S.at(x + .065, 2.24, -1), turn: [0, .8, 0] }); ball(m, S, red, [x + .06, 2.05, -.97], [.06, .08, .06], { n: 6 }); }
  turned(m, S, red, [[.34, 0], [.42, .3], [.34, .6], [0, .6]], [-1, 0, -1.5], 1, 16); turned(m, S, '#f2e4c4', [[.35, 0], [.35, .03], [0, .035]], [-1, .6, -1.5], 1, 16); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; ball(m, S, '#e6bd5a', [-1 + sin(a) * .37, .54, -1.5 + cos(a) * .37], .03, { n: 5 }); }
  ball(m, S, '#8a9a6a', [.4, .16, -1.7], [.42, .17, .19]); for (const x of [.2, .6]) m.add(new THREE.TorusGeometry(.18, .02, 4, 12), '#6e4a30', { at: S.at(x, .16, -1.7), turn: [0, S.yaw + PI / 2, 0] });
  pole(m, S, wood, [.9, -.1, -2.3], [.9, 3.5, -2.3], .06, .045); pole(m, S, wood, [.85, 3.3, -2.3], [2.2, 3.35, -2.3], .035); ball(m, S, '#e6bd5a', [.9, 3.55, -2.3], .09); B.still(B.mesh(m, { name: 'training ground' }));
  // the flag: two hares, side by side; nobody can tell which is which
  const hare = (a, b) => { for (const o of [.27, .7]) { const e = (x, z, rx, rz, t = 0) => { const p = a - x, q = (b - o - z) * 1.25, c = cos(t), k = sin(t); return ((p * c + q * k) / rx) ** 2 + ((q * c - p * k) / rz) ** 2 < 1; }; if (e(.46, 0, .2, .075, .06) || e(.29, .01, .1, .1) || e(.74, .07, .085, .062, .1) || e(.6, .19, .13, .026, -.38) || e(.62, .15, .13, .024, -.16) || e(.17, -.1, .13, .028, .55) || e(.7, -.08, .13, .025, -.45) || e(.17, .06, .038, .035)) return true; } return false; };
  const f = maker().add(sheet(low ? 60 : 84, low ? 72 : 100, (u, v, V) => V.set(u * 1.2, -v * 1.5, 0)), (x, k, z, r) => { const a = r.x / 1.2, b = 1 + r.y / 1.5; return hex(a < .04 || a > .96 || b < .04 || b > .96 ? '#e6bd5a' : hare(a, b) ? '#fbf3df' : red); }), flag = B.mesh(f, { name: 'flag' }), base = flag.geometry.attributes.position.array.slice(), fp = S.at(.98, 3.28, -2.3); { const g = flag.geometry, I = g.index.array, n = Math.min(I.length, g.drawRange.count), t = coarse(base, I.subarray(0, n), .075), all = new Uint32Array(n + t.length), p = new THREE.Vector3(); all.set(I.subarray(0, n)); all.set(t, n); g.setIndex(new THREE.BufferAttribute(all, 1)); /* the hares are painted in thousands of small squares: from 26 m a twentieth of them says the same */
    flag.onBeforeRender = flag.onBeforeShadow = (r, sc, c) => { const far = p.setFromMatrixPosition(c.isPerspectiveCamera ? c.matrixWorld : flag.matrixWorld).distanceTo(flag.position) > 26; g.setDrawRange(far ? n : 0, far ? t.length : n); }; } flag.position.set(...fp); flag.rotation.y = S.yaw;
  const ring = B.mesh(maker().add(new THREE.TorusGeometry(.5, .05, 6, 22), '#ffe08a', { turn: [PI / 2, 0, 0] }), { shadow: false, name: 'next' }), L = lights(B, U, 6); let helm = 0;
  { const q = S.at(M[0], 0, M[1]); solid({ x: q[0], z: q[2], r: .32, y: y + 1.7, h: 2 }); const r = S.at(-2.45, 0, -.85); solid({ kind: 'box', x: r[0], z: r[2], hx: .85, hz: .2, yaw: S.yaw, y: y + 1.4, h: 1.6 }); const d = S.at(-1, 0, -1.5); solid({ x: d[0], z: d[2], r: .42, y: y + .62, h: .8 }); const f = S.at(.9, 0, -2.3); solid({ x: f[0], z: f[2], r: .1, y: y + 3.4, h: 3.6 }); }
  // the helmet beside her, afterwards
  const hm = maker(); turned(hm, O, '#a9b6bd', [[.17, 0], [.18, .08], [.13, .19], [.03, .25], [0, .25]], [0, 0, 0], 1, 14); ball(hm, O, red, [0, .33, 0], [.035, .12, .035]); hm.add(new THREE.TorusGeometry(.175, .02, 5, 16), '#e6bd5a', { at: [0, .02, 0], turn: [PI / 2, 0, 0] }); const hat = B.mesh(hm, { name: 'helmet' }); { const q = S.at(-1, .635, -1.5); hat.position.set(...q); } hat.visible = false;
  const p = S.at(0, 0, .2), swap = (A, off) => { const a = A.shuo1, b = A.shuo; a.show(!off); b.show(off); (off ? b : a).set(p[0], y, p[2], S.yaw); hat.visible = off; b.mood('happy'); };
  let who = 'shuo1';
  return {
    group: B.G, way: R, kinds: ['shuo1', 'shuo'], get speaker() { return who; }, things: {}, time: { helm: .6 }, keep: { helm(k) { helm = k; } },
    cast(F, A, stage) { who = stage === 'done' ? 'shuo' : 'shuo1'; swap(A, stage === 'done'); },
    async end(F, A, { nap, fx, gone }) { A.shuo1.play('bow', { once: true }); await nap(1.1); if (gone()) return; fx?.burst?.('puff', p[0], y + 1.7, p[2]); who = 'shuo'; swap(A, true); A.shuo.play('laugh', { once: true }); await nap(.3); },
    update(T, dt, { d, play, step, bump }) {
      if (d > 45) return; const a = flag.geometry.attributes.position, l = a.array; for (let i = 0; i < l.length; i += 3) { const x = base[i]; l[i + 2] = .13 * x * sin(T * 2.4 - x * 3 + base[i + 1]); } a.needsUpdate = true;
      const n = step?.kind === 'route' ? play.state.length : -1, q = n >= 0 && R.points[n]; ring.visible = !!q && d < 14; if (q) { ring.position.set(q[0], ground(...q) + R.tops[n] + .06 + .04 * sin(T * 3), q[1]); }
      R.points.forEach((w, i) => L.set(i, { x: w[0], y: ground(...w) + R.tops[i] + .05, z: w[1], s: .9, c: '#ffe08a', kind: 2, a: (bump[i] ?? 0) * .9 }));
    },
    dispose: B.dispose,
  };
}
