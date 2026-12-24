// ECHO ISLES: the battle as a small show in the world itself. The rules (rules/battle.js) decide everything;
// this file only shows what happens, one creature at a time, and passes your taps on.
//
//   const arena = createArena({ w, C, beasts, fx, ui, audio, cam })
//   arena.play({ stone, a, b, seed, vs, auto, bodies }) -> Promise<{ acts, winner }>
//       stone: an echo stone of C.stones, or { x, y, z } where the wild one stands. a: yours, b: the others, one to three each.
//       vs: { name } or a text, for the small line at the top. bodies: { creatureId: B } creatures that stand there already: they are
//       used and left where they are; for all others the arena makes a body and takes it away at the end.
//   arena.update(dt, t)   once a frame, before w.update. While arena.on the camera is ours: do not call cam.follow.
//       When nobody calls it, it looks after itself.   arena.pace: multiply the time of beasts.update by it (a short stop when a blow lands, twice as fast)
//   arena.stop()          at any moment: everything is gone at once, and play() gives { acts, winner: null, stopped: true }
//
// Who does what: paint.js draws light, drops, silk and ink; signs.js has the twelve signature moves; here are the places, the camera,
// the blows, the arcs of life under each creature, the three portraits and the ending.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { floorAt } from '../sim.js';
import { clear } from '../camera.js';
import { BY_ID, FAMILIES, ABILITIES } from './rules/species.js';
import { createBattle as rules, SWEET, WAIT, SYNERGIES } from './rules/battle.js';
import { paintOf } from './paint.js';
import { createSigns } from './signs.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const smooth = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, into = k => k * k * k, back = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const EASE = { smooth, out, into, back, line: k => k }, RATE = 0.75, CASTRATE = 0.62, REST = 1.75, CASTREST = 1.05, HUSH = 1; // battle seconds in a second of show: until a blow lands, until an ability lands, what comes after them, and while your ring closes
const WORDS = { // until texts.js has them
  nl: { ea_win: 'Gewonnen', ea_lose: 'Mooi geprobeerd', ea_tap: 'Tik als de ring het portret raakt', ea_fast: 'Sneller', ea_skip: 'Overslaan', ea_late: 'De steen gonst harder' },
  zh: { ea_win: '赢了', ea_lose: '打得不错', ea_tap: '光圈碰到头像时点一下', ea_fast: '加速', ea_skip: '跳过', ea_late: '回声石越来越响' },
};

