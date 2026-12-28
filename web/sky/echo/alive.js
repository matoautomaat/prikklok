// ECHO ISLES: the small life of the world and the small secrets in it. Sparrows that peck and fly up together, butterflies and dragonflies
// that sit down, a hare that runs, a heron that only stays for who comes softly, a cat to stroke, a tortoise with a present, a kite, gates
// that ring, lanterns that wake up in the evening, leaves that whirl. Eleven discoveries (places/life.js), remembered in the profile.
//   createAlive({ w, C, look, at, audio, fx, me, p, save, ui, t, lens, X, on }) -> { near, update(dt, cam, night), use(), dispose(), found }
//     at: AT of resto_plan.js, or null without the restaurant; me: where you are drawn; p: the runner of the rules; save: the profile
//     lens: { take(f(camera, dt)), release() } for the telescope; on(id): called at a discovery; resto(): the restaurant, its inn.bow() and inn.glow() are called when the five spoons are together
//   near: like that of the wonders: { id, kind, x, z, d, use, label, icon } or null
// Two strokes for everything: one BatchedMesh for all bodies, one mesh of small flat pictures for shadows, light, rings and prints. The
// shapes come from assets/alive.pack (art/sky/alive.py): every point hangs on at most one hinge, and every body has four numbers that bend
// it. Whoever is further than 45 m away (small things 28) sleeps: not drawn, not moved.
import { createFront } from './before.js';
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet, squeeze } from '../fetch.js';
import { floorAt } from '../sim.js';
import { floorAt as underfoot } from '../audio.js';
import { toWorld, THINGS } from '../places/resto_plan.js';
import { YARD, WORLD, SECRETS } from '../places/life.js';
import { GROUND } from '../places/resto_yard.js';

const SLEEP = 45, SMALL = 28, MOST = 104, SOFT = 110, TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0);
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = k => k * k * (3 - 2 * k), rnd = (a, b) => a + Math.random() * (b - a), wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const SHADOW = 0, PRINT = 1, GLOW = 2, RING = 3, MASK = 4; // the flat pictures

// ------------------------------------------------------------ the shapes, and how a point hangs on its hinge
const BEND_PARS = `attribute vec4 aP; attribute vec3 aX; uniform sampler2D alPose;
  vec3 alTurn(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }`;
const BEND_N = `float alW = length(aX); vec3 alK = aX / max(alW, 0.0001); vec4 alQ = texelFetch(alPose, ivec2(int(getIndirectIndex(gl_DrawID)), 0), 0); float alC = mod(aP.w, 4.0), alA = (alC < 0.5 ? alQ.x : alC < 1.5 ? alQ.y : alC < 2.5 ? alQ.z : alQ.w) * alW;
  #include <beginnormal_vertex>
  if (aP.w < 3.5) objectNormal = alTurn(objectNormal, alK, alA);`;
const BEND_V = `#include <begin_vertex>
  transformed = aP.w < 3.5 ? aP.xyz + alTurn(transformed - aP.xyz, alK, alA) : transformed + alK * alA;`;
