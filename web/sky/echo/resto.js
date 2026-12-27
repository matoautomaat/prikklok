// WOLKENTUIN: Chen's Garden, all parts together. The restaurant in real size on its own island (places/isles.js). From far away you
// see a simple shape made from the plan; when you come near the parts are built one after another, and when you are far away again
// everything of it leaves the memory. A part that is missing or broken is left out and the rest goes on.
//
//   const R = createResto({ W, C, w, me, cam, ui, fx, look, store, lang, t, save, get audio })
//   R.update(dt)      first thing in every picture     R.near     what you can do here, for the button: { id, d, icon, label, use }
//   R.inside          0..1 how far you are indoors     R.where(name)  a place to stand (HERE), for the tests     R.part(k)   a part, or null
//   R.word, R.mate(F, V, dt)   what friends hear of the small acts (acts/index.js: fold, cut, cook, wash, make a drink, serve), and how you see theirs
//   R.busy, R.hands, R.pose, R.stop, R.view   you play something: see resto_play.js
//   R.first(p)        you begin right there: everything that belongs there, before the curtain opens      R.dispose()
import { nearer } from './button.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import * as plan from '../places/resto_plan.js';
import * as yard from '../places/resto_yard.js';
import { SOLIDS as STREET } from '../places/resto_front.js';
import { SOLIDS as LIFE } from '../places/life.js';
import { inwards, nearDoor, solidsOf, wallsOf, roofsOf, tablesOf, feel, openTo, isWall } from './resto_solids.js';
import { createFade } from './fade.js';
import { plainFar, plainIn } from './resto_plain.js';

const { AT, HOUSE, CEIL, SITE } = plan, NEAR = 62, CLOSE = 40, AWAY = 115; // metres to the house: the outside comes, the inside comes, everything goes
const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(() => r())), clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
// places to stand, in metres of the site: x, z, where you look
export const HERE = { resto: [7.5, 1.5, -1.571], front: [-2.75, -3.9, 3.1], entry: [-1.7, 1.5, -1.571], south: [-2.75, 5.5, 0], bar: [-7.7, -1.8, 3.35], kitchen: [-16.6, 0.3, -1.571], veranda: [-9.3, 8.6, -1.571], terrace: [-10.7, 15, 0.2], pond: [-6.9, 15.9, -0.9], outbar: [-7.4, 15.5, 1.571], lawn: [-26.5, 12.5, -1.571], machines: [5.2, 13.4, 0], bridge: [15, -40, 0], sign: [12.8, 11.5, -2.4], back: [-20, -16.5, 1.2], herbs: [-22, 5.4, 3.14] };
// part: [file, what makes it, how near, what it needs besides the usual]
const PARTS = [['house', './resto_house.js', 'createRestoHouse', NEAR], ['garden', './resto_garden.js', 'createRestoGarden', NEAR], ['inn', './resto_in.js', 'createRestoIn', CLOSE], ['kitchen', './resto_kitchen.js', 'createRestoKitchen', CLOSE], ['crowd', './crowd.js', 'createCrowd', CLOSE], ['play', './resto_play.js', 'createRestoPlay', CLOSE], ['acts', './acts/index.js', 'createActs', CLOSE], ['orders', './orders/index.js', 'createOrders', CLOSE]];

// a few round balls, one mesh
function puff(look) { const p = [], n = [], g = new THREE.BufferGeometry(); for (const [x, y, z, r] of [[0, 0, 0, 0.62], [0.62, -0.08, 0.1, 0.44], [-0.6, -0.1, -0.06, 0.46], [0.18, -0.12, 0.5, 0.4], [-0.14, -0.12, -0.48, 0.42]]) { const b = new THREE.IcosahedronGeometry(r, 2), q = b.attributes; for (let i = 0; i < q.position.count; i++) { p.push(q.position.getX(i) + x, q.position.getY(i) * 0.7 + y, q.position.getZ(i) + z); n.push(q.normal.getX(i), q.normal.getY(i), q.normal.getZ(i)); } b.dispose(); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); const o = new THREE.Mesh(g, look.toon({ kind: 'plain', color: '#FFFDF6' })); o.name = 'resto:cloud'; return o; }

