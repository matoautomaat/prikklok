// WOLKENTUIN: behind the maples of Bellwater. A cottage, open in front, with seven small beds side by side and one guest who sleeps across them all. ../rules/tales.js
import { maker, spot, box, pole, ball, turned, lights, sprig, hex, blend, sheet, bloom, O, PI } from './shapes.js';
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
const { sin, cos } = Math;
export function build({ row, U, ground, solid, B }) {
  const bed = row.steps[1].spots[0].at, yaw = -2.6, y = ground(...bed) + .08, S = spot(bed, yaw, y), m = maker(), wood = '#a9774a', dark = '#6e4a30', plaster = '#fbe3b4', COL = ['#d9534a', '#e89a3c', '#e9c94a', '#7fae52', '#4f9fa0', '#5a78b8', '#9a6bb0'];
  box(m, S, '#b98a5a', [0, -.09, .35], [5.6, .16, 4.3]); for (let i = 0; i < 6; i++) box(m, S, i % 2 ? '#c4976a' : '#ae8050', [0, .0, -1.4 + i * .7], [5.5, .03, .62]);
  box(m, S, plaster, [0, 1.15, -1.75], [5.6, 2.3, .16]); for (const s of [-1, 1]) { box(m, S, plaster, [s * 2.75, 1.15, -.85], [.16, 2.3, 1.9]); pole(m, S, dark, [s * 2.75, -.1, 2.2], [s * 2.75, 2.2, 2.2], .1); pole(m, S, dark, [s * 2.75, -.1, .15], [s * 2.75, 2.3, .15], .1); pole(m, S, dark, [s * 2.7, -.1, -1.7], [s * 2.7, 2.3, -1.7], .11); pole(m, S, dark, [s * 2.75, 1.2, .1], [s * 2.75, 2.3, -1.6], .06); }
  for (const x of [-1.4, 0, 1.4]) pole(m, S, dark, [x, 0, -1.65], [x, 2.3, -1.65], .06); pole(m, S, dark, [-2.8, 2.25, 2.2], [2.8, 2.25, 2.2], .1); pole(m, S, dark, [-2.8, 1.2, -1.65], [2.8, 1.2, -1.65], .05);
  // the roof: moss and shingles, a little crooked
  for (const s of [-1, 1]) for (let r = 0; r < 6; r++) for (let i = 0; i < 10; i++) { const k = 1 - (r + .5) / 6, x = -3 + (i + .5 * (r % 2)) * .64, e = sin(i * 5.3 + r * 7.1 + s), sag = .1 * cos(x * .9); box(m, S, e > .45 ? '#8fa858' : ['#b5613f', '#c9774a', '#a85238', '#d08a55'][(i * 3 + r) % 4], [x, 3.62 - k * 1.5 - sag + .02 * e, .25 + s * k * 2.55], [.66, .07, .62], { rx: s * .54, rz: .03 * e }); }
  for (const s of [-1, 1]) m.add(sheet(6, 4, (u, v, V) => { const w = (1 - v) * 2.4; V.set(...S.at(s * 2.78, 2.1 + v * 1.4, .25 + (u - .5) * 2 * w)); }), plaster);
  box(m, S, '#9a8f86', [1.9, 3.6, -.8], [.55, 1.3, .55]);
  // seven beds: each its own colour, its own small lamp, pick and cup
  for (let i = 0; i < 7; i++) { const x = (i - 3) * .56, c = COL[i]; box(m, S, wood, [x, .2, 0], [.5, .16, 1.2]); box(m, S, wood, [x, .42, -.6], [.5, .62, .07]); box(m, S, wood, [x, .28, .6], [.5, .36, .07]); box(m, S, '#fbf3df', [x, .32, 0], [.46, .12, 1.12]); box(m, S, c, [x, .36, .2], [.485, .1, .72]); ball(m, S, '#fff8e8', [x, .42, -.42], [.19, .07, .12]);
    pole(m, S, dark, [x, 1.32, -1.6], [x, 1.62, -1.6], .018); ball(m, S, c, [x, 1.3, -1.56], [.07, .09, .07], { n: 8 }); pole(m, S, '#c9a06a', [x + .1, 0, -1.5], [x + .16, .8, -1.62], .02); pole(m, S, '#8d97a0', [x - .02, .8, -1.6], [x + .34, .74, -1.6], .025, .012); }
  box(m, S, dark, [0, 1.92, -1.55], [4, .06, .26]); for (let i = 0; i < 7; i++) turned(m, S, COL[i], [[.05, 0], [.075, .01], [.08, .13], [.068, .13], [.06, .02]], [(i - 3) * .5, 1.95, -1.55]);
  // the basket for the peelings, and the garden
  const h = row.steps[0].holes[0].at, H = spot(h, 0, ground(...h)); turned(m, H, (x, k, z, r) => blend(hex('#8b5e34'), hex('#d1a062'), .5 + .5 * sin(r.y * 60) * cos(Math.atan2(r.x, r.z) * 12)), [[.3, 0], [.42, .5], [.45, .52], [.4, .52], [.36, .2], [0, .2]], [0, 0, 0], 1, 18); for (let i = 0; i < 9; i++) ball(m, H, ['#7fa04a', '#c98a4a', '#e2c36a'][i % 3], [sin(i * 2.4) * .22, .26 + (i % 3) * .05, cos(i * 2.4) * .22], [.12, .05, .08], { yaw: i, n: 7 });
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, [x, , z] = S.at(s * (3.2 + .3 * sin(i * 3)), 0, 2.6 - i * .5); bloom(m, x, ground(x, z) + .22, z, .16, hex(COL[i % 7]), i); sprig(m, x, ground(x, z), z, i, .4); }
  B.still(B.mesh(m, { name: 'cottage' }));
  const red = hex('#c8242e'), pale = hex('#e9d9a0'), a = maker().add(new THREE.SphereGeometry(1, 16, 12), (x, k, z, r) => (r.x > .55 && Math.abs(r.y) < .5 ? hex('#fff3cf') : blend(red, pale, r.x * -.9 + .1 * sin(r.y * 9))), { size: [.17, .16, .17], at: [0, .15, 0] }); pole(a, O, '#5a3a22', [0, .27, 0], [.03, .38, .01], .014, .01, 5); ball(a, O, '#6f9a3e', [.08, .35, .01], [.07, .015, .035], { n: 6 });
  const apple = B.mesh(a, { name: 'apple' }), L = lights(B, U, 8), at = [-1.95, 0, 1.35];
  for (const [x, z, hx, hz] of [[0, 0, 2, .62], [0, -1.75, 2.8, .12], [-2.75, -.85, .1, .95], [2.75, -.85, .1, .95]]) { const q = S.at(x, 0, z); solid({ kind: 'box', x: q[0], z: q[2], hx, hz, yaw, y: y + (hz === .62 ? .42 : 2.3), h: hz === .62 ? .6 : 2.5 }); }
  for (const s of [-1, 1]) { const q = S.at(s * 2.75, 0, 2.2); solid({ x: q[0], z: q[2], r: .16, y: y + 2.2, h: 2.4 }); }
  const stand = w => { const q = S.at(...at); w.lie = 0; w.stay?.(false); w.set(q[0], y, q[2], yaw + .7); w.mood('happy'); };
  return {
    group: B.G, kinds: ['sable'], speaker: 'sable', things: { place: [apple], light: [] }, floorY: () => y, keep: { apple(k) { if (k > .5) apple.position.y = H.y + .3; } }, holeY: () => H.y + .28,
    cast(F, A, stage) { const w = A.sable; w.show(true); if (stage === 'done') { stand(w); return; } const q = S.at(.1, .4, 0); w.set(q[0], q[1], q[2], yaw + PI / 2); w.lie = .06; w.mood('shut'); },
    async end(F, A, { nap, fx, gone }) { const w = A.sable, q = S.at(.1, .4, 0); w.play('touched', { once: true }); fx?.burst?.('puff', q[0], q[1] + .4, q[2]); await nap(.5); if (!gone()) { stand(w); w.play('touched', { once: true }); await nap(.4); } },
    update(T, dt, { d, done }) { const n = U.night.value; for (let i = 0; i < 7; i++) { const q = S.at((i - 3) * .56, 1.3, -1.45); L.set(i, { x: q[0], y: q[1], z: q[2], s: .34, c: '#ffdf9a', kind: 0, a: .25 + .6 * n }); } const q = S.at(1.9, 4.35, -.8), u = (T * .12) % 1; L.set(7, { x: q[0] + u * .5, y: q[1] + u * 1.6, z: q[2], s: .3 + u * .5, c: '#f3f1ee', kind: 0, a: done ? .5 * sin(u * PI) : 0 }); },
    dispose: B.dispose,
  };
}
