// THE DEMON CASTLE: how it looks. The ground (places/) says what stands where; here it becomes black stone, iron, wax and lava. What stands still is
// melted together by area, what moves is drawn as many at once, so the whole castle is about twenty strokes for the graphics card.
//   const K = createKeep({ w, list, lava })     builds a few milliseconds a picture; K.ready is true when all stands there, K.build() does it at once
//   K.update(dt, t, me, alpha)  every picture   K.gate(k)  0..1 the iron leaf goes up   K.inside(on)  you climb in the keep: its outer face is put away   K.root  K.count  K.dispose()
//   list: [{ look, x, y, z, yaw, hx, hz, h, r, s }]: the solids of the ground themselves, with look 'kp_...' (pieces.js, LOOKS). What you stand on: y = its top; all
//     else: its foot. s: the solid itself when it moves: px/cx, py/cy, pz/cz, pyaw/cyaw are read with alpha, s.show 0..1, s.warn 0..1 (its seams burn brighter), s.roll (a log)
//   lava: [{ x, y, z, hx, hz }], y = its surface
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { rng } from '../rules/rand.js';
import { SPRITE, createSprites } from '../wicks/light.js';
import { createLava } from './lava.js';
import { draw as plain, maker as make } from './pieces.js';
import { dress } from './stones.js';
const { PI, min, max, floor, hypot, abs, sin } = Math, CELL = 44, SLICE = 3, TREAD = .8, FIRES = 70;
const seed = o => rng(floor(abs(o.x * 131.7 + o.z * 71.3 + (o.y || 0) * 17.1)) + 7), clock = () => performance.now();

