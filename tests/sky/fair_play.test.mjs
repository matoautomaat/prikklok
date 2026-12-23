// WOLKENTUIN, the fair: a visitor without a screen. Walks up to every ride and stall, presses the button, rides, looks at himself, gets out at a moment;
// and the lens is measured picture by picture. What is drawn (fair_scene.js, fair_folk.js) is left out.
//   node tests/sky/fair_play.test.mjs --show
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

const SHOW = process.argv.includes('--show'), say = (...a) => SHOW && console.log(...a), EMPTY = {
  './fair_scene.js': 'export async function createScene(){const P=new Proxy({},{get:(o,k)=>o[k]||={set(i,m){this[i]=m.clone();}}});return{P,ready:Promise.resolve(),saddle:()=>0,boo:()=>null,update(){},draw(){},dispose(){},calm:null};}',
  './fair_folk.js': 'export function createFolks(){return{ready:Promise.resolve(),say(){},update(){},draw(){},dispose(){}};}' };
if (!registerHooks) test('this node is too old for the fair', { skip: true }, () => {});
else {
  registerHooks({ resolve: (s, c, next) => (EMPTY[s] ? { url: 'data:text/javascript,' + encodeURIComponent(EMPTY[s]), shortCircuit: true } : next(s, c)) });
  globalThis.addEventListener ||= () => {}; globalThis.removeEventListener ||= () => {};
  const T3 = await import('../../web/vendor/three-0.188.0/three-wok.min.js'), { createFair } = await import('../../web/sky/echo/fair.js'), { makeCourse, STALLS, TEXTS } = await import('../../web/sky/places/fair.js'), { POND } = await import('../../web/sky/places/fair_rides.js'), { createRace, newRunner, DT } = await import('../../web/sky/sim.js');
  const C = makeCourse({ level: 1 }), p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), camera = new T3.PerspectiveCamera(64, 390 / 844, 0.1, 500), root = new T3.Object3D(), frames = [], said = [], heard = [], hops = [], me = { x: 0, y: 0, z: 42, yaw: Math.PI }, cam = { yaw: 0, pitch: 0.25 }, hand = { x: 0, z: 0, jump: false }, bone = y => { const o = new T3.Object3D(); o.position.set(0, y, 0); root.add(o); return o; }, anim = {};
  const world = { scene: new T3.Scene(), camera, look: { U: { night: { value: 1 } } }, fx: { burst() {} } }, L = await createFair({ w: world, C, cam, me, p, W, X: anim, ui: { say: s => said.push(s), each: f => (frames.push(f), () => {}) }, you: { root, bones: { head: bone(1.3), hand_l: bone(0.8), hand_r: bone(0.8) }, vel: { x: 0, z: 0 } }, input: { tick() {} }, t: k => { assert.ok(TEXTS[k], 'no words for ' + k); return TEXTS[k][0]; }, sound: { play: n => heard.push(n), loop() {}, song() {} }, audio: { play() {} }, save: { told: () => false, tell() {} }, hop: o => { hops.push(o); Object.assign(p, { x: o.x, y: o.y, z: o.z }); } });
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
}
