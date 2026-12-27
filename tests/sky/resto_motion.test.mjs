import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { makeCourse } from '../../web/sky/places/isles.js';
import { createResto } from '../../web/sky/echo/resto.js';
import * as plan from '../../web/sky/places/resto_plan.js';
import * as yard from '../../web/sky/places/resto_yard.js';
import { createRestoPlay, MAT, newBounce, tapBounce, stepBounce, newSwing, stepSwing } from '../../web/sky/echo/resto_play.js';
import { createMatch } from '../../web/sky/echo/ball/pong.js';

test('a trampoline landing tap has the same timing and height on slow and fast screens', () => {
  for (const fps of [10, 15, 20, 30, 60, 120]) {
    const b = newBounce();
    let top = 0, jumps = 0, next = Math.sqrt(8 * b.h / MAT.G);
    for (let i = 0; i < 15 * fps; i++) {
      const event = stepBounce(b, 1 / fps);
      top = Math.max(top, b.y);
      if (event === 'land') {
        assert.ok(Math.abs(b.t - b.c - next) < 1e-8, 'landing time at ' + fps);
        tapBounce(b);
      } else if (event) {
        assert.equal(event, 'best', 'tap at ' + fps);
        next += MAT.touch + Math.sqrt(8 * b.h / MAT.G);
        jumps++;
      }
    }
    assert.equal(jumps, 10);
    assert.ok(top <= MAT.high + 1e-8 && top > MAT.high - 0.02);
  }
});

test('swing stays in phase across frame rates with the same held controls', () => {
  const run = fps => {
    const s = newSwing();
    for (let i = 0; i < 18 * fps; i++) stepSwing(s, 1 / fps, 1.72, i < fps * 5 ? 1 : 0);
    return s;
  };
  const expected = run(120);
  for (const fps of [10, 15, 20, 30, 60]) {
    const s = run(fps);
    assert.ok(Math.abs(s.a - expected.a) < 0.001 && Math.abs(s.w - expected.w) < 0.001);
  }
});

test('camp returns you to the Isles and the cloud offers a ride after a restaurant visit', async () => {
  const C = makeCourse({ level: 1 });
  const w = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), look: { U: { night: { value: 0 } }, toon: () => new THREE.MeshBasicMaterial() }, lampsOf() {}, nature: {} };
  const camp = { x: C.start.x + 6, y: C.start.y, z: C.start.z + 2 }, me = { ...camp }, save = { areas: [] }, cam = { indoors: 0 };
  let target;
  const R = createResto({ C, w, me, cam, save, hooks: { camp, go(q) { target = q; } }, t: k => k });
  try {
    assert.deepEqual(R.where('camp'), C.start);
    await R.first(C.start);
    R.update(0.35);
    assert.equal(R.near, null);
    save.areas.push('resto');
    R.update(0.35);
    assert.equal(R.near?.id, 'resto');
    R.near.use();
    const dock = plan.toWorld(6, 0, -19.4);
    assert.ok(Math.hypot(target.x - dock.x, target.z - dock.z) < 3);
  } finally { R.dispose(); }
});

test('both table tennis returns start where the bat met the ball', () => {
  const m = createMatch({ foe: 'easy', roll: () => 0.5, first: 0 }), B = { ...m.ball }; for (let i = 0; i < 300 && !(m.bar.on && m.ph > 0.4 && Math.abs(m.bar.p - 0.35) < 0.05); i++) m.step(1 / 60); m.swing({ dir: 0, power: 0.5, lift: 0 }); /* a plain serve: the marker stands in the yellow */ assert.equal(m.bar.grade, 'yellow'); let was = null, n = 0;
  for (let i = 0; i < 400 && n < 3; i++) { was = { ...m.ball }; if (m.to === 0 && m.phase === 'fly' && m.due < 0.02) m.swing({ dir: 0, power: 0.4, lift: 0 }); for (const e of m.step(1 / 60)) if (e.e === 'hit') { n++; assert.ok(Math.hypot(m.ball.x - was.x, m.ball.f - was.f, m.ball.h - was.h) < 0.35, 'no jump at the stroke'); } }
  assert.equal(n, 3); assert.ok(B.on);
});

