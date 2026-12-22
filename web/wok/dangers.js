// WOK WARS: everything that wants to knock you off, as you see it. What it
// does is decided in course.js and sim.js; here it gets a shape in the right
// place, and it tells you in time: a red glow where something lands, dust and
// pebbles before it moves, flags that rise before the wind does.
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';
import { dressGeo } from './route.js';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), XA = new THREE.Vector3(1, 0, 0), ZA = new THREE.Vector3(0, 0, 1);
const NEAR = 34; // dust and chips only this close to who you watch
const R = (a = 1) => (Math.random() * 2 - 1) * a;

// how far a pad that comes and goes has sunk (world.js draws the pad, here is its stem)
export const sunk = (s, water) => (s.show == null || s.show >= 1 ? 0 : (1 - s.show) ** 2 * (s.y - water + 0.8));

// D: the flat pictures on the floor (world.js). fx: smoke, sparks and snow.
export function buildDangers({ C, Q, A, G, D, fx, disc, many, manyGeo, matrix, kit }) {
  const { below, put } = kit, hole = [], V = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1), QT = new THREE.Quaternion(), QX = new THREE.Quaternion(), M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), a0 = { x: 0, y: 0, z: 0 }, b0 = { x: 0, y: 0, z: 0 };
  const kinds = k => C.hazards.filter(h => h.kind === k), OUT = matrix(0, -900, 0, 0, 0.001).clone(), { WOOD, STONE, ICE, DUST } = fx.colors;
  // the slope of the floor below a place, as metres up per metre towards -z
  const slope = (x, z) => { for (const s of C.solids) if (s.kind === 'ramp' && Math.abs(x - s.x) < s.hx && Math.abs(z - s.z) < s.hz) return (s.y1 - s.y0) / (2 * s.hz); return 0; };
  const lie = (x, y, z, tilt, size) => M5.compose(V.set(x, y, z), QX.setFromAxisAngle(XA, Math.atan(tilt)), SC.set(size, 1, size)); // a flat picture on a slope

  // --- what hangs, hangs from old beams on a few posts, wide of the route; rows close together share one frame
  const beams = [], iced = [], hooks = [], hang = (x, y, z, ice = false) => { if (!hooks.some(q => Math.abs(q.z - z) < 0.6)) hooks.push({ x, y, z, ice }); };
  const beam = (x0, y0, z0, x1, y1, z1, w = 1) => { // from one point to another, in pieces of about 4 m
    const v = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), l = v.length(), n = Math.max(1, Math.round(l / 4.4)), q = new THREE.Quaternion().setFromUnitVectors(XA, v.divideScalar(l));
    for (let i = 0; i < n; i++) beams.push(new THREE.Matrix4().compose(new THREE.Vector3(x0, y0, z0).addScaledVector(v, l * (i + 0.5) / n), q, new THREE.Vector3(l / n / 4 * 1.004, w, w)));
  };
  function frames() {
    let last = null, post = 0;
    hooks.sort((p, q) => q.z - p.z).forEach((h, i) => {
      const W = h.ice ? 7.7 : 10.4, next = hooks[i + 1], join = (p, q) => p && q && p.ice === q.ice && Math.abs(p.z - q.z) < 11 && Math.abs(p.x - q.x) < 1 && Math.abs(p.y - q.y) < 3;
      if (h.ice) for (let k = 0; k < 4; k++) iced.push(matrix(h.x + (k - 1.5) * 3.9, h.y - 0.3, h.z, k % 2 ? Math.PI : 0, 1, 1.1, 1.2).clone());
      else beam(h.x - W - 0.5, h.y, h.z, h.x + W + 0.5, h.y, h.z);
      const on = join(last, h), stand = !on || !join(h, next) || post - h.z > 9; if (stand) post = h.z;
      for (const k of [-W, W]) { if (on) beam(last.x + k, last.y - 0.3, last.z + 0.3, h.x + k, h.y - 0.3, h.z - 0.3, 0.8); if (stand) beam(h.x + k, below(h.x + k, h.z), h.z, h.x + k, h.y + 0.45, h.z, 1.1); }
      last = h;
    });
  }

  // --- the poles that turn, each round a stone post
  const bars = kinds('bar'), hubs = C.solids.filter(s => s.look === 'hub').map(s => ({ s, h: bars.find(h => Math.hypot(h.x - s.x, h.z - s.z) < 0.5) }));
  const hubM = hubs.length && many('sweephub', hubs.length, {}), barM = bars.length && many('sweeper', bars.reduce((n, h) => n + h.arms, 0), {}); if (barM) barM.hits = true;

  // --- what swings: a ladle turns with its handle, a trunk hangs level from two ropes
  const rams = kinds('swing').filter(h => h.look === 'ram'), ladles = kinds('swing').filter(h => h.look !== 'ram'), ladleM = ladles.length && many('ladle', ladles.length, {}); if (ladleM) ladleM.hits = true;
  for (const h of [...rams, ...ladles]) hang(h.x, h.y, h.z);
  const part = (name, k) => A.parts(name).find(p => /rope/.test(p.material.name) === k);
  const trunk = rams.length && manyGeo(part('ram', false).geometry, part('ram', false).material, rams.length, { cast: true }); if (trunk) trunk.pack.hits = true;

  // --- what falls: steamers on ropes, icicles from a beam deep in ice
  const drops = C.solids.filter(s => s.crush).map(s => {
    let high = 0; for (let i = 0; i < 80; i++) { a0.y = s.y; s.move(i * 0.1, a0); high = Math.max(high, a0.y - s.y); }
    return { s, high, ice: s.look === 'icicle', tilt: slope(s.x, s.z), was: 0, up: s.look === 'icicle' ? s.y + high : s.floor + 10.5 };
  }), hung = drops.filter(q => !q.ice); hung.forEach((q, i) => { q.rope = rams.length + i; });
  { const by = new Map(); for (const q of drops) { const k = Math.round(q.s.z * 2); (by.get(k) || by.set(k, []).get(k)).push(q); } for (const l of by.values()) { const x = l.reduce((n, q) => n + q.s.x, 0) / l.length; hang(x, l[0].up + (l[0].ice ? 0.3 : 0), l[0].s.z, l[0].ice); } }
  frames();
  const ropeN = rams.length + hung.length, rope = ropeN && manyGeo(part('ram', true).geometry, part('ram', true).material, ropeN, { cast: true }), ROPE = 6.48;

  // --- what rolls down
  const balls = kinds('ball').map(h => ({ h, k: h.look, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(h.id * 1.7, h.id * 2.3, h.id * 0.9)), snow: h.look === 'snowball', stone: h.look === 'boulder', on: false, falls: false, x: 0, y: 0, z: 0, lit: false }));
  balls.forEach((b, i) => { b.spot = drops.length + i; });
  const looks = [...new Set(balls.map(b => b.k))].map(k => { const l = balls.filter(b => b.k === k); const m = many(k, l.length, {}); m.roll = m.hits = true; return { l, m }; });
  const blobs = balls.length && manyGeo(disc, D.blob, balls.length, { order: 1, free: true });
  if (blobs) blobs.count = 0;

  // --- the red glow where something will land: heat in red, how soon in green
  const spots = drops.length + balls.length, glow = spots && manyGeo(disc.clone(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: 'varying vec2 vP, vH; varying float vD; void main() { vP = uv * 2.0 - 1.0; vH = instanceColor.rg; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec2 vP, vH; varying float vD;
      void main() {
        float r = length(vP), e = mix(0.16, 0.92, vH.g), rim = smoothstep(0.80, 0.90, r) * smoothstep(1.0, 0.92, r), body = smoothstep(1.0, 0.2, r) * 0.55 + smoothstep(e, e - 0.3, r) * 0.35;
        float a = mix(0.13 * rim, 0.7 * rim + 0.6 * body, vH.r) * step(r, 1.0) * smoothstep(90.0, 50.0, vD); if (a < 0.01) discard;
        gl_FragColor = vec4(mix(vec3(0.30, 0.05, 0.02), vec3(0.72, 0.035, 0.015), vH.r), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }), spots, { order: 2, free: true, receive: false }), heat = new THREE.Color();
  if (glow) { for (let i = 0; i < spots; i++) { glow.setMatrixAt(i, OUT); glow.setColorAt(i, heat.setRGB(0, 0, 0)); } drops.forEach((q, i) => glow.setMatrixAt(i, lie(q.s.x, q.s.floor + 0.035, q.s.z, q.tilt, q.s.r * 2.5))); }

  // --- blocks that shoot out of a wall: a stone frame round the hole, and the beam that drives them
  const rammers = C.solids.filter(s => s.push && s.tell).map(s => { let out = 0; for (let i = 0; i < 80; i++) { a0.x = s.x; s.move(i * 0.1, a0); if (Math.abs(a0.x - s.x) > Math.abs(out)) out = a0.x - s.x; } return { s, k: Math.sign(out) || 1 }; }), rod = rammers.length && many('timber', rammers.length, {});
  for (const { s, k } of rammers) {
    const x = s.x + k * (s.lhx + 0.03), y0 = s.y - s.h - 0.1, y1 = s.y + 0.05, d = s.lhz + 0.05, stone = A.mat('granite', { vertexColors: true }), bar = (w, h, l, y, z) => put('granite', stone, dressGeo(new THREE.BoxGeometry(w, h, l), 3, { shade: 0.35, h: 3 }).translate(x, y, z));
    bar(0.3, 0.34, d * 2 + 0.68, y1 + 0.17, s.z); for (const e of [-1, 1]) bar(0.26, y1 - y0, 0.3, (y0 + y1) / 2, s.z + e * (d + 0.15));
    hole.push([x - k * 0.1, (y0 + y1) / 2, s.z, y1 - y0, d * 2, k]);
  }
  if (hole.length) { const m = manyGeo(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0B0907', side: THREE.DoubleSide, name: 'hole' }), hole.length, { receive: false }); hole.forEach((q, i) => m.setMatrixAt(i, matrix(q[0], q[1], q[2], 0, 1, q[3], q[4]))); }

  // --- stems under the stone pads that come and go
  const water = z => below(0, z) + 1.05, pads = C.solids.filter(s => s.blink), stem = pads.length && manyGeo(new THREE.CylinderGeometry(0.42, 0.62, 1, 10, 1, true).translate(0, -0.5, 0), A.mat('granite'), pads.length, { cast: false });
  const breaks = C.solids.filter(s => s.crumble || s.blink || (s.push && s.tell)).map(s => ({ s, warn: 0, gone: false, fast: false, x: s.x }));

  // --- the wind: poles with a flag along both sides, and snow that flies
  const winds = C.winds.map(w => { let top = 0.1; for (let i = 0; i < 120; i++) top = Math.max(top, Math.abs(w.push(i * 0.1))); return { w, top, k: 0, f: 0 }; }), flags = [];
  for (const o of winds) {
    const { x0, x1, z0, z1 } = o.w, lo = Math.min(z0, z1), hi = Math.max(z0, z1), n = Math.max(2, Math.round((hi - lo) / 9));
    for (let i = 0; i <= n; i++) for (const k of [-1, 1]) {
      if ((i + (k > 0)) % 2 && i && i < n) continue;
      const z = hi - (hi - lo) * i / n, mid = C.nodes.reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a)).x; let x = mid; // next to everything you can stand on there
      for (const s of C.solids) if (Math.abs(s.z - z) < (s.hz || s.r) + 0.8 && s.y < C.level(z) + 4 && s.y > C.level(z) - 3) x = k < 0 ? Math.min(x, s.x - (s.hx || s.r)) : Math.max(x, s.x + (s.hx || s.r));
      flags.push({ o, x: Math.max(-13, Math.min(13, x + k * 1.1)), y: C.level(z) + 3.7, z, ph: flags.length * 1.9 });
    }
  }
  for (const q of flags) kit.pole('flagpole', A.mat('oldwood', { vertexColors: true }), 3, q.x, below(q.x, q.z), q.y + 0.25, q.z, 0.1);
  const clock = { value: 0 };
  const cloth = flags.length && manyGeo(new THREE.PlaneGeometry(1, 1, Q.fx > 0.5 ? 12 : 7, 2).translate(0.5, -0.5, 0), flagStuff(A, clock), flags.length, { free: true, cast: Q.shadow > 0 });
  if (cloth) flags.forEach((q, i) => { cloth.setMatrixAt(i, matrix(q.x, q.y, q.z, 0, 2.3, 0.95, 1)); cloth.setColorAt(i, heat.setRGB(0.5, q.ph % 1, 0)); });

  // --- a bridge of old planks hangs on two ropes; they stay when a plank is gone
  { const l = C.solids.filter(s => s.crumble).sort((p, q) => q.z - p.z), links = [];
    for (const s of l) { const a = l.filter(q => q.z > s.z + 0.5 && q.z - s.z < 7 && Math.abs(q.x - s.x) < 0.8).pop(), z0 = a ? a.z : s.z + 2.2, y0 = a ? a.y : s.y - 0.24; links.push([s.x, y0 - 0.27, z0, s.x, s.y - 0.27, s.z, s.lhx / 1.9]); if (!l.some(q => q.z < s.z - 0.5 && s.z - q.z < 7 && Math.abs(q.x - s.x) < 0.8)) links.push([s.x, s.y - 0.27, s.z, s.x, s.y - 0.03, s.z - 2.2, s.lhx / 1.9]); }
    if (links.length) {
      const g = part('ram', true).geometry.clone(), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + Math.sign(P.getX(i)) * 0.68);
      const m = manyGeo(g, part('ram', true).material, links.length, { cast: true }); links.forEach((q, i) => m.setMatrixAt(i, M4.set(q[6], (q[0] - q[3]) / ROPE, 0, q[0], 0, (q[1] - q[4]) / ROPE, 0.8, q[1], 0, (q[2] - q[5]) / ROPE, 0, q[2], 0, 0, 0, 1)));
    } }

  // --- everything that stands still
  if (beams.length) { const m = many('timber', beams.length, {}); beams.forEach((q, i) => m.set(i, q)); }
  if (iced.length) { const m = many('icebeam', iced.length, {}); iced.forEach((q, i) => m.set(i, q)); }

  // t: the time of the race; lerp: between the last two steps; realT: never stops
  function update({ t, lerp, realT, dt, focus: F }) {
    const close = (z, d = NEAR) => z < F.z + 8 && z > F.z - d, often = n => Math.random() < n * dt * Q.fx, some = n => Math.max(1, Math.round(n * Q.fx));
    clock.value = realT;

    // poles and trunks
    if (hubM) for (let i = 0; i < hubs.length; i++) { const { s, h } = hubs[i]; hubM.set(i, matrix(s.x, s.y - s.h, s.z, h ? -h.ang(t) : 0, s.r / 0.8, s.h / 2, s.r / 0.8)); }
    let n = 0; for (const h of bars) { const w = h.ang(t); for (let k = 0; k < h.arms; k++) barM.set(n++, matrix(h.x, h.y, h.z, -(w + k * TAU / h.arms), h.len / 9.1, 1, 1)); }
    for (let i = 0; i < ladles.length; i++) { const h = ladles[i]; ladleM.set(i, M4.compose(V.set(h.x, h.y, h.z), QT.setFromAxisAngle(ZA, h.ang(t)), SC.set(1, 1, 1))); }
    for (let i = 0; i < rams.length; i++) {
      const h = rams[i], w = h.ang(t), dx = h.L * Math.sin(w), dy = -h.L * Math.cos(w); trunk.setMatrixAt(i, matrix(h.x + dx, h.y + dy + 7, h.z));
      rope.setMatrixAt(i, M4.set(1, -dx / ROPE, 0, h.x, 0, -(dy + 0.52) / ROPE, 0, h.y, 0, 0, 1, h.z, 0, 0, 0, 1));
    }

    // what falls
    for (let i = 0; i < drops.length; i++) {
      const q = drops[i], { s } = q, y = lerp(s.py, s.cy), high = y - s.y, near = close(s.z);
      if (!q.ice) { const top = q.up - y; rope.setMatrixAt(q.rope, M4.set(s.r * 0.95, 0, 0, s.x, 0, Math.max(0.05, top / ROPE), 0, q.up, 0, 0, 1, s.z, 0, 0, 0, 1)); }
      const falls = high < q.high - 0.02 && high > 0.05 && y <= q.was, warn = s.warn || 0;
      glow.setColorAt(i, heat.setRGB(falls ? 1 : warn ? 0.35 + 0.65 * warn : 0, falls ? 1 : warn, 0));
      if (near) {
        if (warn > 0 && often(26)) { // a crack, and little pieces that come down before it does
          const x = s.x + R(s.r * 0.8), z = s.z + R(s.r * 0.8);
          if (q.ice) { fx.emit(x, y - 0.4, z, R(0.5), -0.5, R(0.5), { color: ICE[i % 3], life: 0.9, size: 0.1 + Math.random() * 0.12, shape: 'chip', g: 13 }); if (Math.random() < 0.5) fx.emit(x, y - 0.3, z, R(0.4), -0.8, R(0.4), { color: '#FFFFFF', life: 0.9, size: 0.3, size1: 0.9, shape: 'puff', alpha: 0.6, g: 2 }); }
          else fx.emit(x, y - s.h, z, R(0.3), -0.6, R(0.3), { color: '#E9DCC0', life: 0.8, size: 0.25, size1: 0.7, shape: 'puff', alpha: 0.5, g: 3 });
        }
        if (q.was - s.y > 0.08 && high <= 0.08) { // down
          if (q.ice) { fx.chips(s.x, s.floor + 0.3, s.z, some(16), ICE, { speed: 4.6, up: 5.5, size: 0.26 }); fx.snow(s.x, s.floor + 0.2, s.z, some(9), 3.6); }
          else { fx.burst(s.x, s.floor + 0.15, s.z, some(14), { speed: 5, up: 0.8, spread: s.r * 0.7, colors: DUST, life: 0.7, size: 0.4, size1: 1.3, shape: 'puff', alpha: 0.6 }); }
        }
        if (q.ice && s.show < 1 && high <= 0.08 && s.show > 0.05 && often(30)) fx.chips(s.x + R(0.5), s.floor + Math.random() * 2.2, s.z + R(0.5), 1, ICE, { speed: 1.4, up: 1.5 });
      }
      q.was = y;
    }

    // what rolls
    n = 0;
    for (const { l, m } of looks) for (let i = 0; i < l.length; i++) {
      const b = l[i], h = b.h, j = b.spot; h.pos(t, a0); const near = close(h.z0, NEAR + 30) || close(a0.z), was = b.on; b.on = a0.on;
      if (!a0.on) {
        m.set(i, OUT); if (b.lit) { glow.setMatrixAt(j, OUT); b.lit = false; }
        if (was && near && b.y < h.r + C.level(b.z) + 0.5) { if (b.snow) { fx.snow(b.x, b.y, b.z, some(14), 4); fx.chips(b.x, b.y, b.z, some(8), fx.colors.SNOW, { size: 0.35 }); } else fx.burst(b.x, b.y - h.r * 0.6, b.z, some(8), { speed: 2.4, up: 1.4, spread: h.r * 0.6, colors: DUST, life: 0.8, size: 0.5, size1: 1.5, shape: 'puff', alpha: 0.6 }); }
        continue;
      }
      M4.compose(V.set(a0.x, a0.y, a0.z), QT.setFromAxisAngle(XA, a0.roll).multiply(b.q), SC.setScalar(h.r)); m.set(i, M4); b.x = a0.x; b.y = a0.y; b.z = a0.z;
      if (!near && !close(a0.z, 70)) continue;
      const foot = a0.y - h.r, vz = a0.vz; h.pos(t + 0.05, b0); const tilt = b0.z - a0.z > 0.01 && !a0.falls ? -(b0.y - a0.y) / (b0.z - a0.z) : 0;
      if (a0.falls) { // it comes: the place glows, and small stones come first
        h.pos(t + 0.75, b0); const y = b0.y - h.r, k = Math.max(0, Math.min(1, 1 - (a0.y - b0.y) / 6.5)); glow.setMatrixAt(j, lie(b0.x, y + 0.05, a0.z, 0, h.r * 2.7)); glow.setColorAt(j, heat.setRGB(0.5 + 0.5 * k, k, 0)); b.lit = true;
        if (near && often(24)) fx.emit(a0.x + R(h.r), y + 2 + Math.random() * 3, a0.z + R(h.r), 0, -3, 0, { color: b.snow ? '#FFFFFF' : STONE[i % 3], life: 0.6, size: 0.14, shape: 'chip', g: 12 });
      } else {
        if (b.lit) { glow.setMatrixAt(j, OUT); b.lit = false; }
        blobs.setMatrixAt(n++, lie(a0.x, foot + 0.07 * (1 + tilt), a0.z, tilt, h.r * 2.3));
        if (b.falls && near) { if (b.snow) fx.snow(a0.x, foot + 0.2, a0.z, some(12), 4); else { fx.burst(a0.x, foot + 0.1, a0.z, some(12), { speed: 4, up: 0.9, spread: 0.4, colors: DUST, life: 0.75, size: 0.4, size1: 1.4, shape: 'puff', alpha: 0.65 }); if (b.stone) fx.chips(a0.x, foot + 0.2, a0.z, some(8)); } }
        if (vz > 1 && close(a0.z) && often(vz * 3.2)) { // what it throws up
          const x = a0.x + R(h.r * 0.7), z = a0.z - h.r * 0.4;
          if (b.snow) { fx.emit(x, foot + 0.15, z, R(1.2), 1.4, vz * 0.25, { color: '#FFFFFF', life: 0.8, size: 0.35, size1: 1.2, shape: 'puff', alpha: 0.7 }); fx.emit(x, foot + 0.2, z, R(2), 2.5, vz * 0.5, { color: '#FFFFFF', life: 0.7, size: 0.09, shape: 'flake', g: 7 }); }
          else { fx.emit(x, foot + 0.12, z, R(0.9), 0.7, vz * 0.2, { color: DUST[i % 2], life: 0.75, size: 0.3, size1: 1.1, shape: 'puff', alpha: 0.5 }); if (b.stone && Math.random() < 0.6) fx.emit(x, foot + 0.15, z, R(1.8), 2.4, vz * 0.6, { color: STONE[i % 3], life: 0.7, size: 0.13, shape: 'chip', g: 13 }); }
        }
      }
      b.falls = a0.falls;
    }
    if (blobs) { blobs.count = n; blobs.instanceMatrix.needsUpdate = true; }
    if (glow) { glow.instanceMatrix.needsUpdate = true; glow.instanceColor.needsUpdate = true; }

    // what breaks, sinks or shoots out
    for (let i = 0; i < rammers.length; i++) { const { s, k } = rammers[i], a = s.x + k * (s.lhx - 0.4), b = lerp(s.px, s.cx) - k * (s.lhx - 0.1), l = (b - a) * k; rod.set(i, l > 0.02 ? matrix((a + b) / 2, s.y - s.h * 0.5, s.z, 0, l / 4, 1.3, 1.3) : OUT); }
    for (let i = 0; i < pads.length; i++) { const s = pads[i], b = water(s.z) - 1.2, y = s.y - s.h * 0.75 - sunk(s, water(s.z)); stem.setMatrixAt(i, matrix(s.x, y, s.z, s.id, s.r * 0.6, Math.max(0.05, y - b), s.r * 0.6)); }
    for (const q of breaks) {
      const s = q.s, warn = s.warn || 0, near = close(s.z);
      if (near) {
        const w = s.kind === 'cyl' ? s.r * 0.8 : s.lhx, d = s.kind === 'cyl' ? s.r * 0.8 : s.lhz;
        if (s.crumble) {
          if (warn > 0 && (q.warn <= 0 || often(16))) { fx.emit(s.cx + R(w), s.cy - s.h, s.cz + R(d), R(0.4), -0.4, R(0.4), { color: DUST[0], life: 0.7, size: 0.25, size1: 0.8, shape: 'puff', alpha: 0.5, g: 3 }); fx.emit(s.cx + R(w), s.cy + 0.05, s.cz + R(d), R(1.4), 2.4, R(1.4), { color: WOOD[q.x * 7 & 1], life: 0.6, size: 0.3, shape: 'splinter', g: 13 }); }
          if (s.gone && !q.gone) fx.splinters(s.cx, s.cy, s.cz, some(12));
        } else if (s.blink) {
          const y = water(s.z); if (s.gone && !q.gone) fx.splash(s.x, y, s.z, ['#BFE3E0', '#FFFFFF']); else if (warn > 0 && often(10)) fx.ripple(s.x, y + 0.05, s.z, s.r * 3, '#FFFFFF', 0.8);
          if (warn > 0 && often(14)) { const a = Math.random() * TAU; fx.emit(s.x + Math.cos(a) * s.r, s.cy - 0.2, s.z + Math.sin(a) * s.r, 0, 0, 0, { color: '#D9EFEC', life: 0.7, size: 0.12, size1: 0.08, shape: 'drop', g: 12 }); }
          if (!s.gone && q.gone) fx.burst(s.x, s.y - 0.2, s.z, some(10), { speed: 2.6, up: 1, spread: s.r * 0.6, colors: ['#D9EFEC', '#FFFFFF'], life: 0.6, size: 0.14, size1: 0.07, shape: 'drop', g: 13 });
        } else { // a stone block: it grinds, then it shoots out of the wall
          const v = (s.cx - q.x) / Math.max(dt, 0.005), k = Math.sign(s.x - F.x) || 1, x = s.cx - k * s.lhx;
          if (warn > 0 && often(22)) { fx.emit(x, s.cy - Math.random() * s.h, s.cz + R(d), -k * (0.6 + Math.random()), 0.2, R(0.4), { color: DUST[0], life: 0.8, size: 0.25, size1: 0.9, shape: 'puff', alpha: 0.6 }); fx.emit(x, s.cy, s.cz + R(d), -k * Math.random() * 1.5, 0.8, R(0.6), { color: STONE[q.x * 9 & 1], life: 0.8, size: 0.13, shape: 'chip', g: 13 }); }
          if (Math.abs(v) > 6 && often(60)) fx.emit(s.cx + R(w), s.cy - s.h, s.cz + d * (Math.random() < 0.5 ? 1 : -1), v * 0.12, 0.7, R(1.4), { color: DUST[1], life: 0.7, size: 0.35, size1: 1.2, shape: 'puff', alpha: 0.6 });
          if (q.fast && Math.abs(v) < 2) fx.burst(x, s.cy - s.h * 0.6, s.cz, some(8), { speed: 2.6, up: 0.7, spread: 0.6, colors: DUST, life: 0.7, size: 0.4, size1: 1.2, shape: 'puff', alpha: 0.6 });
          q.fast = Math.abs(v) > 6;
        }
      }
      q.warn = warn; q.gone = !!s.gone; q.x = s.cx;
    }

    // the wind
    for (const o of winds) {
      const w = o.w, p = w.push(t) / o.top, warn = p ? 0 : w.warn(t), side = p ? Math.sign(p) : w.side(t), f = Math.abs(p), to = p || warn * 0.34 * side; o.k += (to - o.k) * Math.min(1, dt * 7);
      const lo = Math.min(w.z0, w.z1), hi = Math.max(w.z0, w.z1); if (F.z < lo - 6 || F.z > hi + 26) continue;
      const a = Math.max(lo, F.z - 22), b = Math.min(hi, F.z + 3), mid = Math.max(w.x0, Math.min(w.x1, F.x)), x0 = Math.max(w.x0 - 4, mid - 11), x1 = Math.min(w.x1 + 4, mid + 11); if (b < a) continue;
      o.f += dt * Q.fx * (f > 0 ? 60 + 170 * f : warn > 0 ? 22 * warn : 0);
      for (let i = 0; o.f >= 1 && i < 12; o.f--, i++) { // before a gust a few flakes drift the way it will go; then it tears across
        const z = a + Math.random() * (b - a), y = C.level(z) + Math.random() ** 1.4 * 4.5 - 0.3, v = side * (f ? 13 + 13 * f : 3 + 3 * warn), x = f ? (x0 + x1) / 2 - side * (x1 - x0) * (0.6 * Math.random() - 0.1) : x0 + Math.random() * (x1 - x0), k = Math.random();
        if (f && k < 0.45) fx.emit(x, y, z, v, R(0.8), R(0.7), { color: '#FFFFFF', life: 0.55, size: 0.07 + 0.06 * f, size1: 2.2 + 2.2 * k, shape: 'streak', alpha: 1.6 });
        else if (f && k > 0.86) fx.emit(x, C.level(z) + 0.25, z, v * 0.8, 0.5, R(0.6), { color: '#FFFFFF', life: 0.8, size: 0.6, size1: 2.4, shape: 'puff', alpha: 0.6 });
        else fx.emit(x, y, z, v * 1.1, R(0.6), R(0.8), { color: '#FFFFFF', life: f ? 0.75 : 1.5, size: 0.12 + 0.1 * Math.random(), shape: 'flake', alpha: 1.3 });
      }
      o.f = Math.min(o.f, 2);
    }
    if (cloth) { for (let i = 0; i < flags.length; i++) { const q = flags[i]; cloth.setColorAt(i, heat.setRGB(0.5 + 0.5 * q.o.k, q.ph % 1, 0)); } cloth.instanceColor.needsUpdate = true; }
  }
  return { update };
}

