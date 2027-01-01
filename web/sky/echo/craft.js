// WOLKENTUIN: what you make a lantern of, out in the world. A tuft of reed with silver plumes, a glittering quartz: you walk past
// and it comes along. After a while it has grown again. And the workbenches, where the page to make them opens.
// Where everything lies: lodes.js; how many you get and when it is back: rules/catch.js; the shapes: craft_shapes.js.
//   createCraft({ w, C, me, p, fx, audio, ui, t, store, pack, openBook }) pack(): those who walk along -> { near, take(id), update(dt), dispose() }
//     near: { id, kind: 'stone' | 'bench', what, d, x, y, z, icon, label, name, use } or null
// On the screen: one stroke for each kind that is near (five at most), one for the light round them, one for a bench.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { MATERIALS, LANTERNS, canMake } from './rules/catch.js';
import { BY_ID } from './rules/species.js';
import { lodesOf, benchesOf } from './lodes.js';
import { stoneShape, benchShape, stoneLight } from './craft_shapes.js';
import { stoneArt, lampArt } from './craft_art.js';

export const SEE = 46, HAND = 1.45, REACH = 2.9, FAR = 70; // metres: seen from, picked up in passing, the button, a bench
const MOST = 10, SIZE = { reed: 1.05, quartz: 1.15, jade: 1.05, amber: 1.05, star: 1.15 }, { sin, cos, hypot, min, max, PI } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
export const FLY = 0.62; // s: from the ground to your bag

// who brings one more: one of those that walk along with you, of the family that knows this material
export const helper = (kind, s) => s.team.walk.find(id => BY_ID[s.creatures.find(c => c.id === id)?.species]?.family === MATERIALS[kind].hand);

// soft round lights, all in one stroke: start(), dot(x, y, z, colour, how strong, how wide in metres) as often as you like, end()
export function createDots({ w, n = 110, name = 'light' }) {
  const { U } = w.look, N = n, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), gg = new THREE.BufferGeometry(), px = { value: 500 }, size = new THREE.Vector2(); let nd = 0;
  for (const [k, a, n] of [['position', pos, 3], ['col', col, 3], ['siz', siz, 1]]) gg.setAttribute(k, new THREE.BufferAttribute(a, n).setUsage(THREE.DynamicDrawUsage));
  const halo = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { px, fogNear: U.fogNear, fogFar: U.fogFar },
    vertexShader: 'attribute vec3 col; attribute float siz; uniform float px, fogNear, fogFar; varying vec3 c; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); c = col * (1.0 - 0.7 * smoothstep(fogNear, fogFar, -m.z)) * smoothstep(0.4, 1.8, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = siz * px / max(0.5, -m.z); }',
    fragmentShader: 'varying vec3 c; void main() { vec2 q = (gl_PointCoord - 0.5) * 2.0; float r = length(q); if (r > 1.0) discard; float ray = max(0.0, 1.0 - abs(q.x) * abs(q.y) * 60.0) * pow(1.0 - r, 3.0) * 0.5; gl_FragColor = vec4(min(c * (pow(1.0 - r, 2.2) * 0.5 + ray + pow(max(0.0, 1.0 - r * 3.0), 2.0)), vec3(0.85)), 1.0);\n#include <colorspace_fragment>\n}' });
  const dots = new THREE.Points(gg, halo); dots.frustumCulled = false; dots.renderOrder = 6; dots.name = name; dots.visible = false;
  return {
    points: dots, start() { nd = 0; }, dot(x, y, z, c, a, s) { if (nd >= N || a < 0.01) return; pos[nd * 3] = x; pos[nd * 3 + 1] = y; pos[nd * 3 + 2] = z; col[nd * 3] = c.r * a; col[nd * 3 + 1] = c.g * a; col[nd * 3 + 2] = c.b * a; siz[nd++] = s; },
    end() { dots.visible = nd > 0; if (nd) { px.value = w.renderer.getDrawingBufferSize(size).y; gg.setDrawRange(0, nd); for (const k of ['position', 'col', 'siz']) gg.attributes[k].needsUpdate = true; } }, dispose() { gg.dispose(); halo.dispose(); },
  };
}