export function createResto(X) {
  const { C, w, me, cam } = X, look = w.look, at = AT, group = new THREE.Group(), P = {}, own = {}, bodies = {}, missing = new Set(), faults = {}, through = { on: false }; group.name = 'resto'; w.scene.add(group);
  const cloud = puff(look), rides = X.hooks || {}, RIDE = { resto: plan.toWorld(6, 0, -19.4), camp: rides.camp }; cloud.visible = false; w.scene.add(cloud); // a small cloud that brings you to the camp, and back once you have been here
  let busy = null, closed = false, k = 0, room = null, shown = false, wants = NEAR + 1;
  const far = plainFar(look, plan, yard); group.position.set(at.x, at.y, at.z); group.rotation.y = at.yaw; group.add(far);
  let away_ = null; import('./resto_house.js').then(async m => { if (closed) return; const f = m.createRestoFar({ w, look, at }); await f.ready; if (closed || !f.group.children.length) { f.dispose(); return; } away_ = f; w.scene.add(f.group); }).catch(e => console.warn('sky: far', e?.message)); // the real shape from far away; until it is there, or if it does not come, the one made from the plan
  const met = new WeakMap(), painted = g => { if (!g) return false; const n = (met.get(g) || 0) + 1; met.set(g, n); let r = g; while (r.parent && r.parent !== w.scene) r = r.parent; return n > 2 && !look.isWaiting(r); }; // the look notices a new mesh after a picture and then keeps it unseen until its paint is ready: what stood there stays that long
  let afar = false; const simple = look.tier === 'low';
  let there = false; const distant = on => { if (far.parent && painted(away_?.group)) { far.removeFromParent(); far.geometry.dispose(); } far.visible = on; if (away_) away_.group.visible = on; };
  const site = p => { const x = p.x - at.x, z = p.z - at.z, c = Math.cos(at.yaw), s = Math.sin(at.yaw); return { x: x * c - z * s, y: p.y - at.y, z: x * s + z * c }; };
  const away = p => { const q = site(p), a = HOUSE.wing[0], b = HOUSE.front[2], c = HOUSE.annex[1], d = 22.5; return Math.hypot(Math.max(a - q.x, 0, q.x - b), Math.max(c - q.z, 0, q.z - d)); }; // metres to the house and its terrace
  function guard(n, f) { const o = P[n]; if (!o || faults[n] > 4) return; try { return f(o); } catch (e) { faults[n] = (faults[n] || 0) + 1; if (faults[n] < 3) console.error('sky: ' + n, e); if (faults[n] > 4) try { o.stop?.(); } catch { /* left out */ } } }

  // ------------------------------------------------------------ what you bump into: it is there before the picture is
  // wall: the lens never goes through it (lens.js): walls, ceilings, and what is higher than you and broader than a post
  // the walls of the kitchen and the holes in them: through these you see the rest of the house
  const walls = (() => { const { kitchen: d, back } = plan.DOORS, { herb } = plan.WINDOWS, { moon, hatch } = plan.INNER, [x0, z0, x1, z1] = plan.ROOMS.kitchen.box, put = (x, y, z, X, Y, Z) => [x + at.x, y + (at.y || 0), z + at.z, X + at.x, Y + (at.y || 0), Z + at.z], door = q => put(q[0], 0, q[1], q[2], q[4], q[3]), hole = q => put(q[0], q[4], q[1], q[2], q[5], q[3]);
    return { box: put(x0, -1, z0, x1, CEIL, z1), holes: [door(d), door(back), hole(herb), hole(moon), hole(hatch)] }; })();
  function harden(n, list) { soften(n); bodies[n] = solidsOf(n === 'house' ? openTo(plan, list) : list, at).map(o => C.more({ ...o, look: 'none', through })); for (const s of bodies[n]) s.wall = isWall(n, s); near_ = 0; }
  function soften(n) { for (const s of bodies[n] || []) s.away(); delete bodies[n]; }

  // ------------------------------------------------------------ coming and going
  const needs = n => ({ w, look, at, C, W: X.W, me, cam, fx: X.fx, get audio() { return X.audio; }, ui: X.ui, store: X.store, lang: X.lang, t: X.t, save: X.save, plan, yard, group, ...(n === 'crowd' ? { seats: [...(P.inn?.seats || plan.SEATS), ...(P.garden?.seats || [])], food: (...a) => guard('inn', o => o.food?.(...a)) } : {}), inn: P.inn, kitchen: P.kitchen, garden: P.garden, crowd: P.crowd, house: P.house, part: k => P[k] || null, p: X.p, X: X.X, you: X.you, input: X.input, pack: X.pack, faces: X.faces });
  const took = {}; // ms: until it gives the thread back, until it is there, hanging it up. For tests
  async function bring([n, , make], request) {
    const { m, error: e } = await request; if (e) { missing.add(n); if (!/Failed to fetch|Importing|error loading|404/i.test(e?.message || '')) console.error(e); console.warn('sky: without ' + n); return; }
    if (closed || wants > AWAY) return; try { if (m.SOLIDS) harden(n, n === 'inn' ? feel(m.SOLIDS) : m.SOLIDS); await frame(); if (closed || wants > AWAY) return; const t0 = performance.now(), pr = m[make](needs(n)), t1 = performance.now(), o = await pr; if (o?.ready?.then) await o.ready; took[n] = [Math.round(t1 - t0), Math.round(performance.now() - t0)]; if (closed || wants > AWAY) { o?.dispose?.(); soften(n); return; } P[n] = o; const t2 = performance.now(); settle(n, o); took[n].push(Math.round(performance.now() - t2)); } catch (e) { missing.add(n); console.error('sky: ' + n, e); }
  }
  // where it hangs. What comes between you and the lens fades as a whole (fade.js); the lens itself is never behind a wall (lens.js)
  const lights = [], fade = createFade(w), folk = []; let chairs = [], near_ = 0;
  function settle(n, o) {
    if (o?.lights?.length) { for (const l of o.lights) lights.push({ ...plan.toWorld(l.x, l.y, l.z), power: l.power }); w.lampsOf(lights); } // three of them, the nearest, shine on what is round them (look.js)
    const g = o?.group; if (!g) return; if (!g.parent) w.scene.add(g); if (g.parent === w.scene && !g.position.lengthSq()) { g.position.copy(group.position); g.rotation.y = at.yaw; } own[n] = g;
    g.traverse(q => { for (const m of [].concat(q.material || [])) fade.over(m); }); const box = b => { const c = plan.toWorld(b.x, 0, b.z); return { ...b, x: c.x, z: c.z, yaw: (b.yaw || 0) + at.yaw, y0: b.y0 + at.y, y1: b.y1 + at.y }; }; if (o.fades) fade.set(n, o.fades.map(box));
    if (n === 'inn') fade.set('chairs', chairs = (o.seats || plan.SEATS).map(q => box({ x: q.x - Math.sin(q.yaw) * 0.06, z: q.z - Math.cos(q.yaw) * 0.06, yaw: q.yaw, hx: /^(v4|b6)/.test(q.id) ? 0.36 : 0.32, hz: 0.38, y0: q.y, y1: q.y + 1.2 }))); if (n === 'kitchen') { if (o.solids) harden(n, o.solids); o.show?.(shown); g.visible = shown; }
    if (n === 'crowd' && P.kitchen) P.kitchen.crowd = o; if (n === 'kitchen') o.crowd = P.crowd || null; // a server takes away what you made
    if (o.loose) { group.add(o.loose); o.loose.traverse(q => { for (const m of [].concat(q.material || [])) fade.over(m); }); } if (n === 'inn') { stand(null); o.show?.(shown); g.visible = shown; P.house?.rooms?.(shown); } if (n === 'house') o.rooms?.(shown && !!P.inn);
  }
  let dim = false; const rock = [at.x + SITE.x0 - 4, -99, at.z + SITE.z0 - 4, at.x + SITE.x1 + 4, at.y + 0.8, at.z + SITE.z1 + 4]; // the site stands straight
  let dummy = null; const stand = g => { if (dummy) { dummy.removeFromParent(); dummy.traverse(q => q.geometry?.dispose()); } dummy = g; if (g) { group.add(g); g.visible = shown; } }; // simple tables and walls, as long as there is no inside
  async function fetchAll() {
    if (!bodies.walls) { harden('walls', [...wallsOf(plan), ...roofsOf(plan)]); harden('house', STREET); harden('life', LIFE); }
    // Fetch scripts together. Only build one part per frame, in dependency order.
    const queue = PARTS.filter(([n, , , range]) => !P[n] && !missing.has(n) && wants <= range)
      .map(q => [q, import(q[1]).then(m => ({ m }), error => ({ error }))]);
    for (const [q, request] of queue) {
      if (closed || wants > AWAY) break;
      if (wants > q[3]) continue;
      await bring(q, request);
      if (q[0] === 'inn' && !P.inn && !closed && wants <= AWAY) { harden('inn', tablesOf(plan)); stand(plainIn(look, plan)); }
    }
  }
  function drop() { for (const [n] of PARTS.slice().reverse()) { const o = P[n]; delete P[n]; try { o?.dispose?.(); } catch (e) { console.warn('sky: ' + n, e?.message); } own[n]?.traverse(q => boxes.delete(q)); own[n]?.removeFromParent(); delete own[n]; soften(n); } soften('walls'); soften('house'); soften('life'); w.lampsOf(); lights.length = 0; stand(null); missing.clear(); job = null; for (const n in faults) delete faults[n]; there = afar = false; distant(true); shown = dim = false; room = null; const pk = X.pack?.(); if (pk) pk.tight = false; k = 0; through.on = false; cam.walls = null; cam.indoors = w.veil = w.hush = 0; fade.clear(); folk.length = 0; w.nature.below = null; }
  const come = () => { if (!busy && !closed) busy = fetchAll().catch(e => console.error(e)).finally(() => { busy = null; }); return busy; };

  // Big parts: the ball around them is nearly always in the picture, the box around them is not. What you do not see is not drawn and throws no shadow.
  const cone = new THREE.Frustum(), PM = new THREE.Matrix4(), boxes = new Map();
  function* tiles(q) { // in squares of 8 m, each round the triangles that are really there: something long, or here and there, is rarely wholly outside. A bit in each picture
    const by = new Map(), at_ = (x, z) => { const i = Math.floor(x / 8) * 4096 + Math.floor(z / 8); let c = by.get(i); if (!c) by.set(i, c = new THREE.Box3()); return c; }, g = q.geometry, p = g.attributes.position; q.updateWorldMatrix(true, false);
    if (q.isInstancedMesh) { if (!g.boundingBox) g.computeBoundingBox(); const m = new THREE.Matrix4(), b = new THREE.Box3(); for (let i = 0; i < q.count; i++) { q.getMatrixAt(i, m); b.copy(g.boundingBox).applyMatrix4(m.premultiply(q.matrixWorld)); at_((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2).union(b); if (i % 100 === 99) yield; } }
    else if (p.array?.length) { const x = g.index?.array, n = x?.length || p.count, v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; for (let i = 0; i + 2 < n; i += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, x?.length ? x[i + k] : i + k).applyMatrix4(q.matrixWorld); const c = at_((v[0].x + v[1].x + v[2].x) / 3, (v[0].z + v[1].z + v[2].z) / 3); for (const k of v) c.expandByPoint(k); if (i % 6000 === 5997) yield; } }
    else at_(0, 0).copy(g.boundingBox || (g.computeBoundingBox(), g.boundingBox)).applyMatrix4(q.matrixWorld);
    return [...by.values()].map(c => c.expandByScalar(1));
  }
  let job = null;
  function look_(cam_) {
    cone.setFromProjectionMatrix(PM.multiplyMatrices(cam_.projectionMatrix, cam_.matrixWorldInverse)); if (job) { const r = job.run.next(); if (r.done) { boxes.set(job.q, r.value); job = null; } }
    for (const n of ['house', 'inn', 'kitchen', 'garden']) own[n]?.traverse(q => {
      if (!q.isMesh || !q.frustumCulled) return; const b = boxes.get(q); if (!b) { job ||= { q, run: tiles(q) }; return; }
      const on = b.some(c => cone.intersectsBox(c)), u = q.userData; if (!on && q.layers.mask) { u.mask = q.layers.mask; q.layers.mask = 0; } else if (on && u.mask) { q.layers.mask = u.mask; u.mask = 0; } // mask 0 of somebody else: look.js is still making its paint
    });
  }

  const cooks = () => (guard('acts', o => o.busy) ? 'acts' : guard('kitchen', o => o.busy) ? 'kitchen' : ''); // at the wok, or at one of the small acts: then your hands are theirs

  // ------------------------------------------------------------ people and chairs give way
  const lean = new Map(); // chairs that were brushed aside: how far
  function aside(dt) {
    const l = guard('crowd', o => o.folk?.()) || []; folk.length = l.length; l.forEach((o, i) => { const b = folk[i] ||= { who: true, r: 0.3 }; b.x = at.x + o.x; b.z = at.z + o.z; b.y0 = at.y + o.y; b.y1 = b.y0 + (o.h || 1.6); b.off = o.off; b.r = (o.r || 0.24) + 0.08; b.sit = o.sit; }); fade.set('folk', folk); // the site stands straight
    // crowd.apart moves walkers onto clear ground. Moving the player here,
    // after the physics step, can push them through a wall or pin them at a doorway.
    if (P.play?.busy || cooks() || !X.p) return;
    if (P.inn?.nudge && room) for (let i = 0; i < chairs.length; i++) { const c = chairs[i], dx = c.x - me.x, dz = c.z - me.z, d = Math.hypot(dx, dz), m = Math.max(0, Math.min(0.14, 0.62 - d)); if (!m && !lean.has(i)) continue; const v = (lean.get(i) || 0) + (m - (lean.get(i) || 0)) * (1 - Math.exp(-(m ? 12 : 3) * dt)); if (v < 0.002) { lean.delete(i); P.inn.nudge(i, 0, 0); continue; } lean.set(i, v); P.inn.nudge(i, dx / (d || 1) * v, dz / (d || 1) * v); }
  }

  // ------------------------------------------------------------ every picture
  let slow = 0, time = 0, here_ = null, at_home = false;
  function update(dt, t) {
    const q = site(me); time += dt; if (cloud.visible) { cloud.position.y = (here_ || RIDE.resto).y + 0.55 + Math.sin(time * 1.3) * 0.1; cloud.rotation.y = Math.sin(time * 0.4) * 0.3; }
    if ((slow -= dt) < 0) {
      slow = 0.3; wants = away(me);
      // The cloud's two stops overlap in range. Show the closest available stop.
      const distance = p => Math.hypot(me.x - p.x, me.z - p.z), garden = distance(RIDE.resto);
      const camp = RIDE.camp && X.save?.areas?.includes('resto') ? distance(RIDE.camp) : Infinity;
      here_ = camp < 70 && camp < garden ? RIDE.camp : garden < 70 ? RIDE.resto : null;
      cloud.visible = !!here_; if (here_) cloud.position.set(here_.x, here_.y + 0.55, here_.z);
      if (wants < NEAR && PARTS.some(p => wants < p[3] && !P[p[0]] && !missing.has(p[0]))) come(); else if (wants > AWAY && bodies.walls) drop();
    }
    away_?.update(dt, w.camera, look.U.night.value); if (wants > AWAY) { at_home = false; if (far.parent) distant(true); return; }
    // indoors: only when you are really through the door, and only out again when you are really outside
    const low = q.y < CEIL - 0.4 && q.y > -1, was = room; room = low ? plan.inRoom(q.x, q.z, room ? 0.3 : -0.35) || null : null; if (room !== was && !!room !== !!was) X.on?.(!!room);
    if (w.unseen) w.unseen.room = room === 'kitchen' ? walls : null;
    const goal = room ? 1 : 0; k = clamp(k + Math.sign(goal - k) * Math.min(Math.abs(goal - k), dt / 0.45)); const s = k * k * (3 - 2 * k), see = k > 0 || q.y < CEIL + (shown ? 0.3 : 0) /* on the roof you do not see the rooms under it */ && Math.hypot(Math.max(HOUSE.main[0] - q.x, 0, q.x), Math.max(HOUSE.main[1] - q.z, 0, q.z - HOUSE.veranda[3])) < (shown ? 4.5 : 3.5); // from further off you see the painted rooms of the house
    const door = room ? 0 : nearDoor(plan, q.x, q.z); // right before the door the lens already comes close: so it goes in behind you
    cam.indoors = inwards(cam.indoors, room, low ? door : 0, dt); through.on = k > 0.3; w.veil = s; const pk = X.pack?.(); if (pk) pk.tight = k > 0.4; const gu = X.parts?.guest; if (gu) gu.tight = k > 0.4;
    if ((near_ -= dt) < 0) { near_ = 0.25; cam.walls = null; if (wants < 12 || room) { const l = []; for (const n in bodies) for (const o of bodies[n]) if (o.wall && !o.gone && Math.abs(o.cx - me.x) - (o.r ?? o.hx) < 12 && Math.abs(o.cz - me.z) - (o.r ?? o.hz) < 12) l.push(o); if (l.length) cam.walls = l; } }
    there ||= painted(own.house); afar = simple && there && wants > (afar ? 40 : 43); distant((!there || afar) && k < 0.5); for (const n of ['house', 'garden']) if (own[n]) own[n].visible = !afar; /* a weak phone keeps the painted far shape until you are close */ if (see !== shown) { shown = see; guard('inn', o => o.show?.(see)); guard('house', o => o.rooms?.(see && !!P.inn)); for (const n of ['inn', 'kitchen']) if (own[n]) own[n].visible = see; guard('kitchen', o => o.show?.(see)); if (dummy) dummy.visible = see; }
    at_home = q.x > SITE.x0 + 3 && q.x < SITE.x1 - 3 && q.z > SITE.z0 + 3 && q.z < SITE.z1 - 3 && q.y > -0.5; w.nature.below = at_home ? rock : null; w.hush = clamp((46 - wants) / 22); if (k > 0.5 !== dim) { dim = k > 0.5; for (const n of ['house', 'inn', 'kitchen']) own[n]?.traverse(q => { if (q.isMesh) { q.userData.cast ??= q.castShadow; q.castShadow = !dim && q.userData.cast; } }); } // indoors the light is baked: the roof need not throw a shadow
    const night = look.U.night.value, e = w.camera; look_(e); const l = site(e.position); guard('house', o => { o.inside?.(s); o.near?.(q.x, q.z, l.x, l.z); o.update?.(dt, e, night); }); guard('garden', o => { o.inside?.(s); o.update?.(dt, e, night); }); 
    if (shown) { guard('inn', o => o.update?.(dt, e, night)); guard('kitchen', o => { o.near?.(q.x, q.z, l.x, l.z); o.update?.(dt, e, night); }); const west = !k && l.x < HOUSE.veranda[0] - 0.4 && l.z > HOUSE.wing[3], yardside = west || !k && q.z > HOUSE.veranda[3]; own.inn?.children.forEach(o => { if (o.name === 'room_north') o.visible = !yardside; else if (o.name === 'room_bar') o.visible = !west; }); } // from the terrace you do not see the front room, from the herb garden not what stands in the bar
    guard('inn', o => { if (!o.loose) return; o.loose.visible = wants < 34; if (!shown && o.loose.visible) o.outside(e, night); }); guard('crowd', o => { if (o.group) o.group.visible = wants < 34; o.update?.(dt, me, e, night); }); guard('play', o => o.update?.(dt, night)); guard('acts', o => { o.group.visible = wants < 34; o.update(dt, night); }); guard('orders', o => o.update()); aside(dt); const sat = P.play?.seen; /* on a chair: your body there, and your plate (seat_lens.js) */ fade.update(dt, sat ? { x: sat.on.x, y: sat.on.y, z: sat.on.z, sit: true, plate: sat.plate } : { x: me.x, y: me.y, z: me.z, sit: P.play?.busy === 'sit' }, e.position, wants < 20 && !guard('acts', o => o.busy) ? 1 : 0); guard('crowd', o => o.veil?.(i => (folk[i] ? fade.veil(folk[i]) : 1))); /* what they hold goes with them (crowd.js) */
  }

  return {
    update, group, P, at, took, fade, part: n => P[n] || null, get inn() { return P.inn || null; }, get house() { return P.house || null; }, get garden() { return P.garden || null; }, get crowd() { return P.crowd || null; }, here: HERE, site, away: () => away(me), get inside() { return k; }, get home() { return at_home; }, // indoors 0..1; somewhere on the site
     get room() { return room; }, get missing() { return [...missing]; }, get busy() { return !!(cooks() || guard('play', o => o.busy)); }, get doing() { return guard('acts', o => o.busy) || cooks() || guard('play', o => o.word || o.busy) || ''; }, get word() { return guard('acts', o => o.word) || ''; }, mate(F, V, dt) { guard('acts', o => o.mate(F, V, dt)); guard('play', o => o.table.mate(F, V, dt)); guard('play', o => o.mates.mate(F, V, dt)); }, get games() { return P.play?.table.games || null; }, get view() { return guard(cooks() || 'play', o => o.view) || null; }, get ready() { return busy || Promise.resolve(); },
    get near() { if (here_ && rides.go && Math.hypot(me.x - here_.x, me.z - here_.z) < 1.9 && Math.abs(me.y - here_.y) < 1.5) { const home = here_ === RIDE.resto; return { id: home ? 'camp' : 'resto', d: 1, x: here_.x, z: here_.z, icon: 'home', label: X.t(home ? 'do.toCamp' : 'do.toResto'), use: () => { const to = home ? RIDE.camp : RIDE.resto; rides.go({ x: to.x, y: to.y, z: to.z + (home ? -2.4 : 2.4), yaw: home ? Math.PI : 0 }); } }; }
      const c = cooks(), own = guard('kitchen', o => o.action); if (c) return (c === 'acts' ? guard('acts', o => o.near) : own) || null; let b = own || null; for (const n of ['play', 'crowd', 'acts']) { const a = guard(n, o => o.near); if (a && (!b || nearer(a, b))) b = a; /* the order: button.js */ } return b; }, // { id, d, icon, label, use }
    hands(r) { guard(cooks() || 'play', o => o.hands?.(r)); }, stop() { for (const n of ['play', 'kitchen', 'acts']) guard(n, o => o.stop?.()); }, pose(at_, x) { guard(cooks() || 'play', o => o.pose?.(at_, x)); guard('acts', o => o.carry(at_, x)); },
    where(n) { if (n === 'camp') return { ...C.start }; const h = HERE[n] || HERE.resto, p = plan.toWorld(h[0], plan.inRoom(h[0], h[1]) ? plan.FLOOR : 0, h[1]); return { ...p, yaw: h[2] + at.yaw }; },
    async first(p) { slow = 0; wants = away(p); if (wants < NEAR) { await come(); } }, // you begin right there: then the walls are up before the curtain opens
    dispose() { closed = true; drop(); cloud.removeFromParent(); cloud.geometry.dispose(); far.traverse(o => o.geometry?.dispose()); away_?.dispose(); fade.dispose(); group.removeFromParent(); },
  };
}
