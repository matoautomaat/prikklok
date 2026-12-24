// The card castle's stage without a browser: everybody stands in the part of the picture the cards leave free, on every screen, and
// leaving gives everything back, also in the middle of a blow and ten times in a row. Stand-ins for figures, paint and light.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
const FOLK = `export async function createFolk(){ const mk=(kind,o={})=>{ const h={armour:1.95,knight:1.8,lantern:1.0,imp:1.05,butler:1.9,dragon:3.4}[kind]*(o.size||1); const P={height:h,x:0,y:0,z:0,set(x,y,z){Object.assign(P,{x,y,z});return P;},at:()=>({x:P.x,y:P.y+h,z:P.z})}; for(const k of ['play','look','fade','glow','mood','talk','show','remove'])P[k]=()=>P; return P;}; return { group:{traverse(){},updateMatrixWorld(){}}, make:mk, update(){}, dispose(){} }; }`;
const PAINT = `const f=()=>{}; export const paintOf=()=>({dots:{},strokes:{},dot:f,spray:f,stroke:f,update:f,clear:f,dispose:f,group:[]});`;
registerHooks({ resolve(s, c, n) { return /\/folk\.js$/.test(s) ? { url: 'x:folk', shortCircuit: true } : /\/paint\.js$/.test(s) ? { url: 'x:paint', shortCircuit: true } : n(s, c); }, load(u, c, n) { return u === 'x:folk' ? { format: 'module', source: FOLK, shortCircuit: true } : u === 'x:paint' ? { format: 'module', source: PAINT, shortCircuit: true } : n(u, c); } });
const g2 = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : /Gradient/.test(k) ? () => ({ addColorStop() {} }) : () => {}), set: () => true }), el = () => ({ style: {}, getContext: () => g2, remove() {}, append() {}, getBoundingClientRect: () => ({}) });
let W = 844, H = 390; Object.assign(globalThis, { document: { createElement: el }, innerWidth: W, innerHeight: H });
const A = new URL('../../web/sky/', import.meta.url).href, THREE = await import(A + '../vendor/three-0.188.0/three-wok.min.js'), { createStage } = await import(A + 'echo/cards/stage.js');
const u = v => ({ value: v }), C3 = () => u(new THREE.Color()), V = () => u(new THREE.Vector3()), look = { toon: () => new THREE.MeshBasicMaterial(), sun: new THREE.DirectionalLight(), hemi: new THREE.HemisphereLight(), U: { shade: C3(), up: C3(), down: C3(), rim: C3(), fogCol: C3(), glow: C3(), sunCol: C3(), sunDir: V(), me: V(), fogN: u(new THREE.Vector4()), dark: u(0), eve: u(0), lamps: u([0, 1, 2].map(() => new THREE.Vector4())) } };
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 500), dom = { get clientWidth() { return W; }, get clientHeight() { return H; } }; let ticks = []; let mb = null;
const beasts = { load: async () => {}, make: () => ({ h: globalThis.BH || 1.0, r: 0.5, root: new THREE.Group(), scale() {}, place() {}, lookAt() {}, do() {}, stop() {}, mood() {} }), free() {} };
const X = { w: { scene, look, camera, renderer: { domElement: dom, toneMappingExposure: 1 }, people: { make: () => { const root = new THREE.Group(); root.add(new THREE.Object3D()); return { root, model: root }; }, pose() {}, play() {}, remove() {} } }, ui: { layer: el, each: f => { ticks.push(f); return () => { ticks = []; }; } }, pieces: { has: () => false }, crowd: () => beasts, faces: { pump() {} } };
const go = async n => { for (let i = 0; i < n; i++) { for (const f of ticks) f(1 / 30); for (let k = 0; k < 4; k++) await null; } }, nap = ms => new Promise(r => setTimeout(r, ms)), inside = async () => { const S = createStage(X); await S.enter(); S.friend({ species: 'a', stage: 0, hue: 'plain' }); await nap(2); return S; };