export function createCraft({ w, C, me, p, fx, audio, ui, t, store, pack = null, openBook = () => {} }) {
  const group = new THREE.Group(), look = w.look, U = look.U, own = []; group.name = 'craft'; w.scene.add(group);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3(), F = new THREE.Vector3(); let T = 0, near = null, tick = 0, closed = false, first = true;
  const lodes = lodesOf(C).map((l, i) => ({ ...l, i, yaw: i * 2.4, k: 0, took: 0, there: false, d: 99, wait: 0 })), kinds = Object.keys(MATERIALS), crowd = {}, benches = benchesOf(C);
  const paint = { reed: look.toon({ vertexColors: true, kind: 'plain', side: THREE.DoubleSide, sway: 0.5, glow: 0.12 }), quartz: look.toon({ vertexColors: true, kind: 'plain', glow: 0.2, gloss: 9 }), jade: look.toon({ vertexColors: true, kind: 'plain', glow: 0.14, gloss: 8 }), amber: look.toon({ vertexColors: true, kind: 'plain', glow: 0.26, gloss: 9 }), star: look.toon({ vertexColors: true, kind: 'plain', glow: 0.1, gloss: 7 }) };
  for (const k of kinds) { if (!lodes.some(l => l.kind === k)) continue; const m = crowd[k] = new THREE.InstancedMesh(stoneShape(k), paint[k], MOST); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.name = 'stone ' + k; group.add(m); own.push(m); }

  // ------------------------------------------------------------ the workbenches
  const wood = look.toon({ vertexColors: true, kind: 'plain', glow: 0.05 });
  for (const b of benches) { const m = b.m = new THREE.Mesh(benchShape(), wood); m.position.set(b.x, b.y, b.z); m.rotation.y = b.yaw; m.castShadow = m.receiveShadow = true; m.visible = false; m.name = 'bench'; group.add(m); b.s = sin(b.yaw); b.c = cos(b.yaw); }
  function aside(b) { // you do not walk through it
    if (!p || p.dead > 0 || p.y > b.y + 0.8 || p.y < b.y - 1) return; const dx = p.x - b.x, dz = p.z - b.z, x = dx * b.c - dz * b.s, z = dx * b.s + dz * b.c, X = 0.78 + 0.34, Z = 0.42 + 0.34, a = X - Math.abs(x), c = Z - Math.abs(z); if (a <= 0 || c <= 0) return;
    const mx = a < c ? a * Math.sign(x || 1) : 0, mz = a < c ? 0 : c * Math.sign(z || 1); p.x += mx * b.c + mz * b.s; p.z += -mx * b.s + mz * b.c;
  }

  // ------------------------------------------------------------ light: soft round everything that lies there, and now and then a glint
  const D = createDots({ w, n: 110, name: 'craft light' }), dot = D.dot; group.add(D.points); own.push(D);
  const LIGHT = Object.fromEntries(kinds.map(k => [k, new THREE.Color(stoneLight[k])])), WARM = new THREE.Color('#ffce86');

  // ------------------------------------------------------------ what you just picked up, small under what you carry
  const chips = document.createElement('div'); chips.className = 'cr-got'; chips.setAttribute('aria-live', 'polite'); chips.onclick = e => { if (e.target.closest('span')) { audio.play?.('tap'); openBook('make'); } }; ui.root.append(chips); const chip = {};
  function got(kind, n) {
    const have = store.state.bag.stones?.[kind] | 0; let e = chip[kind]; if (!e?.isConnected) { e = chip[kind] = document.createElement('span'); e.dataset.tap = ''; e.innerHTML = `${stoneArt(kind)}<b></b><em></em>`; e.plus = 0; chips.append(e); } e.plus += n; e.title = t('stone.' + kind); e.children[1].textContent = have; e.children[2].textContent = '+' + e.plus; e.classList.remove('is-new'); void e.offsetWidth; e.classList.add('is-new'); clearTimeout(e.bell); e.bell = setTimeout(() => { e.classList.add('is-gone'); setTimeout(() => e.remove(), 400); }, 3600);
  }
  // the moment you have enough for one: a small lantern that opens the page. Once for every kind, until you had none again
  const could = {}; let ready = null; function enough() {
    if (!store.state.started) return;
    const bag = store.state.bag; for (const k in LANTERNS) { const n = canMake(k, bag); if (n && !could[k] && !first) offer(k); could[k] = n > 0; if (ready?.kind === k && !n) ready.away(); } first = false;
  }
  function offer(kind) {
    ready?.away(); const e = document.createElement('button'); e.type = 'button'; e.className = 'cr-ready'; e.innerHTML = `${lampArt(kind)}<b></b>`; e.lastChild.textContent = t('do.make'); e.onclick = () => { api.away(); audio.play?.('tap'); openBook('make', kind); }; chips.append(e); audio.play?.('note', { n: 7, on: 'bl', vol: 0.5 });
    const bell = setTimeout(() => api.away(), 9000), api = ready = { kind, away() { clearTimeout(bell); if (ready === api) ready = null; e.classList.add('is-gone'); setTimeout(() => e.remove(), 400); } };
  }

  // ------------------------------------------------------------ picking up
  const there = l => !(store.state.back?.[l.id] > store.now()); let hand = [], bell = 0; const NOTE = { reed: 4, quartz: 7, jade: 5, amber: 6, star: 9 };
  function take(l) {
    if (l.took || !l.there || l.wait > T || !store.state.started) return; l.took = 0.001; l.there = false; hand.push(l); clearTimeout(bell); bell = setTimeout(send, 260); // two that lie together go in one letter
    audio.play?.('pick'); audio.play?.('note', { n: NOTE[l.kind], on: 'bl', vol: 0.55 }); fx.burst?.(l.kind === 'reed' ? 'leaves' : 'sparks', l.x, l.y + 0.35, l.z, { n: 6, scale: 0.7 });
  }
  function send() {
    const by = {}; for (const l of hand) (by[l.kind] ||= []).push(l); hand = [];
    for (const kind in by) { const who = helper(kind, store.state), L = by[kind]; store.do('gather', { ids: L.map(l => l.id), ...(who ? { by: who } : {}) }).catch(() => { for (const l of L) if (there(l)) l.wait = T + 8; }); // no: it lies there again, and waits a moment
      const n = L.length * (MATERIALS[kind].n + (who ? 1 : 0)); setTimeout(() => { if (closed) return; got(kind, n); audio.play?.('note', { n: NOTE[kind] + 3, on: 'bl', vol: 0.5 }); if (who) try { pack?.()?.at?.(who)?.do?.('hop'); } catch { /* it is busy */ } enough(); }, (FLY - 0.26) * 1000); }
  }

  function update(dt) {
    T += dt; near = null; D.start(); const night = U.night?.value || 0, cam = w.camera, X = me.x, Y = me.y, Z = me.z; if ((tick -= dt) < 0) { tick = 0.4; for (const l of lodes) { l.d0 = hypot(l.x - X, l.z - Z); l.there = !l.took && there(l); } if (!hand.length) enough(); }
    const n = {}; for (const k in crowd) n[k] = 0; cam.getWorldDirection(F); const free = store.state.started && !(p?.dead > 0) && !(p?.stun > 0);
    for (const l of lodes) {
      if (l.d0 > SEE + 8 && !l.took) { l.k = l.there ? 1 : 0; continue; } const dx = l.x - X, dz = l.z - Z, d = hypot(dx, dz), dy = Math.abs(l.y - Y);
      if (l.took) { l.took += dt; if (l.took > FLY) { l.took = 0; l.k = 0; l.there = there(l) && l.wait > T; } } else l.k = l.there && l.wait < T ? min(1, l.k + dt * 1.6) : max(0, l.k - dt * 4);
      if (!l.took && l.k <= 0) continue; if (d > SEE && !l.took) continue;
      if (!l.took && free && l.k > 0.5 && dy < 1.5) { if (d < HAND) take(l); else if (d < REACH && p?.ground && (!near || d < near.d)) near = { id: l.id, kind: 'stone', what: l.kind, d, x: l.x, y: l.y, z: l.z, icon: 'hand', label: t('do.take'), name: t('stone.' + l.kind), use: () => take(l) }; }
      const f = l.took ? l.took / FLY : 0, up = l.took ? ease(f / 0.4) : 0, go = l.took ? ease((f - 0.34) / 0.66) : 0, dim = clamp((SEE - d) / 7), s = (l.took ? 1 : back(l.k)) * dim * (1 - go * 0.86) * SIZE[l.kind], x = l.x + (X - l.x) * go, z = l.z + (Z - l.z) * go, y = l.y + up * 0.6 * (1 - go) + (Y + 1.05 - l.y) * go;
      const c = LIGHT[l.kind], g = max(0, sin(T * 0.9 + l.i * 2.1)) ** 14, wet = l.kind === 'reed' ? 0.75 : 0.4; dot(x, y + wet * SIZE[l.kind] * (1 - go * 0.6), z, c, (0.1 + 0.16 * night + (l.took ? 0.45 : 0)) * dim * l.k, 1.5 + (l.took ? 0.4 : 0));
      if (!l.took) { const a = l.i * 1.7 + Math.floor((T * 0.9 + l.i * 2.1) / (2 * PI)) * 2.4; dot(x + sin(a) * 0.13, y + wet + 0.08 * cos(a * 3), z + cos(a) * 0.13, c, g * (0.75 + 0.25 * night) * dim * l.k, 0.7); } else for (let i = 1; i < 4; i++) { const k = ease((f - 0.34 - i * 0.05) / 0.66); if (k > 0) dot(l.x + (X - l.x) * k, l.y + 0.9 * (1 - k) + (Y + 1.05 - l.y) * k, l.z + (Z - l.z) * k, c, 0.5 * (1 - i * 0.22) * (1 - f * 0.4), 0.42); }
      const m = crowd[l.kind]; if (n[l.kind] >= MOST || !(d < 4 || (x - cam.position.x) * F.x + (y - cam.position.y) * F.y + (z - cam.position.z) * F.z > 0)) continue; // not what is behind you
      m.setMatrixAt(n[l.kind]++, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, l.yaw + (l.took ? l.took * 7 : 0), 0)), S.setScalar(max(0.001, s))));
    }
    for (const k in crowd) { const m = crowd[k]; m.count = n[k]; m.visible = n[k] > 0; if (n[k]) m.instanceMatrix.needsUpdate = true; }
    for (const b of benches) {
      const dx = b.x - X, dz = b.z - Z, d = hypot(dx, dz); b.m.visible = d < FAR; if (!b.m.visible) continue; b.m.castShadow = d < 26; aside(b);
      for (let i = 0; i < 3; i++) { const q = (i - 1) * 0.42, a = 0.2 + 0.4 * night + 0.05 * sin(T * 1.7 + i); dot(b.x + q * b.c - 0.33 * b.s, b.y + 1.6, b.z - q * b.s - 0.33 * b.c, WARM, a, 1.1); }
      if (free && d < 2.6 && Math.abs(b.y - Y) < 1.5 && p?.ground && !near) near = { id: 'bench.' + b.id, kind: 'bench', what: 'bench', d, x: b.x, y: b.y + 1.2, z: b.z, icon: 'lantern', label: t('do.make'), name: '', use: () => openBook('make') };
    }
    D.end();
  }
  return {
    get near() { return near; }, lodes, benches, update, take(id) { const l = lodes.find(q => q.id === id); if (l) take(l); },
    dispose() { if (closed) return; closed = true; if (hand.length) { clearTimeout(bell); const by = {}; for (const l of hand) (by[l.kind] ||= []).push(l.id); for (const k in by) store.do('gather', { ids: by[k] }).catch(() => {}); } ready?.away(); chips.remove(); w.scene.remove(group); for (const o of own) o.dispose?.(); }, // the shapes and materials are shared
  };
}
