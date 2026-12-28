// WOLKENTUIN: a grotto on the west side of Ebbstone Coast. Somebody without a voice keeps here what people lose: spoons, lamps, combs, one shoe. ../rules/tales.js
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { coarse } from '../cells.js';
import { createPath } from './path.js';
import { maker, spot, box, pole, ball, turned, lights, rock, stone, hex, blend, sheet, fan, fanInk, ease, O, PI } from './shapes.js';
const { sin, cos, atan2 } = Math;
const spoon = (m, S, c, [x, y, z], s = 1) => { pole(m, S, c, [x, y, z], [x, y + .3 * s, z], .018 * s, .012 * s, 6); ball(m, S, c, [x, y - .07 * s, z], [.075 * s, .11 * s, .03 * s], { n: 9 }); return m; };
export function build({ row, U, low, ground, solid, B }) {
  const [cx, cz] = row.at, y = ground(cx, cz), S = spot(row.at, PI / 2, y), m = maker(), R = 6.7, way = row.steps[0], s0 = row.steps[1], s1 = row.steps[2], path = createPath({ step: way, look: 'rock', U, ground, solid, B }); // +z of S is east, where it opens
  const lit = hex('#cdc4c4'), sh = hex('#918a9c'), weed = hex('#5f9a86'), wood = '#b79a78', silver = '#dfe6ee', brass = '#e6bd5a';
  // the rock over it: a shell of stone, open to the sea
  { const k = 1; m.add(sheet(48, 16, (u, v, V) => { const a = PI * .5 + (u - .5) * PI * 1.22 + PI, e = v * PI * .5, n = .5 * sin(a * 5 + v * 4) * sin(v * 7 + a * 2) + .25 * sin(a * 11 - v * 9), r = (R + (.4 * sin(e * 2)) * n) * k, q = Math.pow(cos(e), .8) * (1 - .1 * v); V.set(cx + sin(a) * r * q + .5 * v, y - .5 + (4.7 + .3 * n * cos(e)) * k * sin(e) + .3, cz + cos(a) * r * q); }), (x, h, z, r) => { const t = .5 + .3 * sin(r.y * 9 + r.x * 2.3 + sin(r.z * 3)) + .25 * sin(r.z * 7.1 + r.y * 3) * sin(r.x * 6.3); return blend(blend(sh, lit, t), weed, (.9 - (r.y - y)) * .7); });
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const a = PI * 1.5 + s * PI * .61, e = i / 12 * PI * .5, q = Math.pow(cos(e), .8) * (1 - .1 * i / 12), g = stone(i + (s > 0 ? 3 : 11), .8, 2), z = .74 - .015 * i + .1 * sin(i * 4); m.add(g, (x, h, w, r) => blend(blend(sh, lit, .55 + r.y * .6), weed, (r.y - .35) * 1.3), { at: [cx + sin(a) * R * q + .5 * i / 12, y - .2 + 4.7 * sin(e), cz + cos(a) * R * q], size: [z, z, z], turn: [i, i * 2, s] }); } }
  for (let i = 0; i < 13; i++) { const a = -PI / 2 + (i / 12 - .5) * PI * 1.3, r = R + .4; rock(m, ground, cx + sin(a) * r, cz + cos(a) * r, .55 + .3 * sin(i * 2.3) ** 2, i + 2, { light: lit, dark: sh, green: weed }); }
  // her shelf of driftwood, with three places left
  const H = s0.holes.map(q => q.at), F = spot(H[1], atan2(cx - H[1][0], cz - H[1][1]), y); for (const h of [.72, 1.25, 1.75]) box(m, F, wood, [0, h, -.22], [2.9, .07, .42]); for (const x of [-1.4, 1.4]) pole(m, F, '#8f7455', [x, -.1, -.25], [x * 1.03, 2.05, -.3], .07, .05);
  for (let i = 0; i < 10; i++) { const x = -1.25 + i * .28; if (i % 3 === 0) spoon(m, F, silver, [x, 1.4, -.24], 1.1); else if (i % 3 === 1) turned(m, F, ['#d9705a', '#6fa8b8', '#e9d9b0'][i % 3], [[.06, 0], [.09, .02], [.1, .16], [.085, .16], [.07, .03]], [x, 1.29, -.22]); else spoon(m, F, brass, [x, 1.9, -.24], .9); }
  for (const x of [-.95, .1, 1.05]) { turned(m, F, brass, [[.09, 0], [.1, .04], [.05, .08], [.05, .1]], [x, 1.79, -.2]); ball(m, F, '#ffe9a8', [x, 1.97, -.2], [.075, .1, .075], { n: 8 }); } box(m, F, '#7a4a38', [.75, 1.36, -.2], [.26, .1, .11]); ball(m, F, '#7a4a38', [.85, 1.38, -.12], [.08, .07, .13]); // one lost shoe
  for (let i = 0; i < 3; i++) m.add(fan(), fanInk(hex('#fff1e2'), hex(['#f0a58c', '#e8c0d0', '#a8d6d0'][i]), hex('#c8755f')), { at: F.at(-.9 + i * .85, .02, .42), size: [.3, .3, .3], turn: [-.5, F.yaw + i, 0] });
  // the beam with four spoons
  const P = s1.spots.map(q => q.at), bar = spot([(P[0][0] + P[3][0]) / 2, (P[0][1] + P[3][1]) / 2 + .35], 0, y); for (const x of [-2.35, 2.35]) pole(m, bar, '#8f7455', [x, -.1, 0], [x, 2.5, .05], .08, .06); pole(m, bar, wood, [-2.6, 2.4, 0], [2.6, 2.5, 0], .075, .06);
  turned(m, S, '#6f8fa8', [[.5, 0], [.55, .1], [.2, .3], [0, .3]], [.4, 0, -3.2], 1); // where she sits
  const cave = B.mesh(m, { name: 'grotto' }), near = cave.geometry, fine = low && near.index; B.still(cave); let wide = null, far = false; // from far the same points in a wider net: nobody counts spoons across the bay. A shape of its own: the simpler forms that lighter.js lays behind the list of the near one do not fit this one
  const bells = P.map((q, i) => { const g = maker(), s = 1.9 - i * .28; pole(g, O, '#efe6d0', [0, 0, 0], [0, -.55 - i * .06, 0], .008, .008, 4); const l = -.55 - i * .06; pole(g, O, [brass, silver, '#d98f6a', '#cfe8e4'][i], [0, l, 0], [0, l - .3 * s, 0], .02 * s, .014 * s, 6); ball(g, O, [brass, silver, '#d98f6a', '#cfe8e4'][i], [0, l - .38 * s, 0], [.085 * s, .125 * s, .035 * s]); const o = B.mesh(g, { name: 'spoon ' + i }); o.position.set(q[0], y + 2.42, q[1] + .35); return o; });
  const T0 = spoon(maker(), O, silver, [0, .2, 0], 1.6), T1 = maker(), T2 = maker(); turned(T1, O, brass, [[.13, 0], [.14, .05], [.08, .1], [.09, .3], [.04, .38], [0, .38]], [0, 0, 0], 1.1); ball(T1, O, '#ffe9a8', [0, .22, 0], [.115, .12, .115]); box(T2, O, '#e8a8a0', [0, .2, 0], [.36, .09, .05]); for (let i = 0; i < 8; i++) box(T2, O, '#e8a8a0', [-.155 + i * .044, .1, 0], [.024, .14, .035]);
  const things = [T0, T1, T2].map((g, i) => B.mesh(g, { name: 'lost ' + i })), L = lights(B, U, 12); let shelf = 0;
  for (let i = 0; i < 19; i++) { const a = -PI / 2 + (i / 18 - .5) * PI * 1.18, r = R + .3; solid({ x: cx + sin(a) * r, z: cz + cos(a) * r, r: .95, y: y + 3, h: 4 }); } // the wall: close together, with eleven of them you slipped through between two
  for (let i = 0; i < 11; i++) { const a = -PI / 2 + (i / 10 - .5) * PI * 1.18; for (const [k, y0, y1] of [[.93, 1.6, 2.6], [.8, 2.4, 3.6], [.55, 3.3, 5]]) solid({ x: cx + sin(a) * (R * k + .7), z: cz + cos(a) * (R * k + .7), r: 1, y: y + y1, h: y1 - y0, gone: true, lens: true }); } // the dome, for the lens alone: it leans in over your head
  for (const s of [-1, 1]) { const a = PI * 1.5 + s * PI * .61; solid({ x: cx + sin(a) * R, z: cz + cos(a) * R, r: .85, y: y + 1.6, h: 2 }); } { const q = F.at(0, 0, -.25); solid({ kind: 'box', x: q[0], z: q[2], hx: 1.45, hz: .2, yaw: F.yaw, y: y + 2, h: 2.2 }); } // the two feet of the arch, and her shelf
  for (const x of [-2.35, 2.35]) { const q = bar.at(x, 0, 0); solid({ x: q[0], z: q[2], r: .14, y: y + 2.4, h: 2.6 }); }
  return {
    group: B.G, way, path, kinds: ['neris'], speaker: 'neris', voice: () => ({ x: cx + 3, y: y + 1.4, z: cz }), things: { place: things }, holeY: () => y + .76, time: { shelf: 1.6 }, keep: { shelf(k) { shelf = k; } },
    cast(F_, A, stage) { const w = A.neris; w.show(stage !== 0); w.set(cx - 2.2, ground(cx - 2.2, cz + .6), cz + .6, PI / 2); w.mood('happy'); },
    update(T, dt, { d, bump, i, done, ending, A, me }) {
      if (fine && far !== d > (far ? 26 : 28)) { far = !far; if (!wide) { wide = new THREE.BufferGeometry(); for (const k in near.attributes) wide.setAttribute(k, near.attributes[k]); wide.setIndex(new THREE.BufferAttribute(new fine.array.constructor(coarse(near.attributes.position.array, fine.array, .42)), 1)); } cave.geometry = far ? wide : near; }
      if (d > 45) return; bells.forEach((o, k) => { o.rotation.z = .05 * sin(T * 1.3 + k) + (bump[k] ?? 0) * .5 * sin(T * 22); o.rotation.y = .3 * sin(T * .7 + k * 2); });
      const n = U.night.value, on = .3 + .7 * ease(shelf); [-.95, .1, 1.05].forEach((x, k) => { const q = F.at(x, 1.97, -.1); L.set(k, { x: q[0], y: q[1], z: q[2], s: .55, c: '#ffd98a', kind: 0, a: on * (.5 + .4 * n) }); }); L.set(3, { x: cx - .5, y: y + .04, z: cz, s: 4.2, c: '#ffcf86', kind: 2, a: .22 * on * (.4 + .6 * n) });
      P.forEach((q, k) => L.set(4 + k, { x: q[0], y: y + 1.35, z: q[1] + .35, s: .5, c: ['#ffd98a', '#e8f2ff', '#ffb090', '#a8efe4'][k], kind: 0, a: (bump[k] ?? 0) * .9 }));
      for (let k = 0; k < 4; k++) { const u = (T * .16 + k / 4) % 1; L.set(8 + k, { x: cx - 2.2 + sin(k * 2.4 + T * .5) * .7, y: y + 1.2 + u * 1.4, z: cz + .6 + cos(k * 2.4 + T * .5) * .7, s: .16, c: '#bff5ea', kind: 0, a: ending || done && d < 7 ? sin(u * PI) * .7 : 0 }); }
    },
    async end(F_, A, { nap, sound }) { A.neris.play('touched', { once: true }); for (const k of s1.tune) { sound('note', { n: s1.spots[k].note, on: 'fl', vol: .7 }, cx, cz); await nap(.32); } },
    dispose() { wide?.dispose(); cave.geometry = near; B.dispose(); },
  };
}