export function createArena({ w, C = null, beasts, fx = null, ui = null, audio = null, cam = null, battle = rules, t: words = ui?.t }) {
  const scene = w.scene, look = w.look, doc = globalThis.document, P = paintOf(scene, look), D = P.dots, K = P.strokes, signs = createSigns({ w, P });
  const view = cam || w.cam || null, say = (n, o) => audio?.play?.(n, o);
  let on = false, phase = '', B = null, done = null, T = 0, acts = [], list = [], queue = [], tweens = [], speed = 1, still = 0, slow = 1, frac = 0, rate = RATE, rest = REST, landed = 0, quick = 1, auto = false, seen = -1, ticker = 0, tick0 = 0, lang = 'nl', run = 0, hud = null, site = null, shown = false;
  const now = () => globalThis.performance?.now() ?? 0;

  // ------------------------------------------------------------ time: everything hangs on one clock, so it can stop, slow down and go faster
  const later = (sec, fn) => { queue.push({ at: T + sec, fn, run }); };
  const tween = (sec, fn, end) => { tweens.push({ at: T, sec: Math.max(0.001, sec), fn, end, run }); };
  function clock() {
    for (let i = 0; i < queue.length; i++) if (queue[i].at <= T) { const q = queue[i]; queue.splice(i--, 1); if (q.run === run) q.fn(); if (!on) return; }
    for (let i = 0; i < tweens.length; i++) { const q = tweens[i], k = Math.min(1, (T - q.at) / q.sec); q.fn(k); if (k >= 1) { tweens.splice(tweens.indexOf(q), 1); i--; q.end?.(); } if (!on) return; }
  }

  // ------------------------------------------------------------ the place
  const ground = (x, z, y) => { if (!C?.near) return y; const g = floorAt(C, x, z, y + 1.6, 0); return g > y - 3 ? g : y; };
  const SLOTS = [[1.36, -1.35], [2.85, 0.1], [1.4, 1.45]]; // how far from the middle, how far from the eye: number i stands opposite number i
  const slot = (S, side, i, n, k, o) => { const [p, q] = n === 1 ? [1.55, 0] : n === 2 ? SLOTS[i * 2] : SLOTS[i], a = (side ? p : -p) * k, b = q * k; o.x = S.x + S.ux * a + S.vx * b; o.z = S.z + S.uz * a + S.vz * b; return o; };
  // round the stone (or round the wild one): the flattest and most open side, the stone in the back of the picture
  const BULK = { shroom_s: 0.5, shroom_m: 1.3, tree: 0.9, elder: 2.4, rock: 1.3, bush: 1.1, reeds: 0.8, spire: 1.6, gem_m: 0.8, gem_l: 1.3, moongate: 3, pavilion: 4, bamboo: 1.4, root: 3, kiln: 1.8, inkgate: 2.5, jars: 0.9, nest: 0.8 }, bulky = []; // what stands about without being hard: it may not stand in front of anybody either
  for (const d of C?.decor || []) { const n = d.name || '', b = BULK[n] ?? BULK[n.split('_')[0]]; if (b) bulky.push([d.x, d.z, b * (d.s || 1)]); }
  const crowded = (S, k, o, na, nb) => { let c = 0; const l = 8.5 * k; for (const [x, z, b] of bulky) { const dx = S.x - x, dz = S.z - z; if (dx * dx + dz * dz > 200) continue; const u = clamp((dx * Math.sin(S.yaw) + dz * Math.cos(S.yaw)) / l, 0, 1); if (Math.hypot(dx - Math.sin(S.yaw) * l * u, dz - Math.cos(S.yaw) * l * u) < b + 0.5) c += 5; for (let s = 0; s < 2; s++) for (let j = 0, n = s ? nb : na; j < n; j++) { slot(S, s, j, n, k, o); if (Math.hypot(o.x - x, o.z - z) < b + 0.7) c += 5; } } return c; };
  function findSite(stone, k, tall, na, nb) {
    const skew = tall ? 0.95 : 0.26, best = { cost: 1e9 }, o = {}, isStone = !!(stone.id !== undefined && stone.r !== undefined || stone.area), sun = look?.U?.sunDir?.value;
    for (let i = 0; i < 24; i++) for (const far of isStone ? [1, 1.35] : [0]) {
      const yaw = (stone.yaw || 0) + Math.PI + i / 24 * TAU, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx, D0 = far * (1.4 * k + 2.4), S = { yaw, x: stone.x - fx * D0 + rx * D0 * 0.16, z: stone.z - fz * D0 + rz * D0 * 0.16, y: stone.y, k };
      S.ux = rx * Math.cos(skew) + fx * Math.sin(skew); S.uz = rz * Math.cos(skew) + fz * Math.sin(skew); S.vx = tall ? fx * Math.cos(skew) - rx * Math.sin(skew) : fx; S.vz = tall ? fz * Math.cos(skew) - rz * Math.sin(skew) : fz; // so nobody hides behind another
      let cost = Math.abs(wrap(yaw - Math.PI - (stone.yaw || 0))) * 0.25 + (far > 1 ? 0.3 : 0);
      if (C?.near) {
        S.y = ground(S.x, S.z, stone.y);
        for (let s = 0; s < 2; s++) for (let j = 0, n = s ? nb : na; j <= n; j++) { if (j < n) slot(S, s, j, n, k, o); else { o.x = S.x + S.ux * (s ? 4 : -4) * k; o.z = S.z + S.uz * (s ? 4 : -4) * k; } const g = floorAt(C, o.x, o.z, S.y + 1.6, 0), d = Math.abs(g - S.y); cost += j < n ? (d > 1.2 ? 12 : d * 1.6) : d > 1.2 ? 1 : 0; for (const q of C.near(o.x, o.z)) if (q.kind !== 'land' && !q.gone && q.cy > S.y + 0.4 && q.cy - q.h < S.y + 1 && Math.hypot(q.cx - o.x, q.cz - o.z) < (q.r || Math.max(q.hx, q.hz)) + 0.6) cost += j < n ? 6 : 1; }
        const far2 = 8.5 * k; cost += (1 - clear(C, S.x, S.y + 1.2, S.z, S.x - fx * far2, S.y + 3.2, S.z - fz * far2)) * 9; const g = floorAt(C, S.x - fx * far2, S.z - fz * far2, S.y + 12, 0); if (g > S.y + 2) cost += 8; cost += crowded(S, k, o, na, nb);
      }
      if (sun) cost += Math.max(0, fx * sun.x + fz * sun.z) * 0.5; // rather with the sun behind us
      if (cost < best.cost) Object.assign(best, S, { cost });
    }
    return best;
  }

  // ------------------------------------------------------------ who takes part
  function body(c) { try { return beasts.make(c.species, c.stage ? 1 : 0, { hue: c.hue || 'plain' }); } catch { return null; } }
  function actor(c, u, own) {
    const s = BY_ID[c.species], st = s.stages[c.stage ? 1 : 0], b = own || body(c) || ghostBody(s, st), f = FAMILIES[s.family];
    return { c, u, s, B: b, own: !own, side: u.side, i: u.i, r: b.r || st.r, h: b.h || st.size, fam: f, x: 0, y: 0, z: 0, yaw: 0, want: 0, hx: 0, hy: 0, hz: 0, up: 0, kx: 0, kz: 0, kvx: 0, kvz: 0, tip: 0, mv: null, spin: 0, left: 1, seen: 1, trail: 1, shield: 0, out: false, dizzy: 0, look: null, vis: 0, moved: 0, breeze: 0, hue: new THREE.Color(f.color), deep: new THREE.Color(f.deep) };
  }
  function ghostBody(s, st) { // a creature that could not be loaded: a small light in its colour, so the battle goes on
    const root = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(st.r, 20, 14).translate(0, st.r, 0), look.toon({ color: FAMILIES[s.family].color, glow: 0.4 })); root.add(m);
    return { id: s.id, root, r: st.r, h: st.size, place(x, y, z, yaw) { root.position.set(x, y, z); root.rotation.y = yaw; }, walk() {}, do(n, o) { o?.then && later(0.6, o.then); }, mood() {}, lookAt() {}, glow() {}, fade(k) { root.visible = k > 0.02; }, scale(k) { root.scale.setScalar(k); }, ghost: true, dispose() { m.geometry.dispose(); } };
  }
  const call = (a, n, ...o) => { try { return a.B[n]?.(...o); } catch (e) { if (!call.told) { call.told = true; console.warn(e); } } }; // a creature that stumbles never stops the show
  const act = (a, n, o) => call(a, 'do', n, o || {});
  const by = (s, i) => list.find(a => a.side === s && a.i === i) || null, team = s => list.filter(a => a.side === s);
  const mid = (a, k = 0.55) => [a.x + a.kx, a.y + a.up + a.h * k, a.z + a.kz];
  // go somewhere: run (the feet go along), or leap with an arc of so many metres
  function move(a, x, z, sec, { arc = 0, ease = 'smooth', run: feet = false, y = null, then = null, turn = true } = {}) {
    const g = y ?? ground(x, z, a.hy || a.y); a.mv = { at: T, sec: Math.max(0.02, sec), x0: a.x, y0: a.y, z0: a.z, u0: a.up, x1: x, y1: g, z1: z, arc, ease: EASE[ease] || smooth, feet, then, l: Math.hypot(x - a.x, z - a.z) }; if (turn && a.mv.l > 0.2) a.want = Math.atan2(x - a.x, z - a.z);
  }
  const face = (a, x, z) => { if (Math.hypot(x - a.x, z - a.z) > 0.05) a.want = Math.atan2(x - a.x, z - a.z); };
  const front = a => { a.want = Math.atan2(site.ux * (a.side ? -1 : 1), site.uz * (a.side ? -1 : 1)); }; // to the others
  const home = (a, sec = 0.42, arc = 0.35) => move(a, a.hx, a.hz, sec, { arc, turn: false, then: () => front(a) });
  function poseAll(dt, real) {
    for (const a of list) {
      const m = a.mv; let v = 0;
      if (m) { const k = Math.min(1, (T - m.at) / m.sec), e = m.ease(k), px = a.x, pz = a.z; a.x = mix(m.x0, m.x1, e); a.z = mix(m.z0, m.z1, e); a.y = mix(m.y0, m.y1, e); a.up = mix(m.u0, 0, e) + m.arc * 4 * k * (1 - k); if (dt > 0) v = Math.hypot(a.x - px, a.z - pz) / dt; if (m.feet) a.y = ground(a.x, a.z, a.y); if (k >= 1) { a.mv = null; a.up = 0; m.then?.(); } if (!m.feet) v = 0; }
      if (dt > 0) { // the push of a blow swings back
        const w2 = 90, c = 13; a.kvx += (-a.kx * w2 - a.kvx * c) * dt; a.kvz += (-a.kz * w2 - a.kvz * c) * dt; a.kx += a.kvx * dt; a.kz += a.kvz * dt; if (!(Math.abs(a.kx) < 2 && Math.abs(a.kz) < 2)) a.kx = a.kz = a.kvx = a.kvz = 0;
        a.yaw = wrap(a.yaw + wrap(a.want - a.yaw) * (1 - Math.exp(-9 * dt)));
      }
      call(a, 'place', a.x + a.kx, a.y + a.up, a.z + a.kz, a.yaw + a.spin, a.tip); call(a, 'walk', v);
      a.seen += (a.left - a.seen) * (1 - Math.exp(-9 * real)); if (a.trail > a.seen) a.trail = Math.max(a.seen, a.trail - real * 0.38); else a.trail = a.seen;
    }
  }

  // ------------------------------------------------------------ life: a thin arc on the ground, at the side of the eye. No numbers
  const G = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); G.index = quad.index; G.setAttribute('position', quad.attributes.position); G.instanceCount = 0;
  const iP = new THREE.InstancedBufferAttribute(new Float32Array(24), 4), iV = new THREE.InstancedBufferAttribute(new Float32Array(24), 4), iC = new THREE.InstancedBufferAttribute(new Float32Array(24), 4); for (const [n, q] of [['iP', iP], ['iV', iV], ['iC', iC]]) { q.setUsage(THREE.DynamicDrawUsage); G.setAttribute(n, q); }
  const arcs = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { yaw: { value: 0 }, sun: { value: 1 } },
    vertexShader: `uniform float yaw; attribute vec4 iP, iV, iC; varying vec2 q; flat varying vec4 vV, vC; flat varying float vR;
      void main() { q = position.xz; vV = iV; vC = iC; vR = iP.w; float s = sin(yaw), c = cos(yaw); vec2 d = position.xz * iP.w; vec4 m = viewMatrix * vec4(iP.xyz + vec3(-c * d.x + s * -d.y, 0.0, s * d.x + c * -d.y), 1.0); gl_Position = projectionMatrix * m; vec4 e = projectionMatrix * vec4(m.xy, m.z + 0.16, 1.0); gl_Position.z = e.z / e.w * gl_Position.w; }`,
    fragmentShader: `varying vec2 q; flat varying vec4 vV, vC; flat varying float vR;
      float cut(float d) { return clamp(d / max(fwidth(d), 1e-5) + 0.5, 0.0, 1.0); }
      void main() { // vV: life, what was just lost, shield 0..1, how clear; vC: colour, 1 = down
        float l = length(q) * vR, r = vR - 0.09, a = atan(q.x, q.y), k = a / 1.32 * 0.5 + 0.5, w = 0.028, d = abs(l - r); vec4 o = vec4(0.0);
        float in1 = cut(1.0 - abs(k * 2.0 - 1.0) + 0.0) , e = min(1.0, 1.0), dk = 1.32 * r; float cap = min(k, 1.0 - k) * 2.0 * dk;
        float base = cut(w + 0.014 - d) * cut(cap + 0.02), low = 1.0 - smoothstep(0.24, 0.34, vV.x);
        o = vec4(vec3(0.06, 0.12, 0.13), 1.0) * base * 0.5;
        float lost = cut(w - d) * cut(cap) * cut((vV.y - k) * dk * 2.0), life = cut(w - d) * cut(cap) * cut((vV.x - k) * dk * 2.0);
        o = mix(o, vec4(1.0, 0.96, 0.86, 1.0), lost * 0.85); vec3 c = mix(vC.rgb, vec3(0.93, 0.42, 0.28), low); o = mix(o, vec4(c, 1.0), life);
        float sh = cut(0.013 - abs(l - r - 0.062)) * cut(cap) * cut((vV.z - k) * dk * 2.0); o = mix(o, vec4(0.62, 0.86, 1.0, 1.0), sh);
        o *= vV.w; if (o.a < 0.004) discard; gl_FragColor = vec4(o.rgb / o.a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * o.a, o.a); }` }));
  arcs.name = 'echo_arcs'; arcs.frustumCulled = false; arcs.visible = false; arcs.renderOrder = 6;
  const MINE = new THREE.Color('#6fe0b4'), YOURS = new THREE.Color('#ffc46b');
  function drawArcs(real) {
    let n = 0; const p = iP.array, v = iV.array, c = iC.array;
    for (const a of list) {
      const o = n * 4, col = a.side ? YOURS : MINE, want = phase === 'fight' && !a.out ? 1 : 0; a.vis += (want - a.vis) * (1 - Math.exp(-6 * real)); a.shield += ((a.u.shield > 0 ? clamp(a.u.shield / a.u.max * 2.4, 0.14, 1) : 0) - a.shield) * (1 - Math.exp(-8 * real));
      p[o] = a.x + a.kx * 0.4; p[o + 1] = a.y + 0.05; p[o + 2] = a.z + a.kz * 0.4; p[o + 3] = Math.max(0.42, a.r * 1.08) + 0.16; v[o] = a.seen; v[o + 1] = a.trail; v[o + 2] = a.shield; v[o + 3] = a.vis; c[o] = col.r; c[o + 1] = col.g; c[o + 2] = col.b; c[o + 3] = 0; n++;
    }
    G.instanceCount = n; iP.needsUpdate = iV.needsUpdate = iC.needsUpdate = true; arcs.material.uniforms.yaw.value = Cv.yaw; arcs.visible = n > 0 && list.some(a => a.vis > 0.01);
  }

  // ------------------------------------------------------------ the camera: from the side, everybody always in the picture, breathing with what happens
  const Cv = { x: 0, y: 0, z: 0, d: 8, yaw: 0, pitch: 0.3, push: 0, wantPush: 0, sx: 0, sz: 0, sway: 0, first: true }, O = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, dist: 0, fov: 40, side: 0, up: 0, look: 0, shift: 0 };
  const push = (k, sec, a = null) => { Cv.wantPush = k; Cv.at = a; later(sec, () => { Cv.wantPush = 0; Cv.at = null; }); };
  function camera(real) {
    const tall = (w.camera.aspect || 1.7) < 0.9, asp = w.camera.aspect || 1.7, fov = tall ? 50 : 38, tv = Math.tan(fov * Math.PI / 360), th = tv * asp, ease = Cv.first ? 1 : 1 - Math.exp(-2.6 * real);
    Cv.sway += real; Cv.push += (Cv.wantPush - Cv.push) * (Cv.first ? 1 : 1 - Math.exp(-3.4 * real));
    const yaw = site.yaw + Math.sin(Cv.sway * 0.33) * 0.05 + (phase === 'intro' ? 0.34 * (1 - smooth(clamp(T / 2.6))) : phase === 'end' ? 0.05 : 0), pitch = (tall ? 0.46 : 0.27) + Math.sin(Cv.sway * 0.47) * 0.012 - Cv.push * 0.04;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), L = tall ? -0.9 : -0.86, R = tall ? 0.9 : 0.78, U = tall ? 0.62 : 0.74, Dn = tall ? -0.66 : -0.82;
    let x = Cv.fx ?? site.x, y = Cv.fy ?? site.y + 0.6, z = Cv.fz ?? site.z, d = Cv.fd ?? 8;
    for (let n = 0; n < 4; n++) { // the smallest distance at which all of them fit
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const a of list) {
        const rad = Math.max(a.r, a.h * 0.5) + 0.1, hi = Math.min(a.up, 2.2) * 0.75, ex = mix(a.hx, a.x, 0.35) - x, ey = a.hy + hi + a.h * 0.5 - y, ez = mix(a.hz, a.z, 0.35) - z, h = -cy * ex + sy * ez, v = sy * sp * ex + cp * ey + cy * sp * ez, q = d + sy * cp * ex - sp * ey + cy * cp * ez;
        x0 = Math.min(x0, (h - rad) / (q * th)); x1 = Math.max(x1, (h + rad) / (q * th)); y0 = Math.min(y0, (v - rad) / (q * tv)); y1 = Math.max(y1, (v + rad) / (q * tv));
      }
      const mx = (x0 + x1) / 2 - (L + R) / 2, my = (y0 + y1) / 2 - (U + Dn) / 2; x += -cy * mx * d * th + sy * sp * my * d * tv; y += cp * my * d * tv; z += sy * mx * d * th + cy * sp * my * d * tv;
      d = clamp(d * mix(1, Math.max((x1 - x0) / (R - L), (y1 - y0) / (U - Dn)), 0.9), 3.2, 16);
    }
    Cv.fx = x; Cv.fy = y; Cv.fz = z; Cv.fd = d; // the answer itself is stable; what we show follows it softly
    const a = Cv.at, k = Cv.push * 0.16; if (a) { Cv.sx += ((a.x - x) * k - Cv.sx) * ease; Cv.sz += ((a.z - z) * k - Cv.sz) * ease; } else { Cv.sx *= 1 - ease; Cv.sz *= 1 - ease; }
    Cv.x = mix(Cv.x, x, ease); Cv.y = mix(Cv.y, y, ease); Cv.z = mix(Cv.z, z, ease); Cv.d = mix(Cv.d, d * (1 - Cv.push * 0.09), ease); Cv.yaw = yaw; Cv.pitch = pitch; Cv.first = false;
    if (!site.free) { O.x = Cv.x + Cv.sx; O.y = Cv.y; O.z = Cv.z + Cv.sz; O.yaw = yaw; O.pitch = pitch; O.dist = Cv.d; O.fov = fov; lens(real); }
  }
  let bump = 0, bumpV = 0; // a blow gives the lens a very small nod
  function lens(real) {
    bumpV += (-bump * 420 - bumpV * 30) * real; bump += bumpV * real; if (!(Math.abs(bump) < 0.5)) bump = bumpV = 0; O.y += bump;
    if (view?.orbit) view.orbit(O, real, 40);
    else { const sp = Math.sin(O.pitch), cp = Math.cos(O.pitch), k = w.camera; k.position.set(O.x - Math.sin(O.yaw) * cp * O.dist, O.y + sp * O.dist, O.z - Math.cos(O.yaw) * cp * O.dist); k.lookAt(O.x, O.y, O.z); if (Math.abs(k.fov - O.fov) > 0.01) { k.fov = O.fov; k.updateProjectionMatrix?.(); } }
  }
  const nod = v => { if (view?.shake !== false) bumpV -= v; };

  // ------------------------------------------------------------ blows
  const pan = a => { const d = (a.x - site.x) * site.ux + (a.z - site.z) * site.uz; return clamp(d / 4, -0.7, 0.7); };
  function blow(e) { // the one who steps in: a small crouch, a leap, and back. A helper throws a bit of light from its place
    const a = by(e.s, e.i), b = by(e.ts, e.ti), W = e.land / B.TPS / rate; if (!a || !b) return;
    const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; a.want = Math.atan2(dx, dz); call(a, 'mood', 'keen'); act(a, 'attack'); a.moved = T;
    if (a.s.role === 'support') {
      const p = mid(a, 0.7), q = mid(b, 0.5), fly = W * 0.55; for (let i = 0; i < 5; i++) P.dot(D.gather, p[0], p[1], p[2], Math.sin(i * 1.3) * 0.5, Math.cos(i * 1.3) * 0.4, Math.sin(i * 2.6) * 0.5, 0.8, i * 0.02, a.hue);
      later(W - fly, () => { D.orb.life = fly; P.dot(D.orb, p[0], p[1], p[2], q[0] - p[0], q[1] - p[1], q[2] - p[2], 1, 0, a.hue); for (let i = 0; i < 6; i++) { const k = i / 6; P.dot(D.mote, mix(p[0], q[0], k), mix(p[1], q[1], k) + 0.5 * 4 * k * (1 - k) * 0.5, mix(p[2], q[2], k), 0, 0, 0, 1, k * fly, a.hue); } say('pick', { vol: 0.25, pan: pan(a), pitch: 0.9 }); }); return;
    }
    const reach = a.r + b.r * 0.75 + 0.12, s = Math.max(0, l - reach) / l, crouch = W * 0.42; // back a little first: you see it coming
    move(a, a.x - dx / l * 0.16, a.z - dz / l * 0.16, crouch, { ease: 'out', turn: false, then: () => { move(a, a.hx + dx * s, a.hz + dz * s, W - crouch, { arc: 0.16 + a.h * 0.16, ease: 'into', turn: false }); P.spray(D.puff, a.x, a.y + 0.05, a.z, 3, 0.8, 0.5, { scale: 0.55 + a.r * 0.5 }); say('dive', { vol: 0.22, pan: pan(a), pitch: 1.25 - a.h * 0.25 }); } });
    later(W + 0.12, () => { if (!a.out && a.mv === null) home(a, 0.4, 0.3 + a.h * 0.1); else if (!a.out) later(0.05, () => a.out || home(a, 0.36, 0.3)); });
  }
  function hit(e, style = null) {
    const b = by(e.s, e.i), a = by(e.from[0], e.from[1]); if (!b || b.out) return; b.left = e.left;
    const f = a || b, dx = b.x - f.x, dz = b.z - f.z, l = Math.hypot(dx, dz) || 1, m = mid(b, 0.52), big = !!style || e.eff > 0 || !!e.lucky, x = m[0] - dx / l * b.r * 0.75, z = m[2] - dz / l * b.r * 0.75, col = f.hue;
    if (e.back) { P.spray(D.spark, x, m[1], z, 5, 1.8, 1.4, { color: b.hue }); P.dot(D.star, x, m[1], z, 0, 0, 0, 0.55, 0, b.hue); }
    else if (e.blocked) { P.dot(D.ring, x, m[1], z, 0, 0, 0, 0.62, 0, '#cfe9ff'); P.spray(D.shard, x, m[1], z, 6, 1.7, 2, { color: '#eef6ff', scale: 0.7 }); say('lantern', { vol: 0.35, pan: pan(b), pitch: 1.3 }); }
    else {
      P.dot(D.star, x, m[1], z, 0, 0, 0, (big ? 1.35 : 0.95) * (0.7 + b.h * 0.35), 0); P.dot(D.glow, x, m[1], z, 0, 0, 0, big ? 1.1 : 0.75, 0, col); P.dot(D.ring, x, m[1], z, 0, 0, 0, big ? 0.9 : 0.6, 0, col);
      P.spray(D.spark, x, m[1], z, big ? 12 : 7, big ? 3.2 : 2.3, big ? 2.8 : 2, { color: col, vx: dx / l * 1.4, vz: dz / l * 1.4 }); family(a, x, m[1], z, dx / l, dz / l, big);
      say('hit', { vol: big ? 0.55 : 0.38, pan: pan(b), pitch: (big ? 0.9 : 1.05) + (0.8 - b.h) * 0.2 });
    }
    const p = (e.blocked ? 1.2 : big ? 4.4 : 2.7) * clamp(1.25 - b.r * 0.6, 0.5, 1.2); b.kvx += dx / l * p; b.kvz += dz / l * p;
    if (!e.back) { still = Math.max(still, e.blocked ? 0.03 : big ? 0.095 : 0.055); nod(big ? 0.5 : 0.24); }
    if (!b.dizzy || true) act(b, 'hit'); call(b, 'mood', e.left < 0.3 ? 'worried' : 'closed'); later(0.7, () => { if (!b.out) call(b, 'mood', b.left < 0.3 ? 'worried' : 'keen'); });
    if (b.was > 0 && b.u.shield <= 0) signs.crack(b); b.was = b.u.shield;
  }
  function family(a, x, y, z, dx, dz, big) { // a small something of the family in every blow
    if (!a) return; const n = big ? 7 : 3;
    switch (a.s.family) {
      case 'ember': P.spray(D.flame, x, y, z, big ? 5 : 2, 1, 1.2, { scale: 0.7 }); break;
      case 'bloom': P.spray(D.leaf, x, y, z, n, 1.6, 2.2, { scale: 0.8, vx: dx, vz: dz }); break;
      case 'tide': P.spray(D.drop, x, y, z, n + 3, 1.8, 2.6); break;
      case 'stone': P.spray(D.shard, x, y, z, n, 1.7, 2.4, { color: ['#cdb8ff', '#8fe3dc', '#efe6ff'], scale: 0.8 }); break;
      case 'storm': P.stroke(K.wind, [x - dz * 0.7, y - 0.2, z + dx * 0.7], [x - dz * 0.3 + dx, y + 0.3, z + dx * 0.3 + dz], [x + dz * 0.3 + dx, y + 0.3, z - dx * 0.3 + dz], [x + dz * 0.7, y - 0.1, z - dx * 0.7], { color: '#fff3c4', width: 1.4 }); P.spray(D.twinkle, x, y, z, n, 1.6, 1.4); break;
      default: P.spray(D.blot, x, y, z, big ? 5 : 2, 1.2, 1.8, { scale: 0.7, color: '#2a2b4a' }); P.spray(D.twinkle, x, y, z, 2, 1, 1, { color: '#c9ccff' });
    }
  }
  function down(e) { // over it goes, softly: a hop backwards, and it sits there with stars round its head
    const a = by(e.s, e.i); if (!a || a.out) return; a.out = true; a.left = 0; a.mv = null; signs.free(a); call(a, 'mood', 'sad'); act(a, 'faint');
    const d = a.side ? 1 : -1; move(a, a.hx + site.ux * d * 0.35, a.hz + site.uz * d * 0.35, 0.42, { arc: 0.3, ease: 'out', turn: false, then: () => { P.spray(D.puff, a.x, a.y + 0.08, a.z, 6, 1.1, 0.6, { scale: 0.7 + a.r * 0.6 }); nod(0.35); say('bounce', { vol: 0.3, pan: pan(a), pitch: 0.75 }); dizzy(a, true); } });
    still = Math.max(still, 0.1); say('pop', { vol: 0.3, pan: pan(a), pitch: 0.7 });
  }
  function dizzy(a, long) { a.dizzy = 1; const r = run, go = () => { if (r !== run || !a.dizzy || !on) return; for (let i = 0; i < 3; i++) P.dot(D.dizzy, a.x, a.y + a.h * (a.out ? 0.86 : 1.06), a.z, Math.max(0.16, a.r * 0.62), 3.4, 0.02, 0.85 + a.r * 0.4, i * 0.09); later(1.36, go); }; go(); }

  // ------------------------------------------------------------ abilities
  let cast = null;
  function special(e) {
    const a = by(e.s, e.i), W = e.land / B.TPS / rate, V = (13 - e.land) / B.TPS / rest; if (!a) return; const to = e.to.map(([s, i]) => by(s, i)).filter(Boolean); a.moved = T;
    cast = { a, id: e.ability, kind: ABILITIES[e.ability].kind, n: 0, W, V, at: T }; act(a, 'special'); call(a, 'mood', 'keen'); push(1, W + V * 0.7, a); a.charged = 0;
    P.dot(D.pool, a.x, a.y + 0.06, a.z, 0, 0, 0, 0.9 + a.r, 0, a.hue); P.spray(D.gather, a.x, a.y + a.h * 0.5, a.z, 12, 0.9 + a.r, 0.5, { color: a.hue }); // the power gathers
    if (e.perfect) { P.dot(D.wave, a.x, a.y + 0.07, a.z, 0, 0, 0, 0.9, 0, '#ffe39a'); P.spray(D.rise, a.x, a.y + 0.1, a.z, 9, 0, 0, { color: '#ffe39a' }); }
    say(`sign_${e.ability}`, { vol: 0.6, pan: pan(a) }); say('power', { vol: 0.32, pan: pan(a), pitch: 0.9 + 0.1 * a.i }); signs.cast(e.ability, S, a, to, W, V, e.perfect);
  }
  // ------------------------------------------------------------ what the rules say, one by one
  function show(e) {
    const a = e.i === undefined ? null : by(e.s, e.i);
    switch (e.k) {
      case 'attack': cast = null; blow(e); break;
      case 'special': special(e); break;
      case 'hit': if (cast && !e.back && e.from[0] === cast.a.side && e.from[1] === cast.a.i) { const n = cast.n++, wait = signs.delay(cast.id, n), c = { ...e, from: e.from }, id = cast.id; if (wait > 0) { cast.last = wait; later(wait, () => { hit(c, id); signs.hit(id, S, by(c.from[0], c.from[1]), by(c.s, c.i), n); }); } else { hit(c, id); signs.hit(id, S, by(c.from[0], c.from[1]), a, n); } } else hit({ ...e, from: e.from }); break;
      case 'down': later(cast ? (cast.last || 0) + 0.02 : 0.02, () => down({ s: a.side, i: a.i })); break;
      case 'heal': { a.left = e.left; const m = mid(a, 0.5); P.spray(D.twinkle, m[0], m[1], m[2], 7, 0.5, 0.7, { spread: a.r, color: '#c9ffd4' }); P.dot(D.pool, a.x, a.y + 0.06, a.z, 0, 0, 0, 0.8 + a.r, 0, '#a9f0b8'); call(a, 'mood', 'happy'); act(a, 'happy'); say('gem', { vol: 0.24, pan: pan(a) }); break; }
      case 'shield': a.was = a.u.shield; signs.shield(a, S); break;
      case 'guard': signs.guard(a, S); break;
      case 'haste': P.dot(D.wave, a.x, a.y + 0.07, a.z, 0, 0, 0, 0.6 + a.r * 0.4, 0, '#fff3c4'); act(a, 'hop'); break;
      case 'charge': { const m = mid(a, 0.6); P.spray(D.gather, m[0], m[1], m[2], 9, 0.8, 0.4, { color: '#ffd98a' }); act(a, 'happy'); break; }
      case 'stun': dizzy(a); call(a, 'mood', 'worried'); break;
      case 'courage': if (!a.out) { P.spray(D.rise, a.x, a.y + 0.06, a.z, 6, 0, 0, { color: '#ffd98a' }); call(a, 'mood', 'keen'); } break;
      case 'free': a.dizzy = 0; call(a, 'mood', 'calm'); break;
      case 'full': { const m = mid(a, 0.6); P.spray(D.rise, a.x, a.y + 0.05, a.z, 6, 0, 0, { color: a.hue }); P.dot(D.glow, m[0], m[1], m[2], 0, 0, 0, 0.8, 0, a.hue); if (!a.side) { say('check', { vol: 0.22, pan: 0.3, pitch: 1.1 + a.i * 0.12 }); hud?.full(a.i); } break; }
      case 'late': hum(1); hud?.word('ea_late', 2); break;
      case 'start': if (e.syn[0].length || e.syn[1].length) for (let s = 0; s < 2; s++) for (const k of e.syn[s]) for (const x of team(s)) if (k === 'circle' || x.s.family === k) P.spray(D.rise, x.x, x.y + 0.05, x.z, 5, 0, 0, { color: x.hue }); if (e.syn[0][0]) hud?.gift(SYNERGIES[e.syn[0][0]].name); break;
      case 'end': cast = null; break;
      default:
    }
  }
  const hum = k => { const s = site.stone; if (!s) return; P.dot(D.pool, s.x, s.y + 0.07, s.z, 0, 0, 0, 2 + k, 0, '#a9f0e0'); P.dot(D.wave, s.x, s.y + 0.09, s.z, 0, 0, 0, 1.4 + k * 0.6, 0, '#bff5e6'); P.spray(D.rise, s.x, s.y + 0.1, s.z, 10, 0, 0, { color: '#bff5e6' }); if (stoneGlow) stoneGlow(k); };
  let stoneGlow = null;

  // ------------------------------------------------------------ the fight goes on: ten steps in a battle second
  function fight(d) {
    // you see a blow coming in its own time; what comes after it goes quicker, but not while a ring closes round one of yours
    frac += d * B.TPS * (B.t < landed ? rate : !auto && ringing() ? HUSH : rest); let n = 0;
    while (frac >= 1 && on && !B.over) { frac -= 1; for (const e of B.step().slice()) { if (e.k === 'special' || e.k === 'attack') { const c = e.k === 'special'; rate = c ? CASTRATE : RATE * (0.4 + quick * 0.6); rest = c ? CASTREST : REST * quick; landed = B.t + e.land; } show(e); } if (++n > 6) break; }
    if (n) for (const a of list) if (!a.out && a.u.hasteTo > B.t && T - a.breeze > 0.5) { a.breeze = T; const r = a.r + 0.15, q = T * 5 + a.i; P.stroke(K.wind, [a.x + Math.sin(q) * r, a.y + 0.12, a.z + Math.cos(q) * r], [a.x + Math.sin(q + 1.3) * r * 1.4, a.y + 0.2, a.z + Math.cos(q + 1.3) * r * 1.4], [a.x + Math.sin(q + 2.4) * r * 1.4, a.y + 0.3, a.z + Math.cos(q + 2.4) * r * 1.4], [a.x + Math.sin(q + 3.6) * r, a.y + 0.42, a.z + Math.cos(q + 3.6) * r], { color: '#fffbe0', width: 0.9 }); }
    if (B.over && phase === 'fight') { phase = 'over'; const wait = (cast?.last || 0) + 0.75; slow = 0.6; later(wait * 0.6, () => { slow = 1; ending(); }); }
    fightT += d; quick = 1 + 0.3 * smooth(clamp((fightT - 2) / 11)) + clamp((fightT - 24) * 0.04, 0, 0.7); if (fightT > 90) skip(); // it warms up softly
  }
  let fightT = 0;
  const ringing = () => { for (const u of B.units) if (u.side === 0 && u.full >= 0 && !u.tap && B.t - u.full <= SWEET[1]) return true; return false; };

  // ------------------------------------------------------------ coming together
  function intro() {
    phase = 'intro'; const S0 = site; say('gong', { vol: 0.35 }); audio?.music?.('battle');
    for (const a of list) {
      const d = a.side ? 1 : -1, n = a.i; front(a); call(a, 'lookAt', null);
      if (!a.own) { move(a, a.hx, a.hz, clamp(Math.hypot(a.hx - a.x, a.hz - a.z) / 3.4, 0.4, 1.5), { run: true, then: () => { front(a); act(a, 'hop'); } }); continue; }
      if (a.side) { // the others come out of the light of the stone
        a.x = a.hx; a.z = a.hz; a.y = a.hy; a.yaw = a.want; call(a, 'fade', 0); call(a, 'glow', 1); const at = 0.45 + n * 0.28, s = S0.stone;
        if (s) P.stroke(K.beam, [s.x, s.y + 1.6, s.z], [s.x, s.y + 3, s.z], [a.hx, a.hy + 2.4, a.hz], [a.hx, a.hy + 0.2, a.hz], { delay: at - 0.35, color: '#c8f7ec', width: 0.8 });
        later(at, () => { P.dot(D.pool, a.hx, a.hy + 0.06, a.hz, 0, 0, 0, 1 + a.r, 0, '#c8f7ec'); P.spray(D.rise, a.hx, a.hy + 0.1, a.hz, 8, 0, 0, { color: '#d8fff2' }); say('lantern', { vol: 0.25, pan: pan(a), pitch: 0.9 + n * 0.1 }); tween(0.4, k => call(a, 'fade', k)); tween(0.8, k => { call(a, 'glow', 1 - k); call(a, 'scale', 0.7 + 0.3 * back(k)); }); });
      } else { // yours run in from the side of the eye
        const x = a.hx + S0.ux * d * 3.6 - S0.vx * 0.8, z = a.hz + S0.uz * d * 3.6 - S0.vz * 0.8; a.x = x; a.z = z; a.y = ground(x, z, a.hy); a.yaw = a.want; tween(0.25, k => call(a, 'fade', k));
        later(n * 0.16, () => move(a, a.hx, a.hz, 1.05, { run: true, ease: 'out', then: () => { front(a); act(a, 'hop'); P.spray(D.puff, a.x, a.y + 0.05, a.z, 3, 0.7, 0.4, { scale: 0.5 + a.r * 0.5 }); } }));
      }
    }
    if (S0.stone) { later(0.1, () => hum(0.4)); }
    later(1.4, () => { for (const a of team(0)) later(a.i * 0.12, () => greet(a)); });
    later(1.75, () => { for (const a of team(1)) later(a.i * 0.12, () => greet(a)); });
    later(2.65, () => { for (const a of list) { front(a); call(a, 'mood', 'keen'); } phase = 'fight'; hum(0.8); say('go', { vol: 0.35 }); hud?.ready(true); });
  }
  const greet = a => { act(a, 'call'); call(a, 'mood', 'happy'); const m = mid(a, 1.1); P.dot(D.ring, m[0], m[1], m[2], 0, 0, 0, 0.4, 0.05, a.hue); say('call', { vol: 0.5, pan: pan(a), species: a.c.species, stage: a.c.stage }); };

  // ------------------------------------------------------------ a warm ending: who won jumps for joy, who sits there dizzy gets a dumpling, and all greet
  function ending(short = false) {
    if (phase === 'end') return; phase = 'end'; hud?.ready(false); Cv.wantPush = 0; Cv.at = null; const win = B.winner, W = team(win), L = team(1 - win), q = short ? 0.62 : 1; signs.end();
    audio?.music?.(win === 0 ? 'win' : 'lose'); if (win === 0) say('confetti', { vol: 0.35 }); hud?.word(win === 0 ? 'ea_win' : 'ea_lose', 99); hum(1);
    for (const a of W) { if (a.out) { wake(a, 0.3 * q); } else { a.mv || home(a, 0.3, 0.2); } later((a.out ? 1.1 : 0.15 + a.i * 0.14) * q, () => { call(a, 'mood', 'happy'); act(a, 'happy'); P.spray(D.petal, a.x, a.y + a.h, a.z, 7, 1.1, 2.6, { color: ['#ffc9d6', '#fff0d8', '#ffdf9a'] }); }); }
    for (const a of L) { a.mv || a.out || home(a, 0.3, 0.2); later(0.55 * q, () => { if (a.out) wake(a, 0, true); act(a, 'sit'); call(a, 'mood', 'sad'); if (!a.dizzy) dizzy(a); }); }
    L.forEach((a, n) => { // from friend to friend, in a high arc
      const from = W[n % W.length], at = (1.35 + n * 0.22) * q, fx2 = a.side ? -1 : 1, x = a.hx + site.ux * fx2 * (a.r + 0.2), z = a.hz + site.uz * fx2 * (a.r + 0.2);
      later(at, () => { act(from, 'hop'); say('pop', { vol: 0.25, pan: pan(from), pitch: 1.2 }); const p = signs.dumpling(), y = ground(x, z, a.hy), p0 = mid(from, 0.9); tween(0.62, k => p.put(mix(p0[0], x, k), mix(p0[1], y, k) + 1.5 * 4 * k * (1 - k) * 0.8, mix(p0[2], z, k), k * 5, 1), () => {
        P.spray(D.puff, x, y + 0.05, z, 3, 0.6, 0.4, { scale: 0.5 }); a.dizzy = 0; call(a, 'mood', 'happy'); call(a, 'lookAt', x, y, z); act(a, 'eat'); later(0.75, () => { tween(0.25, k => p.put(x, y, z, 5, 1 - k), () => p.gone()); P.spray(D.twinkle, a.x, a.y + a.h, a.z, 7, 0.5, 0.9, { spread: a.r }); call(a, 'lookAt', null); act(a, 'happy'); say('coin', { vol: 0.2, pan: pan(a) }); }); });
      });
    });
    const T3 = (2.9 + L.length * 0.12) * q; later(T3, () => { for (const a of list) { front(a); later(a.i * 0.1 + a.side * 0.25, () => greet(a)); } });
    later(T3 + 1.1, leave);
  }
  function wake(a, sec, sit = false) { later(sec, () => { a.out = false; a.dizzy = sit ? a.dizzy : 0; act(a, 'wake'); if (!sit) home(a, 0.35, 0.2); }); }
  function leave() { // the others go back into the light, and the picture is yours again
    hud?.off(); for (const a of list) if (a.own) { if (a.side) { P.spray(D.rise, a.x, a.y + 0.1, a.z, 8, 0, 0, { color: '#d8fff2' }); tween(0.45, k => { call(a, 'glow', k); call(a, 'fade', 1 - k); }); } else tween(0.45, k => call(a, 'fade', 1 - k)); }
    later(0.5, () => finish({ acts: acts.slice(), winner: B.winner }));
  }
  function skip() { // the rest of the battle at once; only the end is shown
    if (!on || phase === 'end' || phase === 'load') return; run++; queue.length = tweens.length = 0; Cv.wantPush = 0; Cv.at = null; still = 0; slow = 1; cast = null; signs.end(); let n = 0;
    while (!B.over && n++ < 5000) B.step();
    for (const a of list) { call(a, 'fade', 1); call(a, 'glow', 0); call(a, 'scale', 1); a.spin = 0; a.tip = 0; a.mv = null; a.up = 0; a.x = a.hx; a.z = a.hz; a.y = a.hy; front(a); a.yaw = a.want; a.left = a.u.hp / a.u.max; a.dizzy = 0; if (a.u.down && !a.out) { a.out = true; act(a, 'faint'); } }
    phase = 'over'; later(0.12, () => ending(true));
  }

  // ------------------------------------------------------------ the whole evening
  // what the signature moves may use
  const S = { P, D, K, later, tween, move, home, front, face, mid, team, ground, act, call, push, nod, say, pan, get T() { return T; }, get site() { return site; }, get list() { return list; }, freeze: s => { still = Math.max(still, s); } };
  async function play({ stone, a, b, seed = 1, vs = null, auto: self = false, bodies = null }) {
    if (on) stop(); const mine = ++run; on = true; phase = 'load'; auto = !!self; T = 0; acts = []; queue.length = tweens.length = 0; speed = arena.fast ? 2 : 1; still = 0; slow = 1; frac = 0; rate = RATE; rest = REST; landed = 0; quick = 1; fightT = 0; cast = null; bump = bumpV = 0;
    const promise = new Promise(r => { done = r; }); a = a.slice(0, 3); b = b.slice(0, 3); B = battle({ seed, a, b }); acts = B.acts || acts; lang = w.renderer?.domElement?.parentElement?.lang === 'zh' ? 'zh' : 'nl';
    const kinds = [...new Set([...a, ...b].map(c => c.species))]; let slowly = null; // wait for the creatures, but not for ever
    try { await Promise.race([Promise.all(kinds.map(k => (beasts.ready?.(k) ? null : Promise.resolve(beasts.load?.(k)).catch(() => {})))), new Promise(r => { slowly = setTimeout(r, 7000); })]); } finally { clearTimeout(slowly); }
    if (!on || mine !== run) return promise;
    try {
      list = [...a.map((c, i) => actor(c, B.units.find(u => u.side === 0 && u.i === i), bodies?.[c.id])), ...b.map((c, i) => actor(c, B.units.find(u => u.side === 1 && u.i === i), bodies?.[c.id]))];
      const tall = (w.camera.aspect || 1.7) < 0.9; let k = 0.86; for (const s of [0, 1]) { const l = team(s); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const p = SLOTS[l.length === 2 ? i * 2 : i], q = SLOTS[l.length === 2 ? j * 2 : j]; k = Math.max(k, (l[i].r + l[j].r + 0.22) / Math.hypot(p[0] - q[0], p[1] - q[1])); } } // big ones need room
      site = findSite(stone, Math.min(k, 1.5), tall, a.length, b.length); site.stone = stone.area || stone.r !== undefined ? stone : null; stoneGlow = stone.glow ? v => tween(1.6, q => stone.glow(v * (1 - q) + 0.35)) : null; const o = {};
      for (const x of list) {
        slot(site, x.side, x.i, x.side ? b.length : a.length, site.k, o); x.hx = o.x; x.hz = o.z; x.hy = ground(o.x, o.z, site.y); const p = x.B.root.position; if (x.own) { x.x = x.hx; x.y = x.hy; x.z = x.hz; scene.add(x.B.root); call(x, 'fade', 0); } else { x.x = p.x; x.y = p.y; x.z = p.z; x.yaw = x.B.root.rotation?.y || 0; }
      }
      signs.ready(list.map(x => x.s.ability)); scene.add(arcs); Object.assign(Cv, { first: true, push: 0, wantPush: 0, sx: 0, sz: 0, sway: 0, at: null, fx: undefined, fy: undefined, fz: undefined, fd: undefined }); view?.glide?.(1.3); hud = doc && w.renderer?.domElement?.parentElement ? createHud({ vs }) : null; intro();
    } catch (e) { console.warn(e); while (!B.over) B.step(); finish({ acts: acts.slice(), winner: B.winner }); return promise; }
    seen = now(); clearTimeout(ticker); care(); return promise;
  }
  function care() { // when nobody calls update (a page that does not know us yet) we look after ourselves
    if (!on) return; const raf = globalThis.requestAnimationFrame; if (!raf) return; const n = now(); if (n - seen > 250) { step(Math.min(0.05, Math.max(0, n - tick0) / 1000)); } tick0 = n; raf(care);
  }
  function step(dt) {
    if (!on || phase === 'load') return; dt = Math.min(0.25, dt); let d = dt * speed * slow; if (still > 0) { const s = Math.min(still, dt); still -= s; d *= 1 - 0.94 * s / dt; } arena.pace = dt > 0 ? d / dt : 1;
    const parts = Math.max(1, Math.ceil(d / 0.05)); for (let i = 0; i < parts && on; i++) { const q = d / parts; T += q; clock(); if (!on) return; if (phase === 'fight') fight(q); if (!on) return; poseAll(q, dt / parts); if (!on) return; signs.update(T, q); }
    P.update(d); camera(dt); drawArcs(dt); hud?.update(dt);
  }
  function clean() {
    run++; on = false; phase = ''; queue.length = tweens.length = 0; arena.pace = 1; signs.end(true); P.clear(); hud?.dispose(); hud = null; scene.remove(arcs); arcs.visible = false; stoneGlow = null;
    for (const a of list) { if (!a.own) { call(a, 'mood', 'calm'); call(a, 'walk', 0); call(a, 'lookAt', null); continue; } scene.remove(a.B.root); if (a.B.ghost) a.B.dispose(); else try { beasts.free?.(a.B); } catch { /* it is gone already */ } }
    list = []; site = null;
  }
  function finish(r) { const f = done; done = null; clean(); view?.glide?.(1.2); audio?.music?.(null); f?.(r); }
  function stop() { if (!on) return; finish({ acts: acts.slice(), winner: null, stopped: true }); }
  function tap(i) { // your portrait
    if (!on || phase !== 'fight' || !B.act(0, i)) return false; const u = B.unit(0, i), a = by(0, i), good = u.tap === 2; hud?.tapped(i, good); say(good ? 'perfect' : 'ui_tap', { vol: good ? 0.5 : 0.4 }); try { globalThis.navigator?.vibrate?.(good ? 18 : 8); } catch { /* not here */ }
    if (a) { P.dot(D.glow, a.x, a.y + a.h * 0.6, a.z, 0, 0, 0, good ? 1.3 : 0.8, 0, good ? '#ffe39a' : a.hue); if (good) P.spray(D.twinkle, a.x, a.y + a.h, a.z, 8, 0.8, 1, { spread: a.r }); }
    return good ? 2 : 1;
  }

  // ------------------------------------------------------------ three small portraits at the edge, a line at the top, two buttons
  const text = k => (words && (words.has ? words.has(k) : false) ? words(k) : WORDS[lang][k]);
  let learned = false; try { learned = globalThis.localStorage?.getItem('sky-ea') === '1'; } catch { /* closed */ }
  function createHud({ vs }) {
    const el = doc.createElement('div'), mine = team(0), zh = lang === 'zh' ? 1 : 0, R0 = 25.5, LEN = TAU * R0; el.className = 'ea'; el.lang = lang;
    const name = typeof vs === 'string' ? vs : vs?.name ? (Array.isArray(vs.name) ? vs.name[zh] : vs.name) : '';
    el.innerHTML = `<style>${CSS}</style><p class="ea-vs"><b></b><span></span></p><p class="ea-tip"></p><div class="ea-team" role="group">${mine.map(a => `<button type="button" class="ea-one" style="--c:${a.fam.color};--d:${a.fam.deep}" aria-label="${ABILITIES[a.s.ability].name[zh]}"><canvas width="132" height="132"></canvas><svg viewBox="0 0 60 60" aria-hidden="true"><circle class="t" cx="30" cy="30" r="${R0}"/><circle class="f" cx="30" cy="30" r="${R0}" stroke-dasharray="${LEN}" stroke-dashoffset="${LEN}"/></svg><i></i></button>`).join('')}</div><div class="ea-ctl"><button type="button" class="ea-b" data-k="fast" aria-label="${text('ea_fast')}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 9.500l8 6.500-8 6.500ZM17 9.500l8 6.500-8 6.500Z"/></svg></button><button type="button" class="ea-b" data-k="skip" aria-label="${text('ea_skip')}"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 9.500l10 6.500-10 6.500ZM22.500 9.500v13"/></svg></button></div>`;
    const top = el.querySelector('.ea-vs'), big = top.querySelector('b'), small = top.querySelector('span'), tip = el.querySelector('.ea-tip'), ones = [...el.querySelectorAll('.ea-one')], rings = ones.map(o => o.querySelector('i')), fills = ones.map(o => o.querySelector('.f')), was = ones.map(() => ({ c: -1, cls: '' })), fast = el.querySelector('[data-k=fast]'); let wordT = 0, open = false;
    big.textContent = name; ones.forEach((o, i) => { const f = e => { e.preventDefault(); e.stopPropagation(); tap(i); }; o.addEventListener('pointerdown', f); o.addEventListener('click', e => { if (e.detail === 0) tap(i); e.stopPropagation(); }); });
    for (const n of ['pointerdown', 'touchstart', 'mousedown']) el.querySelector('.ea-ctl').addEventListener(n, e => e.stopPropagation());
    fast.addEventListener('click', e => { e.stopPropagation(); arena.fast = !arena.fast; speed = arena.fast ? 2 : 1; fast.classList.toggle('is-on', arena.fast); say('ui_tap', { vol: 0.4 }); }); fast.classList.toggle('is-on', !!arena.fast); el.querySelector('[data-k=skip]').addEventListener('click', e => { e.stopPropagation(); say('ui_tap', { vol: 0.4 }); skip(); });
    const keys = e => { const i = '123'.indexOf(e.key); if (i >= 0 && e.key) { tap(i); } }; doc.addEventListener('keydown', keys); w.renderer.domElement.parentElement.append(el); void el.offsetWidth; el.classList.add('is-on');
    let shots = mine.map((a, i) => i), wait = 2; // a picture of each, one in a frame, after they have been posed once
    return {
      ready(v) { open = v; el.classList.toggle('is-fight', v); if (v) top.classList.remove('is-in'); else tip.classList.remove('is-in'); }, off() { el.classList.remove('is-on'); },
      gift(n) { small.textContent = n[zh]; top.classList.add('is-in', 'is-gift'); big.textContent = ''; wordT = 2.2; }, word(k, sec) { big.textContent = text(k); small.textContent = ''; top.classList.remove('is-gift'); top.classList.toggle('is-big', sec > 9); top.classList.add('is-in'); wordT = sec; },
      full() { if (!learned && !auto) { tip.textContent = text('ea_tap'); tip.classList.add('is-in'); } }, tapped(i, good) { ones[i].classList.remove('is-hit', 'is-good'); void ones[i].offsetWidth; ones[i].classList.add(good ? 'is-good' : 'is-hit'); tip.classList.remove('is-in'); if (!learned) { learned = true; try { globalThis.localStorage?.setItem('sky-ea', '1'); } catch { /* closed */ } } },
      update(dt) {
        if (wordT > 0 && (wordT -= dt) <= 0) top.classList.remove('is-in'); if (shots.length && --wait < 0) { const i = shots.shift(); try { portrait(mine[i], ones[i].querySelector('canvas')); } catch { /* the colour of the family stays */ } }
        for (let i = 0; i < ones.length; i++) {
          const u = mine[i].u, s = was[i], c = Math.round((u.down ? 0 : u.full >= 0 ? 100 : u.charge) * 2) / 2; if (c !== s.c) { s.c = c; fills[i].style.strokeDashoffset = LEN * (1 - c / 100); }
          const f = u.full >= 0 && !u.tap && open ? (B.t - u.full + Math.min(1, frac)) : -1, sweet = f >= SWEET[0] - 0.4 && f <= SWEET[1] + 0.6, cls = `ea-one${u.down ? ' is-out' : ''}${f >= 0 ? ' is-full' : ''}${sweet ? ' is-sweet' : ''}${u.tap ? ' is-set' : ''}`;
          if (cls !== s.cls) { const keep = ['is-hit', 'is-good'].filter(k => ones[i].classList.contains(k)).join(' '); ones[i].className = `${cls} ${keep}`; s.cls = cls; }
          if (f >= 0) { const m = (SWEET[0] + SWEET[1]) / 2, k = f / m, q = k < 1 ? 1 + (1 - k) * 0.65 : 1 - (k - 1) * 0.18; rings[i].style.transform = `scale(${q.toFixed(3)})`; rings[i].style.opacity = f > SWEET[1] + 1 ? Math.max(0, 1 - (f - SWEET[1]) / (WAIT - SWEET[1])).toFixed(2) : Math.min(1, f / 2.5).toFixed(2); } else if (s.ring) rings[i].style.opacity = 0; s.ring = f >= 0;
        }
      },
      dispose() { doc.removeEventListener('keydown', keys); el.remove(); },
    };
  }
  // the creature itself, from the front, drawn once into a small picture
  let shot = null;
  function portrait(a, canvas) {
    const g = canvas.getContext('2d'), N = canvas.width, r = w.renderer; if (!g || !r.setRenderTarget || a.B.ghost) return;
    shot ||= { t: new THREE.WebGLRenderTarget(N, N, { colorSpace: THREE.SRGBColorSpace, samples: 4 }), cam: new THREE.PerspectiveCamera(24, 1, 0.1, 60), px: new Uint8Array(N * N * 4), clear: new THREE.Color() };
    const f = a.B.root, c = shot.cam, y = f.position.y + a.h * 0.68, s = Math.max(a.h * 0.4, a.r * 0.62), dist = s / Math.tan(12 * Math.PI / 180) * 1.12, q = a.yaw + a.spin + (a.side ? -0.5 : 0.5); c.position.set(f.position.x + Math.sin(q) * dist, y + dist * 0.16, f.position.z + Math.cos(q) * dist); c.lookAt(f.position.x + Math.sin(a.yaw) * a.r * 0.35, y, f.position.z + Math.cos(a.yaw) * a.r * 0.35); c.updateMatrixWorld();
    const old = r.getRenderTarget(), alpha = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; r.getClearColor(shot.clear); r.shadowMap.autoUpdate = false; r.setRenderTarget(shot.t); r.setClearColor(0x000000, 0); r.clear(); r.render(f, c); r.readRenderTargetPixels(shot.t, 0, 0, N, N, shot.px); r.setRenderTarget(old); r.setClearColor(shot.clear, alpha); r.shadowMap.autoUpdate = sh;
    const im = g.createImageData(N, N), d = im.data, p = shot.px; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4, k = ((N - 1 - j) * N + i) * 4, al = p[k + 3], m = al > 0 ? 255 / al : 0; d[o] = p[k] * m; d[o + 1] = p[k + 1] * m; d[o + 2] = p[k + 2] * m; d[o + 3] = al; } g.putImageData(im, 0, 0); canvas.classList.add('is-in');
  }

  let calm = 0; const arena = {
    play, stop, tap, skip, fast: false, pace: 1, get on() { return on; }, get phase() { return phase; }, get battle() { return B; }, get site() { return site; }, get actors() { return list; },
    update(dt, t) { const to = on && look?.tier !== 'high' ? 1.2 : 0; if (calm !== to) w.duelHush = calm = to > calm ? Math.min(to, calm + dt * 1.2) : Math.max(to, calm - dt * 1.2); /* the far land takes its light form sooner, as in duel.js */ if (!on) return; seen = now(); step(dt); },
    dispose() { stop(); if (calm) w.duelHush = calm = 0; signs.dispose(); P.dispose(); G.dispose(); quad.dispose(); arcs.material.dispose(); shot?.t.dispose(); shot = null; },
  };
  return arena;
}