// Stone of the look, and what is brighter than white in its colour shines by itself, slowly up and down as coals do.
function burning(look, tag, { clear = false, ...o } = {}) { // clear: the haze does not take it (the fire of the mountain)
  const m = look.toon({ kind: 'stone', vertexColors: true, ...o }).clone(); if (clear) m.fog = false; if (m.sk) m.sk.brush = false; /* the painted brush makes slanting stripes on an upright wall in low light */ const first = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) { first.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  ${o.map ? 'vec3 kpT = pow( sampledDiffuseColor.rgb, vec3( 0.4545 ) ); float kpS = max( smoothstep( 0.55, 0.70, kpT.r - kpT.b ), smoothstep( 0.30, 0.45, kpT.g - kpT.r ) ); /* fire, or the pale green of Vesper */' : ''}
  if ( vColor.r > ${o.map ? '8.0' : '1.0'} ) { diffuseColor.rgb = vec3( 0.0 ); totalEmissiveRadiance += ( vColor.rgb - vec3( ${o.map ? '9.0' : '1.0'}, 1.0, 1.0 ) ) * ( 0.84 + 0.16 * sin( skTime * 1.1 + skW.x * 0.33 + skW.z * 0.27 ) ); }${o.map ? '\n  else if ( kpS > 0.0 ) { diffuseColor.rgb *= 1.0 - kpS; totalEmissiveRadiance += sampledDiffuseColor.rgb * min( vColor.rgb, vec3( 1.3 ) ) * kpS * ( 1.25 + 0.16 * sin( skTime * 1.1 + skW.x * 0.33 + skW.z * 0.27 ) ); }' : ''}`); };
  m.customProgramCacheKey = function () { return key.call(this) + (o.map ? '|keepart' : '|keep') + (clear ? '|clear' : ''); }; m.name = tag; return m;
}
const craterFire = (g, q) => { if (!q) return g; const p = g.attributes.position, I = g.index?.array || Array.from({ length: p.count }, (_, i) => i), o = []; for (let i = 0; i < I.length; i += 3) if ((p.getX(I[i]) - q.x) ** 2 + (p.getZ(I[i]) - q.z) ** 2 < 1225) o.push(I[i], I[i + 1], I[i + 2]); g.setIndex(o); return g; }; // of the mountain's own fire only what stands in the crater: what runs down is lava.js
export function createKeep({ w, list, lava = [], art = null, falls = [], springs = [], crater = null, rivers = [], edge = 0 }) { // art: the painted sheet and its models (stones.js), or null
  const maker = () => make(!!art), draw = (M, o, R) => dress(M, o, R, art) || plain(M, o, R);
  const root = new THREE.Group(), stone = burning(w.look, 'keep', art ? { map: art.map } : {}), L = lava.length ? createLava(w.look, lava, falls, { springs, rivers, edge, rich: art ? !art.low : false, floors: list.filter(o => !o.s && (o.hx || o.r) && /^kp_(slab|way|round|sink|grate|tile)$/.test(o.look)).map(o => ({ x: o.x, z: o.z, ...(o.hx ? { hx: o.hx, hz: o.hz } : { r: o.r }), calm: o.what === 'court' ? 1 : .4 })) }) : null, S = createSprites(w.scene, FIRES + 40), fires = [], sets = new Map(), made = [], treads = []; root.name = 'keep'; if (L) root.add(L.mesh); w.scene.add(root); S.mesh.name = 'keep-fire'; S.mesh.userData.first = false;
  const deep = o => { let y = null; for (const q of lava) if (abs(o.x - q.x) <= q.hx + 6 && abs(o.z - q.z) <= q.hz + 6 && q.y < (o.y || 0) + 1) y = max(y ?? -1e9, q.y); return y; };
  // ---- what stands still, area by area; what moves, by look and size
  const cells = new Map(), jobs = [], fine = [], back = []; let clear = null, lawn = false; let leaf = null, up = 0, was = -1, over = false, ready = false, stones = false;
  const keeps = [], lifts = list.filter(o => o.look === 'kp_lift');
  for (const o of list) {
    if (o.look === 'kp_keep') { keeps.push(o); continue; } if (o.look === 'kp_gate') leaf = o; if (o.look === 'kp_belt') { const n = max(2, Math.round(o.hz * 2 / TREAD)); treads.push({ o, n, t: o.hz * 2 / n }); }
    if (o.s) { const k = [o.look, o.hx, o.hz, o.h, o.r].map(v => typeof v === 'number' ? v.toFixed(2) : v || '').join(); let q = sets.get(k); if (!q) sets.set(k, q = { o, all: [] }); q.all.push(o); }
    else { const k = o.own || floor(o.x / CELL) + ',' + floor(o.z / CELL); /* own: seen from everywhere, so a stroke of its own */ cells.get(k)?.push(o) || cells.set(k, [o]); }
  }
  const put = (g, n, name) => { const q = n ? new THREE.InstancedMesh(g, stone, n) : new THREE.Mesh(g, stone); q.name = name; q.castShadow = false; q.receiveShadow = true; root.add(q); made.push(q); return q; };
  for (const l of cells.values()) { let M = null; l.forEach((o, i) => jobs.push(() => { if (!M) { M = maker(); if (art) M.fine = maker(); if (art && o.own === 'volcano') M.clear = maker(); } for (const q of [M, M.fine, M.clear]) q?.at(o.x, o.y || 0, o.z, o.look === 'kp_stair' ? 0 : o.yaw || 0); draw(M, o.deep || deep(o) === null ? o : { ...o, deep: (o.y || 0) - (o.h || 1) - deep(o) }, seed(o)); if (i === l.length - 1) { const h = lava.length ? min(...l.map(q => deep(q) ?? 1e9)) : 1e9; fires.push(...M.fires); const lit = h < 1e9 ? h : null, q = put(M.done(lit), 0, 'keep-stone'); q.matrixAutoUpdate = false; if (art && !o.own) { q.geometry.computeBoundingSphere(); back.push(q); } if (M.fine?.size) { const f = put(M.fine.done(lit), 0, 'keep-fine'); f.matrixAutoUpdate = false; fine.push(f); } if (M.clear?.size) { const f = put(craterFire(M.clear.done(null), crater), 0, 'keep-fire-far'); f.material = clear = burning(w.look, 'keep-clear', { map: art.map, clear: true }); f.matrixAutoUpdate = f.receiveShadow = false; } M = null; } })); }
  const moving = (g, n, name) => { const q = put(g, n, name); q.frustumCulled = false; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.setColorAt(0, white); q.instanceColor.setUsage(THREE.DynamicDrawUsage); return q; }, white = new THREE.Color(1, 1, 1);
  for (const q of sets.values()) jobs.push(() => { const M = maker(), h = deep(q.o), a = { ...q.o, cap: true }; M.at(0, 0, 0, 0); draw(M, a, seed(q.o)); q.mesh = moving(M.done(h === null ? null : h - q.o.y, 1.75), q.all.length, 'keep-move'); q.warn = q.all.map(() => -1); });
  for (const T of treads) { const k = T.o.hx.toFixed(2) + T.t.toFixed(2), q = treads.find(q => q.key === k); T.key = k; if (q) (q.more ||= [q]).push(T); else T.more = [T]; }
  for (const T of treads) if (T.more) jobs.push(() => { const M = maker(); draw(M, { look: 'kp_tread', hx: T.o.hx, t: T.t }, null); T.mesh = moving(M.done(), T.more.reduce((n, q) => n + q.n, 0), 'keep-belt'); });
  if (leaf) { const o = leaf; jobs.push(() => { const M = maker(); draw(M, { look: 'kp_leaf' }, null); leaf = put(M.done(), 0, 'keep-gate'); leaf.position.set(o.x, o.y || 0, o.z); leaf.rotation.y = o.yaw || 0; leaf.userData.y = o.y || 0; }); }
  let inside = false; const outer = [], inner = []; for (const o of keeps) for (const side of ['in', 'out']) jobs.push(() => { const M = maker(), h = deep(o); M.at(o.x, o.y || 0, o.z, o.yaw || 0); draw(M, { ...o, look: 'kp_keep' + side }, seed(o)); const q = put(M.done(h), 0, 'keep-' + side); q.matrixAutoUpdate = false; if (side === 'in') { q.receiveShadow = false; inner.push([q, o]); } /* on a round wall a shadow is only stripes */ if (side === 'out') { q.visible = !inside; outer.push(q); } });
  const work = ms => { const end = clock() + ms; while (jobs.length && clock() < end) jobs.shift()(); if (!jobs.length && !ready) { if (L && !stones) { stones = true; for (const q of made) if (/^keep-(stone|fine|out)$/.test(q.name)) L.stones(q.geometry.attributes.position.array); } while (L && !L.work()) if (clock() >= end) return; ready = true; cells.clear(); } };

  const m4 = new THREE.Matrix4(), e = new THREE.Euler(0, 0, 0, 'YXZ'), qu = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), sz = new THREE.Vector3(), c = new THREE.Color(), mixed = (a, b, k) => a === undefined ? b : a + (b - a) * k;
  function move(a, t) {
    for (const q of sets.values()) { if (!q.mesh) continue; let hot = false; const log = q.o.look === 'kp_log' || q.o.look === 'kp_hammer', r = q.o.look === 'kp_log' ? q.o.r || 0 : 0;
      for (let i = 0; i < q.all.length; i++) { const o = q.all[i], s = o.s, k = s.show === undefined ? (s.gone ? 0 : 1) : max(0, min(1, s.show)), x = mixed(s.px, s.cx ?? s.x, a), y = mixed(s.py, s.cy ?? s.y, a), z = mixed(s.pz, s.cz ?? s.z, a), yaw = mixed(s.pyaw, s.cyaw ?? s.yaw ?? 0, a) || 0;
        const roll = log ? (typeof s.roll === 'function' ? s.roll(t) : s.roll || 0) : 0; qu.setFromEuler(e.set(roll, yaw, 0)); v.set(x, y, z); if (roll) { sz.set(0, -r, 0).applyQuaternion(qu); v.y += -r - sz.y; v.x -= sz.x; v.z -= sz.z; } // it turns about its own middle, r under the top
        q.mesh.setMatrixAt(i, m4.compose(v, qu, k > .999 ? one : sz.setScalar(max(.0001, k)))); const h = min(1, max(0, s.warn || 0)); if (abs(h - q.warn[i]) > .01) { q.warn[i] = h; const b = 1 + .55 * h * (.75 + .25 * sin(t * 18)); q.mesh.setColorAt(i, c.setRGB(b, 1 + (b - 1) * .4, 1 + (b - 1) * .2)); hot = true; if (h) q.warn[i] = -1; } }
      q.mesh.instanceMatrix.needsUpdate = true; if (hot) q.mesh.instanceColor.needsUpdate = true; }
    for (const T of treads) { if (!T.mesh) continue; let i = 0; for (const { o, n, t: d } of T.more) { const go = (((t * (o.v ?? 1.5)) % d) + d) % d, yaw = o.yaw || 0; for (let j = 0; j < n; j++) { const u = -o.hz + ((j * d + go) % (o.hz * 2)) + d * .0; qu.setFromEuler(e.set(0, yaw, 0)); T.mesh.setMatrixAt(i++, m4.compose(v.set(o.x + sin(yaw) * u, o.y, o.z + Math.cos(yaw) * u), qu, one)); } } T.mesh.instanceMatrix.needsUpdate = true; }
  }
  const near = []; let next = 0;
  const stands = () => ready && root.visible && abs(root.position.y) < .5 && !made.some(q => !q.isInstancedMesh && !q.layers.mask); // the look hides what is not ready to be drawn (look.js, meet): no fire without its candle
  function burn(dt, t, me) { if (!stands()) { S.start(t); S.finish(); next = 0; return; } // the nearest fires, and a few sparks that rise from the lava round you
    if ((next -= dt) <= 0) { next = .4; near.length = 0; for (const f of fires) { const d = hypot(f[0] - me.x, f[2] - me.z) / (f[3] > .4 ? 2.4 : 1); if (d < 34) near.push([d, f]); } near.sort((a, b) => a[0] - b[0]); near.length = min(near.length, FIRES); }
    S.start(t); for (const [d, f] of near) { const k = min(1, (34 - d) / 6); S.put(SPRITE.flame, f[0], f[1], f[2], f[3], '#ff8a34', k); if (f[3] > .4) S.put(SPRITE.soft, f[0], f[1] + .3, f[2], f[3] * 4, '#ff5a1c', .5 * k); }
    if (L) for (let i = 0; i < 26; i++) { const u = (t * (.1 + i % 5 * .018) + i * .377) % 1, n = floor(t * (.1 + i % 5 * .018) + i * .377), x = me.x + ((i * 7.31 + n * 3.7) % 26) - 13, z = me.z + ((i * 4.17 + n * 5.9) % 26) - 13, y = deep({ x, y: me.y, z }); if (y === null || me.y - y > 26) continue; S.put(SPRITE.star, x + sin(t * 1.3 + i) * .6 * u, y + .2 + u * 7, z, .1 * (1 - u * .5), '#ff7a2a', min(1, u * 8) * (1 - u) * 1.2); }
    for (const o of lifts) { const d = hypot(o.x - me.x, o.z - me.z); if (d > 60) continue; const blow = !o.on || o.on(t) ? 1 : o.on(t + .8) ? .4 : .08 /* a jet in bursts: it glows before it comes */, r = o.r || 1.5, h = (o.h || 17) * (blow < 1 ? .16 : 1); for (let i = 0; i < 3; i++) S.put(SPRITE.column, o.x, o.y + h * i / 3.4, o.z, h * .115, '#ff6a24', .5 * blow); for (let i = 0; i < 12; i++) { const u = (t * .32 + i / 12) % 1, a = i * 2.4 + t * .9; S.put(SPRITE.star, o.x + sin(a) * r * .7, o.y + u * h, o.z + Math.cos(a) * r * .7, .16, '#ffb060', min(1, u * 6) * min(1, (1 - u) * 5) * blow); } }
    S.finish();
  }
  return {
    root, stone, painted: !!art, lawn(on) { lawn = on; } /* you stand before the gate: what lies far behind it is not drawn */, get ready() { return ready; }, get stands() { return stands(); }, get count() { let n = 0; for (const q of made) n += q.geometry.attributes.position.count / 3 * (q.count ?? 1); return { meshes: made.length + (L ? 1 : 0) + 1, triangles: n + lava.length * 2 }; },
    build() { work(1e9); return this; }, inside(on) { inside = !!on; for (const q of outer) q.visible = !inside; }, gate(k) { up = max(0, min(1, k)); },
    update(dt, t, me, alpha = 1) { if (over) return; if (!ready) work(SLICE); L?.update(t, me); for (const f of fine) { const b = f.geometry.boundingSphere; f.visible = hypot(b.center.x - me.x, b.center.z - me.z) < b.radius + (lawn ? 20 : art?.low ? 44 : 62); } for (const [q, o] of inner) q.visible = hypot(o.x - me.x, o.z - me.z) < (art ? 45 : 90); /* from far off you see nothing through its door */ for (const q of back) { const b = q.geometry.boundingSphere; q.visible = !lawn || hypot(b.center.x - me.x, b.center.z - me.z) < b.radius + 40; } move(alpha, t); if (leaf?.isMesh && was !== up) { was = up; leaf.position.y = leaf.userData.y + up * 5.4; } burn(dt, t, me); },
    dispose() { over = true; jobs.length = 0; for (const q of made) { q.geometry.dispose(); q.dispose?.(); } root.removeFromParent(); stone.dispose(); clear?.dispose(); L?.dispose(); S.dispose(); },
  };
}
