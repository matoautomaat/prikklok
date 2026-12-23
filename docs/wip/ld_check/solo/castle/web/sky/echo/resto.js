// WOLKENTUIN: Chen's Garden, all parts together. The restaurant in real size on its own island (places/isles.js). From far away you
// see a simple shape made from the plan; when you come near the parts are fetched one after another, and when you are far away again
// everything of it leaves the memory. A part that is missing or broken is left out and the rest goes on.
//
//   const R = createResto({ W, C, w, me, cam, ui, fx, look, store, lang, t, save, get audio })
//   R.update(dt)      first thing in every picture     R.near     what you can do here, for the button: { id, d, icon, label, use }
//   R.inside          0..1 how far you are indoors     R.where(name)  a place to stand (HERE), for the tests     R.part(k)   a part, or null
//   R.busy, R.hands, R.pose, R.stop, R.view   you play something: see resto_play.js
//   R.first(p)        you begin right there: everything that belongs there, before the curtain opens      R.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import * as plan from '../places/resto_plan.js';
import * as yard from '../places/resto_yard.js';
import { SOLIDS as STREET } from '../places/resto_front.js';
import { SOLIDS as LIFE } from '../places/life.js';
import { solidsOf, wallsOf, roofsOf, tablesOf, stiff } from './resto_solids.js';
import { plainFar, plainIn } from './resto_plain.js';

const { AT, HOUSE, CEIL, SITE } = plan, NEAR = 62, CLOSE = 40, AWAY = 115; // metres to the house: the outside comes, the inside comes, everything goes
const wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(() => r())), clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
// places to stand, in metres of the site: x, z, where you look
export const HERE = { resto: [7.5, 1.2, -1.571], front: [-2.2, -3.2, 3.1], entry: [-1.4, 1.2, -1.571], south: [-2.4, 4.4, 0], bar: [-6.1, -0.9, 3.35], veranda: [-7.4, 6.9, -1.571], terrace: [-11.4, 12.4, 0.2], pond: [-6.9, 13.4, -0.9], outbar: [-7.4, 13, 1.571], lawn: [-24, 10, -1.571], machines: [5.4, 7.6, 0], bridge: [15, -40, 0], sign: [13, 8, -2.2], back: [-20, -14, 1.2] };
// part: [file, what makes it, how near, what it needs besides the usual]
const PARTS = [['house', './resto_house.js', 'createRestoHouse', NEAR], ['garden', './resto_garden.js', 'createRestoGarden', NEAR], ['inn', './resto_in.js', 'createRestoIn', CLOSE], ['crowd', './crowd.js', 'createCrowd', CLOSE], ['play', './resto_play.js', 'createRestoPlay', CLOSE]];

// a few round balls, one mesh
function puff(look) { const p = [], n = [], g = new THREE.BufferGeometry(); for (const [x, y, z, r] of [[0, 0, 0, 0.62], [0.62, -0.08, 0.1, 0.44], [-0.6, -0.1, -0.06, 0.46], [0.18, -0.12, 0.5, 0.4], [-0.14, -0.12, -0.48, 0.42]]) { const b = new THREE.IcosahedronGeometry(r, 2), q = b.attributes; for (let i = 0; i < q.position.count; i++) { p.push(q.position.getX(i) + x, q.position.getY(i) * 0.7 + y, q.position.getZ(i) + z); n.push(q.normal.getX(i), q.normal.getY(i), q.normal.getZ(i)); } b.dispose(); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); const o = new THREE.Mesh(g, look.toon({ kind: 'plain', color: '#FFFDF6' })); o.name = 'resto:cloud'; return o; }