// The cloth of a flag: it hangs down without wind, and stands out to the side it
// blows to. instanceColor.r: the wind, 0..1 with 0.5 for none; .g: its own rhythm.
function flagStuff(A, clock) {
  const m = new THREE.MeshLambertMaterial({ map: A.mat('cloth').map || new THREE.Texture(), side: THREE.DoubleSide, name: 'windflag' });
  m.onBeforeCompile = s => {
    s.uniforms.ft = clock;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float ft; varying vec2 vF;').replace('#include <color_vertex>', '').replace('#include <beginnormal_vertex>', `
      float fw = instanceColor.r * 2.0 - 1.0, fa = abs(fw), fs = fw < 0.0 ? -1.0 : 1.0, fu = position.x, fp = instanceColor.g * 40.0; vF = vec2(position.x, -position.y);
      float lift = smoothstep(0.0, 0.75, fa) * 1.42 - 0.12, wave = fu * (0.10 + 0.13 * fa) * sin(ft * (2.2 + 11.0 * fa) - fu * (3.0 + 4.0 * fa) + fp), bend = lift - 0.25 * fu * (1.0 - fa) + wave * 0.5;
      vec3 objectNormal = normalize(vec3(-cos(ft * (2.2 + 11.0 * fa) - fu * 7.0 + fp) * (0.25 + 0.6 * fa), 0.15, 1.0));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(fs * (fu * sin(bend) - position.y * 0.41 * cos(bend) * (1.0 - 0.45 * fu)), -fu * cos(bend) * 2.4 + position.y * sin(bend) * (1.0 - 0.45 * fu), wave * 1.3 + 0.10 * sin(fp + ft * 1.3) * fu);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vF;').replace('#include <map_fragment>', `
      { float g = 0.35 + 0.4 * dot(texture2D(map, vF * vec2(1.1, 0.45)).rgb, vec3(0.4)); vec3 red = vec3(0.50, 0.075, 0.04), pale = vec3(0.78, 0.66, 0.44); float e = min(vF.y, 1.0 - vF.y);
        diffuseColor.rgb = mix(pale, red, smoothstep(0.09, 0.12, e) * smoothstep(0.05, 0.07, vF.x)) * (0.62 + 0.75 * g) * (1.0 - 0.25 * vF.x); if (vF.x > 0.93 + 0.05 * sin(vF.y * 38.0) + 0.02 * sin(vF.y * 91.0)) discard; }`).replace('#include <color_fragment>', '');
  };
  m.customProgramCacheKey = () => 'wokflag'; return m;
}
