// Both live controllers with the simulation and camera. Keep the optional
// character and scenery packs pending so these checks don't require WebGL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from '../../web/vendor/three-0.188.0/three-wok.min.js';
import { createRace, DT, newRunner, floorAt } from '../../web/sky/sim.js';
import { createCamera, turn } from '../../web/sky/camera.js';
import { makeCourse as castle, F0, DZ } from '../../web/sky/places/castle.js';
import { makeCourse as peak } from '../../web/sky/places/peak.js';

const hooks = registerHooks({
  load(url, context, next) {
    if (url.endsWith('/echo/folk.js') || url.endsWith('/echo/peak_rock.js')) {
      const name = url.endsWith('/folk.js') ? 'createFolk' : 'createRock';
      return { shortCircuit: true, format: 'module', source: 'export const ' + name + ' = () => new Promise(() => {});' };
    }
    return next(url, context);
  },
});
const { createCastle } = await import('../../web/sky/echo/castle.js');
const { createPeak } = await import('../../web/sky/echo/peak.js');
hooks.deregister();
const el = () => ({ style: {}, classList: { toggle() {}, add() {}, remove() {} }, append() {}, remove() {}, addEventListener() {} });
Object.assign(globalThis, { document: { createElement: el, head: el(), body: el() }, innerWidth: 390, innerHeight: 844 });

function rig(place, live) {
  const C = place({ level: 1 }), p = newRunner('me'), W = createRace({ course: C, runners: [p], countdown: 0 });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(54, 390 / 844, .1, 500);
  const cam = createCamera(camera), frames = [];
  const L = live({
    C, W, me: p, p, cam, save: { told: () => false, tell() {} },
    t: Object.assign(k => k, { of: k => k[0] }), ui: { layer: el, say() {}, each(f) { frames.push(f); return () => {}; } },
    w: { camera, scene, fx: {}, lampsOf() {}, look: { toon: () => new THREE.MeshBasicMaterial() } },
    show: async f => f(), pieces: { has: () => false }, input: {},
  });
  const placeAt = ({ x, y, z, yaw }) => {
    Object.assign(p, newRunner('me'), { x, y: floorAt(C, x, z, y + 1), z, yaw });
    cam.yaw = yaw;
    assert(Number.isFinite(p.y));
  };
  const tick = (x = 0, z = 0, jump = false) => {
    W.step({ me: { x, z, jump } }); W.ev.length = 0;
    L.update(DT, W.t);
  };
  return { C, W, L, p, camera, cam, placeAt, tick, render: () => frames.forEach(f => f(DT)) };
}

test('peak bridge and maze entries stay on their intended floors and switch walls on arrival', () => {
  const { C, L, p, cam, placeAt, tick } = rig(peak, createPeak);
  try {
    const bridge = L.where('bridge');
    assert(Math.abs(bridge.z - C.plan.bridges[0].z0) < .1);
    placeAt(bridge); tick();
    assert(p.ground && p.y > 14);
    const maze = L.where('maze');
    placeAt(maze); tick();
    assert.equal(L.room, 'maze');
    assert(cam.walls.includes(C.walls.B));
    assert(cam.walls.some(s => C.walls.maze.includes(s)));
    assert(Math.hypot(p.x - maze.x, p.z - maze.z) < .05);
    for (let i = 0; i < 53; i++) tick(-1);
    assert(p.ground && p.x < maze.x - 5);
    placeAt(L.where('door')); tick();
    assert(cam.walls.includes(C.walls.door));
  } finally { L.dispose(); }
});

test('the castle keeps its rooms visible across thresholds and holds the jump heading', () => {
  const { C, L, cam, p, placeAt, tick } = rig(castle, createCastle);
  try {
    placeAt({ x: 0, y: F0, z: DZ - 26, yaw: Math.PI }); tick();
    assert(p.ground && L.room);
    for (let i = 0; i < 30; i++) tick(0, -1);
    assert.equal(L.room, 'hall');
    placeAt(L.where('r1'));
    for (let i = 0; i < 20; i++) tick();
    const yaw = cam.yaw;
    for (let i = 0; i < 12; i++) tick(0, 0, true);
    assert(!p.ground);
    assert(Math.abs(turn(cam.yaw - yaw)) < .001);
    assert(C.way.length > 10);
  } finally { L.dispose(); }
});

test('peak door reveal starts at the player camera and obeys the shake setting', async () => {
  const { L, camera, cam, tick, placeAt, render } = rig(peak, createPeak);
  try {
    placeAt(L.where('door')); tick();
    camera.position.set(0, -10, -38); cam.shake = false;
    const start = camera.position.clone(), q = camera.quaternion.clone();
    const done = L.opening(); render();
    assert(camera.position.distanceTo(start) < .1);
    assert(camera.quaternion.angleTo(q) < .02);
    for (let i = 0; i < 105; i++) { tick(); render(); await Promise.resolve(); }
    assert(L.shake > 0);
    // Let the view come to rest without advancing the simulation clock.
    for (let i = 0; i < 110; i++) render();
    const eye = camera.position.clone();
    tick(); render();
    assert(eye.distanceTo(camera.position) < 1e-6);
    for (let i = 0; i < 420; i++) { tick(); render(); await Promise.resolve(); }
    await done;
  } finally { L.dispose(); }
});

test('peak lift releases focus and the outside click handler on escape, interruption and exit', () => {
  const { L } = rig(peak, createPeak), listeners = new Set(), create = document.createElement;
  let dialog, focus;
  const buttons = [0, 1].map(index => ({ focus() { focus = index; } }));
  document.createElement = () => {
    dialog = new EventTarget();
    return Object.assign(dialog, { remove() {}, setAttribute() {}, querySelectorAll: () => buttons });
  };
  globalThis.addEventListener = (_, fn) => listeners.add(fn);
  globalThis.removeEventListener = (_, fn) => listeners.delete(fn);
  try {
    L.choose('nian'); assert(L.menuOpen && L.busy); assert.equal(focus, 0);
    dialog.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
    assert(!L.menuOpen && !L.busy); assert.equal(listeners.size, 0);
    L.choose('nian'); L.stop(); assert.equal(listeners.size, 0);
    L.choose('nian'); assert.equal(listeners.size, 1);
  } finally {
    L.dispose(); document.createElement = create;
    delete globalThis.addEventListener; delete globalThis.removeEventListener;
  }
  assert.equal(listeners.size, 0);
});

test('the idle castle guide follows a swaying target and yields immediately to manual look', () => {
  const { C, L, p, cam, tick, placeAt } = rig(castle, createCastle);
  try {
    const i = C.way.findIndex(q => q.s?.x === 18 && q.s?.look === 'sk_rock');
    const start = C.way[i].s, target = C.way[i+1].s;
    const bearing = (x, z) => Math.atan2(x - start.x, z - start.z);
    const middle = bearing(target.x, target.z);
    placeAt({ ...start, yaw: middle });
    let best = 0;
    for (let frame = 0; frame < 180; frame++) {
      tick(); assert.equal(p.ground, start);
      const actual = bearing(target.cx, target.cz);
      best = Math.max(best, Math.abs(turn(actual - middle)) - Math.abs(turn(actual - cam.yaw)));
    }
    assert(best > .08);
    cam.hands = 1; cam.yaw = .7;
    for (let frame = 0; frame < 15; frame++) tick();
    assert.equal(cam.yaw, .7);
  } finally { L.dispose(); }
});
