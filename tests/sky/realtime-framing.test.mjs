import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createHerds } from '../../web/sky/herd.js';
import { combatFraming, threat, steer, room } from '../../web/sky/combat/framing.js';
import { createCamera } from '../../web/sky/camera.js';

test('a foreground pillar can hide just the enemy, moving hazards stay solid and leaving combat closes the opening', () => {
  const H = createHerds(new T.Group(), { dress: m => m, holed: m => m.clone() });
  const mat = new T.MeshBasicMaterial(), parts = [{ material: mat, geometry: new T.BoxGeometry(.8, 8, .8) }];
  const P = H.add(parts, 1), danger = H.add(parts, 1, { solid: true });
  const place = new T.Matrix4().makeTranslation(3, 3, 4);
  P.set(0, place); danger.set(0, place); H.finish();
  const o = { e: { x: 0, y: 5, z: 10 }, me: { x: 0, y: 0, z: 0 }, open: true,
    T: { tiny: 0, far: 0, near: 0, sees: 100 }, seen: () => true };
  const b = H.flock.get(mat);
  H.cull(o); assert.equal(b.veil.lit.n, 0);
  o.other = { x: 5, y: 0, z: 0 };
  H.cull(o); assert.equal(b.veil.lit.n, 1); assert.equal(b.near.lit.n, 1);
  o.other = null; H.cull(o); assert.equal(b.veil.lit.n, 0);
  H.dispose(); parts[0].geometry.dispose();
});

test('the first combat picture clears both weapon reach and a close boss across portrait, landscape and high DPI', () => {
  for (const [width, height] of [[844,390],[390,844],[1688,780]]) {
    const size = new T.Vector2(width, height), camera = new T.PerspectiveCamera(width > height ? 50 : 64, width / height, .2, 300);
    camera.position.set(0, 7, 11); camera.lookAt(0, .9, 0); camera.updateMatrixWorld();
    const before = camera.matrixWorld.clone(), view = combatFraming(), at = new T.Vector3(0, .9, 0);
    const depth = camera.position.distanceTo(at), px = height * camera.projectionMatrix.elements[5] / (2 * depth);
    const hole = new T.Vector4(width / 2, height / 2, .01, depth - .7);
    view.focus = new T.Vector3(2, 0, -1.5); view.boss = true;
    const target = view.clearance(camera, hole, size);
    assert.deepEqual(target, view.focus);
    for (const v of [at, at.clone().setX(-1.85), target.clone().setY(2.4), target.clone().setX(3.2)]) {
      v.project(camera);
      assert.ok(Math.hypot((v.x+1)*width/2-hole.x, ((v.y+1)*height/2-hole.y)*.8) < .84 * hole.z);
    }
    assert.ok(hole.z <= 4.01 * px && hole.w <= depth + 2.6);
    assert.ok(camera.matrixWorld.equals(before));
    view.focus.set(0, 0, 40);
    assert.equal(view.clearance(camera, hole, size), null);
  }
});

// ------------------------------------------------------------ the lens in a fight: thin first, then aside, then closer
const DT = 1 / 60, wall = (hx, z = 4) => ({ ...rock(hx, z), wall: true }), rock = (hx, z = 4) => ({ kind: 'box', cx: 0, cz: z, hx, hz: .5, cy: 9, h: 12 }); // between you (at 0) and the lens (behind you, towards +z)
function lens(solids, calm = true) {
  const camera = new T.PerspectiveCamera(50, 844 / 390, .2, 300), cam = createCamera(camera), C = { open: true, near: () => C.solids, solids, zones: [] };
  const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: { }, }, view = combatFraming(); view.dist = 8; view.calm = calm;
  C.solids = []; cam.view = view; cam.yaw = Math.PI; cam.follow(me, DT, { C, still: true, snap: true }); cam.pitch = .65; for (let i = 0; i < 240; i++) cam.follow(me, DT, { C, still: true });
  C.solids = solids;
  const go = (s, o = {}) => { for (let i = 0; i < Math.round(s / DT); i++) cam.follow(me, DT, { C, still: true, ...o }); return { side: Math.abs(camera.position.x), dist: Math.hypot(camera.position.x, camera.position.y - 1.35, camera.position.z) }; };
  return { cam, C, go };
}

