// WOLKENTUIN, the mountain of the giants: THE HORNED KINGDOM 牛角王国 as you see it: the ground with its roads, the wall, the great gate, the river of lava and the bridges over it.
// Measures: places/bull_land.js, so you always stand on what you see. The pieces are those of the Horned Gate and of the long road (art/sky/forge/horngate.py, cowroad.py): one herd built it all.
//   const B = createKingdom(X)      B.update(dt, room) once a picture      B.lights()      B.dispose()          fetched by echo/peak.js when you come near
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import * as L from '../../places/bull_land.js';
import { loadGate } from '../peak_gate_models.js';
import { loadRoad } from '../cowroad_far.js';
import { together } from '../peak_gate.js';
import { createBed } from '../keep/lava.js';
import { pieces } from '../pieces.js';
import { flatter } from './flat.js';
import { createHouses } from './houses.js';
import { createPeople } from './people.js';
const { PI, sin, cos, min, max, abs, hypot, floor, ceil, round, atan2 } = Math, some = n => { const q = sin(n * 127.1 + 3.7) * 43758.5453; return q - floor(q); };
const O = new THREE.Object3D(); O.rotation.order = 'YXZ';
export const at = (x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx) => { O.position.set(x, y, z); O.rotation.set(0, yaw, 0); O.scale.set(sx, sy, sz); O.updateMatrix(); return O.matrix.clone(); };