test('everybody stands in the free part of the picture, on every screen', async () => {
  const S = await inside(), D = ['armour', 'banner', 'shade', 'sprite', 'drake', 'cook'], jobs = [...D.map(d => ['battle', [d]]), ['battle', ['sprite', 'sprite']], ['battle', ['shade', 'banner']], ['elite', ['squire']], ['boss', ['commander']]];
  for (const [w, h, top, bottom] of [[844, 390, 78, 112], [667, 375, 78, 112], [390, 844, 118, 236], [375, 667, 118, 236], [1920, 1080, 118, 230], [1024, 768, 118, 230]]) for (const [k, l] of jobs) {
    W = w; H = h; camera.aspect = w / h; S.room(k); S.foes(l.map(id => ({ id }))); S.free({ top, bottom }); await go(20);
    for (const a of [S.actors.me, S.actors.pal, ...S.actors.foes]) for (const part of ['foot', 'head']) { const q = S.at(a.who, part); assert.ok(q.on && q.x > 0 && q.x < w && q.y > top - 2 && q.y < h - bottom + 5, `${w}x${h} ${k} ${l} ${a.who} ${part}: ${q.x | 0},${q.y | 0}`); }
    l.forEach((_, i) => { const q = S.at(i, 'mid'); assert.equal(S.pick(q.x, q.y), i); }); // a finger on somebody finds that one
  } S.leave();
});
test('what happens is shown and ends by itself; a tap makes it faster', async () => {
  const S = await inside(); S.room('battle'); S.foes([{ id: 'armour' }, { id: 'banner' }]); await go(20); let last = 0;
  const time = async ev => { let end = false, n = 0; S.show(ev).then(() => { end = true; }); while (!end && n < 200) { await go(1); n++; } assert.ok(end, ev.k); return n / 30; };
  for (const ev of [{ k: 'hit', by: 'me', to: 0, n: 6, look: 'slash' }, { k: 'hit', by: 'me', to: 1, n: 6, look: 'fire', big: true }, { k: 'hit', by: 'friend', to: 0, n: 3 }, { k: 'hit', by: 0, to: 'me', n: 5, blocked: 2 }, { k: 'block', who: 'me', n: 5 }, { k: 'heal', who: 'me', n: 5 }, { k: 'burn', who: 1, n: 2 }, { k: 'power', who: 'friend' }, { k: 'mirror', who: 'me' }, { k: 'echo', on: true }, { k: 'echo', on: false }, { k: 'out', who: 0 }, { k: 'win' }]) assert.ok((last = await time(ev)) < 1.3, `${ev.k} takes ${last}`);
  const slow = await time({ k: 'hit', by: 'me', to: 1, n: 6, look: 'slash' }); S.fast(true); await go(30); assert.ok(await time({ k: 'hit', by: 'me', to: 1, n: 6, look: 'slash' }) < slow * 0.7); assert.equal(S.at(9).on, false); await S.show({ k: 'nothing we know' }); S.leave();
});
test('leaving gives everything back, ten times, also in the middle of a blow', async () => {
  const now = () => JSON.stringify([camera.position.toArray(), camera.quaternion.toArray(), camera.fov, camera.near, camera.layers.mask, look.sun.layers.mask, look.hemi.layers.mask, scene.children.filter(o => o.name).length, ticks.length, X.w.renderer.toneMappingExposure, look.U.shade.value.getHex(), look.U.sunCol.value.toArray()]);
  camera.position.set(3, 80, -60); camera.lookAt(0, 79, -70); camera.fov = 46; const a = now(), b = scene.onBeforeRender, c = scene.onAfterRender, pump = X.faces.pump;
  for (let i = 0; i < 10; i++) {
    const S = await inside(); S.room(i % 2 ? 'boss' : 'battle'); S.foes([{ id: 'commander' }]); await go(12); let end = false; S.show({ k: 'hit', by: 'me', to: 0, n: 5 }).then(() => { end = true; }); await go(3); assert.ok(!end); assert.notEqual(X.faces.pump, pump);
    if (i % 3 === 0) scene.onBeforeRender(X.w.renderer, scene, camera, null); // even in the middle of a picture
    S.leave(); S.leave(); await nap(1); assert.ok(end, 'nobody waits for a blow that never lands'); assert.equal(now(), a); assert.equal(scene.onBeforeRender, b); assert.equal(scene.onAfterRender, c); assert.equal(X.faces.pump, pump);
  }
  const S = createStage(X), p = S.enter(); S.leave(); await p; assert.equal(now(), a); // turned round before you were in
});
test('the button at the door: there from three metres, and for the door again right after you come out', async () => {
  const { createDoor } = await import(A + 'echo/cards/door.js'), p = { x: 0, y: 78, z: 0, ground: {}, yaw: 0 }, Q = { w: { look, scene }, t: k => k, p, me: p, C: { solids: [{ top: () => 0 }] }, show: async f => { await f(); } };
  const n0 = scene.children.length, D = createDoor(Q, { F0: 78, DZ: -42 }), a = D.AT[0]; p.x = a.x + 6; p.z = a.z + 0.8; D.update(0.1, 0); assert.equal(D.near, null); p.x = a.x; p.z = a.z + 3; D.update(0.1, 0); const d = D.near.d; assert.ok(d >= 0); p.x = a.x + 2.1; p.z = a.z - 1.1; D.update(0.1, 0); assert.equal(D.near, null, 'behind the wall, in the great hall, the button is for the guard'); p.x = a.x; p.z = a.z + 3; D.update(0.1, 0);
  const run = D.go(); await null; assert.ok(D.busy); D.leave(); await run; assert.ok(!D.busy); D.update(0.1, 0); assert.ok(D.near.d < -2, 'a creature that comes to look does not take the button'); D.update(40, 0); assert.equal(D.near.d, d); D.dispose(); assert.equal(scene.children.length, n0);
});
