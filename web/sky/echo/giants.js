// WOLKENTUIN: the first time you see a giant. Each of the five comes in its own way, always in the same steps: a sign that it is near,
// the first sight, the roar, and after the fight the bow. Short: the owner wants few and short films. Never a flash, never louder than you set it, and it always ends with the giant on its own spot.
//   const G = createGiants(X)      X: { C.guards, w.scene, look?, me, sound?, crowd() | beasts, bowed?(id), met?(id), film?(sec, eye, look), shake?(k) }
//   G.show(id, on)                 its figure stands at its lair, or goes away (a giant you never met waits in its own way: under water, bent over like a statue ..)
//   await G.first(id)              the whole scene, under FILM s; true when it was played. G.hush (0..1): how silent the land has to be meanwhile
//   await G.again(id)              you come back: a look, a growl and it is ready for you, 2.4 s      G.skip()  a tap: whatever is being played ends at once
//   G.call(id)                     you challenge it: it looks up and growls at once, without a camera of its own
//   await G.bow(id)                it lies down for you, and stays so. Lies it already (after a fight), then only the dust settles
//   G.at(id) -> { B, x, y, z, yaw, state }     G.update(dt, t)     G.dispose()
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { clearOf } from '../lens.js';
import { rest } from '../combat/entrance_peak.js'; // ENTRANCE: how it rests
import { createShape, thinBody } from '../combat/giant_shape.js';
const { PI, sin, cos, min, max, random, hypot } = Math, mix = (a, b, k) => a + (b - a) * k, soft = k => { k = min(1, max(0, k)); return k * k * (3 - 2 * k); }, fall = k => min(1, max(0, k)) ** 2;
const HEIGHT = { krakel: 15 }, MANY = 110; export const FILM = 3.6;

// The lens of a scene stands behind you. Is there a rock behind you (the claws round the nest), then it stops before it: from your head outward, as far as it is free.
export function freeEye(C, head, eye, m = 0.3) {
  if (!C.near) return eye; let last = null; for (let k = 0.15; k < 1.001; k += 0.05) { const q = head.map((v, i) => mix(v, eye[i], k)); if (clearOf(C.near(q[0], q[2]), q[0], q[1], q[2], m) < 0) { if (last) return last; continue; } last = q; } return last || (m > 0.1 ? freeEye(C, head, eye, 0.1) : [head[0], head[1] + 0.4, head[2]]);
}

// How well you see a giant that lets you come close: 1, and thin when the lens is inside its body or right behind it (you stand beside it and turn round), so you always see yourself.
export function thinFor(g, me, eye) {
  const ex = eye.x - g.x, ez = eye.z - g.z, dx = me.x - eye.x, dz = me.z - eye.z, k = min(1, max(0, -(ex * dx + ez * dz) / (dx * dx + dz * dz || 1)));
  return 0.14 + 0.86 * soft((min(hypot(ex, ez), hypot(ex + dx * k, ez + dz * k) + 2.4) - 5.4) / 2); // no part of one that stands is further than 7.7 m from its middle
}

