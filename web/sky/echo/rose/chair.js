// WOLKENTUIN, The Hundred-Year Night: the one chair too many, and how you carry it: in front of you, both hands on its back.
//   const S = createChair({ w, look, play })   S.stand(q)   S.lift(X) / S.put(q)   S.pose(at, X) while you carry it   S.on
import { bench } from '../habitat/shapes_a.js';
import { maker, box, pole, ball, turned, O } from '../tales/shapes.js';
import { hold } from '../dance_body.js';
const { sin, cos, min } = Math, ease = k => k * k * (3 - 2 * k), LIFT = 0.45;
export function build(m, S = O) { // old red wood, a cushion that nobody ever sat on, an empty little name plate of gold
  const wood = '#5b2f2a', gold = '#d9ab55', red = '#b33a48';
  for (const s of [-1, 1]) { pole(m, S, wood, [s * .2, 0, .2], [s * .19, .45, .19], .02, .028); pole(m, S, wood, [s * .19, 0, -.24], [s * .185, .46, -.2], .02, .026); pole(m, S, wood, [s * .185, .46, -.2], [s * .19, 1.12, -.29], .026, .02); ball(m, S, gold, [s * .19, 1.15, -.293], .035, { n: 8 }); }
  box(m, S, wood, [0, .43, 0], [.43, .06, .42]); ball(m, S, red, [0, .475, 0], [.215, .05, .205], { n: 12 }); ball(m, S, red, [0, .80, -.245], [.15, .2, .03], { n: 12 }); box(m, S, wood, [0, 1.06, -.28], [.38, .08, .035]); box(m, S, wood, [0, .58, -.215], [.36, .035, .03]); box(m, S, gold, [0, 1.06, -.258], [.17, .045, .01]); return m;
}
export function cake(m, S = O) { const cream = '#f3e3cf', rose = '#d98a9c'; turned(m, S, '#c9b58a', [[0, 0], [.2, .005], [.21, .02], [.05, .025]], [0, 0, 0], 1, 16); turned(m, S, cream, [[.17, .025], [.172, .1], [.165, .11], [.12, .112], [.12, .18], [.112, .19], [0, .192]], [0, 0, 0], 1, 16); for (let i = 0; i < 9; i++) ball(m, S, rose, [sin(i * .698) * .145, .118, cos(i * .698) * .145], .018, { n: 6 }); for (let i = 0; i < 5; i++) pole(m, S, '#fff4e0', [sin(i * 1.257) * .07, .19, cos(i * 1.257) * .07], [sin(i * 1.257) * .07, .255, cos(i * 1.257) * .07], .007, .007, 5); return m; }
export function createChair({ w, look = w.look, play = () => {} }) {
  const K = bench({ row: { id: 'rose chair' }, look, ground: () => 0 }), o = K.mesh(build(maker()), { name: 'the empty chair' }); w.scene.add(K.G); let held = null, k = 0; const from = { x: 0, y: 0, z: 0, yaw: 0 };
  const body = (c) => { const u = ease(k), h = Math.max(.7, (c.bones.hips.position.y || .9) / .9); hold(c, 'l', [.19 * h, 1.06 * h, .30 * h], u); hold(c, 'r', [-.19 * h, 1.06 * h, .30 * h], u); };
  const S = {
    o, x: 0, y: 0, z: 0, yaw: 0, get on() { return !!held; }, body, show(v) { o.visible = v; },
    stand(q) { S.x = q.x; S.y = q.y; S.z = q.z; S.yaw = q.yaw ?? 0; o.position.set(S.x, S.y, S.z); o.rotation.set(0, S.yaw, 0); return S; },
    lift(X) { if (held) return; held = X; k = 0; Object.assign(from, { x: S.x, y: S.y, z: S.z, yaw: S.yaw }); play('chair', { vol: .5 }); },
    put(q) { if (held?.body === body) held.body = null; held = null; S.stand(q); play('thud', { at: [q.x, q.y, q.z], vol: .35 }); },
    pose(at, X, dt) { // it comes up into your hands, and rocks a little with your steps
      if (!held) return; k = min(1, k + dt / LIFT); X.body = body; const u = ease(k), fx = sin(at.yaw), fz = cos(at.yaw), up = .20 + .012 * sin((X.stride ?? 0) * 6), l = (a, b) => a + (b - a) * u; let dy = at.yaw - from.yaw; dy -= Math.PI * 2 * Math.round(dy / (Math.PI * 2));
      S.x = l(from.x, at.x + fx * .56); S.y = l(from.y, at.y + up); S.z = l(from.z, at.z + fz * .56); S.yaw = from.yaw + dy * u; o.position.set(S.x, S.y, S.z); o.rotation.set(-.08 * u, S.yaw, 0, 'YXZ');
    },
    dispose() { if (held?.body === body) held.body = null; held = null; w.scene.remove(K.G); K.dispose(); },
  }; return S;
}
