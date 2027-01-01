// ECHO ISLES: small lights in the world. What you can find (it floats and turns until
// you take it), chests with a lid that opens, a column of light over what the guide
// means, and the wisp: a little light that flies ahead of you and waits when you wait.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { createNav } from './nav.js';
import { FAMILIES } from './rules/species.js';
import { familyAt } from './rules/treasures.js';

const KIND = { crystal: 'f_crystal', dumpling: 'f_dumpling' }, GLOW = { crystal: '#8ff0ff', dumpling: '#ffe2a6', chest: '#ffcf6a', feast: '#fff0b8', ...Object.fromEntries(Object.entries(FAMILIES).map(([k, f]) => ['dish:' + k, f.color])) };
const SEE = 58, FIGHT = 11, MAX = 14; // metres, and how many of one kind are drawn at once
const FAR = 14; // from here on, in the low picture, a closed chest is two drawings: the same shape and colours, only the fine differences in shine are gone

// The same model in two drawings: all metal, and all the rest. null when its parts do not share one picture. parts: [part, where it stands on the first model or nothing]
export function plainer(parts) {
  const map = parts[0]?.[0].material.map; if (!parts.length || parts.some(([p]) => p.material.map !== map || !p.geometry.index)) return null; const kinds = new Map();
  for (const [p, at] of parts) { const k = p.material.name === 'metal', l = kinds.get(k) || kinds.set(k, { from: [], most: 0, material: null }).get(k); l.from.push([at ? p.geometry.clone().translate(...at) : p.geometry, !!at]); if (p.geometry.index.count > l.most) { l.material = p.material; l.most = p.geometry.index.count; } }
  const out = [...kinds.values()].map(l => { const geometry = THREE.mergeGeometries(l.from.map(q => q[0])); for (const [g, mine] of l.from) if (mine) g.dispose(); return { geometry, material: l.material }; }); if (out.every(q => q.geometry)) return out; for (const q of out) q.geometry?.dispose(); return null;
}
// FOOD: a bowl with the favourite dish of a family, about 0.4 m wide, or its feast: a lacquered tray with three of them. One drawing, all colours in its corners.
const TASTE = { ember: ['#e8622a', '#ffd9a0', 5], bloom: ['#b9d98a', '#f7f2da', 5], stone: ['#fbf4e2', '#a8713c', 7], storm: ['#eebf62', '#c98a35', 4], tide: ['#f3dcc4', '#d9a58c', 5], dusk: ['#c98d4a', '#8a5426', 3] }; // two colours, and how many pieces
const bowls = new Map();
export function bowlOf(family, feast = false) {
  const key = family + (feast ? '+' : ''), had = bowls.get(key); if (had) return had; const l = [], F = FAMILIES[family] || FAMILIES.bloom, [a, b, n] = TASTE[family] || TASTE.bloom;
  const add = (g, c, x = 0, y = 0, z = 0) => { g.deleteAttribute('uv'); g.translate(x, y, z); const k = new THREE.Color(c), q = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < q.length; i += 3) { q[i] = k.r; q[i + 1] = k.g; q[i + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(q, 3)); l.push(g); };
  const bowl = (x, y, z, s) => {
    add(new THREE.LatheGeometry([[0.001, 0], [0.09, 0], [0.1, 0.025], [0.17, 0.08], [0.205, 0.14], [0.19, 0.142], [0.15, 0.09], [0.001, 0.08]].map(([r, h]) => new THREE.Vector2(r * s, h * s)), feast ? 16 : 22), F.deep, x, y, z); add(new THREE.CylinderGeometry(0.168 * s, 0.15 * s, 0.03 * s, 16), a, x, y + 0.108 * s, z);
    for (let i = 0; i < n; i++) { const t = i / (n > 3 ? n - 1 : n) * 6.283, r = n > 3 && i === n - 1 ? 0 : 0.088 * s; add(new THREE.SphereGeometry(0.056 * s, 10, 7).scale(1, 0.72, 1), i % 2 ? a : b, x + Math.sin(t) * r, y + (r ? 0.135 : 0.165) * s, z + Math.cos(t) * r); }
  };
  if (feast) { add(new THREE.CylinderGeometry(0.46, 0.43, 0.05, 28), '#8c2f24', 0, 0.06, 0); add(new THREE.CylinderGeometry(0.47, 0.47, 0.022, 28), '#e2b04a', 0, 0.085, 0); for (let i = 0; i < 3; i++) { const t = i * 2.094; add(new THREE.CylinderGeometry(0.035, 0.03, 0.05, 8), '#8c2f24', Math.sin(t) * 0.3, 0.025, Math.cos(t) * 0.3); bowl(Math.sin(t) * 0.235, 0.095, Math.cos(t) * 0.235, 0.95); } } else bowl(0, 0, 0, 1);
  const g = THREE.mergeGeometries(l); for (const q of l) q.dispose(); g.userData.kept = true; bowls.set(key, g); return g;
}
const paints = new WeakMap(); // one paint for every bowl of a world, so it is ready before the first one stands before a nose. It goes with the world
export function bowlPaint(w) { let m = paints.get(w); if (!m) { m = w.look.toon({ vertexColors: true, kind: 'plain', glow: 0.12, gloss: 4 }); m.side = THREE.DoubleSide; paints.set(w, m); } return m; }
// what lies in a chest (coins, the lining): nobody sees it before the lid opens
export const within = p => { const g = p.geometry; if (!g.boundingBox) g.computeBoundingBox(); const { min: a, max: b } = g.boundingBox; return a.x > -0.46 && b.x < 0.46 && a.y > 0.1 && b.y < 0.42 && a.z > -0.32 && b.z < 0.32; };