// Small and quiet: ivory ink over the picture, no panels. The portraits stand where a thumb is.
const CSS = `
.ea { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity .35s ease; z-index: 6; color: #fffaea; }
.ea.is-on { opacity: 1; }
.ea p { position: absolute; left: 0; right: 0; margin: 0; text-align: center; opacity: 0; transition: opacity .3s ease, transform .5s cubic-bezier(.2,.8,.2,1); transform: translateY(-6px); text-shadow: 0 1px 2px rgba(10,32,38,.55), 0 1px 10px rgba(10,32,38,.55); }
.ea p.is-in { opacity: 1; transform: none; }
.ea-vs { top: calc(max(12px, env(safe-area-inset-top)) + 8px); font: 500 17px/1.3 var(--serif, serif); letter-spacing: .04em; }
.ea-vs b { font-weight: 500; } .ea-vs.is-big { font-size: 30px; letter-spacing: .05em; } .ea-vs.is-gift span { font-size: 16px; color: #ffe9b4; }
.ea .ea-tip { top: auto; bottom: calc(max(14px, env(safe-area-inset-bottom)) + 6px); font: 500 14px/1.3 var(--sans, sans-serif); }
.ea-team { position: absolute; right: calc(max(14px, env(safe-area-inset-right)) + 4px); top: 50%; transform: translateY(-50%); display: flex; flex-direction: column; gap: 14px; }
.ea button { pointer-events: auto; background: none; border: 0; padding: 0; cursor: pointer; touch-action: none; -webkit-tap-highlight-color: transparent; }
.ea .ea-one { position: relative; width: 56px; height: 56px; border-radius: 50%; opacity: 0; transform: translateX(16px); transition: opacity .3s ease, transform .3s cubic-bezier(.2,.8,.2,1), filter .3s ease; }
.ea.is-fight .ea-one { opacity: 1; transform: none; }
.ea .ea-one::before { content: ""; position: absolute; inset: -4px; }
.ea-one canvas { position: absolute; inset: 5px; width: 46px; height: 46px; border-radius: 50%; background: radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--c) 45%, #fff6e2), var(--c) 70%, var(--d)); box-shadow: 0 2px 8px rgba(10,32,38,.35); }
.ea-one svg { position: absolute; inset: 0; width: 56px; height: 56px; transform: rotate(-90deg); fill: none; overflow: visible; }
.ea-one .t { stroke: rgba(18,40,44,.45); stroke-width: 4; } .ea-one .f { stroke: #fff3d2; stroke-width: 3; stroke-linecap: butt; transition: stroke-dashoffset .3s ease; }
.ea-one i { position: absolute; inset: 1px; border-radius: 50%; box-shadow: 0 0 0 2.5px #fff6dc, 0 0 8px 1px rgba(255,226,150,.7); opacity: 0; will-change: transform; pointer-events: none; }
.ea.is-fight .ea-one.is-full { transform: scale(1.12); } .ea-one.is-full .f { stroke: #ffe39a; } .ea-one.is-full canvas { box-shadow: 0 0 14px 2px color-mix(in srgb, var(--c) 75%, transparent); }
.ea.is-fight .ea-one.is-sweet { transform: scale(1.2); } .ea-one.is-sweet canvas { box-shadow: 0 0 0 3px #ffe39a, 0 0 22px 7px rgba(255,220,130,.85); }
.ea.is-fight .ea-one.is-set { transform: scale(1.04); } .ea-one.is-set .f { stroke: #ffe39a; }
.ea.is-fight .ea-one.is-out { opacity: .5; filter: grayscale(.75); }
.ea-one::after { content: ""; position: absolute; inset: 0; border-radius: 50%; border: 3px solid #ffe39a; opacity: 0; pointer-events: none; }
.ea-one.is-hit::after { animation: ea-pop .45s ease-out; } .ea-one.is-good::after { animation: ea-good .7s ease-out; }
@keyframes ea-pop { from { opacity: .8; transform: scale(1); } to { opacity: 0; transform: scale(1.5); } }
@keyframes ea-good { from { opacity: 1; transform: scale(1); border-width: 6px; } to { opacity: 0; transform: scale(2.1); border-width: 1px; } }
.ea-ctl { position: absolute; right: calc(max(14px, env(safe-area-inset-right)) - 2px); top: calc(max(12px, env(safe-area-inset-top)) - 4px); display: flex; }
.ea .ea-b { width: 44px; height: 44px; display: grid; place-items: center; opacity: .8; } .ea-b svg { width: 24px; height: 24px; fill: none; stroke: #fffaea; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 1px 3px rgba(10,32,38,.6)); }
.ea-b.is-on { opacity: 1; } .ea-b.is-on svg { fill: #ffe39a; stroke: #ffe39a; }
@media (orientation: portrait) { .ea-team { right: 0; left: 0; top: auto; bottom: calc(max(14px, env(safe-area-inset-bottom)) + 34px); transform: none; flex-direction: row; justify-content: center; gap: 26px; } .ea .ea-one { transform: translateY(14px); } .ea .ea-tip { bottom: calc(max(14px, env(safe-area-inset-bottom)) + 4px); } }
@media (orientation: landscape) and (max-height: 340px) { .ea-team { gap: 8px; } }
@media (prefers-reduced-motion: reduce) { .ea p, .ea .ea-one { transition-duration: .01s; } }
`;