// ---- the ground: squares of two metres, finer where it slopes; roads and squares are paved, the rest is red earth and ash
const seg = (x, z, pts) => { let d = 1e9; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, e] = pts[i + 1], u = c - a, v = e - b, k = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); d = min(d, hypot(x - a - u * k, z - b - v * k)); } return d; };
export const roadAt = (x, z) => { let d = 1e9; for (const k in L.ROADS) { const r = L.ROADS[k]; d = min(d, seg(x, z, r.pts) - r.w); } return min(d, hypot(x - L.SQUARE.x, z - L.SQUARE.z) - L.SQUARE.r, max(abs(x - L.PARADE.x) - L.PARADE.hx, abs(z - L.PARADE.z) - L.PARADE.hz)); };
// red: how near a road is (1 on it), green: ash, blue: the black rock beside the lava. The paint below makes stones and earth of it
export function* ground(land, low) {
  const P = [], C = [], I = [], id = new Map(), cells = new Map(), xs = []; for (let x = 262; x < 398; x += x > 316 && x < 353 ? 1 : 1.5) xs.push(x);
  const S = 1.5, n = Math.round(184 / S), edge = (x, z) => { const q = land.sd(x, z); if (q <= 0) return [x, z]; const e = .05, gx = (land.sd(x + e, z) - land.sd(x - e, z)) / (2 * e), gz = (land.sd(x, z + e) - land.sd(x, z - e)) / (2 * e); return [x - gx * q, z - gz * q]; };
  const point = (i, j) => { const k = i * 1000 + j; let v = id.get(k); if (v !== undefined) return v; const [x, z] = edge(xs[i], -92 + j * S), r = roadAt(x, z), lip = abs(x - L.RIVER.x) < 4.2 && !L.BRIDGES.some(b => abs(z - b.z) < b.half); id.set(k, v = P.length / 3); P.push(x, L.kingTop(x, z), z); C.push(lip ? 0 : max(0, min(1, .5 - r / 1.8)), .5 + .5 * sin(x * .11 + 1.7 * sin(z * .07)) * cos(z * .13), lip ? 1 : 0); return v; };
  for (let i = 0; i + 1 < xs.length; i++) { for (let j = 0; j < n; j++) { const s = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, b]) => land.sd(xs[a], -92 + b * S)); if (s.every(v => v > 0)) continue; const a = point(i, j), b = point(i, j + 1), c = point(i + 1, j + 1), d = point(i + 1, j); I.push(a, b, c, a, c, d); if (low) cells.set(i * 1000 + j, [a, b, c, d]); } if (i % 8 === 0) yield; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); /* the light of the fine net stays on every corner */
  if (low) { yield; g.setIndex(flatter(P, C, (i, j) => cells.get(i * 1000 + j), xs.length - 1, n)); } return g;
}
// the paint of that ground, worked out in the picture itself from the place in the world: flagstones on the roads, red earth with pebbles and ash beside them. No cloth to fetch
function groundPaint(look) {
  const m = look.toon({ kind: 'stone', vertexColors: true }), first = m.onBeforeCompile, key = m.customProgramCacheKey; m.name = 'king ground'; m.customProgramCacheKey = function () { return key.call(this) + '|kingground'; };
  m.onBeforeCompile = function (p, r) { first.call(this, p, r); p.vertexShader = 'varying vec3 kgP;\n' + p.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n kgP = position;');
    p.fragmentShader = `varying vec3 kgP;
      float kgH( vec2 q ) { vec3 v = fract( q.xyx * 0.1031 ); v += dot( v, v.yzx + 33.33 ); return fract( ( v.x + v.y ) * v.z ); }
      float kgN( vec2 q ) { vec2 i = floor( q ), f = q - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( kgH( i ), kgH( i + vec2( 1, 0 ) ), f.x ), mix( kgH( i + vec2( 0, 1 ) ), kgH( i + vec2( 1, 1 ) ), f.x ), f.y ); }
      ` + p.fragmentShader.replace('#include <color_fragment>', `
      { vec2 q = kgP.xz; float far = length( vViewPosition ), fine = 1.0 - smoothstep( 22.0, 60.0, far ), a = kgN( q * 0.35 ), b = kgN( q * 1.7 + 9.0 ), c = kgN( q * 7.0 + 3.0 );
        vec3 earth = mix( vec3( 0.205, 0.098, 0.068 ), vec3( 0.300, 0.165, 0.105 ), a * 0.7 + 0.3 * b ); earth = mix( earth, vec3( 0.115, 0.092, 0.105 ), smoothstep( 0.35, 0.95, vColor.g * 0.75 + 0.45 * b ) * 0.75 ); earth *= 0.86 + 0.28 * mix( 0.5, c, fine ); earth *= 1.0 - 0.35 * fine * smoothstep( 0.80, 0.90, kgN( q * 3.1 + 21.0 ) );
        vec2 s = q + 0.22 * vec2( kgN( q * 0.9 ) - 0.5, kgN( q * 0.9 + 7.0 ) - 0.5 ); float row = floor( s.y / 0.95 ), u = s.x / 1.35 + 0.5 * mod( row, 2.0 ) + 0.3 * kgH( vec2( row, 4.0 ) ), v = s.y / 0.95 - row, col = floor( u ), h = kgH( vec2( col, row ) ); u -= col; float e = min( min( u, 1.0 - u ) * 1.35, min( v, 1.0 - v ) * 0.95 );
        vec3 flag = mix( vec3( 0.225, 0.205, 0.235 ), vec3( 0.345, 0.315, 0.345 ), h ); flag *= 0.88 + 0.24 * mix( 0.5, b * 0.6 + c * 0.4, max( fine, 0.3 ) ); flag *= 1.0 - 0.62 * ( 1.0 - smoothstep( 0.015, 0.075, e ) ) * ( 0.35 + 0.65 * fine );
        float k = smoothstep( 0.30, 0.56, vColor.r + 0.34 * ( kgH( vec2( col, row ) + 5.0 ) - 0.5 ) ); vec3 o = mix( earth, flag, k ); o = mix( o, vec3( 0.055, 0.040, 0.048 ) * ( 0.8 + 0.6 * b ), vColor.b ); diffuseColor.rgb = o; }`); };
  return m;
}
// what hangs under the town: one broad rock, so that it does not float like a sheet
function under() { const P = [], C = [], c = new THREE.Color(), n = 22, ring = (r, y, k) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, q = r + 5 * (some(i * 3.1 + k) - .5); return [335 + sin(a) * q * .8, y - 4 * some(i * 1.7 + k), cos(a) * q]; }), R = [ring(84, -9, 1), ring(70, -24, 2), ring(40, -40, 3), ring(12, -54, 4)]; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const t of [[R[k][i], R[k + 1][i], R[k][j]], [R[k][j], R[k + 1][i], R[k + 1][j]]]) { c.set([0x4a4048, 0x3f3640, 0x332c36][k]).multiplyScalar(.9 + .2 * some(i + k * 9)); for (const p of t) { P.push(...p); C.push(c.r, c.g, c.b); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }

export function createKingdom(X) {
  const { C, w } = X, me = X.me, low = w.tier === 'low', root = new THREE.Group(), own = [], jobs = []; root.name = 'kingdom'; w.scene.add(root); let gone = false, T = 0, floor0 = false, shown = 0; const base = new THREE.Group(); base.name = 'kingdom ground'; base.userData.first = 2; w.scene.add(base); /* apart, for what belongs together is shown together (look.js): the ground does not wait for the last lantern */
  const stone = w.look.toon({ kind: 'stone', vertexColors: true, side: THREE.DoubleSide }), mesh = (g, m, name, shade = true) => { const o = new THREE.Mesh(g, m); o.name = 'king ' + name; o.receiveShadow = true; o.castShadow = shade; root.add(o); own.push(g); return o; }; const earth = groundPaint(w.look); own.push(stone, earth);
  jobs.push((function* () { const g = yield* ground(C.king.land, low); for (const q of low ? pieces(g, (x, y, z) => floor((x - 262) / 46) * 100 + floor((z + 92) / 46)) : [g]) base.add(mesh(q, earth, 'ground', false)); floor0 = true; shown = 0; base.add(mesh(under(), stone, 'rock', false)); })());
  const { RIVER: R } = L, bed = createBed(w.look, { x: R.x, y: R.y, z: 0, r: .1, rivers: [Array.from({ length: 25 }, (_, i) => [R.x + .25 * sin(i * 1.3), R.y + (i === 0 || i === 24 ? -.2 : 0), -86 + i * 7.17, R.half + .5, 0, 0])] }); bed.mesh.name = 'king lava'; root.add(bed.mesh);
  // ---- the daughter carries the town: her neck goes under it
  let bent = null; const bend = () => { const h = w.scene.getObjectByName('turtle_young')?.getObjectByName('lt_head'), n = h?.skeleton?.bones[2]; if (!n || bent) return; const d = 26; n.position.y -= d; if (h.boundingSphere) h.boundingSphere.center.y -= d; bent = () => { n.position.y += d; if (h.boundingSphere) h.boundingSphere.center.y += d; }; };
  const packs = [], far = [], solid = (g, paint, name) => { const o = mesh(g, paint, name); if (w.tier !== 'high') g.userData.shade = .4; w.opens?.(o); return o; };
  Promise.all([loadGate(w.look), loadRoad(w.look)]).then(([H, R2]) => {
    if (gone) { H.dispose(); R2.dispose(); return; } packs.push(H, R2);
    jobs.push((function* () {
      // the wall, in lengths of six metres: near ones whole, the others light. Each side is a thing of its own, so what lies behind you is not drawn
      const W = 6.4, parts = new Map(), lay = (k, G, n, m) => { const l = parts.get(k) || parts.set(k, { H: [], R: [] }).get(k); l[G === H ? 'H' : 'R'].push([G.geo(n, true), m]); };
      L.WALLS.forEach(([x, z, hx, hz], i) => { const side = hz > hx, l = 2 * max(hx, hz), n = max(1, round(l / W)), yaw = side ? (x < 335 ? PI / 2 : -PI / 2) : z < 0 ? 0 : PI; for (let k = 0; k < n; k++) { const q = l * ((k + .5) / n - .5), X0 = x + (side ? 0 : q), Z0 = z + (side ? q : 0), key = `wall ${side ? (x < 335 ? 'w' : 'e') : z < 0 ? 'n' : 's'}${floor((side ? Z0 + 100 : X0 - 240) / 58)}`, y = L.kingTop(X0, Z0);
        lay(key, R2, 'court_wall', at(X0, y, Z0, yaw, l / n / 5.8, (L.TOP - y) / 10.3, 1.25)); if (k % 3 === 1) lay(key, H, 'banner', at(X0 + (side ? (x < 335 ? 1.8 : -1.8) : 0), y, Z0 + (side ? 0 : z < 0 ? 1.8 : -1.8), yaw, 1.25)); } void i; });
      for (const [x, z] of [[279, -84], [279, 84], [393, -84], [393, 84], [336, -84], [336, 84]]) for (const a of [0, PI / 2, PI, 1.5 * PI]) lay(`wall ${z < 0 ? 'n' : 's'}${floor((x - 240) / 58)}`, R2, 'court_wall', at(x + sin(a) * 2.6, L.kingTop(x, z) - .2, z + cos(a) * 2.6, a, 1, 1.75, 1.3)); // the towers
      yield; const G0 = L.GATE; for (const s of [-1, 1]) lay('gate', R2, 'court_wall', at(G0.x, 6, G0.z + s * 7.6, -PI / 2, 1.05, 1.1, 1.6));
      lay('gate', H, 'gate', at(G0.x, 6, G0.z, G0.yaw, 1.5, 1.35, 1.5)); for (const s of [-1, 1]) { lay('gate', H, 'outpost', at(G0.x - 9, 6, G0.z + s * 6, G0.yaw, 1.2)); lay('gate', H, 'brazier', at(G0.x - 4, 6, G0.z + s * 5, 0, 1.2)); lay('gate', H, 'banner', at(G0.x + 3.4, 6, G0.z + s * 6.4, PI / 2, 1.3)); }
      for (const b of L.BRIDGES) for (const s of [-1, 1]) for (let k = -1; k < 2; k += 2) lay('mid', R2, 'rest', at(R.x + k * 4.6, 4.1, b.z + s * (b.half + .2), 0, .6, .5, .6));
      yield; for (const [k, l] of parts) { for (const [n, G] of [['H', H], ['R', R2]]) if (l[n].length) { const o = solid(together(l[n]), G.paint, k); far.push(o); } yield; }
    })());
  }).catch(e => console.warn('sky: the kingdom without its walls', e?.message));
  const houses = createHouses(X, root, jobs); let folk = null; // who lives there: they come when the streets lie there and the creatures of the land are loaded
  const lamps = [[275, 41, 7.6], [275, 31, 7.6], [302, 10, 8], [330, -14, 5], [338, -4, 5]].map(([x, z, y]) => ({ x, y, z, power: 1.2, lit: true })).concat(houses.lamps);
  return {
    root, get ready() { return !jobs.length && packs.length > 0 && houses.ready; }, packs, lights: () => (L.inKing(me.x, me.z) ? lamps : []),
    update(dt, room) {
      T += dt; shown++; root.visible = base.visible = !room && me.x > 120; if (base.userData.first && T > 20) delete base.userData.first; if (jobs.length) { const end = performance.now() + (!L.inKing(me.x, me.z) ? 2.5 : floor0 ? 30 : 2000) /* who begins here has the ground under the feet in the first picture */; do { if (jobs[0].next().done) jobs.shift(); } while (jobs.length && performance.now() < end); } if (!bent) bend(); if (!root.visible) { if (folk?.all.some(o => o.B)) folk.update(dt, true); return; } bed.update(T); houses.update(T); if (!folk && !jobs.length && houses.ready && L.inKing(me.x, me.z)) { const beasts = X.parts?.beasts || X.crowd?.() || X.beasts; if (beasts?.make) folk = createPeople(X, beasts); } folk?.update(dt, room);
    },
    async first(curtain, ms = 8000) { while (!gone && jobs.length) { if (jobs[0].next().done) jobs.shift(); if (floor0) break; } const from = performance.now(), end = from + ms, wait = () => new Promise(r => setTimeout(r, 30)); while (!gone && performance.now() < end && (shown < 2 ? performance.now() < from + 500 : w.look.isWaiting?.(base))) await wait(); if (!curtain) return; while (!gone && performance.now() < end && (jobs.length || !houses.ready)) { const t = performance.now() + 12; while (jobs.length && performance.now() < t) if (jobs[0].next().done) jobs.shift(); await wait(); } }, // who begins or arrives here: the ground always, and before the curtain also the houses for a moment
    get near() { return folk?.near || null; }, get folk() { return folk; },
    dispose() { gone = true; folk?.dispose(); houses.dispose(); bent?.(); root.removeFromParent(); base.removeFromParent(); bed.dispose(); for (const o of own) o.dispose?.(); for (const p of packs) p.dispose(); },
  };
}
