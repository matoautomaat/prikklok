// The living stage without a screen: a world that only counts. For stage.test.mjs and skills.test.mjs.
import * as T from '../../web/vendor/three-0.188.0/three-wok.min.js';
const soft = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'width' ? 40 : soft(), apply: () => soft(), set: () => true });
globalThis.Path2D ||= class {};
globalThis.document ||= { createElement: () => ({ getContext: () => soft(), style: {}, width: 1, height: 1 }), addEventListener() {}, removeEventListener() {}, body: {} };
export function world() {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, .1, 900), sky = new T.Group(), sun = new T.DirectionalLight(), hemi = new T.HemisphereLight(); scene.add(sky, sun, sun.target, hemi);
  const land = new T.Group(), hill = new T.Group(); hill.visible = false; land.name = 'land'; scene.add(land, hill); const log = { renders: 0, clock: 0 };
  const w = { scene, camera, renderer: { domElement: { clientWidth: 844, clientHeight: 390 }, info: { memory: {}, render: {} }, capabilities: { getMaxAnisotropy: () => 1 } }, log, land, hill,
    look: { sky, sun, hemi, tier: 'low', T: { name: 'low' }, toon: o => new T.MeshBasicMaterial({ color: typeof o?.color === 'string' || typeof o?.color === 'number' ? o.color : 0xffffff }), outline() {}, follow() {}, time() {}, tint() {}, render() { log.renders++; }, isWaiting: () => false, compile() {} },
    people: { pose() {} } };
  const you = { root: new T.Group(), tilt: new T.Group(), bones: {}, h: 1.62, me: true, look: { who: 'lan' } }; you.root.add(you.tilt); scene.add(you.root); let up = you.tilt;
  for (const b of ['hips', 'spine', 'chest', 'neck', 'head']) { const o = new T.Bone(); o.name = b; o.position.y = .3; up.add(o); up = you.bones[b] = o; }
  for (const s of ['l', 'r']) for (const b of ['shoulder', 'upperarm', 'forearm', 'hand', 'fingers', 'thumb', 'thigh', 'shin', 'foot', 'toe']) { const o = new T.Bone(); o.name = b + '_' + s; o.position.y = -.1; (/thigh|shin|foot|toe/.test(b) ? you.bones.hips : you.bones.chest).add(o); you.bones[b + '_' + s] = o; }
  const body = () => { const root = new T.Group(); return new Proxy({ root, h: 1.2, tall: 1.2, size: 1, r: .5, flash: 0, place(x, y, z, a) { root.position.set(x, y, z); root.rotation.y = a; }, fade() {}, lookAt() {}, do() {}, walk() {} }, { get: (o, k) => k in o ? o[k] : typeof k === 'string' && /^[a-z]+$/.test(k) && !["body", "skin",'parts','mesh','off','t','dead','glyph','rig','spot','model','mixer','held','marks'].includes(k) ? () => {} : undefined }); };
  const beasts = { ready: () => true, load: async () => {}, make: body, free: b => b.root.removeFromParent(), update() {} };
  return { w, you, beasts, at: { x: 5, y: 160, z: -7 }, T };
}