// ------------------------------------------------------------ smoke, dust, water, feathers and small lights: one drawing for all of them
function motes(scene) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(MANY * 3), Q = new Float32Array(MANY * 4), S = new Float32Array(MANY), list = []; for (const [n, a, k] of [['position', P, 3], ['tint', Q, 4], ['size', S, 1]]) g.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { high: { value: 844 } }, // tint.a = 0: it only gives light
    vertexShader: 'attribute vec4 tint; attribute float size; uniform float high; varying vec4 c; void main() { vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = min(900.0, size * projectionMatrix[1][1] * high * 0.5 / max(0.4, -q.z)); c = tint; }',
    fragmentShader: 'varying vec4 c; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float k = 1.0 - dot(q, q); if (k <= 0.0) discard; k = k * k * (0.75 + 0.25 * sin(q.x * 5.0 + c.r * 40.0) * sin(q.y * 6.0)); gl_FragColor = c * k; \n#include <colorspace_fragment>\n}' });
  const o = new THREE.Points(g, m), px = new THREE.Vector2(); o.name = 'giant-motes'; o.frustumCulled = false; o.visible = false; o.renderOrder = 6; o.onBeforeRender = r => { m.uniforms.high.value = r.getDrawingBufferSize(px).y; }; scene.add(o);
  return {
    add(x, y, z, q = {}) { if (list.length >= MANY) list.shift(); const e = { x, y, z, vx: 0, vy: 0, vz: 0, g: 0, size: 1, grow: 0, life: 2, t: 0, a: 0.5, light: 0, c: [0.03, 0.03, 0.04], ...q }; list.push(e); return e; },
    update(dt) {
      let n = 0; for (let i = list.length - 1; i >= 0; i--) { const e = list[i]; if ((e.t += dt) > e.life) list.splice(i, 1); }
      for (const e of list) { e.vy -= e.g * dt; const d = Math.exp(-dt * (e.drag ?? 0.8)); e.vx *= d; e.vz *= d; if (!e.g) e.vy *= d; e.x += e.vx * dt + (e.sway ? sin(e.t * 2.2 + e.size * 9) * e.sway * dt : 0); e.y += e.vy * dt; e.z += e.vz * dt; const u = e.t / e.life, k = e.once ? e.a : soft(u * (e.fast ?? 5)) * soft((1 - u) * 2.5) * e.a; if (e.once) e.life = -1; P.set([e.x, e.y, e.z], n * 3); Q.set([e.c[0] * k, e.c[1] * k, e.c[2] * k, e.light ? 0 : k], n * 4); S[n++] = (e.size + e.grow * e.t) * 2; }
      o.visible = n > 0; g.setDrawRange(0, n); if (n) for (const k of ['position', 'tint', 'size']) g.attributes[k].needsUpdate = true;
    },
    dispose() { o.removeFromParent(); g.dispose(); m.dispose(); }, clear() { list.length = 0; },
  };
}

