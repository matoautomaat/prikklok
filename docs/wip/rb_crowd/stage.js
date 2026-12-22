// a bare stage to look at the crowd: floor, boxes for tables and chairs from the plan, Lan and Bo beside them
import * as THREE from '/vendor/three-0.188.0/three-wok.min.js';
import { createLook } from '/sky/look.js';
import * as plan from '/sky/places/resto_plan.js';
const q = new URLSearchParams(location.search), W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.append(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(+q.get('fov') || 40, W / H, 0.1, 900), look = createLook(renderer, scene, camera, { tier: q.get('tier') || 'medium' });
look.resize(W, H, devicePixelRatio); look.mood(1, 1, true);
const at = plan.AT, group = new THREE.Group(); group.position.set(at.x, at.y, at.z); group.rotation.y = at.yaw; scene.add(group);
const box = (x0, z0, x1, z1, y0, y1, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), look.toon({ kind: 'plain', color: c })); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true; group.add(m); return m; };
let yard = null; try { yard = await import('/sky/places/resto_yard.js'); } catch (e) { console.log('no yard', e.message); }
box(-46, -24, 17, 23, -0.4, 0, '#B9B4AA');
for (const k in plan.ROOMS) { const r = plan.ROOMS[k]; box(...r.box, 0, plan.FLOOR, r.floor === 'red' ? '#A8483A' : '#E8E2D6'); }
box(...plan.BAR.box, plan.FLOOR, plan.FLOOR + plan.BAR.h, '#E9E6E0');
const tab = ([id, x, z, t, k], y, c) => { const K = plan.KINDS[k], m = new THREE.Mesh(K.r ? new THREE.CylinderGeometry(K.r, K.r, 0.05, 28) : new THREE.BoxGeometry(K.hx * 2, 0.05, K.hz * 2), look.toon({ kind: 'plain', color: c })); m.position.set(x, y + plan.TABLE_H - 0.025, z); m.rotation.y = t; m.castShadow = m.receiveShadow = true; group.add(m); };
for (const t of plan.TABLES) tab([t[0], t[2], t[3], t[4], t[5]], plan.FLOOR, '#F4F1EA'); if (yard) for (const t of yard.OUT_TABLES) tab(t, 0, '#8C8F92');
const chair = s => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), look.toon({ kind: 'plain', color: '#5B3B2A' })); m.position.set(s.x, s.y + plan.SEAT_H - 0.025, s.z); m.rotation.y = s.yaw; group.add(m); const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.46, 0.04), look.toon({ kind: 'plain', color: '#5B3B2A' })); b.position.set(s.x - Math.sin(s.yaw) * 0.22, s.y + plan.SEAT_H + 0.25, s.z - Math.cos(s.yaw) * 0.22); b.rotation.y = s.yaw; b.castShadow = true; group.add(b); };
const me = { x: 0, y: 0, z: 0, yaw: 0 }; window.S = { THREE, scene, camera, look, group, renderer, plan, yard, me, errors: [] };
let people = null; if (q.has('people')) { const { createPeople } = await import('/sky/people.js'); people = await createPeople(scene, look); S.people = people; }
const food = (id, kind) => { S.food[id] = kind; }; S.food = {};
if (!q.has('nocrowd')) { const { createCrowd, outSeats } = await import('/sky/echo/crowd.js'); const seats = [...plan.SEATS, ...(outSeats ? outSeats(plan, yard) : [])]; seats.forEach(chair); S.seats = seats; S.crowd = await createCrowd({ w: { scene, group: scene, look }, look, at, seats, food, plan, yard, group }); group.add(S.crowd.group); }
S.cam = (x, y, z, tx, ty, tz) => { const a = plan.toWorld(x, y, z), b = plan.toWorld(tx, ty, tz); camera.position.set(a.x, a.y, a.z); camera.lookAt(b.x, b.y, b.z); camera.updateMatrixWorld(); };
S.step = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) S.crowd?.update(dt, me, camera, S.night || 0); look.follow(me.x, me.y, me.z); renderer.info.autoReset = false; renderer.info.reset(); look.render(dt); return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; };
S.ready = true;