export function createResto(X) {
  const { C, w, me, cam } = X, look = w.look, at = AT, group = new THREE.Group(), P = {}, own = {}, bodies = {}, missing = new Set(), faults = {}, through = { on: false }; group.name = 'resto'; w.scene.add(group);
  const cloud = puff(look), rides = X.hooks || {}, RIDE = { resto: plan.toWorld(6, 0, -19.4), camp: rides.camp }; cloud.visible = false; w.scene.add(cloud); // a small cloud that brings you to the camp, and back once you have been here
  let busy = null, closed = false, k = 0, room = null, shown = false, wants = NEAR + 1;
  const far = plainFar(look, plan, yard); group.position.set(at.x, at.y, at.z); group.rotation.y = at.yaw; group.add(far); w.dissolve(far.material);
  let away_ = null; import('./resto_house.js').then(async m => { if (closed) return; const f = m.createRestoFar({ w, look, at }); await f.ready; if (closed || !f.group.children.length) { f.dispose(); return; } away_ = f; w.scene.add(f.group); f.group.traverse(o => { if (o.isMesh) w.dissolve(o.material); }); }).catch(e => console.warn('sky: far', e?.message)); // the real shape from far away; until it is there, or if it does not come, the one made from the plan
  const met = new WeakMap(), painted = g => { if (!g) return false; const n = (met.get(g) || 0) + 1; met.set(g, n); let r = g; while (r.parent && r.parent !== w.scene) r = r.parent; return n > 2 && !look.isWaiting(r); }; // the look notices a new mesh after a picture and then keeps it unseen until its paint is ready: what stood there stays that long
  let there = false; const distant = on => { if (far.parent && painted(away_?.group)) { far.removeFromParent(); far.geometry.dispose(); } far.visible = on; if (away_) away_.group.visible = on; };
  const site = p => { const x = p.x - at.x, z = p.z - at.z, c = Math.cos(at.yaw), s = Math.sin(at.yaw); return { x: x * c - z * s, y: p.y - at.y, z: x * s + z * c }; };
  const away = p => { const q = site(p), a = HOUSE.wing[0], b = HOUSE.front[2], c = HOUSE.annex[1], d = 20; return Math.hypot(Math.max(a - q.x, 0, q.x - b), Math.max(c - q.z, 0, q.z - d)); }; // metres to the house and its terrace
  function guard(n, f) { const o = P[n]; if (!o || faults[n] > 4) return; try { return f(o); } catch (e) { faults[n] = (faults[n] || 0) + 1; if (faults[n] < 3) console.error('sky: ' + n, e); if (faults[n] > 4) try { o.stop?.(); } catch { /* left out */ } } }

  // ------------------------------------------------------------ what you bump into: it is there before the picture is
  function harden(n, list) { soften(n); bodies[n] = solidsOf(list, at).map(o => C.more({ ...o, look: 'none', through })); if (n === 'house' || n === 'inn') for (const s of bodies[n]) s.wall = s.h > 2.2; }
  // the open doors to the street and the garden: you walk through, the lens only when you are indoors
  function shut() { harden('doors', ['street', 'garden'].map(n => { const [x0, z0, x1, z1, h] = plan.DOORS[n]; return { kind: 'box', x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2 + 0.08, hz: (z1 - z0) / 2 + 0.08, y: h + 0.6, h: h + 0.6 }; })); for (const s of bodies.doors) { s.gone = true; s.lens = true; } }
  function soften(n) { for (const s of bodies[n] || []) s.away(); delete bodies[n]; }

  // ------------------------------------------------------------ coming and going
  const needs = n => ({ w, look, at, C, W: X.W, me, cam, fx: X.fx, get audio() { return X.audio; }, ui: X.ui, store: X.store, lang: X.lang, t: X.t, save: X.save, plan, yard, group, ...(n === 'crowd' ? { seats: [...(P.inn?.seats || plan.SEATS), ...(P.garden?.seats || [])], food: (...a) => guard('inn', o => o.food?.(...a)) } : {}), inn: P.inn, garden: P.garden, crowd: P.crowd, house: P.house, p: X.p, X: X.X, you: X.you, input: X.input, pack: X.pack, faces: X.faces });
  const took = {}; // ms: until it gives the thread back, until it is there, hanging it up. For tests
  async function bring([n, file, make]) {
    let m; try { m = await import(file); } catch (e) { missing.add(n); if (!/Failed to fetch|Importing|error loading|404/i.test(e?.message || '')) console.error(e); console.warn('sky: without ' + n); return; }
    if (closed || wants > AWAY) return; try { if (m.SOLIDS) harden(n, n === 'inn' ? [...wallsOf(plan), ...stiff(m.SOLIDS)] : m.SOLIDS); await frame(); const t0 = performance.now(), pr = m[make](needs(n)), t1 = performance.now(), o = await pr; if (o?.ready?.then) await o.ready; took[n] = [Math.round(t1 - t0), Math.round(performance.now() - t0)]; if (closed || wants > AWAY) { o?.dispose?.(); soften(n); return; } P[n] = o; const t2 = performance.now(); settle(n, o); took[n].push(Math.round(performance.now() - t2)); } catch (e) { missing.add(n); console.error('sky: ' + n, e); }
    await frame(); await frame();
  }
  // where it hangs, and a round hole in every wall that comes between you and the lens
  const lights = [];
  function settle(n, o) {
    if (o?.lights?.length) { for (const l of o.lights) lights.push({ ...plan.toWorld(l.x, l.y, l.z), power: l.power }); w.lampsOf(lights); } // three of them, the nearest, shine on what is round them (look.js)
    const g = o?.group; if (!g) return; if (!g.parent) w.scene.add(g); if (g.parent === w.scene && !g.position.lengthSq()) { g.position.copy(group.position); g.rotation.y = at.yaw; } own[n] = g;
    if (n === 'house' || n === 'inn' || n === 'garden') g.traverse(q => { for (const m of [].concat(q.material || [])) if (!m.userData.whole && !m.userData.holed) { m.userData.holed = true; w.dissolve(m, n === 'inn'); } });
    if (n === 'crowd') g.traverse(q => { if (q.isSkinnedMesh && !q.castShadow) w.thin(q.material, '1.1', '2.3'); }); // who sits right before the lens goes thin
    if (n === 'inn') { stand(null); o.show?.(shown); g.visible = shown; P.house?.rooms?.(shown); } if (n === 'house') o.rooms?.(shown && !!P.inn);
  }
  // what is no room (kitchen, stores, toilets): a dark floor when the roof is off, instead of the grass of the island
  const under = (() => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), m = new THREE.InstancedMesh(g, look.toon({ kind: 'plain', color: '#4a3b3a' }), 2), M = new THREE.Matrix4(); [HOUSE.main, HOUSE.wing].forEach(([x0, z0, x1, z1], i) => m.setMatrixAt(i, M.makeScale(x1 - x0, 1, z1 - z0).setPosition((x0 + x1) / 2, plan.FLOOR - 0.03, (z0 + z1) / 2))); m.visible = false; m.name = 'resto:under'; m.receiveShadow = false; group.add(m); return m; })(); let dim = false; const rock = [at.x + SITE.x0 - 4, -99, at.z + SITE.z0 - 4, at.x + SITE.x1 + 4, at.y + 0.8, at.z + SITE.z1 + 4]; // the site stands straight
  let dummy = null; const stand = g => { if (dummy) { dummy.removeFromParent(); dummy.traverse(q => q.geometry?.dispose()); } dummy = g; if (g) { group.add(g); g.visible = shown; } }; // simple tables and walls, as long as there is no inside
  async function fetchAll() {
    if (!bodies.walls) { harden('walls', roofsOf(plan)); harden('house', STREET); harden('life', LIFE); shut(); }
    for (const q of PARTS) { if (closed || P[q[0]] || missing.has(q[0]) || wants > q[3]) continue; await bring(q); if (q[0] === 'inn' && !P.inn && !closed) { harden('inn', [...wallsOf(plan), ...tablesOf(plan)]); stand(plainIn(look, plan)); } }
  }
  function drop() { for (const [n] of PARTS.slice().reverse()) { const o = P[n]; delete P[n]; try { o?.dispose?.(); } catch (e) { console.warn('sky: ' + n, e?.message); } own[n]?.traverse(q => boxes.delete(q)); own[n]?.removeFromParent(); delete own[n]; soften(n); } soften('walls'); soften('house'); soften('doors'); soften('life'); w.lampsOf(); lights.length = 0; stand(null); missing.clear(); for (const n in faults) delete faults[n]; there = false; distant(true); shown = dim = under.visible = false; k = 0; through.on = false; cam.indoors = w.veil = w.hush = 0; w.nature.below = null; }
  const come = () => { if (!busy && !closed) busy = fetchAll().catch(e => console.error(e)).finally(() => { busy = null; }); return busy; };

  // Big parts: the ball around them is nearly always in the picture, the box around them is not. What you do not see is not drawn and throws no shadow.
  const cone = new THREE.Frustum(), PM = new THREE.Matrix4(), boxes = new Map();
  const tiles = b => { const l = [], nx = Math.ceil((b.max.x - b.min.x) / 9), nz = Math.ceil((b.max.z - b.min.z) / 9), dx = (b.max.x - b.min.x) / nx, dz = (b.max.z - b.min.z) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const c = b.clone(); c.min.x += dx * i; c.max.x = c.min.x + dx; c.min.z += dz * j; c.max.z = c.min.z + dz; l.push(c); } return l; }; // in squares: a long box is rarely wholly outside
  function look_(cam_) {
    cone.setFromProjectionMatrix(PM.multiplyMatrices(cam_.projectionMatrix, cam_.matrixWorldInverse));
    for (const n of ['house', 'inn', 'garden']) own[n]?.traverse(q => {
      if (!q.isMesh || !q.frustumCulled) return; let b = boxes.get(q); if (!b) { const s = q.isInstancedMesh ? q : q.geometry; if (!s.boundingBox) s.computeBoundingBox(); q.updateWorldMatrix(true, false); boxes.set(q, b = tiles(s.boundingBox.clone().applyMatrix4(q.matrixWorld).expandByScalar(1))); }
      const on = b.some(c => cone.intersectsBox(c)), u = q.userData; if (!on && q.layers.mask) { u.mask = q.layers.mask; q.layers.mask = 0; } else if (on && u.mask) { q.layers.mask = u.mask; u.mask = 0; } // mask 0 of somebody else: look.js is still making its paint
    });
  }

  // ------------------------------------------------------------ every picture
  let slow = 0, time = 0, here_ = null;
  function update(dt, t) {
    const q = site(me); time += dt; if (cloud.visible) { cloud.position.y = (here_ || RIDE.resto).y + 0.55 + Math.sin(time * 1.3) * 0.1; cloud.rotation.y = Math.sin(time * 0.4) * 0.3; }
    if ((slow -= dt) < 0) { slow = 0.3; here_ = wants < 70 ? RIDE.resto : RIDE.camp && X.save?.areas.includes('resto') && Math.hypot(me.x - RIDE.camp.x, me.z - RIDE.camp.z) < 70 ? RIDE.camp : null; cloud.visible = !!here_; if (here_) cloud.position.set(here_.x, here_.y + 0.55, here_.z); wants = away(me); if (wants < NEAR && PARTS.some(p => wants < p[3] && !P[p[0]] && !missing.has(p[0]))) come(); else if (wants > AWAY && bodies.walls) drop(); }
    away_?.update(dt, w.camera, look.U.night.value); if (wants > AWAY) { if (far.parent) distant(true); return; }
    // indoors: only when you are really through the door, and only out again when you are really outside
    const low = q.y < CEIL - 0.4 && q.y > -1, was = room; room = low ? plan.inRoom(q.x, q.z, room ? 0.3 : -0.35) || null : null; if (room !== was && !!room !== !!was) X.on?.(!!room);
    const goal = room ? 1 : 0; k = clamp(k + Math.sign(goal - k) * Math.min(Math.abs(goal - k), dt / 0.45)); const s = k * k * (3 - 2 * k), see = k > 0 || Math.hypot(Math.max(HOUSE.main[0] - q.x, 0, q.x), Math.max(HOUSE.main[1] - q.z, 0, q.z - HOUSE.veranda[3])) < (shown ? 4.5 : 3.5); // from further off you see the painted rooms of the house
    cam.indoors = s; through.on = k > 0.3; w.veil = s; there ||= painted(own.house); distant(!there && k < 0.5); if (see !== shown) { shown = see; guard('inn', o => o.show?.(see)); guard('house', o => o.rooms?.(see && !!P.inn)); if (own.inn) own.inn.visible = see; if (dummy) dummy.visible = see; }
    const at_home = q.x > SITE.x0 + 3 && q.x < SITE.x1 - 3 && q.z > SITE.z0 + 3 && q.z < SITE.z1 - 3 && q.y > -0.5; w.nature.below = at_home ? rock : null; w.hush = clamp((46 - wants) / 22); if (k > 0.5 !== dim) { dim = k > 0.5; under.visible = dim; for (const n of ['house', 'inn']) own[n]?.traverse(q => { if (q.isMesh) { q.userData.cast ??= q.castShadow; q.castShadow = !dim && q.userData.cast; } }); } // indoors the light is baked: the roof need not throw a shadow
    const night = look.U.night.value, e = w.camera; look_(e); guard('house', o => { o.inside?.(s); o.near?.(q.x, q.z); o.update?.(dt, e, night); }); guard('garden', o => { o.inside?.(s); o.update?.(dt, e, night); }); 
    if (shown) { guard('inn', o => o.update?.(dt, e, night)); const yardside = !k && q.z > HOUSE.veranda[3]; own.inn?.children.forEach(o => { if (o.name === 'room_north' || o.name === 'dishes') o.visible = !yardside; }); } // from the terrace you do not see the front room
    guard('crowd', o => { if (o.group) o.group.visible = wants < 34; o.update?.(dt, me, e, night); }); guard('play', o => o.update?.(dt, night));
  }

  return {
    update, group, P, at, took, part: n => P[n] || null, get inn() { return P.inn || null; }, get house() { return P.house || null; }, get garden() { return P.garden || null; }, get crowd() { return P.crowd || null; }, here: HERE, site, away: () => away(me), get inside() { return k; }, get room() { return room; }, get missing() { return [...missing]; }, get busy() { return !!guard('play', o => o.busy); }, get view() { return guard('play', o => o.view) || null; }, get ready() { return busy || Promise.resolve(); },
    get near() { if (here_ && rides.go && Math.hypot(me.x - here_.x, me.z - here_.z) < 1.9 && Math.abs(me.y - here_.y) < 1.5) { const home = here_ === RIDE.resto; return { id: home ? 'camp' : 'resto', d: 1, x: here_.x, z: here_.z, icon: 'home', label: X.t(home ? 'do.toCamp' : 'do.toResto'), use: () => { const to = home ? RIDE.camp : RIDE.resto; rides.go({ x: to.x, y: to.y, z: to.z + (home ? -2.4 : 2.4), yaw: home ? Math.PI : 0 }); } }; }
      const a = guard('play', o => o.near), b = guard('crowd', o => o.near); return a && b ? ((a.d ?? 1) <= (b.d ?? 1.4) ? a : b) : a || b || null; }, // { id, d, icon, label, use }
    hands(r) { guard('play', o => o.hands?.(r)); }, stop() { guard('play', o => o.stop?.()); }, pose(at_, x) { guard('play', o => o.pose?.(at_, x)); },
    where(n) { const h = HERE[n] || HERE.resto, p = plan.toWorld(h[0], plan.inRoom(h[0], h[1]) ? plan.FLOOR : 0, h[1]); return { ...p, yaw: h[2] + at.yaw }; },
    async first(p) { wants = away(p); if (wants < AWAY - 40) { await come(); } }, // you begin right there: then the walls are up before the curtain opens
    dispose() { closed = true; drop(); cloud.removeFromParent(); cloud.geometry.dispose(); far.traverse(o => o.geometry?.dispose()); away_?.dispose(); group.removeFromParent(); },
  };
}