export function createGiants(X) {
  const { C, w } = X, scene = w.scene, me = X.me, crowd = () => X.crowd?.() || X.beasts || null, by = Object.fromEntries(C.guards.map(g => [g.id, g])), O = {}, M = motes(scene), naps = [], runs = new Set(), shape = createShape(); let gone = false, fast = false, T = 0;
  const play = (n, vol = 0.8, at = null, more = {}) => { if (!fast && X.sound?.has?.(n)) X.sound.play(n, { vol, ...(at ? { at, reach: 34 } : {}), ...more }); };
  const nap = s => new Promise(r => { if (gone || fast) r(); else naps.push([s, r]); }), over = (sec, f) => new Promise(r => { if (gone) return r(); if (fast) { f(1); return r(); } runs.add({ t: 0, sec, f, r }); }); // f(0..1) at every picture, so long
  const shake = k => { if (!fast) X.shake?.(k); }, can = (B, a) => !!B?.body?.form.acts[a], act = (B, a, more) => { if (can(B, a)) B.do(a, more); return can(B, a); }, bowed = id => !!X.bowed?.(id), met = id => bowed(id) || !!X.met?.(id);
  // the place of a scene: where it stands, which way you are, how tall it is
  function site(id) { const g = by[id], s = X.from?.(g) || g.stand || { x: g.x + sin(g.yaw) * 13, y: g.y, z: g.z + cos(g.yaw) * 13 }, l = hypot(s.x - g.x, s.z - g.z) || 1, dx = (s.x - g.x) / l, dz = (s.z - g.z) / l; return { g, s, l, dx, dz, h: O[id]?.B?.h || 8, out: (a, up = 0, side = 0) => [g.x + dx * a - dz * side, g.y + up, g.z + dz * a + dx * side] }; }
  // low behind your shoulder and looking up: that is what makes it big. `up`: how far up it looks, in heights of the giant
  const film = (q, sec, up = 0.55, back = 3.6, more = 0) => !fast && X.film?.(sec, [q.s.x + q.dx * back - q.dz * 0.75, q.s.y + 1.15 + more, q.s.z + q.dz * back + q.dx * 0.75], q.out(0, q.h * up));
  const dust = (q, n, r, c = [0.040, 0.042, 0.055], a = 0.34) => { for (let i = 0; i < n; i++) { const w_ = i / n * PI * 2 + random() * 0.4, v = 5 + random() * 4; M.add(q.g.x + sin(w_) * r, q.g.y + 0.5 + random() * 0.6, q.g.z + cos(w_) * r, { vx: sin(w_) * v, vz: cos(w_) * v, vy: 0.7 + random(), size: 1 + random(), grow: 1.1, life: 1.8 + random(), a, c, fast: 9, drag: 1.6 }); } };
  const place = (o, x, y, z, yaw = o.g.yaw, tip = 0) => { o.x = x; o.y = y; o.z = z; o.yaw = yaw; if (o.B) { o.B.place(x, y, z, yaw); o.B.root.rotation.z = tip; } }, home = o => place(o, o.g.x, o.g.y, o.g.z);

  // how a giant you have not met waits: you see nothing, or something that could be a rock
  const WAIT = { nian: o => o.B.fade(0), krakel: o => o.B.fade(0), diepbek: o => { place(o, o.g.x, o.g.y - o.B.h * 1.5, o.g.z); o.B.fade(0); }, donderwiek: o => o.B.fade(0), holle: o => { act(o.B, 'heap'); o.B.glow(-0.4); } };
  // it lays its head down. Who still lies from his last blow (combat/view_giant.js: 'g-end') does not get up for it: he glides into the end of his bow
  const LAIN = 'g-end', lay = B => { const lain = B.what === LAIN; if (!act(B, 'bow')) return false; if (lain && B.now) B.time = B.now.dur - 0.05; return true; };
  function settle(o) { home(o); o.B.fade(1).glow(0); if (bowed(o.g.id)) { o.state = 'bow'; lay(o.B); } else if (X.rests?.(o.g.id) && rest(o.B, o.g.id)) { o.state = 'rest'; o.B.lookAt(null); } /* ENTRANCE: asleep until you come (combat/entrance.js) */ else if (met(o.g.id) || o.seen) { o.state = 'idle'; o.B.do('idle'); } else { o.state = 'wait'; WAIT[o.g.id]?.(o); } }
  function show(id, on = true) {
    const g = by[id]; if (!g || gone) return null; const o = O[id] ||= { g, B: null, state: '', busy: null, breath: 4, x: g.x, y: g.y, z: g.z, yaw: g.yaw };
    if (!on) { if (o.B && !o.busy) { crowd()?.free(o.B); o.B = null; o.state = ''; } return o; }
    if (!o.B && crowd()) { try { crowd().load(id)?.catch?.(() => {}); o.B = crowd().make(id, 1, { hue: 'plain' }); scene.add(o.B.root); settle(o); } catch (e) { console.warn('giant', id, e.message); } } return o;
  }

  // ------------------------------------------------------------ the five scenes
  const eyes = (q, a, up, k, c, wide) => { for (const s of [1, -1]) M.add(...q.out(a, up, s * wide), { size: 0.42 * k, once: true, a: 1, light: 1, c }); for (const s of [1, -1]) M.add(...q.out(a, up, s * wide), { size: 1.5 * k, once: true, a: 0.22, light: 1, c }); };
  // SHORT: a sign, the first sight, the roar: 3.5 s at most each, and first() ends any of them after FILM seconds by the clock on the wall.
  const FIRST = {
    // out of the smoke: two coals, then steps, then the head
    async nian(o, q) {
      const B = o.B, up = q.h * 0.62; B.fade(0); film(q, 2.3, 0.5); over(2.6, () => { if (random() < 0.5) { const p = q.out(1 + random() * 3, 0.6 + random() * q.h * 0.8, (random() - 0.5) * 9); M.add(...p, { vy: 0.5, vx: (random() - 0.5) * 0.8, size: 1.7 + random() * 1.4, grow: 0.5, life: 1.8, a: 0.45, c: [0.014, 0.010, 0.012], fast: 4 }); } });
      play('breath', 0.9, q.out(-3, 2)); const coals = over(1.7, k => { const lit = soft(k * 4); eyes(q, mix(-3, 2, soft(k)), up + sin(T * 1.3) * 0.12, 0.7 + lit * 0.4, [1.1 * lit, 0.32 * lit, 0.04 * lit], 0.85); });
      await nap(0.6); play('quake', 0.5, q.out(-2, 0)); shake(0.45); await nap(0.45); play('quake', 0.6, q.out(0, 0)); shake(0.45); B.walk(1.3); await Promise.all([coals, over(0.85, k => { B.fade(soft(k * 1.6)); place(o, ...q.out(mix(-1.8, 0, k))); })]);
      B.walk(0); home(o); await roar(o, q, [0.020, 0.014, 0.015]);
    },
    // above you: small feet, one tile, and then you look up
    async krakel(o, q) {
      const B = o.B, top = (HEIGHT[q.g.id] || 15) - 0.6; B.fade(0); play('legs', 0.8, q.out(3, 12)); const p = q.out(q.l - 2.4, top, 1.5); M.add(...p, { g: 9.8, vy: 0, size: 0.34, life: 1.7, a: 1, c: [0.09, 0.14, 0.12], fast: 40 });
      if (!fast) X.film?.(1.4, [q.s.x + q.dx * 2.4, q.s.y + 0.9, q.s.z + q.dz * 2.4], q.out(1, top - q.h * 0.3)); B.glow(0.5); B.walk(1.6); await over(0.95, k => { B.fade(soft(k * 2)); place(o, ...q.out(mix(-4.5, 0.6, soft(k)), top), q.g.yaw, PI); }); B.walk(0); play('growl', 0.6, q.out(0, top)); await nap(0.35); // it hangs there and looks at you
      film(q, 0.8, 0.5); await over(0.6, k => place(o, ...q.out(0.6 * (1 - k), top * (1 - fall(k))), q.g.yaw, PI * (1 - soft(k * 1.15)))); home(o); play('quake', 1, q.out(0)); shake(1); dust(q, 18, 3); act(B, 'hit'); await nap(0.2); await roar(o, q);
    },
    // a small light on the water, so pretty that you look; out it goes, and up it comes
    async diepbek(o, q) {
      const B = o.B, D = q.h * 1.5; place(o, q.g.x, q.g.y - D, q.g.z); B.fade(0); film(q, 1.2, 0.12, 3.2); play('deep', 0.6, q.out(4, -2)); const lure = k => { const a = mix(1, q.l * 0.55, soft(k * 1.5)), s = sin(T * 0.7) * 1.2 * (1 - k), y = 0.5 + 0.18 * sin(T * 1.6), on = soft(k * 5); M.add(...q.out(a, y, s), { size: 0.34, once: true, a: on, light: 1, c: [1.2, 0.98, 0.62] }); M.add(...q.out(a, y, s), { size: 1.9, once: true, a: on * 0.3, light: 1, c: [0.75, 0.62, 0.30] }); M.add(...q.out(a, -0.35 - y * 0.4, s), { size: 0.9, once: true, a: on * 0.22, light: 1, c: [0.5, 0.75, 0.6] }); }; await over(1, lure); await over(0.2, k => lure(1 - k * 0.98));
      play('quake', 0.8, q.out(0)); shake(0.5); film(q, 1.2, 0.62); B.glow(0.6); await over(0.9, k => { B.fade(soft(k * 6)); place(o, q.g.x, q.g.y - D * (1 - k) ** 3, q.g.z); if (k < 0.8) { const a = random() * PI * 2, r = o.B.r * 1.1; M.add(q.g.x + sin(a) * r, q.g.y + 0.3, q.g.z + cos(a) * r, { vx: sin(a) * 2.4, vz: cos(a) * 2.4, vy: 5 + random() * 4, g: 9.8, size: 0.5 + random() * 0.5, life: 1.3, a: 0.5, c: [0.050, 0.12, 0.14], fast: 12 }); } }); home(o); await roar(o, q, [0.030, 0.075, 0.09]);
    },
    // something as wide as the sky goes over you, and then it falls out of the clouds
    async donderwiek(o, q) {
      const B = o.B, P = q.l + 26; B.fade(0); play('wings', 0.6); if (!fast) X.film?.(1.1, [q.s.x + q.dx * 2.6, q.s.y + 0.8, q.s.z + q.dz * 2.6], q.out(-6, 15)); act(B, 'fly'); await over(1, k => { B.fade(soft(k * 7) * soft((1 - k) * 5)); place(o, ...q.out(mix(P, -30, k), 15 + 13 * k * k, 2), q.g.yaw + PI); if (random() < 0.25) M.add(...q.out(q.l - 2 + random() * 6, 9, (random() - 0.5) * 8), { vy: -1.4, g: 0.15, sway: 1.6, size: 0.14, life: 3, a: 1, c: [0.015, 0.02, 0.035], fast: 9 }); }); // black feathers come down
      film(q, 1.3, 0.5); act(B, 'dive'); play('wings', 0.9, q.out(0, 20)); await over(0.7, k => { B.fade(soft(k * 5)); place(o, ...q.out(-9 * (1 - k), 46 * (1 - fall(k)))); }); home(o); B.fade(1); act(B, 'land'); play('quake', 1, q.out(0)); shake(1); dust(q, 22, 3.5, [0.060, 0.064, 0.085], 0.34); await nap(0.4);
      play('thunder', 0.7); await roar(o, q, [0.055, 0.058, 0.078]);
    },
    // an old statue on the steps, bent over, without any light. It gets up
    async holle(o, q) {
      const B = o.B; home(o); B.fade(1); act(B, 'heap'); B.glow(-0.4); film(q, 2.3, 0.5); play('tilefall', 0.3, q.out(1, 1), { pitch: 1.6 }); await nap(0.6); if (!act(B, 'rise')) B.do('idle'); play('hum4', 0.45); over(1.5, k => B.glow(mix(-0.4, 0, soft(k * 1.6)))); for (const [s, v] of [[0.35, 0.45], [0.4, 0.6], [0.4, 0.7]]) { await nap(s); play('tilefall', v, q.out(0, 3), { pitch: 0.7 }); shake(0.2 + v * 0.25); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; M.add(q.g.x + sin(a) * 2.6, q.g.y + 0.4 + random() * 3, q.g.z + cos(a) * 2.6, { vy: 0.7 + random() * 0.6, size: 0.10 + random() * 0.1, life: 2.2, a: 0.8, light: 1, c: [0.62, 0.74, 1], sway: 0.6, fast: 3 }); } await nap(0.3); await roar(o, q, [0.030, 0.036, 0.065]);
    },
  };
  async function roar(o, q, c) { const B = o.B; B.lookAt(me.x, me.y + 1.3, me.z); film(q, 1.8, 0.62, 3.2); if (!act(B, 'roar')) act(B, 'call'); await nap(0.45); play('growl', 1, q.out(1, q.h * 0.7)); shake(0.9); dust(q, 12, 2.6, c, 0.26); await nap(0.95); }
  async function first(id) {
    const o = show(id); if (!o?.B || !FIRST[id]) return false; if (o.busy) return o.busy; const q = site(id); o.busy = (async () => {
      o.state = 'first'; await Promise.race([Promise.resolve(crowd()?.load?.(id)).catch(() => {}), nap(5)]); if (gone) return false; for (let i = 0; i < 60 && !o.B.body && !gone; i++) await nap(0.05); q.h = o.B.h; o.B.lookAt(me.x, me.y + 1.3, me.z);
      const end = setTimeout(skip, FILM * 1000); /* a slow phone plays slower than the clock */ try { await FIRST[id](o, q); } finally { clearTimeout(end); o.seen = true; if (!gone && o.B) settle(o); } return !gone;
    })(); try { return await o.busy; } finally { o.busy = null; fast = false; }
  }
  function skip() { if (![...Object.values(O)].some(o => o.busy)) return false; fast = true; for (const [, r] of naps.splice(0)) r(); for (const r of [...runs]) { runs.delete(r); r.f(1); r.r(); } return true; }
  async function again(id) { // it knows you: it lifts its head, and growls
    const o = show(id); if (!o?.B?.body || o.busy || bowed(id)) return false; const q = site(id); q.h = o.B.h; o.busy = (async () => { o.B.lookAt(me.x, me.y + 1.3, me.z); film(q, 2.6, 0.55, 3.2); await nap(0.5); if (!act(o.B, 'roar')) act(o.B, 'call'); o.B.glow(0.5); await nap(0.6); play('growl', 0.8, q.out(1, q.h * 0.7)); shake(0.6); await nap(1.5); o.B.glow(0); return true; })(); try { return await o.busy; } finally { o.busy = null; fast = false; }
  }
  function call(id) { // you challenge it: it hears you at once, also while the fight itself is still on its way
    const o = O[id], B = o?.B; if (!B?.body || o.busy) return false; B.lookAt(me.x, me.y + 1.3, me.z); if (!act(B, 'call')) act(B, 'roar'); B.glow(0.5); const q = site(id); play('growl', 0.8, q.out(1, B.h * 0.7)); shake(0.35); return true;
  }
  async function bow(id) { // it comes down slowly; its light grows soft, and dust settles
    const o = show(id); if (!o?.B) return; await o.busy; const q = site(id), B = o.B, lies = B.what === 'bow' || B.what === LAIN; q.h = B.h; film(q, 3.6, 0.3, 5.2); /* you are in it too, also upright */ home(o); B.fade(1).lookAt(null); o.state = 'bow'; o.busy = Promise.resolve(); play('breath', 0.8, q.out(1, 2)); if (B.what !== 'bow' && !lay(B)) act(B, 'sleep'); over(3, k => B.glow(-0.12 * soft(k))); await nap(lies ? 0.6 : 1.9); dust(q, 9, 2.4, undefined, 0.22); shake(0.25); await nap(1.2); o.busy = null; fast = false;
  }

  function update(dt, t) {
    if (gone || !(dt > 0)) return; T = t ?? T + dt; for (let i = naps.length - 1; i >= 0; i--) if ((naps[i][0] -= dt) <= 0) naps.splice(i, 1)[0][1](); for (const r of [...runs]) { r.t += dt; r.f(min(1, r.t / r.sec)); if (r.t >= r.sec) { runs.delete(r); r.r(); } }
    for (const id in O) { const o = O[id]; if (o.B?.body && o.posed !== o.B) { o.posed = o.B; if (!o.busy && o.state !== 'away') settle(o); } /* its pack comes later than its place: only now it can lie down, or sit there like a statue */ const B = o.B; if (B?.body && w.camera && (!o.busy || o.state === 'bow') && (o.state === 'idle' || o.state === 'rest' || o.state === 'bow')) { const at = B.root.position, eye = w.camera.position, body = hypot(me.x - at.x, me.z - at.z) < 22 && Math.abs(me.y - at.y) < 12 ? thinBody(shape.balls(B), eye, me) : 1, /* just beaten it lies where it fell, not on its place */ to = min(body, hypot(me.x - o.x, me.z - o.z) < 16 && Math.abs(me.y - o.y) < 12 && !o.busy ? thinFor(o, me, eye) : 1), v = body < 0.2 ? to : B.veil + (to - B.veil) * (1 - Math.exp(-(to < B.veil ? 16 : 6) * dt)); if (B.veil !== to) B.fade(Math.abs(v - to) < 0.01 ? to : v); }
      if (B?.body && !o.busy && (o.state === 'idle' || o.state === 'wait') && !bowed(id) && X.rests?.(id)) settle(o); /* the fights came later than the land */ if (o.state === 'rest') { if (B?.body && B.what !== 'repose' && B.what !== 'enter') rest(B, id); if (hypot(me.x - o.x, me.z - o.z) < 24 && (o.breath -= dt) < 0) { o.breath = 6 + random() * 2; play('breath', 0.45, [o.x, o.y + 2, o.z]); } }
      if (!o.B || o.state !== 'idle') continue; const d = hypot(me.x - o.x, me.y - o.y, me.z - o.z); if (d < 30) o.B.lookAt(me.x, me.y + 1.2, me.z); else o.B.lookAt(null); if (d < 24 && (o.breath -= dt) < 0) { o.breath = 7 + random() * 5; play('breath', 0.5, [o.x, o.y + 2, o.z]); } }
    M.update(dt);
  }
  return { ready: Promise.resolve(), show, first, again, skip, bow, call, settle: (id, lies) => { const o = O[id]; if (o?.B && !o.busy && !lies) settle(o); }, update, at: id => O[id] || null, get hush() { for (const id in O) if (O[id].busy) return 1; return 0; }, get busy() { return this.hush > 0; },
    dispose() { gone = true; for (const [, r] of naps.splice(0)) r(); for (const r of runs) r.r(); runs.clear(); for (const id in O) if (O[id].B) crowd()?.free?.(O[id].B); M.dispose(); } };
}
