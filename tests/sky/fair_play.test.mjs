// WOLKENTUIN, the fair: a visitor without a screen. Walks up to every ride and stall, presses the button, rides, looks at himself, gets out at a moment;
// and the lens is measured picture by picture. What is drawn (fair_scene.js, fair_folk.js) is left out.
//   node tests/sky/fair_play.test.mjs --show
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const SHOW = process.argv.includes('--show'), say = (...a) => SHOW && console.log(...a), EMPTY = {
  './fair_scene.js': 'export async function createScene(){const P=new Proxy({},{get:(o,k)=>o[k]||={set(i,m){this[i]=m.clone();}}});return{P,ready:Promise.resolve(),saddle:()=>0,boo:()=>null,update(){},draw(){},dispose(){},calm:null};}',
  './fair_folk.js': 'export function createFolks(){return{ready:Promise.resolve(),say(){},update(){},draw(){},dispose(){}};}' };
if (!registerHooks) test('this node is too old for the fair', { skip: true }, () => {});
else {
  registerHooks({ resolve: (s, c, next) => (EMPTY[s] ? { url: 'data:text/javascript,' + encodeURIComponent(EMPTY[s]), shortCircuit: true } : next(s, c)) });
  const pointers = new EventTarget();
  globalThis.addEventListener = pointers.addEventListener.bind(pointers);
  globalThis.removeEventListener = pointers.removeEventListener.bind(pointers);
  let surface = null;
  const T3 = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createFair } = await import('../../web/sky/echo/fair.js'), { makeCourse, STALLS, TEXTS } = await import('../../web/sky/places/fair.js'), { POND } = await import('../../web/sky/places/fair_rides.js'), { createRace, newRunner, DT } = await import('../../web/sky/sim.js');
  const C = makeCourse({ level: 1 }), p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), camera = new T3.PerspectiveCamera(64, 390 / 844, 0.1, 500), root = new T3.Object3D(), frames = [], said = [], heard = [], hops = [], me = { x: 0, y: 0, z: 42, yaw: Math.PI }, cam = { yaw: 0, pitch: 0.25 }, hand = { x: 0, z: 0, jump: false }, bone = y => { const o = new T3.Object3D(); o.position.set(0, y, 0); root.add(o); return o; }, anim = {};
  const world = { scene: new T3.Scene(), camera, look: { U: { night: { value: 1 } } }, fx: { burst() {} } }, L = await createFair({ w: world, C, cam, me, p, W, X: anim, ui: { say: s => said.push(s), each: f => (frames.push(f), () => {}) }, you: { root, bones: { head: bone(1.3), hand_l: bone(0.8), hand_r: bone(0.8) }, vel: { x: 0, z: 0 } }, input: { tick() {}, surface(v = null) { surface = v; } }, t: k => { assert.ok(TEXTS[k], 'no words for ' + k); return TEXTS[k][0]; }, sound: { play: n => heard.push(n), loop() {}, song() {} }, audio: { play() {} }, save: { told: () => false, tell() {} }, hop: o => { hops.push(o); Object.assign(p, { x: o.x, y: o.y, z: o.z }); } });
  const at = { ...me }, tick = (n = 1) => { for (let i = 0; i < n; i++) { if (L.busy) L.hands(hand); W.step({ me: L.busy ? { x: 0, z: 0 } : hand }); W.ev.length = 0; Object.assign(at, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: 0, vy: 0, vz: 0 }); L.update(DT, 0); root.visible = true; if (L.busy) L.pose(at, anim); Object.assign(me, { x: at.x, y: at.y, z: at.z, yaw: at.yaw }); root.position.set(me.x, me.y, me.z); if (!L.busy) { camera.position.set(me.x, me.y + 3, me.z + 7); camera.lookAt(me.x, me.y + 1, me.z); } for (const f of frames) f(DT); assert.ok(Number.isFinite(camera.position.x + camera.quaternion.w + camera.fov), 'the lens is lost'); } };
  const place = (x, y, z) => { Object.assign(p, newRunner('me')); Object.assign(p, { x, y: y + 0.1, z }); Object.assign(hand, { x: 0, z: 0, jump: false }); tick(40); };

  // the lens on the seat: at most metres a second, metres a second a second, degrees a picture, change of that from picture to picture, degrees of leaning
  for (const [k, sec, V, A, D, J, R] of [['wheel', 60, 1.5, 0.5, 0.1, 0.1, 2], ['carousel', 20, 2.5, 2, 0.6, 0.5, 2], ['swing', 36, 10, 12, 1.3, 1, 32], ['tower', 24, 17, 24, 0.1, 0.1, 1], ['calm', 56, 12, 10, 1.1, 0.1, 5], ['fast', 42, 24, 28, 1.8, 0.15, 36], ['ghost', 36, 3, 8, 2, 0.3, 1]])
    test(`the lens on ${k} is quiet`, () => { const o = L.probe(k, sec); say(k, JSON.stringify(o)); assert.ok(o.v < V && o.a < A && o.turn < D && o.jerk < J && o.roll < R, JSON.stringify(o)); });

  // the look from further off: it follows quietly, never in the ground, and you are always in the middle of the picture
  for (const [k, sec, V, A, D, J] of [['wheel', 60, 1.5, 0.5, 0.2, 0.1], ['carousel', 20, 5, 10, 0.8, 0.3], ['swing', 36, 16, 25, 1.3, 0.3], ['tower', 24, 17, 24, 0.2, 0.2], ['calm', 56, 16, 30, 1.6, 0.4], ['fast', 42, 30, 110, 3, 0.8], ['boats', 10, 1, 1, 0.5, 0.2]])
    test(`from further off on ${k}: quiet, and above the ground`, () => { const o = L.probe(k, sec, 1 / 60, 'wide'); say('wide', k, JSON.stringify(o)); assert.ok(Object.values(o).every(Number.isFinite), JSON.stringify(o)); assert.ok(o.v < V && o.a < A && o.turn < D && o.jerk < J && o.roll < 1 && o.low > (/calm|fast/.test(k) ? -1.5 : 0.3), JSON.stringify(o)); });

  test('the button goes from your eyes to further off to close by and back, you are there to see, and the next ride remembers it', () => {
    const go = k => { const r = L.rides[k]; place(r.at[0] + ({ carousel: 6, swing: 3.4, tower: -3 }[k] || 0), r.at[1], r.at[2]); L.near.use(); let t = 0; while (!L.ride.on && t < 9) { tick(); t += DT; } tick(120); }, press = () => { hand.jump = true; tick(4); hand.jump = false; tick(90); }, q = new T3.Vector3(), off = () => camera.position.distanceTo(root.position), seen = () => { q.copy(root.position); q.y += 0.6; camera.updateMatrixWorld(); q.project(camera); return Math.abs(q.x) < 0.35 && Math.abs(q.y) < 0.5 && q.z < 1; };
    go('wheel'); while (L.look !== 'eyes') press(); assert.equal(root.visible, false); press(); assert.equal(L.look, 'wide'); assert.ok(root.visible && off() > 6 && off() < 11 && seen(), `${off()}`); press(); assert.equal(L.look, 'near'); assert.ok(root.visible && off() < 6); press(); assert.equal(L.look, 'eyes'); assert.equal(root.visible, false); press(); L.near.use(); tick(90);
    for (const k of ['swing', 'calm', 'carousel', 'tower', 'fast', 'boats']) { go(k); assert.equal(L.look, 'wide', k); for (let i = 0; i < 8; i++) { tick(60); assert.ok(root.visible && seen(), `${k}: you are out of the picture`); } L.near.use(); tick(90); }
    go('ghost'); assert.equal(L.look, 'near', 'no room for further off in the ghost house'); press(); assert.equal(L.look, 'eyes'); press(); assert.equal(L.look, 'near'); while (L.look !== 'eyes') press(); L.near.use(); tick(90);
  });

  for (const k of Object.keys(L.rides)) test(`${k}: in within 5.5 seconds, and out whenever you like`, () => {
    for (const wait of [1.5, 9, 23]) {
      const r = L.rides[k]; place(r.at[0] + ({ carousel: 6, swing: 3.4, tower: -3 }[k] || 0), r.at[1], r.at[2]); assert.ok(L.near, 'no button'); L.near.use(); let t = 0; while (!L.ride.on && t < 9) { tick(); t += DT; } assert.ok(L.ride.on && t < 5.5, `in after ${t}`);
      for (let i = 0; i < wait / DT; i++) { hand.jump = i % 160 === 40; tick(); } hand.jump = false; L.near.use(); tick(90); say(k, 'waited', t.toFixed(1), 'out after', wait, 'at', p.x.toFixed(1), p.y.toFixed(1), p.z.toFixed(1), hops.length ? 'by cloud' : ''); hops.length = 0; assert.ok(!L.busy && p.ground && p.dead <= 0, 'not on the ground'); assert.ok(L.near?.id === r.id || Math.hypot(p.x - r.at[0], p.z - r.at[2]) < r.r + 3);
    } });

  test('the boat stays in the pond, however you steer', () => { const r = L.rides.boats; place(...r.at); L.near.use(); tick(80); let far = 0, v = 0; heard.length = 0; for (const [x, z, s] of [[0, -1, 4], [-1, -0.6, 3], [0, -1, 5], [0.8, -0.8, 4], [0, 1, 3], [1, 0, 3], [0, -1, 8]]) for (let i = 0; i < s / DT; i++) { hand.x = x; hand.z = z; tick(); far = Math.max(far, Math.hypot(L.boat.x - POND.x, L.boat.z - POND.z)); v = Math.max(v, Math.hypot(L.boat.vx, L.boat.vz)); } const n = heard.filter(q => q === 'bump').length; say('boat', far.toFixed(1), v.toFixed(1), n); assert.ok(far < POND.r - 1 && v > 3 && v < 5 && n > 1); L.stop(); tick(60); });

  for (const [k] of STALLS) test(`stall ${k}: ends well, also for who never taps, and lets you go`, () => { for (const how of ['taps', 'never', 'goes']) { const st = L.stalls.list.find(s => s.key === k); place(st.stand.x, 0, st.stand.z); assert.ok(L.near, 'no button'); said.length = 0; L.near.use(); let t = 0; while (L.busy && t < 50) { hand.jump = how === 'taps' && t % 0.9 < 0.1; tick(); t += DT; if (how === 'goes' && t > 3 || k === 'gifts' && t > 8) L.near.use(); } hand.jump = false; tick(60); say(k, how, t.toFixed(1), 's', said.at(-1), JSON.stringify(L.stalls.mine)); assert.ok(!L.busy && t < 45, `${how}: ${t}`); } });

  test('the mounts: you sit on their back, their feet stay above the deck, and the lens is above their head', () => { const o = L.R.place(); for (let i = 0; i < L.R.CAROUSEL.n; i++) { const k = L.R.saddle(i); assert.ok(k > 0 && k < 0.75, `${i}: ${k}`); } let low = 9; for (let t = 0; t < 20; t += 0.1) { L.R.mount(0, t, o); low = Math.min(low, o.y - L.R.TALL); } assert.ok(low > L.R.CAROUSEL.floor, `feet at ${low}`); });

  test('at a stall nothing round you goes thin, and afterwards it may again', () => { const st = L.stalls.list.find(s => s.key === 'buns'); place(st.stand.x, 0, st.stand.z); L.near.use(); tick(60); assert.equal(world.playing, false); L.near.use(); tick(60); assert.equal(world.playing, true); });

  test('on a phone, dragging while switching views cannot flip the lens or cross a mast', () => {
    for (const [k, r] of Object.entries(L.rides)) {
      const { x, y, z } = L.where(k);
      place(x, y, z);
      assert.equal(L.near?.id, r.id);
      L.enter(k);
      assert.equal(surface, k === 'boats' ? 'steer' : 'look');
      const prevQ = camera.quaternion.clone(), prevP = camera.position.clone();
      for (let i = -120; i < 420; i++) {
        if (i >= 0) {
          if (i % 52 === 0) L.turn();
          cam.yaw += Math.sin(i * 0.0123) * 0.035;
          cam.pitch += Math.sin(i * 0.0183) * 0.022;
        }
        tick();
        const q = camera.quaternion, pos = camera.position;
        assert.ok(prevQ.angleTo(q) < 0.1, k + ' spun in one frame');
        assert.ok(prevP.distanceTo(pos) < 0.9, k + ' jumped in one frame');
        const mast = { tower: 1.15, carousel: 1.35, swing: 1.05 }[k];
        if (i >= 0 && mast) assert.ok(Math.hypot(pos.x - r.at[0], pos.z - r.at[2]) > mast, k + ' inside the mast');
        prevP.copy(pos);
        prevQ.copy(q);
      }
      L.stop();
      assert.equal(surface, null);
      tick(90);
    }
  });

  // The collision map ends at the grass. The rendered shell extends beyond
  // it, so check the line of sight against the actual packed triangle mesh.
  function turtleShell() {
    const b = gunzipSync(readFileSync(new URL('../../web/sky/assets/shellnear.pack', import.meta.url)));
    const header = b.readUInt32LE(12), pack = JSON.parse(b.subarray(20, 20 + header));
    const [positions, , , , indices] = pack.bufferViews.map(q => b.subarray(28 + header + q.byteOffset));
    const pieces = pack.nodes[0].extras.pieces;
    assert.equal(Object.keys(pieces)[0], 'lt_shell');
    const [, n, m] = pieces.lt_shell[0], xyz = new Float32Array(n * 3), triangles = new Uint16Array(m);
    for (let c = 0; c < 3; c++) {
      let v = 0;
      for (let i = 0; i < n; i++) {
        const at = c * n * 2 + i, q = positions[at] | positions[at + n] << 8;
        v += (q >>> 1) ^ -(q & 1);
        xyz[3 * i + c] = v / 1024;
      }
    }
    let next = 0;
    for (let i = 0; i < m; i++) {
      const q = indices[i] | indices[i + m] << 8;
      triangles[i] = next - q;
      if (!q) next++;
    }
    const geometry = new T3.BufferGeometry();
    geometry.setAttribute('position', new T3.BufferAttribute(xyz, 3));
    geometry.setIndex(new T3.BufferAttribute(triangles, 1));
    const turtle = new T3.Group(), shell = new T3.Group();
    turtle.name = 'turtle';
    turtle.rotation.y = C.turtle.yaw;
    shell.name = 'lt_shell';
    shell.scale.setScalar(8);
    shell.add(new T3.Mesh(geometry, new T3.MeshBasicMaterial({ side: T3.DoubleSide })));
    turtle.add(shell);
    turtle.updateMatrixWorld(true);
    world.scene.add(turtle);
    return turtle;
  }

  const turtle = turtleShell();
  for (const k of ['calm', 'fast']) test(k + ': wide view fits between the cliff and the waterfall', () => {
    place(...L.rides[k].at);
    L.enter(k);
    if (L.look !== 'wide') L.turn();
    if (L.look !== 'wide') L.turn();
    assert.equal(L.look, 'wide');
    const ray = new T3.Raycaster(), dir = new T3.Vector3();
    let frames = 0;
    for (let i = 0; i < 60 / DT; i++) {
      tick();
      if (me.z > -60 || me.y > -2.5) continue;
      dir.set(me.x, me.y + 0.6, me.z).sub(camera.position);
      ray.far = dir.length();
      ray.set(camera.position, dir.normalize());
      assert.equal(ray.intersectObject(turtle).length, 0, 'shell blocks the train');
      const z = camera.position.z;
      assert.ok(z < -63.5 && z > -68, 'camera z = ' + z);
      frames++;
    }
    assert.ok(frames >= 60);
    L.stop();
    tick(90);
  });

  test('the bow lamp stays below the first person view', () => {
    place(...L.rides.boats.at);
    L.enter('boats');
    for (let i = 0; i < 3 && L.look !== 'eyes'; i++) L.turn();
    tick(120);
    const b = L.boat;
    const lamp = new T3.Vector3(b.x + 0.8 * Math.sin(b.yaw), me.y + 1.04, b.z + 0.8 * Math.cos(b.yaw));
    assert.ok(lamp.project(camera).y < -1);
    L.stop();
    tick(90);
  });

  test('the ride clock follows interpolated render times even between physics steps', () => {
    const start = W.t;
    for (const fraction of [0.25, 0.5, 0.75, 1]) {
      const now = start + fraction * DT;
      L.update(DT / 4, 0, now);
      assert.equal(L.T, now);
    }
  });

  test('stall taps belong to one pointer and the jump button is counted only by hands', () => {
    const { x, y, z } = L.where('gifts');
    place(x, y, z);
    L.near.use();
    tick(60);
    assert.equal(surface, 'buttons');
    const g = L.stalls.on, first = g.i;
    const touch = (type, id, jump = false) => {
      const event = Object.assign(new Event(type), { pointerId: id, clientX: 44, clientY: 72 });
      pointers.closest = s => jump && s.includes('[data-b]');
      pointers.dispatchEvent(event);
    };
    touch('pointerdown', 1, true);
    touch('pointerup', 1, true);
    touch('pointerdown', 2);
    touch('pointerup', 3);
    touch('pointercancel', 2);
    touch('pointerup', 2);
    assert.equal(g.i, first);
    touch('pointerdown', 4);
    touch('pointerup', 4);
    assert.notEqual(g.i, first);
    L.stop();
    assert.equal(surface, null);
    tick(90);
  });

  test('the tower can be boarded across the full width of its final approach', () => {
    const path = C.paths.find(r => r.pts.at(-1)[0] === 38 && r.pts.at(-1)[1] === 16.4);
    const [a, b] = path.pts.slice(-2), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
    for (const side of [-1, 0, 1]) {
      const offset = side * (path.w / 2 - 0.35);
      place(a[0] - offset * dz, 0, a[1] + offset * dx);
      hand.x = dx;
      hand.z = dz;
      for (let i = 0; i < 180 && Math.hypot(p.x - a[0], p.z - a[1]) < len - 0.55; i++) tick();
      hand.x = hand.z = 0;
      tick(35);
      assert.equal(L.near?.id, 'ride.tower');
      L.near.use();
      for (let i = 0; i < 330 && !L.busy; i++) tick();
      assert.equal(L.busy, 'tower');
      L.stop();
      tick(90);
      assert.ok(p.ground && !p.dead);
    }
  });
}