async function shapes(look) {
  const [g, map] = await Promise.all([import('../look.js').then(m => m.loadPack('alive')), (async () => { const s = sheet(new URL('../assets/alive.webp', import.meta.url).href, look.tier, look.lean), t = new THREE.Texture(squeeze(await picture(s.url), s.most)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; once(t).needsUpdate = true; return t; })()]);
  let H = null; g.scene.traverse(o => { H ||= o.userData?.hinges; }); H ||= g.userData?.hinges || g.scene.userData.hinges; const out = {};
  g.scene.traverse(o => {
    if (!o.isMesh) return; const s = o.geometry, n = s.attributes.position.count, h = H[o.name], P = new Float32Array(n * 3), C = new Float32Array(n * 3), A = new Float32Array(n * 4), X = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), q = s.attributes, J = q.skinIndex, W = q.skinWeight;
    for (let i = 0; i < n; i++) { const j = h[J.getX(i)] || h[0], w = W.getX(i); U[i * 2] = q.uv.getX(i); U[i * 2 + 1] = q.uv.getY(i); A[i * 4 + 3] = j.c; for (let c = 0; c < 3; c++) { P[i * 3 + c] = q.position.getComponent(i, c) / 8192; N[i * 3 + c] = q.normal.getComponent(i, c); C[i * 3 + c] = Math.pow(q.color.getComponent(i, c), 2.2); A[i * 4 + c] = j.p[c]; X[i * 3 + c] = j.a[c] * w; } }
    const b = new THREE.BufferGeometry(); for (const [k, a, m] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3], ['aP', A, 4], ['aX', X, 3]]) b.setAttribute(k, new THREE.BufferAttribute(a, m)); b.setIndex([...s.index.array]); out[o.name] = b;
  });
  return { g: out, map };
}
function crowd(S, look, scene) { // all bodies in one stroke
  const list = Object.values(S.g), pose = new THREE.DataTexture(new Float32Array(MOST * 4), MOST, 1, THREE.RGBAFormat, THREE.FloatType), m = look.toon({ kind: 'plain', map: S.map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.45, gloss: 1.4 }).clone(), first = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) { first.call(this, s, r); s.uniforms.alPose = { value: pose }; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEND_PARS}`).replace('#include <beginnormal_vertex>', BEND_N).replace('#include <begin_vertex>', BEND_V).replace(/w = instanceMatrix \* w;\s*#endif/, '$&\n    #ifdef USE_BATCHING\n      w = batchingMatrix * w;\n    #endif'); 
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); }; m.customProgramCacheKey = function () { return key.call(this) + '|alive'; }; // a wing, a ribbon, a kite: thin things get the same light on both sides
  const B = new THREE.BatchedMesh(MOST, list.reduce((n, g) => n + g.attributes.position.count, 0), list.reduce((n, g) => n + g.index.count, 0), m), id = {}; for (const k in S.g) id[k] = B.addGeometry(S.g[k]);
  B.name = 'alive'; B.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); B.sortObjects = false; B.frustumCulled = false; B.receiveShadow = true; scene.add(B); const bodies = [], wide = {}; for (const k in S.g) { const g = S.g[k]; g.computeBoundingSphere(); wide[k] = g.boundingSphere.center.length() + g.boundingSphere.radius; } const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), white = new THREE.Color(1, 1, 1); let on = 0;
  const body = (name, o = {}) => { if (id[name] == null) throw new Error('no shape ' + name); const i = B.addInstance(id[name]); B.setVisibleAt(i, false); B.setColorAt(i, white); const b = { i, name, on: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, s: 1, q: [0, 0, 0, 0], dir: null, ...o }; bodies.push(b); return b; };
  return { B, pose, body, get on() { return on; },
    walls(walled) { for (const b of bodies) { if (!b.on) continue; const r = wide[b.name] * Math.max(b.s, b.long || 0) + .3, h = !!walled?.(P.set(b.x, b.y, b.z), r); if (h !== !!b.hid) { b.hid = h; B.setVisibleAt(b.i, !h); } } }, // who is behind the walls of the room you are in (walls.js) is not drawn
    show(b, v = true) { if (b.on === v) return; b.on = v; b.hid = false; on += v ? 1 : -1; B.setVisibleAt(b.i, v); B.visible = on > 0; }, model(b, name) { if (b.name !== name) { b.name = name; B.setGeometryIdAt(b.i, id[name]); } }, tint(b, c) { B.setColorAt(b.i, c); },
    put(b) { if (b.dir) Q.setFromUnitVectors(UP, b.dir); else Q.setFromEuler(E.set(b.pitch, b.yaw, b.roll)); B.setMatrixAt(b.i, M.compose(P.set(b.x, b.y, b.z), Q, b.long ? V.set(b.s, b.long, b.s) : V.set(b.s, b.s, b.s))); pose.image.data.set(b.q, b.i * 4); pose.needsUpdate = true; },
    dispose() { scene.remove(B); B.dispose(); m.dispose(); pose.dispose(); S.map.dispose(); for (const g of list) g.dispose(); } };
}
function flat(U, scene) { // shadows, prints, light, rings. a: how much it covers (1) or shines (0)
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = new Float32Array(SOFT * 4), col = new Float32Array(SOFT * 4), more = new Float32Array(SOFT * 2), A = [['iP', at, 4], ['iC', col, 4], ['iK', more, 2]].map(([k, a, n]) => { const b = new THREE.InstancedBufferAttribute(a, n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const m = new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { fn: U.fogNear, ff: U.fogFar },
    vertexShader: `attribute vec4 iP, iC; attribute vec2 iK; uniform float fn, ff; varying vec2 q; varying vec4 c; varying float k; void main() { q = position.xy; k = iK.x; c = iC; vec4 m; float s = sin(iK.y), o = cos(iK.y);
      if (k > 3.5) { gl_Position = vec4(q, 0.0, 1.0); q.x *= projectionMatrix[1][1] / projectionMatrix[0][0]; return; }
      if (k > 1.5 && k < 2.5) { m = viewMatrix * vec4(iP.xyz, 1.0); m.xy += q * iP.w; m.z += min(iP.w * 0.4, 0.4); } else { m = viewMatrix * vec4(iP.xyz + vec3(o * q.x + s * q.y, 0.0, -s * q.x + o * q.y) * iP.w, 1.0); m.xyz *= 0.997; }
      c.a *= (1.0 - 0.75 * smoothstep(fn, ff, -m.z)) * smoothstep(0.3, 1.2, -m.z); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec2 q; varying vec4 c; varying float k; void main() { float r = length(q), a, cover = 1.0; if (k < 0.5) a = smoothstep(1.0, 0.25, r); else if (k < 1.5) { a = max(smoothstep(1.0, 0.8, length((q - vec2(0.0, 0.28)) * vec2(2.5, 1.6))), smoothstep(1.0, 0.8, length((q + vec2(0.0, 0.55)) * vec2(3.0, 2.7)))); }
      else if (k < 2.5) { a = pow(max(0.0, 1.0 - r), 2.2) * 0.75 + pow(max(0.0, 1.0 - r * 3.0), 2.0) * 0.6; cover = 0.0; } else if (k < 3.5) { float e = abs(r - 0.82); a = smoothstep(0.10, 0.0, e) + 0.35 * smoothstep(0.26, 0.0, e); cover = 0.25; } else { a = smoothstep(0.80, 0.84, r) + 0.25 * smoothstep(0.55, 0.82, r); }
      a = min(a, 1.0) * c.a; if (a < 0.004) discard; gl_FragColor = vec4(pow(c.rgb, vec3(0.4545)) * a, a * cover); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; o.name = 'alive:flat'; scene.add(o); let n = 0;
  return { mesh: o, clear() { n = 0; }, put(kind, x, y, z, s, c, a, yaw = 0) { if (n >= SOFT || a < 0.01) return; let i = n * 4; at[i] = x; at[i + 1] = y; at[i + 2] = z; at[i + 3] = s; col[i] = c.r; col[i + 1] = c.g; col[i + 2] = c.b; col[i + 3] = a; i = n * 2; more[i] = kind; more[i + 1] = yaw; n++; },
    done() { g.instanceCount = n; o.visible = n > 0; if (n) for (const b of A) b.needsUpdate = true; }, dispose() { scene.remove(o); g.dispose(); m.dispose(); } };
}

// ------------------------------------------------------------ all of them
export async function createAlive({ w, C, look = w.look, at = null, audio = null, fx = w.fx, me, p = me, save = null, ui = null, t = null, lens = null, X = null, on = null, resto = null }) {
  const S = await shapes(look), U = look.U, L = crowd(S, look, w.scene), F = flat(U, w.scene), { body, put, show, model, tint } = L, low = look.tier === 'low', col = h => new THREE.Color(h), DARK = col('#171428'), WHITE = col('#ffffff'), WARM = col('#ffc56a'), BLUE = col('#bfe4ff'), WET = col('#33405a');
  let T = 0, night = 0, near = null, speed = 0, still = 0, tick = 0, turn = 0; const N = {}, parts = [];
  const sound = (n, o) => audio?.play?.(n, o), note = (n, on_ = 'bl', d = 0, vol = 0.8) => sound('note', { n, on: on_, vol: vol / (1 + d * 0.07) });
  const site = (l, h = 0) => (at ? l.map(([x, z, ...r]) => { const q = toWorld(x, h, z, at); return [q.x, q.z, ...r]; }) : []), all = k => [...site(YARD[k] || []), ...(WORLD[k] || []).filter(([x, z]) => !(C.guards || []).some(q => q.giant && Math.hypot(q.x - x, q.z - z) < q.r + 2))], to = (x, z) => Math.hypot(me.x - x, me.z - z), yard = (x, y, z) => toWorld(x, y, z, at);
  const ground = (x, z, y = me.y) => { const h = floorAt(C, x, z, y + 1.2); return h > -1e6 ? h : null; };
  const clear = (x, z, y) => { for (const s of C.near(x, z)) if (!s.gone && s.kind !== 'land' && s.cy > y + 0.35 && s.cy - s.h < y + 0.5 && (s.kind === 'cyl' ? Math.hypot(x - s.cx, z - s.cz) < s.r + 0.2 : Math.abs(x - s.cx) < s.hx + 0.2 && Math.abs(z - s.cz) < s.hz + 0.2)) return false; return true; }; // nothing stands there
  const offer = (id, icon, x, z, d, use) => { if (near && near.d <= d) return; Object.assign(N, { id, kind: 'alive', x, z, d, use, icon, label: say('al.do.' + id) }); near = N; };
  const shade = (b, r, a = 0.34, y = b.y) => F.put(SHADOW, b.x, y + 0.04, b.z, r, DARK, a * (1 - 0.45 * night));
  const say = (k, o) => (t && (!t.has || t.has(k)) ? t(k, o) : '');
  const had = id => !!save?.told('al.' + id), count = () => SECRETS.filter(had).length;
  function found(id, x, y, z) { // a discovery: once for ever; again it is only pretty
    fx?.burst?.('stars', x, y, z, { n: 12, scale: 1.2 }); fx?.burst?.('petals', x, y + 0.8, z, { n: 14 }); on?.(id); if (had(id)) return; save?.tell('al.' + id); sound('friend'); const line = say('al.' + id); if (line) ui?.say?.(`${line} (${count()}/${SECRETS.length})`, { icon: 'check', ms: 4200 });
  }
  const part = (name, make) => { try { const q = make(); if (q) parts.push(Object.assign(q, { name, bad: 0 })); } catch (e) { console.warn('sky: without ' + name, e); } };
  // the nearest free place of a kind, within reach
  const nearest = (l, far, used = () => false) => { let b = null, d = far; for (const q of l) { const e = to(q[0], q[1]); if (e < d && !used(q)) { d = e; b = q; } } return b; };

  // ---- sparrows: they hop and peck, and when you come they all go up, fly a round and come down again
  part('birds', () => {
    const list = Array.from({ length: low ? 7 : 11 }, () => body('bird', { f: null })), places = all('birds'), flocks = [];
    const land = (b, f, x, z) => { const h = ground(x, z, f.y + 0.3); b.gx = x; b.gz = z; b.gy = h != null && Math.abs(h - f.y) < 0.7 && clear(x, z, h) ? h : null; if (b.gy == null) { b.gx = f.x + rnd(-0.6, 0.6); b.gz = f.z + rnd(-0.6, 0.6); b.gy = f.y; } };
    const settle = P => { const y = ground(P[0], P[1], at && Math.abs(P[1] - at.z) < 40 ? at.y + 1 : 30); if (y == null) return; const f = { P, x: P[0], z: P[1], y, r: P[3], up: 0, l: list.filter(b => !b.f).slice(0, P[2]) }; if (f.l.length < 3) return; for (const b of f.l) { const a = rnd(0, TAU), r = Math.sqrt(Math.random()) * f.r; b.f = f; land(b, f, f.x + Math.sin(a) * r, f.z + Math.cos(a) * r); Object.assign(b, { x: b.gx, y: b.gy, z: b.gz, yaw: rnd(0, TAU), t: rnd(0, 2), m: 'sit', k: 0, h: 0, s: rnd(1.15, 1.4), pitch: 0, roll: 0, peck: 0 }); model(b, 'bird'); show(b); put(b); } flocks.push(f); };
    return { flocks, tick() {
      for (let i = flocks.length; i--;) { const f = flocks[i]; if (to(f.x, f.z) > SLEEP + 6 || night > 0.75 && !f.up) { for (const b of f.l) { b.f = null; show(b, false); } flocks.splice(i, 1); } }
      if (night < 0.6) { const P = nearest(places, SLEEP - 4, q => flocks.some(f => f.P === q)); if (P) settle(P); }
    }, update(dt) {
      for (const f of flocks) {
        const d = to(f.x, f.z); if (!f.up && f.l.some(b => b.m === 'sit' && to(b.x, b.z) < (speed > 4 ? 4.2 : speed > 1 ? 2.6 : 1.1))) { f.up = T; f.end = T + rnd(7, 10); f.sp = Math.random() < 0.5 ? 1 : -1; sound('wings', { vol: 0.7 }); sound('bird', { vol: 0.8, pitch: 1.15 }); f.l.forEach((b, i) => { b.m = 'wait'; b.t = i * 0.05 + rnd(0, 0.12); b.a = Math.atan2(b.x - f.x, b.z - f.z) + rnd(-0.4, 0.4); b.R = rnd(5, 7.5); b.H = rnd(4.6, 6.6); b.w = rnd(0.95, 1.25) * f.sp; b.k = 0; }); }
        if (f.up && T > f.end && f.end > 0) { if (d < 6 && T - f.up < 22) f.end = T + 2; else { f.end = -1; const a = d < 6 ? Math.atan2(f.x - me.x, f.z - me.z) : 0, o = d < 6 ? 7 : 0; f.l.forEach((b, i) => { const c = rnd(0, TAU), r = Math.sqrt(Math.random()) * f.r; land(b, f, f.x + Math.sin(a) * o + Math.sin(c) * r, f.z + Math.cos(a) * o + Math.cos(c) * r); b.m = 'down'; b.t = i * 0.16; }); } }
        for (const b of f.l) {
          if (b.m === 'sit') { b.t -= dt; if (b.h > 0) { b.h = Math.max(0, b.h - dt * 6); const k = 1 - b.h; b.x = b.x0 + (b.gx - b.x0) * k; b.z = b.z0 + (b.gz - b.z0) * k; b.y = b.gy + 0.07 * 4 * k * (1 - k); }
            else if (b.t < 0) { b.t = rnd(0.35, 1.7); const u = Math.random(); if (u < 0.45) b.peck = rnd(1, 3) | 0; else if (u < 0.9) { b.x0 = b.x; b.z0 = b.z; const a = Math.hypot(b.x - f.x, b.z - f.z) > f.r ? Math.atan2(f.x - b.x, f.z - b.z) : b.yaw + rnd(-1.1, 1.1), r = rnd(0.12, 0.3); b.yaw = a; land(b, f, b.x + Math.sin(a) * r, b.z + Math.cos(a) * r); b.h = 1; } else b.yaw += rnd(-1, 1); }
            if (b.peck > 0) { b.k += dt * 5.5; if (b.k > 1) { b.k = 0; b.peck--; } } b.q[0] = b.peck > 0 ? 0.95 * Math.sin(b.k * Math.PI) : 0.08 * Math.sin(T * 3 + b.i); shade(b, 0.10, 0.4, b.gy); put(b); continue; }
          if (b.m === 'wait') { if ((b.t -= dt) > 0) { put(b); continue; } b.m = 'fly'; b.sx = b.x; b.sy = b.y; b.sz = b.z; model(b, 'bird_fly'); }
          if (b.m === 'fly') b.k = Math.min(1, b.k + dt * 0.8); else if ((b.t -= dt) < 0) { b.sx = b.gx; b.sy = b.gy; b.sz = b.gz; b.k -= dt * 0.62; if (b.k <= 0) { b.m = 'sit'; b.t = rnd(0.2, 1); b.h = 0; b.k = 0; b.x = b.gx; b.y = b.gy; b.z = b.gz; b.pitch = b.roll = 0; model(b, 'bird'); put(b); if (f.l.every(o => o.m === 'sit')) f.up = 0; continue; } }
          b.a += dt * b.w; const e = ease(b.k), x = f.x + Math.sin(b.a) * b.R, z = f.z + Math.cos(b.a) * b.R, y = f.y + b.H + 0.5 * Math.sin(T * 1.3 + b.i), nx = b.sx + (x - b.sx) * e, ny = b.sy + (y - b.sy) * Math.pow(e, 0.7), nz = b.sz + (z - b.sz) * e, vx = nx - b.x, vz = nz - b.z, vy = ny - b.y; if (vx * vx + vz * vz > 1e-7) b.yaw += wrap(Math.atan2(vx, vz) - b.yaw) * Math.min(1, dt * 9);
          b.pitch = clamp(-vy / (dt * 7 + 1e-5), -0.7, 0.5); b.roll = -0.3 * f.sp * e; b.x = nx; b.y = ny; b.z = nz; const glide = b.k >= 1 && Math.sin(T * 1.7 + b.i * 2) > 0.45; b.q[0] = glide ? 0.18 : Math.sin(T * 36 + b.i) * 0.95 + 0.1; put(b);
        }
      }
    } };
  });

  // ---- butterflies: from flower to flower; for who stands quite still one comes and sits on your head
  part('butterflies', () => {
    const TINTS = ['#ffb43c', '#7cc4ff', '#ffffff', '#ff8fb0', '#ffe066', '#b79cff', '#ff7a4a', '#9fe8c8'].map(col), list = Array.from({ length: low ? 5 : 9 }, (_, i) => { const b = body('fly_' + 'abc'[i % 3], { P: null, m: 'fly', t: 0, tx: 0, ty: 0, tz: 0, s: rnd(1.2, 1.7) }); tint(b, TINTS[i % 8]); return b; });
    const spots = [...site(YARD.bloom), ...(C.decor || []).filter(d => d.name === 'flowers' || d.name === 'lotus_small').map(d => [d.x, d.z, 0.42 * (d.s || 1), d.y])]; let guest = null;
    const aim = (b, P) => { b.P = P; const a = rnd(0, TAU), r = rnd(0.1, 0.5), y = P[3] ?? ground(P[0], P[1], at ? at.y + 1 : 30) ?? me.y; b.tx = P[0] + Math.sin(a) * r; b.tz = P[1] + Math.cos(a) * r; b.ty = y + P[2]; b.m = 'fly'; b.t = rnd(3, 7); };
    return { list, tick() { const close = spots.filter(q => to(q[0], q[1]) < 34); for (const b of list) { if (b.P && to(b.x, b.z) < SLEEP && night < 0.7) continue; if (night >= 0.55 || !close.length) { b.P = null; show(b, false); continue; } const P = close[Math.random() * close.length | 0]; aim(b, P); b.x = b.tx + rnd(-1, 1); b.y = b.ty + rnd(0.3, 1); b.z = b.tz + rnd(-1, 1); show(b); } b_(close); },
      update(dt) {
        const G = w.game; if (G) guest = null; // a match at the table: they fly round it, not over it (ball/table.js)
        for (const b of list) { if (!b.on) continue; const d = to(b.x, b.z), mine = guest === b; if (G) { const l = Math.hypot(b.x - G.x, b.z - G.z) || 1; if (l < G.r) { b.x = G.x + (b.x - G.x) / l * G.r; b.z = G.z + (b.z - G.z) / l * G.r; b.m = 'fly'; b.want = true; } }
          if (mine && (speed > 0.6 || still < 1)) { guest = null; b.m = 'fly'; b.ty += 1.5; b.t = 2; }
          if (mine) { b.tx = me.x; b.tz = me.z; b.ty = me.y + 1.47; }
          if (b.m === 'sit') { b.t -= dt; const open = 0.72 + 0.62 * Math.sin(T * 1.6 + b.i * 2); b.q[0] = open; if (mine) { b.x = b.tx; b.y = b.ty; b.z = b.tz; } if (!mine && (d < (speed > 3 ? 2.6 : speed > 0.6 ? 1.3 : 0.4) || b.t < 0)) { b.m = 'fly'; b.t = rnd(2.5, 6); b.ty = b.y + rnd(0.7, 1.6); b.tx = b.x + (b.x - me.x) / (d + 0.1) * 1.6 + rnd(-1, 1); b.tz = b.z + (b.z - me.z) / (d + 0.1) * 1.6 + rnd(-1, 1); b.next = true; } put(b); continue; }
          b.t -= dt; const dx = b.tx - b.x, dy = b.ty - b.y, dz = b.tz - b.z, l = Math.hypot(dx, dy, dz) || 1, v = Math.min(1.5, l * 1.6 + 0.12); b.yaw += wrap(Math.atan2(dx, dz) - b.yaw) * Math.min(1, dt * 3.5); b.x += (Math.sin(b.yaw) * v * 0.7 + dx / l * v * 0.3 + 0.35 * Math.sin(T * 2.3 + b.i * 5)) * dt; b.z += (Math.cos(b.yaw) * v * 0.7 + dz / l * v * 0.3 + 0.35 * Math.cos(T * 1.9 + b.i * 3)) * dt; b.y += (dy / l * v * 0.8 + 0.55 * Math.sin(T * 5.2 + b.i)) * dt; b.pitch = -0.25; b.q[0] = Math.sin(T * 21 + b.i * 2) * 1.05 + 0.25;
          if (l < 0.14 || mine && l < 0.3) { b.m = 'sit'; b.pitch = 0; b.t = rnd(4, 11); if (!mine) { b.x = b.tx; b.y = b.ty; b.z = b.tz; } } else if (b.t < 0 || b.next && l < 0.5) { b.next = false; if (!mine) b.want = true; b.t = 6; } put(b); }
      } };
    function b_(close) { if (guest && guest.on !== true) guest = null; for (const b of list) if (b.on && b.want) { b.want = false; const l = close.filter(q => Math.hypot(q[0] - b.x, q[1] - b.z) < 12); aim(b, l.length ? l[Math.random() * l.length | 0] : close[Math.random() * close.length | 0] || b.P); } if (!guest && !w.game && still > 5 && night < 0.5) { let g = null, d = 9; for (const b of list) if (b.on && to(b.x, b.z) < d) { d = to(b.x, b.z); g = b; } if (g) { guest = g; g.m = 'fly'; g.t = 20; } } }
  });

  // ---- dragonflies hang over the water, dart off, and sit down on a reed
  part('dragonflies', () => {
    const TINTS = ['#4fb0e8', '#58c98a', '#e2574a', '#8f7be0'].map(col), list = Array.from({ length: low ? 2 : 4 }, (_, i) => { const b = body('dragon', { P: null, s: rnd(1.3, 1.6), t: 0 }); tint(b, TINTS[i]); return b; }), spots = [...site(YARD.water), ...(C.decor || []).filter(d => d.name === 'reeds' || d.name === 'lotus_small').map(d => [d.x, d.z, d.name === 'reeds' ? 0.95 * (d.s || 1) : 0.5, d.y])];
    const aim = (b, P, r) => { b.P = P; const y = P[3] ?? (at ? at.y : me.y); b.tx = P[0] + rnd(-r, r); b.tz = P[1] + rnd(-r, r); b.ty = y + P[2] + (r > 0.1 ? rnd(-0.1, 0.5) : 0); b.sit = r < 0.1; b.t = b.sit ? rnd(3, 8) : rnd(0.8, 2.4); };
    return { list, tick() { const close = spots.filter(q => to(q[0], q[1]) < 32); for (const b of list) { if (b.P && to(b.x, b.z) < SLEEP && night < 0.6) continue; if (night >= 0.5 || !close.length) { b.P = null; show(b, false); continue; } aim(b, close[Math.random() * close.length | 0], 1.6); b.x = b.tx; b.y = b.ty; b.z = b.tz; show(b); } },
      update(dt) { for (const b of list) { if (!b.on) continue; b.t -= dt; const d = to(b.x, b.z); if (b.t < 0 || b.sit && d < (speed > 1 ? 2.4 : 0.7)) aim(b, b.P, Math.random() < 0.3 && d > 3 ? 0 : 1.8);
        const dx = b.tx - b.x, dy = b.ty - b.y, dz = b.tz - b.z, l = Math.hypot(dx, dy, dz), k = 1 - Math.exp(-dt * 7); b.x += dx * k; b.y += dy * k; b.z += dz * k; if (l > 0.25) b.yaw += wrap(Math.atan2(dx, dz) - b.yaw) * Math.min(1, dt * 14); const down = b.sit && l < 0.05; b.q[0] = down ? -0.12 + 0.05 * Math.sin(T * 2) : Math.sin(T * 70 + b.i) * 0.5; if (!down) b.y += Math.sin(T * 6 + b.i) * 0.003; put(b); } } };
  });

  // ---- a hare: it sits, nibbles, pricks up its ears; then it is off, in hooks, and looks back
  part('hares', () => {
    const list = [body('hare'), body('hare')], places = all('hares'); if (low) list.length = 1; const used = q => list.some(b => b.P === q);
    const set = (b, P) => { const y = ground(P[0], P[1], at && Math.abs(P[1] - at.z) < 40 ? at.y + 1 : 30); if (y == null) return; Object.assign(b, { P, x: P[0] + rnd(-1, 1), z: P[1] + rnd(-1, 1), y, gy: y, yaw: rnd(0, TAU), m: 'sit', t: rnd(1, 4), k: 0, v: 0, s: 1.05, pitch: 0, roll: 0 }); show(b); };
    return { list, set, tick() { for (const b of list) { if (b.on && to(b.x, b.z) > SLEEP) { show(b, false); b.P = null; } if (!b.on) { const P = nearest(places, SLEEP - 6, used); if (P && to(P[0], P[1]) > 9) set(b, P); } } },
      update(dt) { for (const b of list) { if (!b.on) continue; const d = to(b.x, b.z);
        if (b.m !== 'run' && d < (speed > 4 ? 7 : speed > 1 ? 4 : 2)) { b.m = 'run'; b.t = rnd(1.6, 2.4); b.go = Math.atan2(b.x - me.x, b.z - me.z) + rnd(-0.5, 0.5); b.hook = 0.5; sound('hop', { vol: 0.5 }); }
        if (b.m === 'run') { b.t -= dt; if ((b.hook -= dt) < 0) { b.hook = rnd(0.35, 0.7); b.go += rnd(-0.9, 0.9); } const home = Math.hypot(b.x - b.P[0], b.z - b.P[1]); if (home > b.P[2]) b.go += wrap(Math.atan2(b.P[0] - b.x, b.P[1] - b.z) - b.go) * Math.min(1, dt * 5); b.v += (8.2 - b.v) * Math.min(1, dt * 6); if (b.t < 0 && d > 6) { b.m = 'look'; b.t = rnd(2, 4); } else if (b.t < 0) b.t = 0.5; }
        else { b.v *= Math.exp(-dt * 7); if ((b.t -= dt) < 0) { const u = Math.random(); if (b.m === 'look' || u < 0.5) { b.m = 'eat'; b.t = rnd(2, 5); } else if (u < 0.75) { b.m = 'look'; b.t = rnd(1.5, 3); } else { b.m = 'step'; b.go = Math.atan2(b.P[0] - b.x, b.P[1] - b.z) + rnd(-1.4, 1.4); b.t = rnd(0.7, 1.4); } } if (b.m === 'step') b.v = 1.3; }
        if (b.v > 0.3) { b.yaw += wrap((b.go ?? b.yaw) - b.yaw) * Math.min(1, dt * 8); const nx = b.x + Math.sin(b.yaw) * b.v * dt, nz = b.z + Math.cos(b.yaw) * b.v * dt, h = ground(nx, nz, b.gy - 0.6); if (h == null || Math.abs(h - b.gy) > 0.45 || !clear(nx, nz, b.gy)) { b.go = b.yaw + (Math.random() < 0.5 ? 2 : -2); b.yaw += wrap(b.go - b.yaw) * 0.5; } else { b.x = nx; b.z = nz; b.gy = h; } b.k = (b.k + dt * (1.7 + b.v * 0.24)) % 1; } else b.k += (0 - b.k) * Math.min(1, dt * 9);
        const run = clamp(b.v / 3), a = b.k * TAU, air = Math.max(0, Math.sin(b.k * TAU)); b.y = b.gy + air * 0.24 * run; b.pitch = run * -0.28 * Math.cos(a); b.q[0] = run * 0.95 * Math.sin(a + 0.6); b.q[1] = run * 1.05 * Math.sin(a - 1.4) + run * 0.35; b.q[2] += ((b.m === 'run' ? -0.75 : b.m === 'look' ? 0.12 : -0.18 + 0.14 * Math.max(0, Math.sin(T * 0.9 + b.i) * 3 - 2)) - b.q[2]) * Math.min(1, dt * 8); b.q[3] += ((b.m === 'eat' ? 0.72 + 0.07 * Math.sin(T * 13) : b.m === 'look' ? -0.22 : 0.05) - b.q[3]) * Math.min(1, dt * 6); shade(b, 0.30, 0.42, b.gy); put(b); } } };
  });

  // ---- the heron fishes. Who runs sees it fly away; who comes slowly and stands still gets a bow
  part('heron', () => {
    const b = body('heron', { P: null }), places = all('heron'); let m = '', tt = 0, k = 0, dir = 0, strike = -1, calm = 0, away = 0, last = null, bow = 0;
    const water = (P, y) => { let best = null, d = 6; for (const w0 of C.water || []) for (const q of w0.blobs || []) { const e = Math.hypot(P[0] - w0.x - q[0], P[1] - w0.z - q[1]); if (e < d && Math.abs(w0.y - y) < 2) { d = e; best = Math.atan2(w0.x + q[0] - P[0], w0.z + q[1] - P[1]); } } return best; };
    return { b, get mode() { return m; }, tick() { if (m && m !== 'up' && to(b.x, b.z) > SLEEP + 8) { show(b, false); m = ''; } if (m || (away -= 0.5) > 0) return; const P = nearest(places, SLEEP, q => q === last) || nearest(places, SLEEP); if (!P || to(P[0], P[1]) < 14) return; const y = P[3] != null ? at.y + P[3] : ground(P[0], P[1], at && Math.abs(P[1] - at.z) < 40 ? at.y + 1 : 30); if (y == null) return; b.P = P; Object.assign(b, { gx: P[0], gy: y, gz: P[1], face: water(P, y) ?? P[2], s: 1.12, pitch: 0, roll: 0, q: [0, 0, 0, 0] }); m = 'down'; k = 1; dir = rnd(0, TAU); model(b, 'heron_fly'); show(b); },
      update(dt) { if (!m) return; const d = to(b.gx, b.gz); tt -= dt;
        if (m === 'up' || m === 'down') { k += (m === 'up' ? dt : -dt) * (m === 'up' ? 0.16 : 0.2); const e = m === 'up' ? k * k * 0.6 + k * 0.4 : k * k, x = b.gx + Math.sin(dir) * e * 44, z = b.gz + Math.cos(dir) * e * 44; b.y = b.gy + 0.55 + e * 16; b.x = x; b.z = z; b.yaw = m === 'up' ? dir : dir + Math.PI; b.pitch = m === 'up' ? -0.28 : 0.2; b.q[0] = Math.sin(T * (m === 'up' ? 7.5 : 5.5)) * 0.75 + 0.12; if (m === 'up' && k > 1) { show(b, false); m = ''; away = 26; } if (m === 'down' && k < 0) { m = 'fish'; model(b, 'heron'); b.yaw = b.face; b.pitch = 0; b.x = b.gx; b.y = b.gy; b.z = b.gz; tt = 3; b.q[0] = 0; } put(b); return; }
        if (d < 2 && speed > 1.5 || d < 8 && speed > 4.2) { m = 'up'; k = 0; dir = Math.atan2(b.x - me.x, b.z - me.z) + rnd(-0.4, 0.4); last = b.P; model(b, 'heron_fly'); sound('wings', { vol: 1, pitch: 0.7 }); return; }
        if (d < 4 && speed < 0.4) calm += dt; else calm = Math.max(0, calm - dt * 0.5); if (calm > 1.6 && bow <= 0 && !had('heron')) { bow = 2.6; calm = 0; found('heron', b.x, b.y + 1.2, b.z); } else if (calm > 4 && bow <= 0) { bow = 2.6; calm = -20; }
        if (bow > 0) { bow -= dt; b.yaw += wrap(Math.atan2(me.x - b.x, me.z - b.z) - b.yaw) * Math.min(1, dt * 3); b.q[0] = 1.25 * ease(clamp(Math.sin(bow / 2.6 * Math.PI) * 1.4)); }
        else { b.yaw += wrap(b.face - b.yaw) * Math.min(1, dt * 2); if (strike < 0 && tt < 0) { tt = rnd(4, 9); if (Math.random() < 0.6) strike = 0; else b.look = rnd(-0.25, 0.3); } if (strike >= 0) { strike += dt; const s = strike < 0.6 ? 0.45 * strike / 0.6 : strike < 0.75 ? 0.45 + (strike - 0.6) / 0.15 * 1.5 : 1.95 * clamp((1.7 - strike) / 0.95); b.q[0] = s; if (strike > 0.72 && !b.wet) { b.wet = true; sound('pop', { vol: 0.25, dist: d * 0.4 }); } if (strike > 1.7) { strike = -1; b.wet = false; } } else b.q[0] += ((b.look || 0) - b.q[0]) * Math.min(1, dt * 2); if (strike > 0.72) F.put(RING, b.x + Math.sin(b.yaw) * 0.85, b.y + 0.05, b.z + Math.cos(b.yaw) * 0.85, 0.1 + (strike - 0.72) * 0.7, WHITE, 0.5 * (1.7 - strike)); }
        shade(b, 0.32, 0.36); put(b);
      } };
  });

  // ---- the gates: run through, and the chimes ring, up when you go one way and down when you go the other
  part('gates', () => {
    const l = all('gates').map((P, n) => ({ P, n, g: body('gate'), c: body('chime'), side: 0, a: 0, ring: -1, i: 0, up: 1 })), been = new Set(); let song = -1;
    const posts = l.flatMap(o => [-1, 1].map(i => (o.posts ||= [])[i > 0 ? 1 : 0] = { x: o.P[0] + i * 1.2 * Math.cos(o.P[2]), y: -99, z: o.P[1] - i * 1.2 * Math.sin(o.P[2]) })), front = createFront(w, L.B, posts); // CLEAR: a gate between the lens and the fight opens
    return { l, been, front, tick() { for (const o of l) { const v = to(o.P[0], o.P[1]) < SLEEP; if (v && !o.g.on) { const y = ground(o.P[0], o.P[1], at && Math.abs(o.P[1] - at.z) < 40 ? at.y + 1 : 6) ?? 0; Object.assign(o.g, { x: o.P[0], y, z: o.P[1], yaw: o.P[2] }); for (const q of o.posts) q.y = y; Object.assign(o.c, { x: o.P[0], y: y + 2.3, z: o.P[1], yaw: o.P[2] }); } show(o.g, v); show(o.c, v); } },
      update(dt) { front.step(w.camera, me); for (const o of l) { if (!o.g.on) continue; const dx = me.x - o.P[0], dz = me.z - o.P[1], c = Math.cos(o.P[2]), s = Math.sin(o.P[2]), lx = dx * c - dz * s, lz = dx * s + dz * c, sg = lz > 0 ? 1 : -1; if (Math.abs(lz) < 1.4 && Math.abs(lx) < 1.05 && me.y < o.g.y + 2.4) { if (o.side && sg !== o.side) { o.a = 1; o.ring = 0; o.i = 0; o.up = sg; been.add(o.n); if (been.size === l.length && l.length > 1) { been.clear(); song = 0.9; } } o.side = sg; } else o.side = 0;
        if (o.ring >= 0 && (o.ring -= dt) <= 0) { note(o.up > 0 ? o.i : 4 - o.i, 'bl', to(o.P[0], o.P[1]), 0.8); o.i++; o.ring = o.i < 5 ? 0.09 : -1; } o.a = Math.max(0, o.a - dt * 0.35); const wind = 0.06 + 0.05 * (U.wind.value.z || 1); o.c.q[0] = Math.sin(T * 5.3 + o.n) * (0.42 * o.a) + Math.sin(T * 1.3 + o.n * 2) * wind; o.c.q[1] = o.c.q[0]; o.g.q[0] = Math.sin(T * 1.9 + o.n) * (wind * 2 + 0.6 * o.a) + 0.1; put(o.c); put(o.g); }
        if (song > 0 && (song -= dt) <= 0) { song = -1; [0, 2, 4, 3, 4].forEach((n, i) => setTimeout(() => note(n, 'fl'), i * 170)); found('chimes', me.x, me.y + 1.8, me.z); } } };
  });

  // ---- heaps of leaves; in one of them a hare has its bed
  part('leaves', () => {
    const l = all('heaps').map((P, n) => ({ P, s: 1, t: 0, den: at ? n === YARD.heaps.length + WORLD.den : n === WORLD.den })), slots = Array.from({ length: 3 }, () => body('heap', { o: null })), bits = Array.from({ length: low ? 6 : 12 }, () => body('leaf', { t: 0 })), TINTS = ['#e06a34', '#f0b04a', '#c84a30', '#f6cf66'].map(col); let k = 0; bits.forEach((b, i) => tint(b, TINTS[i % 4]));
    return { l, tick() { for (const b of slots) if (b.o && to(b.x, b.z) > SLEEP) { show(b, false); b.o.b = null; b.o = null; } for (const o of l) if (!o.b && to(o.P[0], o.P[1]) < SLEEP - 5) { const b = slots.find(q => !q.o), y = ground(o.P[0], o.P[1], at && Math.abs(o.P[1] - at.z) < 40 ? at.y + 1 : 30); if (!b || y == null) continue; o.b = b; b.o = o; Object.assign(b, { x: o.P[0], y: y - 0.02, z: o.P[1], yaw: o.P[0] }); show(b); put(b); } },
      update(dt) {
        for (const o of l) { const b = o.b; if (!b) continue; const d = to(b.x, b.z); if (o.s > 0.9 && d < 0.85 && speed > 1.2 && Math.abs(me.y - b.y) < 0.8) { o.s = 0.3; o.t = 25; sound('rustle', { vol: 0.8 }); sound('brush', { vol: 0.7 }); fx?.burst?.('petals', b.x, b.y + 0.3, b.z, { n: 10 }); for (let i = 0; i < bits.length; i++) { const q = bits[k++ % bits.length], a = rnd(0, TAU), v = rnd(0.6, 2.2); Object.assign(q, { t: rnd(1.6, 2.8), x: b.x + rnd(-0.4, 0.4), y: b.y + 0.2, z: b.z + rnd(-0.4, 0.4), vx: Math.sin(a) * v + me.vx * 0.25, vy: rnd(2, 4), vz: Math.cos(a) * v + me.vz * 0.25, s: rnd(0.8, 1.3), g: b.y }); show(q); }
            if (o.den) { const h = parts.find(q => q.name === 'hares')?.list[0]; if (h) { h.P = [b.x, b.z, 9]; Object.assign(h, { x: b.x, z: b.z, y: b.y, gy: b.y, m: 'run', t: 2, v: 4, hook: 0.6, k: 0, go: Math.atan2(b.x - me.x, b.z - me.z), s: 1.05, roll: 0 }); show(h); found('leaves', b.x, b.y + 0.8, b.z); } } }
          if (o.t > 0) o.t -= dt; else if (o.s < 1) o.s = Math.min(1, o.s + dt * 0.2); if (b.s !== o.s) { b.s += (o.s - b.s) * Math.min(1, dt * 9); if (Math.abs(b.s - o.s) < 0.004) b.s = o.s; put(b); } }
        for (const q of bits) { if (!q.on) continue; q.t -= dt; q.vy = Math.max(-0.8, q.vy - dt * 5); q.vx *= 1 - dt * 1.2; q.vz *= 1 - dt * 1.2; q.y += q.vy * dt; if (q.y > q.g + 0.03) { q.x += (q.vx + Math.sin(T * 5 + q.i) * 0.6) * dt; q.z += (q.vz + Math.cos(T * 4 + q.i) * 0.6) * dt; q.pitch += dt * 5; q.roll += dt * 3.4; q.yaw += dt * 2; } else { q.y = q.g + 0.03; q.pitch *= 0.9; q.roll *= 0.9; } if (q.t < 0.4) q.s *= 1 - dt * 5; if (q.t < 0) show(q, false); else put(q); }
      } };
  });

  // ---- the tortoise walks its round, and carries something for you
  part('tortoise', () => {
    const b = body('tortoise', { P: null, s: 1.15 }), g = body('present'), places = all('tortoise'); let a = 0, hide = 0, open = 0, gave = 0;
    return { b, g, tick() { if (b.on && to(b.x, b.z) > SMALL + 4) { show(b, false); show(g, false); b.P = null; } if (!b.on) { const P = nearest(places, SMALL); if (P) { b.P = P; a = rnd(0, TAU); b.y = b.gy = ground(P[0], P[1], at && Math.abs(P[1] - at.z) < 40 ? at.y + 1 : 4) ?? 0; b.go = 1; show(b); show(g); } } },
      update(dt) { if (!b.on) return; const P = b.P, x0 = P[0] + Math.sin(a) * P[2], z0 = P[1] + Math.cos(a) * P[2], d = to(x0, z0); hide += ((d < 1.6 && speed > 2.5 ? 1 : 0) - hide) * Math.min(1, dt * (d < 1.6 && speed > 2.5 ? 9 : 0.8)); const walk = clamp(1 - hide * 2) * (d < 1.8 ? 0.0 : 1) * (Math.sin(T * 0.31) > -0.6 ? 1 : 0); b.w = (b.w || 0) + (walk - (b.w || 0)) * Math.min(1, dt * 4); a += dt * b.w * 0.16 / P[2]; const h = ground(x0, z0, b.gy - 0.5); if (h != null && Math.abs(h - b.gy) < 0.5) b.gy += (h - b.gy) * Math.min(1, dt * 6); b.x = x0; b.z = z0; b.y = b.gy - 0.02 * hide; b.yaw = a + Math.PI / 2; b.step = (b.step || 0) + dt * b.w * 5; b.q[0] = Math.sin(b.step) * 0.5 * b.w; b.q[1] = -0.085 * hide + 0.008 * Math.sin(T * 1.4); b.roll = Math.sin(b.step) * 0.03 * b.w; shade(b, 0.27, 0.45, b.gy); put(b);
        if (gave > 0) { gave -= dt; open = Math.min(1, open + dt * 3); if (gave < 9 && gave > 0) g.s = Math.max(0.001, g.s - dt * 2); if (gave <= 0) { open = 0; } } else g.s = Math.min(1.15, g.s + dt); g.x = b.x; g.y = b.y + 0.218 + 0.004 * Math.sin(b.step * 2); g.z = b.z; g.yaw = b.yaw + 0.3; g.roll = b.roll; g.q[0] = open * 1.9; put(g); if (gave > 7) F.put(GLOW, g.x, g.y + 0.3, g.z, 0.7, WARM, (gave - 7) / 3);
        if (d < 1.7 && gave <= 0 && speed < 3 && hide < 0.4) offer('tortoise', 'hand', b.x, b.z, d, () => { gave = 10; sound('chest', { vol: 0.8 }); if (X) X.pet = 1.2; fx?.burst?.('confetti', b.x, b.y + 0.5, b.z, { n: 26 }); fx?.burst?.('fireflies', b.x, b.y + 0.6, b.z, { n: 8 }); found('tortoise', b.x, b.y + 0.8, b.z); }); } };
  });

  // ---- prints of wet feet, on stone and wood
  part('prints', () => {
    const l = Array.from({ length: 22 }, () => ({ x: 0, y: 0, z: 0, yaw: 0, t: 0 })); let i = 0, wet = 0, sx = me.x, sz = me.z, foot = 1;
    const inWater = () => { for (const q of C.water || []) if (Math.abs(me.y - q.y) < 0.6 && me.y < q.y + 0.08) for (const b of q.blobs || []) if ((me.x - q.x - b[0]) ** 2 + (me.z - q.z - b[1]) ** 2 < b[2] * b[2]) return true; return false; };
    const paved = (x, z) => { if (!at) return false; const c = Math.cos(at.yaw), s = Math.sin(at.yaw), a = (x - at.x) * c - (z - at.z) * s, b = (x - at.x) * s + (z - at.z) * c; return [...GROUND.tar, GROUND.terrace].some(q => a > q[0] && a < q[2] && b > q[1] && b < q[3]); }; // the yard lies on grass for the rules, but there it is stone
    return { get wet() { return wet; }, get on() { return l.filter(o => o.t > 0).length; }, tick() { if (inWater()) wet = 9; else if ((U.rain?.value || 0) > 0.4) wet = Math.max(wet, 2); }, update(dt) { wet = Math.max(0, wet - dt); if (Math.hypot(me.x - sx, me.z - sz) > 0.6) { const yaw = Math.atan2(me.x - sx, me.z - sz); sx = me.x; sz = me.z; const g = p.ground; if (wet > 0 && g && (paved(me.x, me.z) || !/grass|water/.test(underfoot({ x: me.x, y: me.y, z: me.z, ground: g }, g.look, C))) && !inWater()) { foot = -foot; Object.assign(l[i++ % l.length], { x: me.x + Math.cos(yaw) * 0.09 * foot, y: me.y + 0.045, z: me.z - Math.sin(yaw) * 0.09 * foot, yaw, t: 1, k: clamp(wet / 5, 0.3, 1) }); } } for (const o of l) if (o.t > 0) { o.t -= dt / 7; F.put(PRINT, o.x, o.y, o.z, 0.17, WET, 0.6 * o.k * clamp(o.t * 2), o.yaw); } } };
  });

  // ---- a paper boat goes down the whole brook; who runs along with it to the end has found something
  part('boat', () => {
    const br = (C.water || []).filter(q => q.blobs?.length > 12).sort((a, b) => b.blobs.length - a.blobs.length)[0]; if (!br) return null; const pts = br.blobs.map(q => [br.x + q[0], br.z + q[1]]).slice(0, -1), y = br.y; if (Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]) > 6) pts.shift(); const b = body('boat', { s: 1.5 }); let go = -1, u = 0, with_ = 0, all_ = 0; const P0 = pts[1];
    return { b, pts, tick() { const v = go >= 0 ? to(b.x, b.z) < 70 : to(P0[0], P0[1]) < SLEEP; show(b, v); if (go >= 0 && !v) go = -1; },
      update(dt) { if (!b.on) return; if (go < 0) { b.x = P0[0] + 0.12 * Math.sin(T * 0.5); b.z = P0[1] + 0.1 * Math.cos(T * 0.4); b.yaw = Math.atan2(pts[2][0] - P0[0], pts[2][1] - P0[1]) + 0.3 * Math.sin(T * 0.4); const d = to(b.x, b.z); if (d < 3) offer('boat', 'hand', b.x, b.z, d, () => { go = 1; u = 0; with_ = all_ = 0; sound('splash', { vol: 0.4 }); if (X) X.pet = 1; }); }
        else { const i = Math.min(pts.length - 2, go + Math.floor(u)), [ax, az] = pts[i], [bx, bz] = pts[i + 1], f = u % 1, l = Math.hypot(bx - ax, bz - az) || 1; u += dt * 2.9 / l; all_ += dt; if (to(b.x, b.z) < 9) with_ += dt; b.x = ax + (bx - ax) * f + 0.3 * Math.sin(T * 0.9); b.z = az + (bz - az) * f; b.yaw += wrap(Math.atan2(bx - ax, bz - az) + 0.25 * Math.sin(T * 1.7) - b.yaw) * Math.min(1, dt * 2.5); if (T * 2 % 1 < dt * 2) b.r = T; F.put(RING, b.x, y + 0.03, b.z, 0.25 + (T - (b.r || T)) * 0.8, WHITE, 0.35 * clamp(1 - (T - (b.r || T)) * 2));
          if (go + Math.floor(u) >= pts.length - 1) { go = -1; if (to(b.x, b.z) < 12 && with_ > all_ * 0.6) found('boat', b.x, y + 1, b.z); else fx?.burst?.('sparkle', b.x, y + 0.5, b.z); } }
        b.y = y + 0.02 + 0.02 * Math.sin(T * 1.8); b.roll = 0.07 * Math.sin(T * 1.4); b.pitch = 0.05 * Math.sin(T * 1.9); put(b); } };
  });

  // ============================================================ round the restaurant
  if (at) {
    part('cat', () => { // it sleeps on its cushion in the sun. Stroke it three times
      const [x, y, z, yaw] = YARD.cat, q = yard(x, y, z), b = body('cat', { x: q.x, y: q.y, z: q.z, yaw: yaw + at.yaw, s: 1.12 }), head = body('cat_head', { s: 1.12 }), seat = body('stump', { x: q.x, y: at.y, z: q.z, yaw: 0.6 }), c = Math.cos(b.yaw) * b.s, s = Math.sin(b.yaw) * b.s; let up = 0, eyes = 0, side = 0, love = 0, n = 0, wait = 0;
      return { b, tick() { const v = to(b.x, b.z) < SMALL; show(b, v); show(head, v); show(seat, v); if (v) put(seat); }, update(dt) {
        if (!b.on) return; const d = to(b.x, b.z); love = Math.max(0, love - dt); wait -= dt; up += ((d < 3 ? 1 : 0) - up) * Math.min(1, dt * 1.8); eyes += ((up > 0.6 && love <= 0 && T % 4.3 > 0.16 ? 1 : 0) - eyes) * Math.min(1, dt * 14); // it looks up; stroked, it closes its eyes again
        const purr = love > 0 ? 0.002 * Math.sin(T * 60) : 0; b.q[1] = 0.32 * Math.sin(T * (love > 0 ? 3.4 : 0.8)) + 0.25 * up; b.q[2] = 0.010 * Math.sin(T * (love > 0 ? 3 : 1.7)) + purr; put(b);
        side += (clamp(wrap(Math.atan2(me.x - b.x, me.z - b.z) - b.yaw), -1.5, 0.5) * up - 0.65 * (1 - up) - side) * Math.min(1, dt * 2.5); const hx = -0.055, hy = 0.082 + 0.055 * up + purr, hz = 0.135; head.x = b.x + hx * c + hz * s; head.z = b.z - hx * s + hz * c; head.y = b.y + hy * b.s; head.yaw = b.yaw + side; head.pitch = 0.42 - 0.62 * up + (love > 0 ? 0.12 * Math.sin(T * 3) - 0.1 : 0); head.roll = love > 0 ? 0.2 * Math.sin(T * 1.6) : 0.10 * (1 - up); head.q[0] = 0.02 * eyes; head.q[1] = 0.0125 * eyes; put(head); shade(seat, 0.62, 0.45);
        if (d < 1.9 && wait < 0) offer('cat', 'hand', b.x, b.z, d, () => { n++; love = 3.5; wait = 1.6; if (X) X.pet = 1.5; sound('pet'); sound('drone', { vol: 0.5, pitch: 0.7 }); fx?.burst?.('hearts', b.x, b.y + 0.5, b.z); if (n >= 3) { n = 0; found('cat', b.x, b.y + 0.7, b.z); } });
      } };
    });

    part('kite', () => {
      const q = site([YARD.kite])[0], k = body('kite', { s: 1.7 }), r = body('string', { s: 0.012, dir: new THREE.Vector3(0, 1, 0) }); let trick = 0, y = null;
      tint(k, col('#ffffff').multiplyScalar(1.7)); return { k, tick() { const v = to(q[0], q[1]) < SLEEP + 15; if (v && !k.on) y = ground(q[0], q[1], at.y + 1) ?? at.y; show(k, v); show(r, v); }, update(dt) { if (!k.on) return; const W = U.wind.value, a = Math.atan2(W.x, W.y) + 0.30 * Math.sin(T * 0.37) + 0.12 * Math.sin(T * 1.1), el = 0.95 + 0.10 * Math.sin(T * 0.53) + 0.03 * Math.sin(T * 2.1), len = 15; let x = Math.sin(a) * Math.cos(el) * len, h = Math.sin(el) * len, z = Math.cos(a) * Math.cos(el) * len, roll = 0.22 * Math.cos(T * 0.37) + 0.06 * Math.sin(T * 1.9);
        if (trick > 0) { trick -= dt; const c = (3.2 - trick) / 3.2 * TAU * 2, e = Math.sin(clamp(trick / 3.2) * Math.PI) * 3.2; x += Math.cos(a) * Math.sin(c) * e; z -= Math.sin(a) * Math.sin(c) * e; h += (Math.cos(c) - 1) * e * 0.8; roll = c; if (trick <= 0) { fx?.burst?.('confetti', k.x, k.y, k.z, { n: 40 }); found('kite', me.x, me.y + 1.8, me.z); } }
        k.x = q[0] + x; k.y = y + 0.5 + h; k.z = q[1] + z; k.yaw = a + Math.PI; k.pitch = -0.95; k.roll = roll; k.q[0] = Math.sin(T * 3.1) * 0.55; k.q[1] = 0.1 + 0.08 * Math.sin(T * 2.3); put(k); r.x = q[0]; r.y = y + 0.05; r.z = q[1]; r.dir.set(k.x - r.x, k.y - r.y, k.z - r.z); r.long = r.dir.length(); r.dir.normalize(); put(r); const d = to(q[0], q[1]); if (d < 2.4 && trick <= 0) offer('kite', 'hand', q[0], q[1], d, () => { trick = 3.2; sound('brush'); sound('glide'); if (X) X.pet = 1; }); } };
    });

    part('lamps', () => { // in the evening they wake up when you pass; all of them awake, and the garden begins to glow
      const l = site(YARD.lamps).map(([x, z], i) => ({ b: body('lamp', { x, z, yaw: i * 1.3 }), lit: 0, k: 0 })), c = new THREE.Color(); let party = 0;
      return { l, tick() { for (const o of l) { const v = to(o.b.x, o.b.z) < SLEEP; if (v && !o.b.on) { o.b.y = ground(o.b.x, o.b.z, at.y + 0.6) ?? at.y; show(o.b, true); put(o.b); } else if (!v) show(o.b, false); } if (night > 0.35 && l.every(o => o.lit > 0) && party < T) { party = T + 120; for (const o of l) { o.lit = 120; fx?.burst?.('fireflies', o.b.x, o.b.y + 0.9, o.b.z, { n: 7 }); } found('lamps', me.x, me.y + 1.8, me.z); } },
        update(dt) { l.forEach((o, i) => { if (!o.b.on) return; if (night > 0.3 && o.lit <= 0 && to(o.b.x, o.b.z) < 2.6) { o.lit = 75; note(i % 5, 'st', 0, 0.7); fx?.burst?.('glow', o.b.x, o.b.y + 0.4, o.b.z, { scale: 0.7 }); } o.lit = night < 0.25 ? 0 : Math.max(0, o.lit - dt); const k = o.k; o.k += ((o.lit > 0 ? 1 : 0) - o.k) * Math.min(1, dt * 3); if (Math.abs(k - o.k) > 0.002) tint(o.b, c.setRGB(1 + 1.9 * o.k, 1 + 1.25 * o.k, 1 + 0.55 * o.k)); shade(o.b, 0.24, 0.4); if (o.k > 0.02) { const f = o.k * (0.92 + 0.08 * Math.sin(T * 7 + i * 3)); F.put(GLOW, o.b.x, o.b.y + 0.26, o.b.z, 1.15, WARM, 0.55 * f); F.put(GLOW, o.b.x, o.b.y + 0.1, o.b.z, 2.2, WARM, 0.18 * f); } }); } };
    });

    part('drums', () => { // play something: they say it back
      const l = site(YARD.drums).map(([x, z]) => ({ b: body('drum', { x, z }), a: 0 })), got = []; let on_ = -1, rest = 0, back = -1, wait = 0, air = true;
      const hit = (i, vol = 1) => { l[i].a = 1; note(i, 'gz', to(l[i].b.x, l[i].b.z), 0.5 * vol); sound('land_wood', { vol: 0.9 * vol, pitch: 0.7 + i * 0.13 }); };
      return { l, hit, tick() { for (const o of l) { const v = to(o.b.x, o.b.z) < SMALL; if (v && !o.b.on) { const h = ground(o.b.x + 0.9, o.b.z, at.y + 0.4) ?? at.y; o.b.y = h; } show(o.b, v); if (v) put(o.b); } }, update(dt) { if (!l[0].b.on) return; let k = -1; for (let i = 0; i < l.length; i++) if (Math.hypot(me.x - l[i].b.x, me.z - l[i].b.z) < 0.52 && me.y - l[i].b.y < 0.55) k = i; const down = !!p.ground;
          if (k >= 0 && down && (k !== on_ || air)) { hit(k); back = -1; got.push(k); if (got.length > 8) got.shift(); rest = 1.5; } on_ = k; air = !down;
          if (rest > 0 && (rest -= dt) <= 0 && got.length > 1) { back = 0; wait = 0; } if (back >= 0 && (wait -= dt) <= 0) { if (back < got.length) { hit(got[back], 0.8); fx?.burst?.('ring', l[got[back]].b.x, l[got[back]].b.y + 0.3, l[got[back]].b.z, { scale: 0.7 }); wait = 0.32; back++; } else { back = -1; if (new Set(got).size > 2 || got.length > 4) found('drums', me.x, me.y + 1.8, me.z); got.length = 0; } }
          for (const o of l) { shade(o.b, 0.62, 0.42); if (o.a > 0) { o.a = Math.max(0, o.a - dt * 2.6); o.b.q[0] = 0.05 * o.a * Math.cos((1 - o.a) * 26); put(o.b); F.put(RING, o.b.x, o.b.y + 0.27, o.b.z, 0.45 + (1 - o.a) * 0.6, WARM, o.a * 0.8); } } } };
    });

    part('scope', () => { // look through it: the isles far away, one after another
      const [x, z, yaw] = YARD.scope, q = yard(x, 0, z), b = body('scope', { x: q.x, z: q.z, yaw: yaw + at.yaw + Math.PI }), V = new THREE.Vector3(), W = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), LOOK = [[-66, 9, 11], [-8, 9, -76], [0, 34, -330], [66, 20, -70], [78, 9, 44]]; let go = 0; const SEC = 3.1;
      const see = (camera, dt) => { const u = go / SEC, i = Math.min(LOOK.length - 1, Math.floor(u)), f = u - i, e = ease(clamp((f - 0.62) / 0.38)), A = LOOK[i], Z = LOOK[Math.min(LOOK.length - 1, i + 1)], G = C.giant?.body; V.set(A[0] + (Z[0] - A[0]) * e, A[1] + (Z[1] - A[1]) * e, A[2] + (Z[2] - A[2]) * e); if (i === 0 && G) { const k = ease(clamp((0.62 - f) / 0.4)); V.lerp(W.set(G.cx, G.cy + 1, G.cz), k); } V.x += Math.sin(T * 0.7) * 0.5; V.y += Math.sin(T * 0.9) * 0.3; camera.position.set(b.x, b.y + 7, b.z); M.lookAt(camera.position, V, UP); camera.quaternion.setFromRotationMatrix(M); if (camera.fov !== 13) { camera.fov = 13; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(true); };
      const stop = () => { if (go <= 0) return; go = 0; lens?.release?.(); }; let was = 50;
      return { b, stop, get looking() { return go > 0; }, tick() { const v = to(b.x, b.z) < SMALL; if (v && !b.on) { b.y = ground(b.x + 0.7, b.z, at.y + 0.4) ?? at.y; } show(b, v); if (v) put(b); }, update(dt) { if (!b.on) return; shade(b, 0.42, 0.4); if (go > 0) { go += dt; F.put(MASK, 0, 0, 0, 1, DARK, 1); if (go > SEC * LOOK.length) { stop(); found('scope', me.x, me.y + 1.8, me.z); } else if (speed > 1 && go > 0.5) stop(); return; } b.q[0] = -0.16 + 0.03 * Math.sin(T * 0.5); const d = to(b.x, b.z); if (d < 1.7 && lens?.take) offer('scope', 'camera', b.x, b.z, d, () => { go = 0.01; sound('pick'); was = w.camera.fov; lens.take(see); }); } };
    });

    part('boats', () => { // three paper boats on the pond of the terrace
      const o = YARD.boats, [x0, z0, x1, z1] = o.box, l = Array.from({ length: o.n }, (_, i) => ({ b: body('boat', { s: 1.2 }), a: i * 2.1, v: 0.12 + i * 0.03 })), c = yard((x0 + x1) / 2, o.y, (z0 + z1) / 2), hx = (x1 - x0) / 2 - 0.3, hz = (z1 - z0) / 2 - 0.3, TINTS = ['#ffffff', '#ffd9cc', '#d6ecff'].map(col); l.forEach((q, i) => tint(q.b, TINTS[i % 3]));
      return { tick() { const v = to(c.x, c.z) < SMALL; for (const q of l) show(q.b, v); }, update(dt) { if (!l[0].b.on) return; const near_ = clamp(1.4 - to(c.x, c.z) / 5) * clamp(speed / 5); l.forEach((q, i) => { q.v += ((0.10 + i * 0.03 + near_ * 0.5) - q.v) * Math.min(1, dt); q.a += q.v * dt; const s = 0.45 + 0.22 * i, x = Math.sin(q.a) * hx * s, z = Math.cos(q.a * 1.0 + 0.3 * i) * hz * s, b = q.b; b.yaw = Math.atan2(Math.cos(q.a) * hx, -Math.sin(q.a) * hz); b.x = c.x + x; b.z = c.z + z; b.y = c.y + 0.012 * Math.sin(T * 1.7 + i * 2); b.roll = 0.08 * Math.sin(T * 1.3 + i); put(b); }); } };
    });

    part('spoons', () => { // five porcelain spoons, hidden. Together they wake the old warrior
      const l = YARD.spoons.map(([x, y, z], i) => { const q = yard(x, y, z); return { b: body('spoon', { x: q.x, y: q.y, z: q.z, s: 1.25, pitch: -1.1 }), i, y0: q.y, got: had('sp' + i), up: 0 }; }), W = yard(THINGS.warrior[0], 1.4, THINGS.warrior[1]); let ceremony = 0, met = false; const greet = lamps => { try { const inn = resto?.()?.part?.('inn'); inn?.bow?.(); if (lamps) inn?.glow?.(); } catch { /* then without */ } }; if (had('spoons')) for (const o of l) o.got = true;
      return { l, tick() { for (const o of l) show(o.b, !o.got && to(o.b.x, o.b.z) < 18 || o.up > 0); }, update(dt) {
        for (const o of l) { const b = o.b; if (!b.on) continue; if (o.up > 0) { o.up -= dt; const k = 1 - o.up / 1.4, e = ease(clamp(k)); b.x = o.sx + (me.x - o.sx) * e; b.z = o.sz + (me.z - o.sz) * e; b.y = o.y0 + 1.8 * Math.sin(k * Math.PI * 0.8); b.yaw += dt * 14; b.s = 1.25 * (1 - 0.7 * k); F.put(GLOW, b.x, b.y, b.z, 0.8, BLUE, 0.8 * (1 - k)); put(b); if (o.up <= 0) show(b, false); continue; }
          b.yaw = T * 0.9 + o.i; b.y = o.y0 + 0.05 * Math.sin(T * 1.6 + o.i); put(b); F.put(GLOW, b.x, b.y, b.z, 0.42, BLUE, (0.10 + 0.28 * night) * (1 + 0.4 * Math.sin(T * 2.4 + o.i))); if ((T * 0.4 + o.i * 0.2) % 1 < dt * 0.4) fx?.burst?.('sparkle', b.x, b.y + 0.1, b.z, { n: 2, scale: 0.6 }); F.put(SHADOW, b.x, o.y0 - 0.45, b.z, 0.14, DARK, 0.25);
          if (to(b.x, b.z) < 1.05 && Math.abs(me.y + 0.7 - b.y) < 1.3) { o.got = true; o.up = 1.4; o.sx = b.x; o.sz = b.z; save?.tell('al.sp' + o.i); const n = l.filter(q => q.got).length; sound('gem'); note(n - 1, 'bl'); if (n < l.length) { const line = say('al.spoon', { n, m: l.length }); if (line) ui?.say?.(line, { icon: 'check' }); } else ceremony = 1.6; } }
        const w_ = Math.hypot(me.x - W.x, me.z - W.z); if (w_ > 9) met = false; else if (w_ < 4 && !met && had('spoons')) { met = true; greet(false); } // from then on he bows whenever you come to him
        if (ceremony > 0 && (ceremony -= dt) <= 0) { sound('gong'); greet(true); found('spoons', me.x, me.y + 1.8, me.z); for (const [dx, dz] of [[0, 0], [1.4, -1.6], [-2.4, -1.4], [-4.6, -1.6]]) fx?.burst?.('glow', W.x + dx, W.y + 0.9, W.z + dz, { scale: 1.6 }); fx?.burst?.('fireflies', W.x, W.y + 0.4, W.z, { n: 14 }); }
      } };
    });
  }

  for (let i = 0; i < parts.length; i++) parts[i].tick?.();
  return {
    get near() { return near; }, parts, batch: L.B, flat: F.mesh, found: () => SECRETS.filter(had), part: k => parts.find(q => q.name === k), body: L,
    use() { near?.use?.(); },
    update(dt, cam, dark = U.night?.value || 0) {
      T += dt; night = dark; near = null; speed = Math.hypot(me.vx || 0, me.vz || 0); still = speed < 0.4 ? still + dt : 0; F.clear();
      if ((tick -= dt) < 0) { tick = 0.5 / Math.max(1, parts.length); const q = parts[turn++ % parts.length]; try { q?.tick?.(); } catch (e) { fault(q, e); } } // one part looks round at a time
      for (const q of parts) if (q.bad < 4) try { q.update(dt); } catch (e) { fault(q, e); }
      F.done(); L.walls(w.unseen?.walled);
    },
    stop() { parts.find(q => q.name === 'scope')?.stop(); },
    dispose() { this.stop(); L.dispose(); F.dispose(); parts.length = 0; },
  };
  function fault(q, e) { if (q.bad++ < 2) console.error('sky: alive ' + q.name, e); } // a part that keeps failing is left out
}