test('something between you and the lens: it only goes thin for .15 s, then the lens steps aside at most 1.15 m, and only behind a wide wall it comes closer', () => {
  const a = lens([wall(1.35)]), far = a.go(0).dist;
  const soon = a.go(.13); assert.ok(soon.side < .01 && Math.abs(soon.dist - far) < .01, JSON.stringify(soon));
  const b = lens([wall(1.35)]); b.C.solids = [{ kind: 'box', cx: 1.6, cz: 4, hx: 1.4, hz: .5, cy: 9, h: 12 }];
  const side = b.go(.8); assert.ok(side.side > .7 && side.side < 1.16, 'aside ' + side.side); assert.ok(side.dist > far - .15, 'not closer ' + side.dist);
  const c = lens([wall(6)]), near = c.go(1); assert.ok(near.dist < far - 2, 'closer ' + near.dist); assert.ok(near.side < .2);
  const r = lens([rock(6)]).go(1); assert.ok(r.dist > far - .15, 'a rock goes thin and does not pull the lens to your neck ' + r.dist);
  const k = lens([rock(6, 6.4)]).go(1); assert.ok(k.dist < far - .3 && k.dist > 4, 'never with the lens in it ' + k.dist);
});

test('free for less than .25 s is not free: the lens does not go to and fro, and then it comes back slowly', () => {
  const s = lens([wall(6)]), far = lens([]).go(0).dist; const near = s.go(1).dist, hold = s.C.solids;
  s.C.solids = []; assert.ok(s.go(.2).dist < near + .05);
  s.C.solids = hold; assert.ok(s.go(.1).dist < near + .05); s.C.solids = [];
  let last = s.go(.3).dist; for (let i = 0; i < 90; i++) { const d = s.go(DT).dist; assert.ok(d - last < .12, 'step ' + (d - last)); last = d; }
  assert.ok(s.go(2).dist > far - .05);
});

test('a lens that would stand inside a rock does not wait', () => {
  const s = lens([wall(6, 6.4)]), far = s.go(0).dist; assert.ok(s.go(.13).dist < far - .1);
});

test('the picture turns for whoever strikes, just far enough to see it, on a phone on its side and upright', () => {
  const cue = (t, duration) => ({ t, duration }), F = { player: { x: 0, z: 0 }, enemies: [{ x: 1, z: 2, hp: 5 }, { x: 3, z: 0, hp: 5, cue: cue(.5, 1) }, { x: -3, z: 0, hp: 5, cue: cue(.2, .5) }, { x: 30, z: 0, hp: 5, cue: cue(.9, 1) }, { x: 1, z: 1, hp: 0, cue: cue(.9, 1) }] };
  assert.equal(threat(F), F.enemies[2]); F.enemies[2].cue.t = .5; assert.equal(threat(F), F.enemies[1]);
  const me = { x: 0, z: 0 }, at = (o, d) => ({ x: Math.sin(o) * d, z: Math.cos(o) * d });
  for (const [fov, aspect] of [[50, 844 / 390], [64, 390 / 844]]) {
    const c = new T.PerspectiveCamera(fov, aspect, .2, 300), now = { dist: 8, pitch: .65 }, e = at(0, 2.5), go = (danger, tight) => steer({ e, danger, me, yaw: 0, now, fov, aspect, tight });
    assert.equal(go(null), 0); assert.equal(go(at(.1, 3)), 0, 'in the picture: it stays as it is');
    for (const o of [1.6, -1.6, 2.4]) { // after the turn it stands inside the picture, and not further than needed
      const q = at(o, 6), yaw = go(q); assert.equal(Math.sign(yaw), Math.sign(o)); assert.ok(Math.abs(yaw) < Math.abs(o) - .1, 'not all the way');
      c.position.set(-Math.sin(yaw) * 8 * Math.cos(.65), 1.35 + 8 * Math.sin(.65), -Math.cos(yaw) * 8 * Math.cos(.65)); c.lookAt(Math.sin(yaw) * 3, 1.3, Math.cos(yaw) * 3); c.updateMatrixWorld(true); c.updateProjectionMatrix();
      const v = new T.Vector3(q.x, .8, q.z).project(c); assert.ok(Math.abs(v.x) < 1, aspect + ' ' + o + ' ' + v.x);
    }
    assert.ok(Math.abs(go(null, true)) < 1e-9);
  }
  assert.equal(room(1, 6, .5), Math.PI); assert.ok(room(8, 6, .3) < room(5, 6, .3));
});

test('the opening slides from one animal to the other in about .12 s', () => {
  const v = combatFraming(), a = new T.Vector3(0, 0, 0), b = new T.Vector3(3, 0, 0); v.watch(a, 0, 0, false, DT); assert.equal(v.focus.x, 0);
  v.watch(b, 0, 0, false, DT); assert.ok(v.focus.x > 0 && v.focus.x < 1); for (let i = 0; i < 9; i++) v.watch(b, 0, 0, false, DT); assert.ok(v.focus.x > 2.6); v.watch(null, 0, 0, false, DT); assert.equal(v.focus, null);
});
