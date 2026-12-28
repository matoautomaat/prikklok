// CLOUD GARDEN: what you do not see is not drawn. A third to half of all drawings in a view were things behind a tree, behind a hill or under the ground:
// in the picture, so three.js draws them, and yet not one dot of them ends up on the screen. The graphics card knows that: we ask it.
//   const N = createUnseen(renderer, { on: () => may we ask now, dots: () => how coarse a far thing may be, in points of the screen })
//   N.begin(camera, height, calm, film) before the picture (height: of the screen, in points; calm: there is time to make simpler forms; film: a great spell is shown, the lens moves all the time and bodies stand beside it), N.end() after it     N.left: how many were left out in the last one
// Every thing apart is asked now and then, together with drawing it: did one dot of you get through? No: then it is left out until you have moved a bit, and it is
// drawn (and asked) again. What comes back into the picture is always drawn at once. The answer comes a picture or two later, never do we wait for it.
// In the same place: what is only a speck is left out, and what is far gets its simpler form (lighter.js). Nobody who owns such a thing has to know.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { simplify, pick, fit, keep, ours, createSlicer, wide, squares, FINE } from './lighter.js'; import { request } from './thin.js'; import { shut } from './covered.js'; import { createOutside } from './outside.js'; // FILM WEIGHT

export const RULE = { near: 9, ask: 8, hide: 20, step: .6, far: .045, turn: .99996, sure: 2, speck: 5, deep: 8, nap: [6, 3], still: [.995, .999] }; // near: metres in which nothing is left out; ask: pictures between two questions; hide: most pictures left out in a row; step: metres you may move meanwhile, far: and for every metre it is away that much more; turn: cosine of what you may turn (half a degree) for what lies on the edge of the picture; sure: no's in a row before we believe it; speck: points on the screen; deep: after so many no's in a row it is asked only every nap pictures, and not drawn while the answer is on its way: the turtle under your land always (7 to 13 thousand triangles in most pictures of the fair, and not one dot of them to be seen), the rest (a house behind a house) in a heavy picture only; still: and only while the lens hardly turns, so nothing comes late at the edge
const HEAVY = 80000; // triangles of the last picture
const HOUSE = /^(garden|house):/; const TURTLE = /^lt_/, FACE = /^lt_head/; // the turtles under the lands: they hardly move, so how far off they are is known well enough. The head of the one under you is painted finely: a coarse form pulls light streaks over it
const NONE = 1 << 30; // the layer in which look.js tries new things out
const SOFT = new Set(['alive:flat', 'dragons:soft', 'home light', 'wonders:shine', 'village spots', 'finds light', 'rainbow', 'giant:veils', 'mist_up', 'glass']); // light and shade that lie still: these may be asked as well

// may it be asked: one plain, solid thing of the scenery. Not who moves by bones (but the turtles under the lands), not smoke and sparks (they may flash up at any moment), not the big batches and the meadow (they know themselves what is in view, and what is in them changes as you turn)
export const askable = o => (!!o.isMesh || !!o.isPoints) && (!o.isSkinnedMesh || TURTLE.test(o.name)) && !o.isBatchedMesh && !Array.isArray(o.material) && (!o.material.transparent && !o.geometry.isInstancedBufferGeometry || SOFT.has(o.name)) && o.material.depthTest !== false && o.userData.always !== true;
// pure: what to do with one thing in this picture. s: its state, n: the number of the picture. -> 'draw', 'ask' or 'skip'
export function decide(s, n, moved, wait, nap = 0) { // nap: pictures it may sleep once it was hidden for long
  if (s.last !== n - 1) { s.no = 0; s.gone = false; s.at = n + s.id % RULE.ask - RULE.ask; } // it was out of the picture: seen until we know better
  s.last = n; if (nap && s.gone && s.no >= RULE.deep && (wait || n - s.at < nap)) return 'skip'; if (wait) return 'draw'; // drawn while the answer is on its way, so it never flickers
  if (s.gone && !moved && n - s.at < RULE.hide - s.id * 5 % 13) return 'skip'; // not all in the same picture: together they were 20 thousand triangles, one picture in twenty
  if (s.gone || s.no || n - s.at >= RULE.ask) { s.at = n; return 'ask'; } return 'draw';
}

export function places(o, v) { if (!o.isInstancedMesh || o.count > 64) return v; const a = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { v.x += a[i * 16 + 12]; v.y += a[i * 16 + 13] + 1; v.z += a[i * 16 + 14]; } return v; }

