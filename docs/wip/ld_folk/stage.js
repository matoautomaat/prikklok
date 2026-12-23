import * as THREE from '/vendor/three-0.188.0/three-wok.min.js';
import { createLook } from '/sky/look.js';
import { createFolk } from '/sky/echo/folk.js';
const q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight, renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(+q.get('fov') || 24, W / H, 0.1, 900), look = createLook(renderer, scene, camera, { tier: q.get('tier') || 'medium' }); look.resize(W, H, devicePixelRatio); look.mood(+(q.get('mood') || 1), 1, true); if (q.has('hour')) look.time(+q.get('hour'), 1);
const g = new THREE.Mesh(new THREE.CircleGeometry(60, 40).rotateX(-Math.PI / 2), look.toon({ kind: 'plain', color: q.get('ground') || '#7FA653' })); g.receiveShadow = true; scene.add(g);
const ids = (q.get('ids') || 'princess').split(',').map(s => s.split(':')), F = await createFolk({ w: { scene, camera, renderer, look }, kinds: [...new Set(ids.map(i => i[0]))] });
let people = null; if (q.has('heroes')) { const { createPeople } = await import('/sky/people.js'); people = await createPeople(scene, look); }
const HE = people ? ['lan', 'bo'].map(who => people.make(who, { who, palette: 0 }, {})) : [], still = { vx: 0, vy: 0, vz: 0, dead: 0, stun: 0, ground: { look: 'grass' }, jumps: 0 }; let T = 0;
const A = ids.map(([k, v, s]) => F.make(k, { variant: +(v || 0), size: +(s || 1) })), S = window.S = { F, A, camera, look, people, THREE, scene, renderer, yaw: 0, each: null, t: () => T };
const step = +q.get('step') || 0.95, wide = (q.get('wide') || '').split(',').filter(Boolean).map(Number), per = +q.get('per') || 99;
S.place = (yaw = 0) => { S.yaw = yaw; const n = Math.min(per, A.length) + HE.length; A.forEach((a, i) => { const r = Math.floor(i / per), k = i % per + (r ? 0 : HE.length); a.set(wide[i] ?? (k - (n - 1) / 2) * step, 0, -r * 2.2, yaw); }); };
S.step = (n = 1, dt = 1 / 30) => { const w = Math.min(per, A.length) + HE.length; for (let i = 0; i < n; i++) { T += dt; S.each?.(dt, T); F.update(dt); HE.forEach((c, i) => people.pose(c, still, (i - (w - 1) / 2) * step, 0, 0, S.yaw, dt, T, {})); } look.follow(0, 0, 0); look.render(dt); };
S.cam = (x, y, z, a, b, c) => { camera.position.set(x, y, z); camera.lookAt(a, b, c); camera.updateMatrixWorld(); };
S.place(); S.ready = true;