// one model in many places, in as few strokes as the model has materials
function crowd(group, parts, n, cast = false) {
  const list = parts.map(p => { const m = new THREE.InstancedMesh(p.geometry, p.material, n); m.count = 0; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = cast; group.add(m); return m; });
  return { set(i, m) { for (const l of list) l.setMatrixAt(i, m); }, done(k, dark = cast) { for (const l of list) { l.count = k; if (cast && l.castShadow !== dark) l.castShadow = dark; l.visible = k > 0; l.instanceMatrix.needsUpdate = true; } }, dispose() { for (const l of list) { group.remove(l); l.dispose(); } } };
}

export function createLights({ w, C, lid = { at: [0, 0.44, -0.33] } }) {
  const group = new THREE.Group(), U = w.look.U, own = []; w.scene.add(group);
  const has = n => w.pieces.has?.(n), simple = c => { const g = new THREE.OctahedronGeometry(0.25), m = w.look.toon({ kind: 'metal', color: c }); own.push(g); return [{ geometry: g, material: m }]; };
  const box = () => { const g = new THREE.BoxGeometry(1, 0.6, 0.7).translate(0, 0.3, 0); own.push(g); return [{ geometry: g, material: w.look.toon({ kind: 'wood', color: '#8c3b2a' }) }]; };
  const bright = parts => parts.map(p => { if (!('glow' in p.material)) return p; const m = p.material.clone(); m.onBeforeCompile = p.material.onBeforeCompile; m.customProgramCacheKey = p.material.customProgramCacheKey; m.glow = Math.max(0.3, m.glow || 0); own.push(m); return { geometry: p.geometry, material: m }; });
  const things = (C.finds || []).map((f, i) => ({ f, i, k: 0, took: 0, open: 0, vis: 0, gone: false })), by = {}; createNav(C).finds = things; // your companions smell what is not gone yet
  for (const k in KIND) by[k] = { list: things.filter(t => t.f.kind === k), C: crowd(group, bright(has(KIND[k]) ? w.pieces.parts(KIND[k]) : simple(GLOW[k])), MAX) };
  for (const o of things) if (o.f.kind === 'dish' || o.f.kind === 'feast') { // a crowd for each family that has something here
    const w_ = familyAt(o.f.id); if (!w_) continue; const k = o.f.kind + ':' + w_; if (!by[k]) { by[k] = { list: [], C: null, m: bowlPaint(w), w: w_, feast: o.f.kind === 'feast' }; } by[k].list.push(o);
  }
  for (const k in by) if (!by[k].C) by[k].C = crowd(group, [{ geometry: bowlOf(by[k].w, by[k].feast), material: by[k].m }], Math.min(MAX, by[k].list.length));
  const chests = things.filter(t => t.f.kind === 'chest'), outer = has('chest') ? w.pieces.parts('chest') : box(), closes = has('chest') && has('chest_lid'), box1 = crowd(group, closes ? outer.filter(p => !within(p)) : outer, Math.max(1, chests.length), true), boxIn = closes ? crowd(group, outer.filter(within), Math.max(1, chests.length)) : null, box2 = has('chest_lid') ? crowd(group, w.pieces.parts('chest_lid'), Math.max(1, chests.length), true) : null;
  const flat = closes ? plainer([...outer.filter(p => !within(p)).map(p => [p]), ...w.pieces.parts('chest_lid').map(p => [p, lid.at])]) : null, box3 = flat ? crowd(group, flat, Math.max(1, chests.length)) : null; for (const p of flat || []) own.push(p.geometry);
  // Is it in the picture, or could it be in the next one? With room round it, and always what is close (its shadow, a quick turn). These crowds stand all over the land, so the renderer can not tell
  const eye = new THREE.Vector3(), ahead = new THREE.Vector3(); let cone = -1;
  const look = () => { const c = w.camera; if (!c?.projectionMatrix) return; const p = c.projectionMatrix.elements; c.getWorldPosition(eye); ahead.set(0, 0, -1).transformDirection(c.matrixWorld); cone = Math.cos(Math.min(Math.PI, Math.atan(Math.hypot(1 / p[0], 1 / p[5])) + 0.3)); };
  const inView = (x, y, z) => { const a = x - eye.x, b = y - eye.y, c = z - eye.z, d = Math.hypot(a, b, c); return cone <= -1 || d < 12 || a * ahead.x + b * ahead.y + c * ahead.z > d * cone; };
  for (const c of chests) { const m = (C.stones || []).concat(C.areas || []).filter(q => q.area === c.f.area || q.key === c.f.area)[0]; c.yaw = c.f.yaw ?? (m ? Math.atan2(m.x - c.f.x, m.z - c.f.z) : 0); } // they look to the middle of their isle

  // a soft ball of light round everything that is there, one stroke for all
  const N = MAX * 3 + 24, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), gg = new THREE.BufferGeometry(); own.push(gg);
  gg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); gg.setAttribute('col', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage)); gg.setAttribute('siz', new THREE.BufferAttribute(siz, 1).setUsage(THREE.DynamicDrawUsage));
  const px = { value: 500 }, halo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, /* many sparks in one spot never burn out to white */ uniforms: { px, fogNear: U.fogNear, fogFar: U.fogFar },
    vertexShader: 'attribute vec3 col; attribute float siz; uniform float px, fogNear, fogFar; varying vec3 c; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); c = col * (1.0 - 0.7 * smoothstep(fogNear, fogFar, -m.z)) * smoothstep(1.4, 4.2, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = siz * px / max(0.5, -m.z); }',
    fragmentShader: 'varying vec3 c; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(min(c * (pow(1.0 - r, 2.4) * 0.5 + pow(max(0.0, 1.0 - r * 3.4), 2.0)), vec3(0.85)), 1.0);\n#include <colorspace_fragment>\n}' });
  own.push(halo); const dots = new THREE.Points(gg, halo); dots.name = 'small light'; dots.frustumCulled = false; dots.renderOrder = 6; group.add(dots); let nd = 0;
  const cols = Object.fromEntries(Object.entries(GLOW).map(([k, v]) => [k, new THREE.Color(v)])), warm = new THREE.Color('#ffe9a8'), cool = new THREE.Color('#b9fff0');
  // out of view, or behind the walls of the room you are in: left out, else all of them together are one drawing for nothing
  const AT = new THREE.Vector3(), glows = (x, y, z, s) => inView(x, y, z) && !w.unseen?.walled?.(AT.set(x, y, z), s / 2 + 0.5);
  const dot = (x, y, z, c, a, s) => { if (nd >= N || a < 0.01 || !glows(x, y, z, s)) return; pos[nd * 3] = x; pos[nd * 3 + 1] = y; pos[nd * 3 + 2] = z; col[nd * 3] = c.r * a; col[nd * 3 + 1] = c.g * a; col[nd * 3 + 2] = c.b * a; siz[nd++] = s; };

  // the column: a thin veil that is brightest at its foot and gone before it reaches the clouds
  const cg = new THREE.CylinderGeometry(1, 0.55, 1, 20, 1, true).translate(0, 0.5, 0), cm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, t: U.time, dark: U.dark || { value: 0 }, c: { value: new THREE.Color('#ffe6a0') } },
    vertexShader: 'varying vec2 q; varying vec3 n, v; void main() { q = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * vec3(normal.x, 0.0, normal.z)); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: 'uniform float a, t, dark; uniform vec3 c; varying vec2 q; varying vec3 n, v; void main() { float e = pow(abs(dot(normalize(n), normalize(v))), 2.6), s = 0.82 + 0.18 * sin(q.x * 37.7 + t * 0.9 + sin(q.y * 9.0 - t * 0.6) * 1.4); gl_FragColor = vec4(c * e * s * a * (1.0 - 0.72 * dark) * pow(1.0 - q.y, 2.2) * smoothstep(0.0, 0.02, q.y), 1.0);\n#include <colorspace_fragment>\n}' });
  own.push(cg, cm); const beam = new THREE.Mesh(cg, cm); beam.visible = false; beam.frustumCulled = false; beam.renderOrder = 5; group.add(beam);
  const B = { x: 0, y: 0, z: 0, on: false, a: 0 };

  // the wisp and its tail
  const TAIL = 9, wisp = { x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, a: 0, on: false, t: 0, tail: new Float32Array(TAIL * 3), next: 0, i: 0 };

  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), at = lid.at;
  const put = (x, y, z, yaw, s, rx = 0) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, yaw, 0)), S.set(s, s, s));

  const out = { taken: [] }; let got = {}, wide = SEE; // SPEED: in a fight what lies further off draws back (its glow stays), and comes again after it: a chest is five drawings
  function update(dt, t, me) {
    const want = w.quiet?.level ? FIGHT : SEE; wide = Math.abs(want - wide) < .05 ? want : wide + (want - wide) * (1 - Math.exp(-(want < wide ? 6 : 1.6) * dt));
    look(); const few = w.tier === 'low'; nd = 0; px.value = w.renderer.getDrawingBufferSize(size).y;
    for (const k in by) { let n = 0; for (const o of by[k].list) {
      const f = o.f, gone = !!got[f.id] || o.took > 0; if (gone && !o.took) { o.vis = 0; continue; } const dx = f.x - me.x, dz = f.z - me.z, d = dx * dx + dz * dz; if (d > SEE * SEE) { o.vis = 0; continue; }
      if (o.took) { o.took += dt * 1.9; if (o.took >= 2) { if (!got[f.id]) got[f.id] = 1; o.took = 0; o.vis = 0; continue; } }
      o.vis = Math.min(1, o.vis + dt * 2); const g = Math.min(1, Math.max(0, o.took - 1)), e = g * g * (3 - 2 * g), y = f.y + 0.72 + Math.sin(t * 1.7 + o.i) * 0.09, s = o.vis * (1 - e * 0.85) * (1 - Math.min(1, Math.max(0, (Math.sqrt(d) - SEE + 8) / 8)));
      // what you take flies to you and is gone in your hands
      const x1 = f.x + (me.x - f.x) * e, y1 = y + (me.y + 1.1 - y) * e + Math.sin(e * Math.PI) * 0.9, z1 = f.z + (me.z - f.z) * e; const c = o.took ? 1 : Math.min(1, Math.max(0, (wide - Math.sqrt(d)) / 6)); if (n < (by[k].list.length < MAX ? by[k].list.length : MAX) && (wide === SEE || c > 0) && (o.took || inView(x1, y1, z1))) by[k].C.set(n++, put(x1, y1, z1, t * (1.1 + g * 9) + o.i, Math.max(0.001, wide === SEE ? s : s * c)));
      dot(x1, y1, z1, cols[k] || cols.feast, (by[k].feast ? 0.6 : 0.34 + 0.08 * Math.sin(t * 2.1 + o.i * 2)) * s, 1.9);
    } by[k].C.done(n); }
    let n = 0, nf = 0, ni = 0, close = 99; for (const o of chests) { const f = o.f, dx = f.x - me.x, dz = f.z - me.z; if (dx * dx + dz * dz > SEE * SEE * 1.6) continue; const was = got[f.id] || o.took; o.open += ((was ? 1 : 0) - o.open) * Math.min(1, dt * 5);
      const c = wide === SEE || o.took ? 1 : Math.min(1, Math.max(0, (wide - Math.hypot(dx, dz)) / 6)); if (c > 0 && few && box3 && o.open < 0.004 && dx * dx + dz * dz > FAR * FAR) { if (inView(f.x, f.y, f.z)) box3.set(nf++, put(f.x, f.y, f.z, o.yaw, c)); } else if (c > 0 && (o.took || inView(f.x, f.y, f.z))) { close = Math.min(close, Math.hypot(dx, dz)); const m = put(f.x, f.y, f.z, o.yaw, c); box1.set(n, m); if (boxIn && o.open > 0.004) boxIn.set(ni++, m); if (box2) { R.copy(M); box2.set(n, M.compose(P.set(at[0], at[1], at[2]), Q.setFromEuler(E.set(-1.9 * o.open, 0, 0)), S.set(1, 1, 1)).premultiply(R)); } n++; }
      if (!was) dot(f.x, f.y + 0.6, f.z, cols.chest, 0.24 + 0.06 * Math.sin(t * 1.9 + o.i), 2.6); else if (o.took && (o.took += dt) < 2.6) dot(f.x, f.y + 0.7, f.z, cols.chest, 0.7 * (2.6 - o.took) / 2.6, 3.4); } const dark = close < (w.quiet?.level ? 5 : 11); box1.done(n, dark); box2?.done(n, dark); box3?.done(nf); boxIn?.done(ni); // SPEED: its shadow is six drawings, only close by
    // the column over the wish
    B.a += ((B.on ? 1 : 0) - B.a) * Math.min(1, dt * 1.6); beam.visible = B.a > 0.01; if (beam.visible) { const d = Math.hypot(B.x - me.x, B.z - me.z), far = Math.min(1, Math.max(0, (d - 3) / 9)), r = 0.5 + Math.min(1.7, d * 0.018); cm.uniforms.a.value = B.a * far * 0.5; beam.position.set(B.x, B.y, B.z); beam.scale.set(r, 13 + d * 0.16, r); beam.visible = far > 0.01; }
    fly(dt, t);
    for (const k of ['position', 'col', 'siz']) gg.attributes[k].needsUpdate = true; gg.setDrawRange(0, nd); dots.visible = nd > 0;
  }
  const size = new THREE.Vector2();
  // it goes softly to where it should be, a little restless, and never through your face
  function fly(dt, t) {
    const o = wisp; o.a += ((o.on ? 1 : 0) - o.a) * Math.min(1, dt * 2); if (o.a < 0.01 && !o.on) return; o.t += dt; const h = Math.min(dt, 0.05), k = 9, c = 5.4, tx = o.tx + Math.sin(o.t * 1.3) * 0.35, ty = o.ty + Math.sin(o.t * 2.1) * 0.22, tz = o.tz + Math.cos(o.t * 1.1) * 0.35;
    o.vx += ((tx - o.x) * k - o.vx * c) * h; o.vy += ((ty - o.y) * k - o.vy * c) * h; o.vz += ((tz - o.z) * k - o.vz * c) * h; const v = Math.hypot(o.vx, o.vy, o.vz), m = v > 13 ? 13 / v : 1; o.x += o.vx * m * h; o.y += o.vy * m * h; o.z += o.vz * m * h;
    if ((o.next -= dt) < 0) { o.next = 0.07; o.i = (o.i + 1) % TAIL; o.tail[o.i * 3] = o.x; o.tail[o.i * 3 + 1] = o.y; o.tail[o.i * 3 + 2] = o.z; }
    dot(o.x, o.y, o.z, warm, o.a * (1 + 0.2 * Math.sin(o.t * 5)), 0.95); dot(o.x, o.y, o.z, cool, o.a * 0.5, 0.42);
    for (let j = 1; j < TAIL; j++) { const q = (o.i - j + TAIL) % TAIL; dot(o.tail[q * 3], o.tail[q * 3 + 1], o.tail[q * 3 + 2], warm, o.a * 0.36 * (1 - j / TAIL) ** 1.6, 0.3); }
  }
  return {
    update, things,
    set(found) { got = { ...found }; for (const o of things) o.gone = !!got[o.f.id]; },                         // ids you have already
    near(me, r = 1.5) { let b = null, m = r * r; for (const o of things) { const f = o.f; if (o.took || got[f.id]) continue; const dx = f.x - me.x, dz = f.z - me.z, q = f.kind === 'chest' ? 2.1 : r, d = dx * dx + dz * dz; if (d < q * q && d < Math.max(m, q * q) && Math.abs(f.y - me.y) < 1.9) { b = o; m = d; } } return b; },
    take(o) { o.took = o.f.kind === 'chest' ? 0.001 : 1; o.gone = true; }, has: id => !!got[id], give(id) { got[id] = 1; for (const o of things) if (o.f.id === id) o.gone = true; }, // what you take is yours at once
    beam(on, x, y, z, color) { B.on = !!on; if (on) { if (Math.abs(B.x - x) + Math.abs(B.z - z) > 3) B.a = 0; B.x = x; B.y = y; B.z = z; if (color) cm.uniforms.c.value.set(color); } },
    wisp(on, x, y, z, from) { if (on && from && (wisp.a < 0.02 || Math.hypot(wisp.x - from.x, wisp.z - from.z) > 30 /* you fell or were carried: it begins beside you again, in this very picture */)) { wisp.a = 0; wisp.x = from.x; wisp.y = from.y + 1.6; wisp.z = from.z; wisp.vx = wisp.vy = wisp.vz = 0; for (let j = 0; j < TAIL; j++) { wisp.tail[j * 3] = wisp.x; wisp.tail[j * 3 + 1] = wisp.y; wisp.tail[j * 3 + 2] = wisp.z; } } wisp.on = !!on; if (on) { wisp.tx = x; wisp.ty = y; wisp.tz = z; } }, get spark() { return wisp; },
    dispose() { w.scene.remove(group); for (const k in by) by[k].C.dispose(); box1.dispose(); box2?.dispose(); box3?.dispose(); boxIn?.dispose(); for (const x of own) x.dispose(); },
  };
}