// FILM WEIGHT: the turtle under the land while a film is on. The lens never rests, so asking again after every step means: always drawn. Asked at every cut (drawn until the answer is there), and after
// that only now and then, one picture long. cut: the picture in which the lens jumped.
// turn: { n, heavy }, one for all of its parts: what was hidden comes back to be asked one part in a picture, and not in the heaviest pictures (up to two seconds later, a cut never waits)
export function inFilm(s, n, cut, turn = {}) {
  const free = () => turn.n === n ? false : (turn.n = n, true);
  if (s.last !== n - 1) return decide(s, n, true, s.wait); s.last = n; if (s.wait) return s.gone && s.at > cut ? 'skip' : 'draw'; if (s.gone && s.at >= cut && n - s.at < RULE.hide * (turn.heavy ? 3 : 1)) return 'skip'; if (s.gone && !free()) return 'skip'; if (s.gone || s.no || s.at < cut || n - s.at >= RULE.ask) { s.at = n; return 'ask'; } return 'draw';
}

export function createUnseen(renderer, { on = () => true, dots = () => 1.2, ask = () => null, heavy = () => false, rooms = dots } = {}) { // rooms: dots in the restaurant, that has its own measure: what a heavy picture may lose far away (reach.js: thrift) is not taken from it too · ask: the one (thin.js) that makes the simpler forms, beside the game
  const gl = renderer.getContext(), draw = renderer.renderBufferDirect, states = new WeakMap(), asked = [], free = [], V = new THREE.Vector3(), eye = new THREE.Vector3(), dir = new THREE.Vector3(), M = new THREE.Matrix4(), F = new THREE.Frustum(); let cam = null, film = false, cut = 0, was = null, turn = { n: 0, heavy: false }, n = 0, ids = 0, left = 0, live = false, zoom = 400, size = 1.2;
  if (!gl.createQuery || !draw) return { begin() {}, end() {}, get left() { return 0; }, dispose() {} };
  const out = createOutside(), S = createSlicer(renderer), ANY = gl.ANY_SAMPLES_PASSED_CONSERVATIVE, todo = [], painted = new WeakSet(), bare = new WeakSet(), blank = new WeakSet(), sizes = new WeakMap(); // bare: it may only be cut in squares, its corners stay
  const of = o => { let s = states.get(o); if (!s || s.m !== o.material) states.set(o, s = { m: o.material, ok: askable(o), id: ids++, last: -9, at: 0, no: 0, gone: false, wait: false, eye: new THREE.Vector3(), dir: new THREE.Vector3(), own: new THREE.Vector3(), d: 0, r: 0, scale: 1, t: -99, tiny: false, edge: true }); return s; };
  // the legs of the turtle under your feet lie all round you, and yet each of them is far off: so per handful of triangles. It moves a little: measure() keeps some room for that
  const parcels = new WeakMap(), L = new THREE.Vector3(), I4 = new THREE.Matrix4(); function nearest(o, g) {
    let l = parcels.get(g); if (!l) { parcels.set(g, l = []); const P = g.attributes.position, I = g.index, n = Math.min(I ? I.count : P.count, g.userData.lite?.full > 0 ? g.userData.lite.full : 1e9); for (let i = 0; i < n; i += 48) { const b = new THREE.Box3(); for (let k = i; k < Math.min(n, i + 48); k++) b.expandByPoint(L.fromBufferAttribute(P, I ? I.getX(k) : k)); l.push(b); } }
    L.copy(eye).applyMatrix4(I4.copy(o.matrixWorld).invert()); let d = 1e9; for (const b of l) d = Math.min(d, b.distanceToPoint(L)); return d;
  }
  function measure(o, s) { // how far off, how big. Of many of one thing: the nearest. Now and then is enough
    const v = o.isInstancedMesh ? o.instanceMatrix.version : 0; if (n - s.t < 6 + s.id % 4 && s.v === v) return; s.t = n; s.v = v; const g = o.geometry; s.d = 0; s.r = 99; if (o.isSkinnedMesh && !TURTLE.test(o.name) || o.isPoints) return; if (!g.boundingSphere) { if (!g.attributes.position?.array?.length) return; g.computeBoundingSphere(); }
    const b = g.boundingSphere; if (!o.isInstancedMesh) { s.scale = o.matrixWorld.getMaxScaleOnAxis(); s.r = b.radius * s.scale; s.d = V.copy(b.center).applyMatrix4(o.matrixWorld).distanceTo(eye) - s.r; if (s.d < 0 && o.isSkinnedMesh) s.d = nearest(o, g) * s.scale - s.r * .06; s.by = 0; const l = g.userData.lite?.cuts; if (s.d < 0 && l) { s.by = 1e9; L.copy(eye).applyMatrix4(I4.copy(o.matrixWorld).invert()); for (const c of l) s.by = Math.min(s.by, c.box.distanceToPoint(L) * s.scale); } return; } // by: a garden round the house you are in is wide, but its nearest square is a few steps off
    if (o.count > 64) return; s.d = 1e9; s.r = 99; for (let i = 0; i < o.count; i++) { M.fromArray(o.instanceMatrix.array, i * 16).premultiply(o.matrixWorld); const k = M.getMaxScaleOnAxis(); if (k < .001) continue; s.scale = k; s.d = Math.min(s.d, V.copy(b.center).applyMatrix4(M).distanceTo(eye) - b.radius * k); }
  }
  // it went somewhere itself, a train that comes from behind a house. Of one thing in many places (the trees of a kind): the places together, for there are only those in the picture, and one that has just come in is not hidden because the others were
  const W = new THREE.Vector3(), spot = (o, v) => places(o, v.setFromMatrixPosition(o.matrixWorld)), went = (o, s) => { spot(o, W); return Math.abs(W.x - s.own.x) + Math.abs(W.y - s.own.y) + Math.abs(W.z - s.own.z) > .5; };
  // not wholly in the picture: then turning a little may bring it in. Of what stands in many places we do not know
  function rim(o, s) { if (!o.frustumCulled || o.isInstancedMesh || o.isSkinnedMesh || !(s.r > 0)) return true; const b = o.geometry.boundingSphere; if (!b) return true; V.copy(b.center).applyMatrix4(o.matrixWorld); for (let i = 0; i < 4; i++) if (F.planes[i].distanceToPoint(V) < s.r * 1.05) return true; return false; }
  const B = new THREE.Vector3(); function alive(o, g, m, mine) { // how coarse somebody may be, in metres of the model. Finer than a thing: you look at faces
    if (!ask() && !g.userData.lite || Object.hasOwn(o, 'onBeforeRender') || !g.attributes.position?.array?.length) return 0; if (!g.boundingSphere) g.computeBoundingSphere(); const k = o.matrixWorld.getMaxScaleOnAxis() || 1; if (!mine) return .03 / k; B.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); const d = B.distanceTo(eye) - 1;
    if (!g.userData.lite && ask() && todo.length < 40 && !m.isShaderMaterial && fit(g) && !todo.includes(g)) { sizes.set(g, k); todo.push(g); if (m.map) painted.add(g); if (m.alphaTest) bare.add(g); } return d > 2.5 ? d / zoom * size * .45 / k : 0; }
  let seer = null; const sliced = (g, o, m) => S && g.userData.lite?.cuts && (g.userData.sections || g.drawRange.start === 0 && g.drawRange.count === g.userData.lite.full) && o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.frustumCulled && !m.wireframe && !g.isInstancedBufferGeometry;
  function put(self, c, scene, g, m, o, group, s, room, parts = false) { // in the simplest form that looks the same from here
    if (sliced(g, o, m)) { if (seer !== c || c !== cam) S.view(seer = c); return S.draw(o, g, s ? (g.attributes.aL || HOUSE.test(o.name) ? rooms() * 1.7 : size) / zoom /* the restaurant: small things close together, most of it behind a window or a hedge. Within six metres all of it stays whole (lighter.js: NEAR) */ : 0, s ? 0 : room, () => draw.call(self, c, scene, g, m, o, group), parts); } // of something wide only what is in view, and each part as fine as it is near
    const f = g.userData.lite && room > 0 ? pick(g, room) : null; if (!f) return draw.call(self, c, scene, g, m, o, group);
    const r = g.drawRange, a = r.start, b = r.count; r.start = f.start; r.count = f.count; try { draw.call(self, c, scene, g, m, o, group); } finally { r.start = a; r.count = b; }
  }
  renderer.renderBufferDirect = function (c, scene, g, m, o, group) {
    if (!group) ours(g);
    if (!group) keep(g);
    if (live && g.drawRange.count === 0 && !group) { if (blank.has(o)) return; blank.add(o); } // nothing in it now (rain on a dry day): once, so its paint is ready, and then not until there is something
    if (!live || group || c.layers.mask & NONE) return draw.call(this, c, scene, g, m, o, group);
    if (film && o.isSkinnedMesh && c === cam && !TURTLE.test(o.name) && !(c.layers.mask & o.layers.mask & ~1) && out(o)) { left++; return; } // FILM WEIGHT: beside or behind the lens
    if (o.isSkinnedMesh && !TURTLE.test(o.name)) return put(this, c, scene, g, m, o, group, null, alive(o, g, m, c === cam)); // who moves by bones, a person: always drawn, and in a form as fine as it is near
    if (c !== cam) return put(this, c, scene, g, m, o, group, null, m.isMeshDepthMaterial && !o.isSkinnedMesh ? g.userData.shade || .1 : 0); // a shadow is coarse of itself; userData.shade: the maker of a thing says how coarse its own may be, in metres
    const s = m === o.material ? of(o) : null; if (!s?.ok) return draw.call(this, c, scene, g, m, o, group); measure(o, s);
    if (S?.room && s.r > 0 && s.r < 99 && o.frustumCulled && !o.isInstancedMesh && g.boundingSphere && S.walled(V.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld), s.r)) { s.last = n; left++; return; }
    if (s.r < 3 && s.d > 12) { const px = 2 * s.r / (s.d + s.r) * zoom; s.tiny = px < RULE.speck * (s.tiny ? 1.25 : 1); if (s.tiny) { s.last = n; left++; return; } } else s.tiny = false;
    const room = s.d > (s.r < 2.5 ? 2.5 : 6) && (!o.isSkinnedMesh || TURTLE.test(o.name)) && !o.isPoints ? s.d / zoom * size * (s.d > (s.r < 2.5 ? 16 : FACE.test(o.name) ? 250 : 9) ? 1 : .6) / s.scale : 0; /* what you carry too, but finer: it is near. Small things stay finer for longer: that costs little, and you look at them */ if (!g.userData.lite && (room && s.d > 14 && todo.length < 40 || s.d <= 14 && !o.isSkinnedMesh && !o.isInstancedMesh && o.isMesh && todo.length < 60 && broad(g, s.scale)) && (!m.isShaderMaterial || m.userData.still) && (!m.map || g.attributes.uv && !m.transparent && !m.alphaTest || !m.transparent && broad(g, s.scale)) && fit(g) && !todo.includes(g)) { sizes.set(g, s.scale); if (o.isSkinnedMesh) whole.add(g); /* drawn in one piece, so its squares need not fit */ if (m.isShaderMaterial && !(ask() && g.attributes.aL) || m.alphaTest) bare.add(g); /* aL: the rooms of the restaurant, the light lies in their corners; thin.js looks at that too */ s.d <= 14 ? todo.unshift(g) : todo.push(g); if (m.map) painted.add(g); }
    const what = s.d < RULE.near && s.r < 12 ? (s.last = n, s.gone = false, s.no = 0, 'draw') : film && TURTLE.test(o.name) ? (s.moved = true, inFilm(s, n, cut, turn)) : decide(s, n, s.moved = s.eye.distanceTo(eye) > Math.max(RULE.step, TURTLE.test(o.name) ? 3 : Math.min(s.d * RULE.far, 1.2)) || s.edge && s.dir.dot(dir) < RULE.turn || went(o, s), s.wait, o.isSkinnedMesh ? s.dir.dot(dir) > RULE.still[0] ? RULE.nap[0] : 0 : heavy() && !went(o, s) && s.dir.dot(dir) > RULE.still[1] ? RULE.nap[1] : 0);
    if (what === 'skip') { left++; return; }
    if (what === 'draw') return put(this, c, scene, g, m, o, group, s, room, true); // and which squares of it are hidden (covered.js)
    const q = free.pop() || gl.createQuery(), blind = s.gone && !s.moved; s.wait = true; /* blind: it was hidden from this very spot, is it still? Then without colour and as coarse as it gets: large things behind a wall cost up to 20 thousand triangles in one picture */ s.eye.copy(eye); s.dir.copy(dir); s.edge = rim(o, s); spot(o, s.own); gl.beginQuery(ANY, q); if (blind) { const b = renderer.state?.buffers; b?.color.setMask(m.colorWrite); b?.depth.setMask(m.depthWrite); shut(gl); } /* first as three.js wants it for this paint: else it opens it again itself, after somebody without colour */ try { if (blind) put(this, c, scene, g, m, o, group, null, 1e9); else put(this, c, scene, g, m, o, group, s, room); } finally { gl.endQuery(ANY); if (blind) shut(gl, m); } asked.push({ q, s });
  };
  const whole = new WeakSet(), known = new WeakMap(), broad = (g, scale) => { let b = known.get(g); if (b === undefined) known.set(g, b = !!g.attributes.position?.array?.length && !g.isInstancedBufferGeometry && wide(g, scale)); return b; };
  // what may be hidden comes after what hides it
  const late = o => { const s = of(o); return s.ok ? (s.d > 40 ? 3 : s.d > 14 || s.by > 1.5 ? 2 : 1) : 0; }; // and what is far after what is near: the turtles in the sky after the wall of the room you stand in
  renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || late(a.object) - late(b.object) || a.material.id - b.material.id || (a.materialVariant || 0) - (b.materialVariant || 0) || a.z - b.z || a.id - b.id);
  let job = null, away = 0; const ripe = []; // away: how many are being worked on elsewhere; ripe: what came back
  const work = () => { const end = performance.now() + 1.2; do { if (!job) { const r = ripe.shift(); if (r) { const [g, lists] = r; g.userData.lite = undefined; if (!fit(g)) continue; job = simplify(g, [], undefined, painted.has(g), sizes.get(g), lists); continue; }
    const g = todo.shift(); if (!g) return; if (!fit(g)) continue; const f = ask(); if (f && !bare.has(g) && (!g.userData.sections || g.index)) { const was = g.index, o = { painted: painted.has(g), scale: sizes.get(g) || 1 }; g.userData.lite = { full: -1, forms: [] }; away++; (g.userData.sections || wide(g, o.scale) && !whole.has(g) ? f.parts(g, FINE, g.userData.sections, o, wide(g, o.scale) ? (I, at, n) => squares(I, at, n, g.attributes.position, o.scale) : null) : f.ask(request(g, FINE, o))).then(l => { away--; if (g.index === was) ripe.push([g, l.map(q => ({ cell: q.cell, list: q.idx || q.list, ends: q.ends, squares: q.squares }))]); }); continue; } job = simplify(g, bare.has(g) ? [] : undefined, undefined, painted.has(g), sizes.get(g)); } if (job.next().done) { job = null; return; } } while (performance.now() < end); }; // a moment a picture
  return {
    off: false, // to compare: everything is drawn, as before
    whole: false, // to compare: in a film too, who stands outside the picture is drawn (tests/sky/tools/film-weight.cjs)
    hurry() { while (job || todo.length || ripe.length) work(); }, // all that waits, now: for the measuring scripts
    set room(r) { if (S) S.room = r; }, // { box, holes }: the walls round you, see lighter.js
    get left() { return left; }, get waiting() { return todo.length + ripe.length + away + (job ? 1 : 0); },
    begin(camera, height = 390, calm = false, movie = false) {
      let k = 0; for (const a of asked) { if (!gl.getQueryParameter(a.q, gl.QUERY_RESULT_AVAILABLE)) { asked[k++] = a; continue; } const seen = gl.getQueryParameter(a.q, gl.QUERY_RESULT), s = a.s; free.push(a.q); s.wait = false; if (seen) { s.no = 0; s.gone = false; } else if (++s.no >= RULE.sure) s.gone = true; } asked.length = k;
      turn.heavy = renderer.info?.render.triangles > HEAVY; live = !this.off && on(); film = movie && !this.whole; cam = camera; seer = null; n++; left = 0; size = dots(); zoom = height / 2 / Math.tan(camera.fov * Math.PI / 360); eye.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(dir); F.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); if (film) { out.begin(F.planes); if (!was) was = { eye: eye.clone(), dir: dir.clone(), n: -9 }; if (was.n !== n - 1 || was.eye.distanceTo(eye) > 1.5 || was.dir.dot(dir) < .95) cut = n; was.eye.copy(eye); was.dir.copy(dir); was.n = n; } if (S?.room) S.view(seer = camera); S?.cover?.begin(eye); if (!live) S?.cover?.end(); if (live && calm && (job || todo.length || ripe.length)) work();
    },
    end() { live = false; S?.cover?.end(renderer.info.render.calls); },
    dispose() { live = false; todo.length = 0; job = null; renderer.renderBufferDirect = draw; S?.dispose(); for (const a of asked) gl.deleteQuery(a.q); for (const q of free) gl.deleteQuery(q); asked.length = free.length = 0; },
  };
}
