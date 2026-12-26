// WOLKENTUIN: a corner with stalls by the harbour of Bellwater, and the top of the Bell Spire, where she hides afterwards. The new trader never saw a coin, and her carpet will not lie still. ../rules/tales.js
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createPath } from './path.js';
import { disc, maker, spot, box, pole, ball, turned, lights, sheet, hex, ease, O, PI } from './shapes.js';
const { sin, cos, atan2 } = Math, LC = ['#f7e3b0', '#e2574a', '#4fa3c8', '#f2b13c', '#5fae72']; // the colours of a lamp, one after the other
const lampOf = (m, S, c, [x, h, z], s = 1) => { turned(m, S, c, [[.13, 0], [.1, .03], [.05, .06], [.05, .1], [.17, .15], [.19, .21], [.13, .27], [.05, .3], [.04, .34], [0, .36]], [x, h, z], s, 14); pole(m, S, c, [x + .13 * s, h + .19 * s, z], [x + .36 * s, h + .29 * s, z], .05 * s, .022 * s, 7); m.add(new THREE.TorusGeometry(.085 * s, .018 * s, 5, 12), c, { at: S.at(x - .21 * s, h + .21 * s, z), turn: [0, S.yaw, 0] }); };
export function build({ row, U, ground, solid, B, low }) {
  const [cx, cz] = row.at, y = ground(cx, cz), S = spot(row.at, -1.107, y), m = maker(), way = row.steps[0], T0 = row.steps[2], wood = '#9a6e46', dark = '#6e4c34';
  const CL = [['#d9573f', '#f7e8c8'], ['#3f8f94', '#f7e8c8'], ['#e6a23c', '#8a3f5c'], ['#6a4a9c', '#f0c45a']];
  // what you run over: crates and a barrel at both ends, awnings of the stalls between them
  const stall = (g, q, y0, h, i) => {
    const out = atan2(q[0] - cx, q[1] - cz), P = spot(q, out + PI, y0);
    if (i === 0 || i === 5) { box(g, P, wood, [0, h / 2 - .02, 0], [1.24, h - .02, 1.24]); for (const k of [-.55, 0, .55]) { box(g, P, dark, [k, h / 2, .63], [.09, h * .96, .04]); box(g, P, dark, [k, h / 2, -.63], [.09, h * .96, .04]); } box(g, P, dark, [0, h - .02, 0], [1.3, .05, 1.3]); for (let k = 0; k < 6; k++) ball(g, P, ['#f0a03c', '#e2703c'][k % 2], [-.95 + .16 * sin(k * 2), .1 + .1 * (k > 3), .3 * cos(k * 2)], .1, { n: 7 }); return; }
    const c = CL[(i - 1) % 4], W = 1.7, D = 1.5; for (const a of [-1, 1]) for (const b of [-1, 1]) pole(g, P, dark, [a * W / 2 * .92, -.1, b * D / 2 * .92], [a * W / 2 * .92, h - .06, b * D / 2 * .92], .05, .045, 6);
    for (let k = 0; k < 7; k++) { box(g, P, c[k % 2], [-W / 2 + W * (k + .5) / 7, h - .04, 0], [W / 7, .08, D]); box(g, P, c[k % 2], [-W / 2 + W * (k + .5) / 7, h - .17, D / 2], [W / 7 * .96, .22, .03]); } box(g, P, wood, [0, .72, .1], [W * .92, .07, .8]); box(g, P, '#c9a274', [0, .36, .42], [W * .9, .66, .05]);
    for (let k = 0; k < 7; k++) { const x = -.62 + k * .2; if (i === 1) ball(g, P, ['#f0a03c', '#e8804a'][k % 2], [x, .83, .15 + .12 * sin(k * 3)], .085, { n: 7 }); else if (i === 2) { box(g, P, CL[k % 4][0], [x, .84, .1], [.17, .17, .55]); } else if (i === 3) turned(g, P, ['#c98a4a', '#5f9a94', '#b85a4a'][k % 3], [[.06, 0], [.1, .08], [.05, .2], [.07, .24], [0, .24]], [x, .76, .12]); else ball(g, P, ['#e0b03c', '#b5442f', '#7a8a3c'][k % 3], [x, .8, .1], [.09, .13, .09], { n: 7 }); }
  };
  const path = createPath({ step: way, look: stall, U, ground, solid, B });
  // her own stall is a cloth on the ground, an umbrella of purple and gold, cushions, jars, and a wall far too fine for a harbour
  m.add(disc(2.7, 40, 11), (x, k, z, r) => { const e = Math.hypot(r.x, r.y) / 2.7, a = atan2(r.x, r.y); return e > .88 ? hex('#f0b440') : sin(a * 8) * sin(e * 14) > .1 ? hex('#8a4a9c') : hex('#5a3a8a'); }, { at: [cx - .2, y + .03, cz + .3], turn: [-PI / 2, 0, .4] });
  pole(m, S, wood, [-1.9, -.1, -1.2], [-1.9, 2.75, -1.2], .06, .045); m.add(new THREE.ConeGeometry(1.75, .62, 12, 1, true), (x, k, z, r) => { const a = atan2(r.x, r.z); return hex(sin(a * 6) > 0 ? '#6a4a9c' : '#f0c45a'); }, { at: S.at(-1.9, 2.6, -1.2) }); ball(m, S, '#f0c45a', [-1.9, 2.98, -1.2], .08); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; ball(m, S, '#f0c45a', [-1.9 + sin(a) * 1.72, 2.24, -1.2 + cos(a) * 1.72], [.04, .09, .04], { n: 5 }); }
  for (let i = 0; i < 5; i++) { const c = ['#e2574a', '#f0b440', '#3f8f94', '#c2456a', '#6a4a9c'][i]; ball(m, S, c, [-2.4 + i * .5, .14, -1.75 + .2 * sin(i * 2)], [.33, .14, .3], { yaw: i }); } for (let i = 0; i < 3; i++) turned(m, S, ['#c98a4a', '#4f8f8a', '#b85a4a'][i], [[.12, 0], [.24, .18], [.22, .4], [.1, .52], [.14, .6], [.1, .6]], [1.4 + i * .5, 0, -1.7 + .25 * (i % 2)], 1.1);
  { turned(m, S, '#d9a866', [[.3, 0], [.38, .2], [.34, .22], [0, .22]], [.9, 0, 1.1]); for (let i = 0; i < 9; i++) ball(m, S, i % 3 ? '#f2a54a' : '#e8854a', [.9 + .2 * sin(i * 2.4), .25 + .07 * (i > 5), 1.1 + .2 * cos(i * 2.4)], .085, { n: 7 }); }
  // up on the rock: three lamps before their cushions, her carpet, a heap of pillows
  const [hx, hz] = row.far[0], yT = ground(hx, hz), H = spot([hx, hz], PI, yT); B.still(B.mesh(m, { name: 'her corner' })); const m2 = maker();
  for (let i = 0; i < 4; i++) ball(m2, H, ['#e2574a', '#f0b440', '#3f8f94', '#6a4a9c'][i], [-.85 + .55 * i, .14, -2.55 + .15 * sin(i * 2)], [.33, .14, .3], { yaw: i });
  T0.parts.forEach((q, i) => { const P = spot(q.at, atan2(hx - q.at[0], hz - 4 - q.at[1]), yT); box(m2, P, dark, [0, .2, 0], [.62, .4, .62]); ball(m2, P, LC[q.goal], [0, .46, 0], [.33, .11, .33]); for (const a of [-1, 1]) for (const b of [-1, 1]) ball(m2, P, '#f0c45a', [a * .23, .44, b * .23], .04, { n: 5 }); solid({ x: q.at[0], z: q.at[1], r: .36, y: yT + .55, h: .7 }); });
  B.still(B.mesh(m2, { name: 'her hiding place' }));
  const lamps = T0.parts.map((q, i) => LC.map((c, k) => { const g = maker(); lampOf(g, O, c, [0, 0, 0], 1.15); const o = B.mesh(g, { name: 'lamp ' + i + k }); o.position.set(q.at[0], yT + .55, q.at[1]); o.rotation.y = PI + .5; o.visible = false; return o; }));
  // the carpet: it lies, it lifts a corner, it floats
  const W = 1.5, D = 2.3, cg = maker().add(sheet(low ? 14 : 20, low ? 20 : 28, (u, v, V) => V.set((u - .5) * W, 0, (v - .5) * D)), (x, k, z, r) => { const a = Math.abs(r.x) / W * 2, b = Math.abs(r.z) / D * 2; return hex(a > .9 || b > .93 ? '#f0c45a' : a > .74 || b > .82 ? '#3f2f6a' : (a / .7) + (b / .75) < .55 ? '#f0c45a' : (a / .7) + (b / .75) < .8 ? '#e2574a' : sin(r.x * 14) * sin(r.z * 12) > .35 ? '#e8a08c' : '#b5383f'); }), rug = B.mesh(cg, { name: 'carpet' }), base = rug.geometry.attributes.position.array.slice(), low_ = S.at(.15, 0, -.6), top_ = H.at(-.1, 0, -.9); let rp = low_, up = 0, high = null, go = 0;
  const L = lights(B, U, 9), at = S.at(-.6, 0, .5), hat = H.at(.35, 0, .55);
  const place = (A, h) => { const w = A.samira, q = h ? hat : at; high = h; rp = h ? top_ : low_; rug.rotation.y = h ? PI : S.yaw; w.fade(1); w.set(q[0], h ? yT : y, q[2], h ? PI : S.yaw); };
  return {
    group: B.G, way, path, kinds: ['samira'], speaker: 'samira', things: { turn: lamps.map(l => l[0]) }, floorY: () => yT, time: { lamps: 2.2 }, keep: { lamps(k) { up = k; } },
    cast(F, A, stage) { const h = stage === 'done' || stage > 1, w = A.samira; w.show(true); w.mood('happy'); if (h && high === false) go ||= .01; else if (high !== h) place(A, h); }, // you just beat the two: a word first, then she is off
    async end(F, A, { nap, sound, fx, gone }) { A.samira.play('cheer', { once: true }); for (const k of [0, 4, 7, 12]) { if (gone()) return; sound('note', { n: k, on: 'gz', vol: .5 }, hx, hz); fx?.burst?.('sparkle', top_[0] + sin(k) * .8, yT + .5, top_[2] + cos(k) * .8); await nap(.35); } await nap(.5); },
    update(T, dt, { d, i, play, step, A }) {
      if (go) { go += dt; if (go > 5.4) A.samira.fade(Math.max(0, 1 - (go - 5.4) / .8)); if (go > 6.3) { go = 0; place(A, true); } } if (d > 45) return; const yr = high ? yT : y; const e = ease(up), a = rug.geometry.attributes.position, l = a.array, restless = i > 0 ? .5 : 1; for (let k = 0; k < l.length; k += 3) { const x = base[k], z = base[k + 2]; l[k + 1] = e * .07 * sin(T * 2.2 + z * 2.6 + x) + (1 - e) * restless * Math.max(0, z / D * 2 - .35) * Math.max(0, x / W * 2 - .1) * (.22 + .2 * sin(T * 3.1)); } a.needsUpdate = true; rug.position.set(rp[0], yr + .07 + e * (.42 + .06 * sin(T * 1.3)), rp[2]);
      T0.parts.forEach((q, k) => { const s = step?.kind === 'turn' ? play.state[k] : i > 2 ? q.goal : q.from; lamps[k].forEach((o, j) => { o.visible = j === s; }); L.set(k, { x: q.at[0], y: yT + .85, z: q.at[1], s: .95, c: LC[s], kind: 0, a: s === q.goal && i > 1 ? .6 + .1 * sin(T * 3 + k) : .1 }); }); L.set(3, { x: rp[0], y: yr + .06, z: rp[2], s: 1.9, c: '#ffd98a', kind: 2, a: .4 * e }); const n = U.night.value; L.set(4, { x: cx, y: y + 2.3, z: cz, s: 2.2, c: '#ffcf86', kind: 0, a: .35 * n });
      for (let k = 0; k < 4; k++) { const u = (T * .2 + k / 4) % 1; L.set(5 + k, { x: rp[0] + sin(k * 1.9 + T * .4), y: yr + .2 + u * .9, z: rp[2] + cos(k * 1.9 + T * .4), s: .14, c: '#ffe9a8', kind: 0, a: e * sin(u * PI) * .8 }); }
    },
    dispose: B.dispose,
  };
}