test('each garden and restaurant activity can be used and left on a slow screen', () => {
  const w = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() };
  const p = { yaw: 0 }, me = {}, X = {}, cam = { yaw: -1.9, glide(seconds) { this.turn = seconds; } };
  const look = { toon: () => new THREE.MeshBasicMaterial() }, t = Object.assign(k => k, { of: words => words[0] });
  const you = { bones: { hand_r: new THREE.Group(), hand_l: new THREE.Group() } };
  const play = createRestoPlay({ w, cam, look, me, p, X, you, at: plan.AT, plan, yard, t, fx: {}, ui: { say() {} }, sound: { play() {} } });
  try {
    for (const kind of ['sit', 'tramp', 'swing', 'slide', 'pong', 'hoop', 'bell', 'box', 'eleph', 'koi']) {
      const s = play.spots.find(s => s.kind === kind);
      const start = s.pond ? plan.toWorld(s.pond[0] - 0.78, 0, s.pond[1] + 1) : plan.toWorld(s.sx, s.sy, s.sz);
      Object.assign(p, start, { ground: true, vx: 0, vz: 0 });
      Object.assign(me, p);
      cam.yaw = -1.9; cam.turn = 0;
      play.update(0.2);
      assert.equal(play.near?.kind, kind);
      play.use();
      assert.equal(play.busy, kind);
      if (kind === 'swing') assert.ok(cam.turn > 0.3);
      for (let i = 0; i < 80 && play.busy; i++) {
        if (i === 50) play.use();
        const jump = kind === 'tramp' ? !play.state.b.air : kind === 'hoop' ? i % 10 < 6 : i % 7 === 2;
        play.hands({ x: 0, z: 0, jump });
        if (kind === 'swing' && i === 50) {
          assert.equal(play.busy, '', 'release on the next physics step');
          assert.ok(p.vy > 0 && Math.hypot(p.vx, p.vz) > 0, 'carry the swing momentum');
        }
        Object.assign(me, p);
        play.update(0.1);
        play.pose(me, X);
        assert.ok([me.x, me.y, me.z, me.yaw].every(Number.isFinite), kind);
      }
      assert.equal(play.busy, '', kind + ' finished');
    }
  } finally { play.dispose(); }
});

test('a passing server cannot push you into the wall of the kitchen passage', async () => {
  const { C, R, walker, stop } = await import('./resto_ground.mjs');
  const [x0, z0] = plan.ROOMS.pass.box;
  const w = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), look: { U: { night: { value: 0 } }, toon: () => new THREE.MeshBasicMaterial() }, lampsOf() {}, nature: {} };
  for (const fps of [15, 30, 60]) {
    const walk = walker([x0 + 0.6, z0 + 0.55]), p = walk.p;
    walk.push(0, 0, 10);
    const me = { ...p }, server = { x: x0 + 1.15, y: plan.FLOOR, z: z0 + 1.01, walk: true };
    const restaurant = createResto({ C, w, me, p, cam: { indoors: 0 } });
    // The test course already has the real walls, tables and counters.
    Object.assign(restaurant.P, { house: {}, inn: {}, garden: {}, kitchen: {}, play: {}, crowd: { folk: () => [server] } });
    try {
      assert.ok(stop(walk.at.x, walk.at.z).d >= R);
      for (let frame = 0; frame < fps; frame++) {
        walk.push(0, 0, 60 / fps);
        Object.assign(me, p);
        server.x -= 1.1 / fps;
        restaurant.update(1 / fps);
        assert.ok(stop(walk.at.x, walk.at.z).d >= R - 1e-6, 'clear of the wall at ' + fps);
      }
      assert.ok(walk.to(x0 - 1.2, z0 + 0.86, 0.25, 2), 'walk through to the kitchen');
    } finally { restaurant.dispose(); }
  }
});
