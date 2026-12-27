// WOLKENTUIN: a small hall of ice up on the Rime Flats, and far below, on a dune, the sister who has only one mitten. ../rules/tales.js
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createPath } from './path.js';
import { maker, spot, box, pole, ball, turned, lights, gem, hex, blend, ease, O, PI } from './shapes.js';
const { sin, cos, atan2, hypot } = Math;
const wool = '#d9534a';
const mitten = (g, S, [x, y, z], s = 1) => { ball(g, S, wool, [x, y + .12 * s, z], [.085 * s, .13 * s, .045 * s]); ball(g, S, wool, [x + .085 * s, y + .1 * s, z], [.035 * s, .07 * s, .035 * s], { n: 7 }); box(g, S, '#fbf3df', [x, y, z], [.14 * s, .07 * s, .08 * s]); return g; };
export function build({ row, U, ground, solid, B, look }) {
  const [cx, cz] = row.at, y = ground(cx, cz), S = spot(row.at, 0, y), m = maker(), I1 = hex('#4f93cc'), I2 = hex('#c4e4f6'), I3 = hex('#b9a8e0'), T0 = row.steps[3], way = row.steps[2], foot = ground(cx + 9, cz + 3), flat = (x, z) => (hypot(x - cx, z - cz) < row.lift.r ? foot : ground(x, z)), path = createPath({ step: way, look: 'ice', U, ground: flat, solid, B });
  // the block of ice it stands on: only the ledges go up. Its foot is no wider than the body that stops you (r + .4): wider, and you stand in the ice (tests/sky/tales_foot.test.mjs)
  m.add(new THREE.CylinderGeometry(row.lift.r, row.lift.r + .3, row.lift.h, 26, 3), (x, k, z, q) => { const a = atan2(q.x, q.z), t = q.y / row.lift.h + .5; return blend(blend(I1, I3, .35 + .35 * sin(a * 6 + t * 3)), I2, t * .9 + .18 * sin(a * 13 + t * 9)); }, { at: [cx, foot + row.lift.h / 2, cz] }); for (let i = 0; i < 15; i++) { const a = i / 15 * PI * 2 + .2 * sin(i * 3), q = row.lift.r - .22; if (Math.abs(sin(a) * q - 5) + Math.abs(cos(a) * q) < 4) continue; m.add(gem(.55, 6), (x, k, z, r) => blend(I1, I2, r.y * .8 + .1), { at: [cx + sin(a) * q, foot - .3, cz + cos(a) * q], size: [1, 1.6 + 1.5 * sin(i * 2.3) ** 2, 1], turn: [.12 * cos(a), i, -.12 * sin(a)] }); }
  solid({ x: cx, z: cz, r: row.lift.r, y: foot + row.lift.h, h: row.lift.h + 1, look: 'ice' });
  const ice = (g, a, up, b, r, h, tilt = 0, i = 0) => g.add(gem(r, 6), (x, k, z, q) => blend(blend(I1, I3, .3 + .3 * sin(i * 2)), I2, q.y * .9 + .12 * sin(q.x * 40 + i)), { at: S.at(a, up, b), size: [1, h, 1], turn: [tilt * cos(i), i * 1.1, tilt * sin(i)] });
  m.add(new THREE.CircleGeometry(4.3, 6), (x, k, z, q) => blend(hex('#8fc0e0'), hex('#c8e4f2'), hypot(q.x, q.y) / 4.3 + .15 * sin(q.x * 3)), { at: [cx, y + .11, cz], turn: [-PI / 2, 0, 0] });
  for (let i = 0; i < 11; i++) { const a = PI + (i / 10 - .5) * PI * 1.15, r = 4.1, h = 2.3 + 1.9 * cos((i / 10 - .5) * PI) + .3 * sin(i * 3); ice(m, sin(a) * r, -.2, cos(a) * r, .42, h, .1, i); ice(m, sin(a + .12) * (r + .35), -.2, cos(a + .12) * (r + .35), .28, h * .62, .22, i + 4); }
  for (const s of [-1, 1]) { ice(m, s * 3.1, -.2, 2.2, .3, 1.5, .1, s + 3); ice(m, s * 3.45, -.2, 1.8, .2, .9, .25, s + 5); }
  // her chair: tall, thin and not made to sit in for long
  box(m, S, '#cfe8f6', [0, .3, -1.6], [1, .5, .75]); for (let i = 0; i < 5; i++) ice(m, (i - 2) * .24, .3, -2, .14, 1.9 + .7 * cos((i - 2) * .8), 0, i); B.still(B.mesh(m, { name: 'ice hall' }));
  const one = i => { const g = maker(); g.add(new THREE.CircleGeometry(.62, 6), (x, k, z, q) => blend(hex('#cfeaff'), hex('#ffffff'), .5 + .5 * sin(q.x * 6 + q.y * 5)), { at: [0, 1.15, .06], size: [.8, 1.25, 1] }); g.add(new THREE.CylinderGeometry(.68, .68, .1, 6), (x, k, z, q) => blend(I1, I3, .4 + .3 * q.x), { at: [0, 1.15, 0], turn: [PI / 2, PI / 6, 0], size: [.8, 1, 1.25] }); pole(g, O, '#a8cfe8', [0, 0, 0], [0, .45, 0], .16, .09, 6); return g; };
  const glass = T0.parts.map((q, i) => { const o = B.mesh(one(i), { at: q.at, name: 'mirror ' + i }); solid({ x: q.at[0], z: q.at[1], r: .42, y: ground(...q.at) + 1.8, h: 2 }); return o; }), face = T0.parts.map(q => atan2(cx - q.at[0], cz - .1 - q.at[1])), ang = T0.parts.map((q, i) => face[i] + q.from * PI / 2);
  const mit = B.mesh(mitten(maker(), O, [0, 0, 0], 1.25), { name: 'mitten' }), L = lights(B, U, 14); let light = 0, warm = 0; for (let i = 0; i < 9; i++) { const a = PI + (i / 8 - .5) * PI * 1.1; solid({ x: cx + sin(a) * 4.1, z: cz + cos(a) * 4.1, r: .8, y: y + 3, h: 4 }); } solid({ x: cx, z: cz - 1.7, r: .55, y: y + 1.9, h: 2 });
  const low = row.far[0], ly = ground(...low), P = spot(low, 0, ly), dune = maker(); ball(dune, P, '#a98a5a', [1, .14, -.35], [.32, .2, .26]); pole(dune, P, '#7a5a3c', [.72, .3, -.35], [1.28, .3, -.35], .02); ball(dune, P, '#7fb0c0', [1, .33, -.35], [.24, .08, .18]); box(dune, P, '#8a6a4a', [-.95, .2, -.3], [.8, .08, .36]); for (const x of [-1.25, -.65]) box(dune, P, '#7a5a3c', [x, .08, -.3], [.07, .2, .3]); { const o = B.mesh(dune, { name: 'her things' }); B.still(o); }
  const stand = (w, x, z, yaw) => { w.show(true); w.set(x, ground(x, z), z, yaw); };
  return {
    group: B.G, way, path, kinds: ['eira', 'tove'], speaker: 'eira', things: { turn: glass }, floorY: null, time: { light: 1.4, mitten: 2.5 }, keep: { light(k) { light = k; }, mitten(k) { warm = k; } },
    cast(F, A, stage) { const { eira: e, tove: v } = A; stand(e, cx, cz - .5, 0); if (stage === 'done') { e.mood('happy'); v.mood('happy'); stand(v, cx + 1.25, cz - .25, -.5); mit.visible = false; } else { e.mood(stage > 3 ? 'happy' : 'sad'); stand(v, low[0], low[1] - .3, .2); mit.visible = stage === 0; } },
    async end(F, A, { nap, fx, gone }) { A.eira.play('touched', { once: true }); await nap(1.2); if (gone()) return; const v = A.tove; fx?.burst?.('sparkle', cx + 1.25, y + 1, cz + .2); stand(v, cx + 1.25, cz - .25, -.5); v.mood('happy'); A.eira.mood('happy'); v.play('wave', { once: true }); await nap(.5); },
    update(T, dt, { d, i, play, step, A, me }) {
      if (d > 46) return; const h = A.tove?.at?.('handR'); if (i === 0 && h && mit.visible) { mit.position.set(h.x, h.y - .12, h.z); mit.rotation.set(PI, 0, .15 * sin(T * 2)); }
      T0.parts.forEach((q, k) => { const s = step?.kind === 'turn' ? play.state[k] : i > 3 ? 0 : q.from, to = face[k] + s * PI / 2; ang[k] += atan2(sin(to - ang[k]), cos(to - ang[k])) * Math.min(1, dt * 7); glass[k].rotation.y = ang[k]; const on = s === 0 ? 1 : .22; L.set(k, { x: q.at[0], y: ground(...q.at) + .06, z: q.at[1], s: s === 0 ? hypot(cx - q.at[0], cz - q.at[1]) : 2.2, w: .5, c: '#fff0c0', kind: 1, yaw: ang[k], a: .75 * on }); L.set(3 + k, { x: q.at[0], y: ground(...q.at) + 1.15, z: q.at[1], s: .8, c: '#ffffff', kind: 0, a: .35 * on }); });
      L.set(6, { x: cx, y: y + .06, z: cz - .4, s: 2.6, c: '#ffe6a8', kind: 2, a: .5 * ease(light) + .25 * ease(warm) }); for (let k = 0; k < 7; k++) { const u = (T * .09 + k / 7) % 1, a = k * 2.4 + T * .1; L.set(7 + k, { x: cx + sin(a) * (1 + 2 * ((k * .37) % 1)), y: y + 3.4 - 3 * u, z: cz + cos(a) * (1 + 2 * ((k * .37) % 1)), s: .13, c: '#f4fbff', kind: 0, a: .8 * sin(u * PI) * (1 - .5 * warm) }); }
    },
    dispose: B.dispose,
  };
}
