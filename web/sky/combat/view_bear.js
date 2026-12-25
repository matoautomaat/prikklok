// The bear you become with 40 Bear heart. Our own animal, made of a handful of round shapes when the page needs it: no file to load.
// Six parts that move as one: body, head and four legs (six things to draw, only while you are one).
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, mix, smooth } from './spell_kit.js';
const { sin, cos, max, min, PI, exp, hypot } = Math;
const FUR = 0x7a4a2c, DARK = 0x4e2d1c, PALE = 0xd9a86c, MOON = 0xffe2a0, NOSE = 0x1d1412, CLAW = 0xf3e6cf, EYE = 0xffd46a;
// [x, y, z, rx, ry, rz, colour, tilt]
const PARTS = {
  body: [[0, 0, -.38, .43, .41, .5, FUR], [0, .05, .2, .42, .43, .5, FUR], [0, .27, .2, .3, .24, .34, DARK], [0, -.14, -.05, .34, .3, .55, PALE], [0, -.02, .53, .3, .3, .24, DARK], [0, .07, -.87, .09, .09, .09, DARK],
    [-.12, -.1, .68, .07, .13, .05, MOON, .5], [.12, -.1, .68, .07, .13, .05, MOON, -.5], [0, -.2, .69, .09, .06, .05, MOON]], // a pale moon on the breast
  head: [[0, 0, .1, .26, .24, .26, FUR], [0, -.07, .33, .14, .12, .17, PALE], [0, -.02, .49, .06, .045, .04, NOSE], [-.19, .2, .02, .09, .09, .05, FUR], [.19, .2, .02, .09, .09, .05, FUR], [-.19, .2, .05, .05, .055, .03, PALE], [.19, .2, .05, .05, .055, .03, PALE],
    [-.1, .06, .315, .034, .038, .03, EYE], [.1, .06, .315, .034, .038, .03, EYE], [-.1, .06, .342, .016, .02, .012, NOSE], [.1, .06, .342, .016, .02, .012, NOSE], [0, -.14, .32, .1, .06, .13, DARK], [-.2, -.05, .08, .13, .15, .13, DARK], [.2, -.05, .08, .13, .15, .13, DARK]],
  arm: [[0, -.12, 0, .17, .25, .19, FUR], [0, -.4, .02, .125, .2, .135, DARK], [0, -.58, .07, .14, .09, .18, DARK], [-.08, -.6, .24, .022, .024, .075, CLAW], [0, -.6, .26, .022, .024, .08, CLAW], [.08, -.6, .24, .022, .024, .075, CLAW]],
  leg: [[0, -.08, 0, .19, .26, .24, FUR], [0, -.36, -.02, .13, .19, .14, DARK], [0, -.54, .06, .14, .085, .19, DARK]],
};
function shape(list, low) {
  const pos = [], nor = [], col = [], idx = [], c = new T.Color(), m = new T.Matrix4(), n3 = new T.Matrix3(), v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler();
  for (const [x, y, z, rx, ry, rz, color, tilt = 0] of list) {
    const g = new T.SphereGeometry(1, rx < .06 ? 6 : low ? 9 : 13, rx < .06 ? 5 : low ? 7 : 9), base = pos.length / 3, P = g.attributes.position, N = g.attributes.normal; c.set(color);
    m.compose(v.set(x, y, z), q.setFromEuler(e.set(0, 0, tilt)), new T.Vector3(rx, ry, rz)); n3.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(n3).normalize(); nor.push(v.x, v.y, v.z); const k = .86 + .14 * v.y; col.push(c.r * k, c.g * k, c.b * k); }
    for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); g.dispose();
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
export function createBear(scene, low, look) {
  const own = !look?.toon, mat = own ? new T.MeshLambertMaterial({ vertexColors: true }) : look.toon({ kind: 'plain', vertexColors: true }), geo = {}, root = new T.Group(), hull = new T.Group(); root.name = 'you-bear'; root.add(hull);
  for (const k in PARTS) geo[k] = shape(PARTS[k], low);
  const put = (k, x, y, z, to = hull) => { const m = new T.Mesh(geo[k], mat); m.position.set(x, y, z); m.castShadow = !low; to.add(m); return m; };
  const body = put('body', 0, 0, 0), head = put('head', 0, .2, .72), arms = [put('arm', -.27, -.1, .36), put('arm', .27, -.1, .36)], legs = [put('leg', -.25, -.14, -.52), put('leg', .25, -.14, -.52)];
  root.visible = false; root.userData.first = 2; scene.add(root);
  let walk = 0, last = null, up = 0, size = 0, side = 1, was = 0, t = 0;
  return {
    root, head,
    // p: where you stand. a: your action. on: 0..1 how much of a bear you are.
    pose(p, y, a, dt, on, roar) {
      size += (on - size) * (1 - exp(-dt * 14)); root.visible = size > .03; if (!root.visible) { last = null; return; } t += dt;
      const far = last ? min(.5, hypot(p.x - last.x, p.z - last.z)) : 0, speed = dt > 0 ? far / dt : 0; last = { x: p.x, z: p.z }; walk += far * 3.1; const go = clamp(speed / 3);
      const swing = a?.kind === 'swing' ? a : null, c = swing ? max(.05, swing.contact) : 1, k = swing ? swing.t / c : 0; if (swing && swing.combo !== was) { was = swing.combo; side = swing.combo % 2 ? 1 : -1; } if (!swing) was = 0;
      const wind = swing ? smooth(min(1, k)) : 0, hit = swing ? smooth((k - .8) / .45) : 0, back = swing ? 1 - smooth((swing.t - c - .08) / .22) : 0, both = swing?.combo === 3 || roar > 0;
      up += (max(roar, swing ? back : 0) - up) * (1 - exp(-dt * 18)); const bob = sin(walk * 2) * .035 * go, breath = sin(t * 2.6) * .012;
      root.position.set(p.x, y, p.z); root.rotation.y = p.yaw || 0; root.scale.setScalar(size * 1.12);
      hull.position.set(0, .74 + bob + breath + .2 * up, -.18 * up); hull.rotation.set(-.62 * up + .3 * hit * back, 0, sin(walk) * .05 * go);
      head.rotation.set(.12 + .5 * up - .25 * roar + sin(walk * 2 + 1) * .05 * go, side * .25 * wind * (1 - hit) * back, 0); head.position.y = .2 + breath;
      legs.forEach((l, i) => { l.rotation.x = sin(walk + i * PI) * .62 * go * (1 - up) + .58 * up; });
      arms.forEach((l, i) => { const mine = both || (i ? 1 : -1) === side, step = sin(walk + (1 - i) * PI) * .62 * go * (1 - up);
        l.rotation.set(step + up * (mine ? mix(-2.5 * wind, -.35, hit) : -.55), 0, up * (mine ? (i ? 1 : -1) * mix(.75, -.7, hit) : 0)); });
      body.scale.setScalar(1 + breath);
    },
    clear() { size = up = 0; last = null; root.visible = false; },
    dispose() { root.removeFromParent(); for (const g of Object.values(geo)) g.dispose(); if (own) mat.dispose(); },
  };
}
