// my own stage: ?w=1200&h=700  window.show([{who,palette,umbrella,clip,x,z,yaw,far,t,glide}], cam:{at:[x,y,z],from:[x,y,z],fov}) draws one picture
import * as THREE from './web/vendor/three-0.188.0/three-wok.min.js';
import { createLook } from './web/sky/look.js';
import { createPeople } from './web/sky/people.js';
const q = new URLSearchParams(location.search), W = +(q.get('w') || 1200), H = +(q.get('h') || 700), r = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 500), look = await createLook(r, scene, cam, { tier: q.get('tier') || 'high' }), P = await createPeople(scene, look);
look.resize(W, H, 1); look.mood?.(1, 1, true); await Promise.race([look.ready, new Promise(r => setTimeout(r, 5000))]); const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x9ab87c })); floor.receiveShadow = true; scene.add(floor);
const runner = o => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, speed: 0, yaw: 0, ground: true, glide: false, dead: 0, ...o });
window.info = () => r.info.render; window.P = P; window.THREE = THREE; window.look = look;
window.show = async (L, c = {}) => {
  P.clear(); const F = L.map((l, i) => { const f = P.make('p' + i, { who: l.who, palette: l.palette || 0, umbrella: l.umbrella || 0 }, { me: true }); if (l.clip) P.play(f, l.clip, 0); return f; });
  for (const f of F) for (let k = 0; k < 3; k++) await Promise.all(f.pics.map(p => p.ready));
  const at = new THREE.Vector3(...(c.at || [0, 0.8, 0])); cam.fov = c.fov || 30; cam.position.set(...(c.from || [0, 1.2, 4])); cam.lookAt(at); cam.updateProjectionMatrix();
  F.forEach((f, i) => P.detail(f, !!L[i].far));
  for (let k = 0; k < 70; k++) F.forEach((f, i) => { const l = L[i], t = 1 + k / 30 * (l.rate ?? 1); P.pose(f, runner(l.run || {}), l.x || 0, l.y || 0, l.z || 0, l.yaw || 0, k < 69 - (l.k || 0) || !l.k ? 1 / 30 : 0.0001, (l.t || 0) + t, l.extra || {}); });
  look.follow(at.x, at.y, at.z); await look.compile?.(); r.info.autoReset = false; r.info.reset(); look.render(0.03); look.render(0.03); return { tri: r.info.render.triangles, calls: r.info.render.calls };
};
window.ready = true;
