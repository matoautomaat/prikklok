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
box(-46, -24, 17, 25.5, -0.4, 0, '#B9B4AA');
for (const k in plan.ROOMS) { const r = plan.ROOMS[k]; box(...r.box, 0, plan.FLOOR, r.floor === 'red' ? '#A8483A' : '#E8E2D6'); }
box(...plan.BAR.box, plan.FLOOR, plan.FLOOR + plan.BAR.h, '#E9E6E0');
if (plan.KITCHEN) { for (const [a, b, c, d] of [[-25, -4.6, -24.05, 0.4], [-25, -5.1, -15.2, -4.45], [-21.8, 1.25, -16.6, 1.9], [-20.9, -2.05, -18.3, -0.95]]) box(a, b, c, d, plan.FLOOR, plan.FLOOR + 0.92, '#B8BEC2'); }
const tab = ([id, x, z, t, k], y, c) => { const K = plan.KINDS[k], m = new THREE.Mesh(K.r ? new THREE.CylinderGeometry(K.r, K.r, 0.05, 28) : new THREE.BoxGeometry(K.hx * 2, 0.05, K.hz * 2), look.toon({ kind: 'plain', color: c })); m.position.set(x, y + plan.TABLE_H - 0.025, z); m.rotation.y = t; m.castShadow = m.receiveShadow = true; group.add(m); };
for (const t of plan.TABLES) tab([t[0], t[2], t[3], t[4], t[5]], plan.FLOOR, '#F4F1EA'); if (yard) for (const t of yard.OUT_TABLES) tab(t, 0, '#8C8F92');
const chair = s => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), look.toon({ kind: 'plain', color: '#5B3B2A' })); m.position.set(s.x, s.y + plan.SEAT_H - 0.025, s.z); m.rotation.y = s.yaw; group.add(m); const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.46, 0.04), look.toon({ kind: 'plain', color: '#5B3B2A' })); b.position.set(s.x - Math.sin(s.yaw) * 0.22, s.y + plan.SEAT_H + 0.25, s.z - Math.cos(s.yaw) * 0.22); b.rotation.y = s.yaw; b.castShadow = true; group.add(b); };
const me = { x: 0, y: 0, z: 0, yaw: 0 }; window.S = { THREE, scene, camera, look, group, renderer, plan, yard, me, errors: [] };
let people = null; if (q.has('people')) { const { createPeople } = await import('/sky/people.js'); people = await createPeople(scene, look); S.people = people; }
const food = (id, kind) => { S.food[id] = kind; }; S.food = {};
if (!q.has('nocrowd')) { const { createCrowd, outSeats } = await import('/sky/echo/crowd.js'); const seats = [...plan.SEATS, ...(outSeats ? outSeats(plan, yard) : [])]; seats.forEach(chair); S.seats = seats; S.crowd = await createCrowd({ w: { scene, group: scene, look }, look, at, seats, food, plan, yard, group }); group.add(S.crowd.group); }
S.cam = (x, y, z, tx, ty, tz) => { const a = plan.toWorld(x, y, z), b = plan.toWorld(tx, ty, tz); camera.position.set(a.x, a.y, a.z); camera.lookAt(b.x, b.y, b.z); camera.updateMatrixWorld(); };
S.step = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) S.crowd?.update(dt, me, camera, S.night || 0); look.follow(me.x, me.y, me.z); renderer.info.autoReset = false; renderer.info.reset(); look.render(dt); return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; };
// a film strip: n pictures, dt apart, next to each other. cam: () => [x, y, z, tx, ty, tz] in the site
S.strip = (o) => { const n = o.n || 8, w = o.w || 300, h = o.h || 420, c = document.createElement('canvas'), k = c.getContext('2d'); const rows = o.rows || 1, per = Math.ceil(n / rows); c.width = w * per; c.height = h * rows; renderer.setPixelRatio(1); look.resize(w, h, 1); camera.aspect = w / h; camera.fov = o.fov || 34; camera.updateProjectionMatrix(); const info = [];
  for (let i = 0; i < n; i++) { const m = Math.max(1, Math.round((o.dt ?? 0.25) * 60)); S.cam(...o.cam()); if (i || o.first) for (let j = 0; j < m; j++) S.crowd.update(1 / 60, me, camera, S.night || 0); S.cam(...o.cam()); info.push(S.step(1, 1 / 60)); k.drawImage(renderer.domElement, 0, 0, w, h, (i % per) * w, Math.floor(i / per) * h, w, h); o.each?.(i); } return { png: c.toDataURL('image/jpeg', 0.9), info: info[n - 1] }; };
// a camera before a person: d away, a: turned (0 = straight before him), h: height of the lens, th: what it looks at
S.on = (P, d, a = 0.5, h = 1.3, th = 0.95) => () => { const y = P.yaw + a; return [P.x + Math.sin(y) * d, P.y + h, P.z + Math.cos(y) * d, P.x, P.y + th, P.z]; };
S.run = (t, dt = 1 / 60) => { for (let i = 0; i < t / dt; i++) S.crowd.update(dt, me, camera, 0); }; S.me = me; S.by = id => S.crowd.people.find(p => p.r.id === id);
S.ready = true;
