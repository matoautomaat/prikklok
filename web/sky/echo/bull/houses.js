// WOLKENTUIN, the Horned Kingdom: THE TOWN as you see it. Where everything stands: places/bull_town.js; the models: art/sky/forge/bulltown.py (web/sky/assets/peak/bulltown.pack).
//   const T = createHouses(X, root, jobs)      T.update(t) once a picture      T.lamps      T.dispose()          made by town.js
// Everything of one neighbourhood lies in one mesh, houses and small things apart: a street behind you is not drawn, and a bowl on a table far away is not drawn either.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { PLACED, LAMPS, FIRES, ground } from '../../places/bull_town.js';
import { kingTop } from '../../places/bull_land.js';
import { loadGate } from '../peak_gate_models.js';
import { together } from '../peak_gate.js';
const { PI, floor, hypot } = Math, BIG = new Set(['house', 'tall', 'barracks', 'forge', 'court', 'tower']), NEAR = { low: 42, medium: 70, high: 110 };
const O = new THREE.Object3D(), put = (x, y, z, q) => { O.position.set(x, y, z); O.rotation.set(0, q * PI / 2, 0); O.scale.set(1, 1, 1); O.updateMatrix(); return O.matrix.clone(); };

// smoke out of the chimneys: a few soft puffs each, one draw for all of them
function smoke(tops) {
  const n = 7, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), at = new Float32Array(tops.length * n * 4); g.index = q.index; g.setAttribute('position', q.attributes.position);
  tops.forEach(([x, y, z], i) => { for (let k = 0; k < n; k++) at.set([x, y, z, k / n + i * .137], (i * n + k) * 4); }); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = tops.length * n;
  const time = { value: 0 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time }, vertexShader: `attribute vec4 at; uniform float time; varying vec2 q; varying float a;
    void main() { float t = fract( at.w + time * 0.085 ); vec3 p = at.xyz + vec3( t * t * 3.2 + 0.35 * sin( at.w * 40.0 + t * 5.0 ), t * 7.5, 0.5 * sin( at.w * 23.0 + t * 4.0 ) ); vec4 e = viewMatrix * vec4( p, 1.0 ); e.xy += position.xy * ( 1.1 + 3.0 * t ); q = position.xy * 2.0; a = smoothstep( 0.0, 0.12, t ) * ( 1.0 - t ) * ( 1.0 - t ); gl_Position = projectionMatrix * e; }`,
    fragmentShader: 'varying vec2 q; varying float a; void main() { float d = 1.0 - smoothstep( 0.15, 1.0, length( q ) ); gl_FragColor = vec4( 0.36, 0.31, 0.33, d * a * 0.55 ); }' });
  const o = new THREE.Mesh(g, m); o.name = 'king smoke'; o.frustumCulled = false; o.renderOrder = 3; return { o, time, dispose() { g.dispose(); q.dispose(); m.dispose(); } };
}

export function createHouses(X, root, jobs) {
  const { w } = X, me = X.me, own = [], small = []; let pack = null, gone = false, smokes = null;
  loadGate(w.look, './assets/peak/bulltown.pack', 'bulltown').then(G => {
    if (gone) { G.dispose(); return; } pack = G;
    jobs.push((function* () {
      const groups = new Map(); for (const [n, x, z, q] of PLACED) { const big = BIG.has(n), k = `${big ? 'houses' : 'things'} ${x < 334 ? 'up' : 'low'} ${floor((z + 84) / (big ? 42 : 34))}`; (groups.get(k) || groups.set(k, []).get(k)).push([n, put(x, ground(kingTop, n, x, z, q), z, q)]); }
      // those around you first, so that you never come into an empty street
      const far = l => { let d = 1e9; for (const [, m] of l) d = Math.min(d, hypot(m.elements[12] - me.x, m.elements[14] - me.z)); return d; };
      for (const [k, l] of [...groups].sort((a, b) => far(a[1]) - far(b[1]))) {
        for (const [n] of l) { G.geo(n, w.tier !== 'high'); yield; }
        const g = together(l.map(([n, m]) => [G.geo(n, w.tier !== 'high'), m])), o = new THREE.Mesh(g, G.paint); o.name = 'king ' + k; o.castShadow = o.receiveShadow = true; if (w.tier !== 'high') g.userData.shade = .4; root.add(o); own.push(g); w.opens?.(o);
        if (k.startsWith('things')) { const at = l.map(([, m]) => [m.elements[12], m.elements[14]]); small.push({ o, at }); } yield;
      }
      smokes = smoke(FIRES.map(f => [f.top[0], kingTop(f.x, f.z) + f.top[1], f.top[2]])); root.add(smokes.o);
    })());
  }).catch(e => console.warn('sky: the kingdom without its houses', e?.message));
  const reach = NEAR[w.tier] || 70, lamps = [...FIRES.map(f => ({ x: f.x, y: kingTop(f.x, f.z) + f.high, z: f.z, power: 1.5, lit: true })), ...LAMPS.map(l => ({ x: l.x, y: kingTop(l.x, l.z) + l.high, z: l.z, power: 1, lit: true }))];
  return {
    lamps, get ready() { return !!smokes; }, get pack() { return pack; },
    update(t) { if (smokes) smokes.time.value = t; for (const { o, at } of small) { let near = false; for (const [x, z] of at) if (hypot(x - me.x, z - me.z) < reach) { near = true; break; } o.visible = near; } },
    dispose() { gone = true; smokes?.o.removeFromParent(); smokes?.dispose(); for (const g of own) g.dispose(); pack?.dispose(); },
  };
}
