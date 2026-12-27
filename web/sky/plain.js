// CLOUD GARDEN: simple stand-ins, so the game always runs: when a part of the
// picture cannot be loaded (an old phone, a broken connection) you still play.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';

const PAINT = { stone: '#CFC8B8', wood: '#A9744A', cloth: '#C8533F', metal: '#D9A94A', roof: '#3E8E83', leaf: '#6FA64B', skin: '#F2C9A6', hair: '#8A4A2C', plain: '#E9E2D0' };
export function plainLook(renderer, scene, camera, { tier = 'medium' } = {}) {
  const v3 = (x, y, z) => ({ value: new THREE.Vector3(x, y, z) }), col = c => ({ value: new THREE.Color(c) });
  const U = { time: { value: 0 }, sunDir: v3(0.45, 0.8, 0.4), sunCol: col('#FFF0D2'), shade: col('#8FA3C8'), skyTop: col('#5FA8DE'), skyLow: col('#F3E7D3'), fogCol: col('#D6E6EE'), fogNear: { value: 60 }, fogFar: { value: 420 }, me: v3(0, 0, 0), wind: v3(1, 0, 0.3) };
  const sun = new THREE.DirectionalLight('#FFF0D2', 2.4), hemi = new THREE.HemisphereLight('#DDEBFF', '#B9A98C', 1.7); scene.add(sun, sun.target, hemi);
  scene.background = U.fogCol.value; scene.fog = new THREE.Fog('#D6E6EE', 60, 420); scene.fog.color = U.fogCol.value;
  const mats = new Map(), sky = new THREE.Group();
  return {
    U, sun, hemi, sky,
    toon(o = {}) { const k = JSON.stringify({ ...o, map: o.map?.uuid }); if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color: o.color || PAINT[o.kind] || PAINT.plain, map: o.map || null, vertexColors: !!o.vertexColors, side: o.side ?? THREE.FrontSide, alphaTest: o.alphaTest || 0, emissive: o.glow ? o.color || '#FFC060' : '#000000', emissiveIntensity: o.glow ? 0.9 : 0 })); return mats.get(k); },
    outline: () => null, mood() {}, follow(x, y, z) { sun.target.position.set(x, y, z); sun.position.set(x + 22, y + 40, z + 20); }, setTier() {},
    resize(w, h, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    render(dt) { U.time.value += dt; renderer.render(scene, camera); }, dispose() { for (const m of mats.values()) m.dispose(); },
  };
}

// an island as a simple cake: the top follows top(x, z), the side goes down to a point
export function plainNature(look) {
  let own = [];
  return {
    build(C, group) {
      for (const s of C.solids) if (s.kind === 'land' && !s.bare) {
        const N = 48, cx = s.x, cz = s.z, R = 14, pos = [], idx = [], far = a => { let r = 0; while (r < 60 && s.sd(cx + Math.cos(a) * r, cz + Math.sin(a) * r) < 0) r += 0.1; return r; };
        for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, e = far(a); for (let j = 0; j <= R; j++) { const x = cx + Math.cos(a) * e * j / R, z = cz + Math.sin(a) * e * j / R; pos.push(x, s.top(x, z), z); } for (const [k, d] of [[0.86, 0.45], [0.5, 0.8], [0.08, 1.1]]) pos.push(cx + Math.cos(a) * e * k, s.y - s.h * d, cz + Math.sin(a) * e * k); }
        const M = R + 4; for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = (i + 1) % N * M + j; idx.push(a, b, a + 1, b, b + 1, a + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); own.push(g);
        const m = new THREE.Mesh(g, look.toon({ color: '#86B65A', kind: 'leaf', side: THREE.DoubleSide })); m.receiveShadow = true; group.add(m);
      }
    },
    update() {}, dispose() { for (const g of own) g.dispose(); own = []; },
  };
}

export function plainPeople(scene, look) {
  const list = new Map();
  const make = (id, l = {}) => {
    const root = new THREE.Group(), body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.7, 6, 12).translate(0, 0.62, 0), look.toon({ color: l.who === 'bo' ? '#33597F' : '#E8DFCB', kind: 'cloth' })), head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12).translate(0, 1.32, 0), look.toon({ kind: 'hair' })), face = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10).translate(0, 1.29, 0.09), look.toon({ kind: 'skin' }));
    for (const m of [body, head, face]) { m.castShadow = true; root.add(m); } scene.add(root); const c = { id, root, look: l, squash: 0 }; list.set(id, c); return c;
  };
  const remove = id => { const c = list.get(id); if (c) { scene.remove(c.root); list.delete(id); } };
  return { list, make, remove, dress(c, l) { c.look = l; }, play() {}, detail() {}, clear() { [...list.keys()].forEach(remove); },
    pose(c, p, x, y, z, yaw) { c.root.position.set(x, y, z); c.root.rotation.set(p.dive || p.slide > 0 ? 0.9 : 0, yaw, 0, 'YXZ'); c.root.visible = !(p.dead > 0); } };
}
export const plainFx = () => ({ on() {}, trail() {}, burst() {}, update() {}, course() {}, counter() {}, tier() {}, dispose() {} });
export const plainPieces = () => ({ parts: () => [], make: () => new THREE.Group(), has: () => false, dispose() {} });
