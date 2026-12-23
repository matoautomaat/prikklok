import * as THREE from '/vendor/three-0.188.0/three-wok.min.js';
import { createLook } from '/sky/look.js';
import { createBodies, G } from '/sky/echo/crowd_body.js';
const q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight, renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(+q.get('fov') || 24, W / H, 0.1, 900), look = createLook(renderer, scene, camera, { tier: q.get('tier') || 'medium' }); look.resize(W, H, devicePixelRatio); look.mood(1, 1, true);
const g = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2), look.toon({ kind: 'plain', color: '#7FA653' })); g.receiveShadow = true; scene.add(g);
const ids = q.get('ids').split(','), step = +q.get('step') || 0.85, per = +q.get('per') || ids.length;
const B = await createBodies(look, ids.map(id => ({ id, with: [], size: 1 }))); scene.add(B.group);
let people = null; if (q.has('heroes')) { const { createPeople } = await import('/sky/people.js'); people = await createPeople(scene, look); }
const H = people ? ['lan', 'bo'].map((who, i) => people.make(who, { who, palette: 0 }, {})) : [], still = { vx: 0, vy: 0, vz: 0, dead: 0, stun: 0, ground: { look: 'grass' }, jumps: 0 }; let T = 0;
const S = window.S = { B, G, camera, look, people, THREE, scene, renderer, H, yaw: 0 };
S.place = (yaw = 0) => { S.yaw = yaw; const n = Math.min(per, ids.length) + H.length; B.all.forEach((P, i) => { const r = Math.floor(i / per), k = i % per + (r ? 0 : H.length); P.x = (k - (n - 1) / 2) * step; P.z = -r * 1.6; P.y = 0; P.yaw = yaw; P.size = P.who ? P.who.size : 1; }); };
S.step = (n = 1, dt = 1 / 30) => { const w = Math.min(per, ids.length) + H.length; for (let i = 0; i < n; i++) { T += dt; B.update(dt, camera.position, () => true); H.forEach((c, i) => people.pose(c, still, (i - (w - 1) / 2) * step, 0, 0, S.yaw, dt, T, {})); } look.follow(0, 0, 0); look.render(dt); };
S.cam = (x, y, z, a, b, c) => { camera.position.set(x, y, z); camera.lookAt(a, b, c); camera.updateMatrixWorld(); };
S.place(); S.ready = true;
