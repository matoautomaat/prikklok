// 44 Stiltevijver: the world becomes a pond on which nothing moves. Grey round you, colour where you are; near the edge of the
// picture a dial of twelve petals that go out one by one. 23 Hemels schild: a blue line round your own body, glass where it is hit.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import './view_spell_3_marks.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { createSkin } from './view_spell_3_rim.js';
const { sin, cos, PI, min, max, exp, tan, random } = Math, TAU = PI * 2;
const MOON = 0xcfe6f2, STONE = 0x8fa9bd, BLUE = 0x2f95ff, GLASS = 0xe6f7ff;

export function still(kit) {
  const { V, style, camera } = kit, A = V(), B = V(), C = V(), D = V(), X = V(), Y = V(), Z = V();
  // One sheet before the lens, open round you: 40 x 6 points (the last ring lies past the edge of the widest screen), the same kind of paint as the ribbons (no program of its own).
  const N = 40, R = [0, .75, 1.35, 2.3, 9, 90], geo = new T.BufferGeometry(), pos = new Float32Array((N + 1) * R.length * 3), col = new Float32Array((N + 1) * R.length * 4), idx = [];
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const P = new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage), K = new T.BufferAttribute(col, 4).setUsage(T.DynamicDrawUsage); geo.setAttribute('position', P); geo.setAttribute('color', K); geo.setIndex(idx);
  const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, toneMapped: false }); mat.forceSinglePass = true;
  const sheet = new T.Mesh(geo, mat); sheet.name = 'spell-still'; sheet.renderOrder = 3; sheet.frustumCulled = false; sheet.visible = false; sheet.userData.first = true; kit.scene.add(sheet);
  let amount = 0, rank = 1, left = 12, waves = [], out = Array(12).fill(1), running = false, age = 0, pools = new Map();
  const grey = new T.Color(0x66788c), night = new T.Color(0x202b3b), c = new T.Color();
  function frame() { X.setFromMatrixColumn(camera.matrixWorld, 0); Y.setFromMatrixColumn(camera.matrixWorld, 1); Z.setFromMatrixColumn(camera.matrixWorld, 2); }
  const lens = (x, y, d, v) => v.copy(camera.position).addScaledVector(Z, -d).addScaledVector(X, x * d).addScaledVector(Y, y * d); // x, y: slopes in the picture
  function veil() {
    sheet.visible = amount > .01; if (!sheet.visible) return;
    A.set(kit.p.x, kit.p.y + .92, kit.p.z).sub(camera.position); const deep = max(.5, -A.dot(Z)), mx = A.dot(X) / deep, my = A.dot(Y) / deep, wide = .5 / deep, high = .98 / deep; let n = 0;
    for (let j = 0; j < R.length; j++) for (let i = 0; i <= N; i++, n++) { const t = i / N * TAU; lens(mx + sin(t) * wide * R[j], my + cos(t) * high * R[j], .4, B); P.setXYZ(n, B.x, B.y, B.z); const k = [.34, .46, .8, 1, 1, 1][j]; c.copy(grey).lerp(night, j > 3 ? 1 : 0); K.setXYZW(n, c.r, c.g, c.b, amount * k * (j > 3 ? .8 : .43)); }
    P.needsUpdate = K.needsUpdate = true;
  }
  function dial() {
    const h = tan(camera.fov * PI / 360), w = h * camera.aspect, tall = camera.aspect < 1, rx = w * (tall ? .93 : .8), ry = min(h * (tall ? .74 : .9), rx * (tall ? 1.6 : 1)), RX = tall ? rx : ry * 1.12, d = .3, unit = min(w, h), at = (t, k, v) => lens(sin(t) * RX * k, cos(t) * ry * k + (tall ? h * .06 : 0), d, v);
    const open = smooth(age / .16), arc = (k, wide, o, m = 60) => { for (let i = 0; i < m; i++) { const t = i / m * TAU, u = (i + 1) / m * TAU; if (i / m > open) break; at(t, k, A); at(u, k, B); at(u, k + wide, C); at(t, k + wide, D); kit.quad('line', A, D, C, B, 0, 1, o, o); } };
    style(STONE, GLASS, .85 * amount, .45); arc(1, .02, 1); if (rank > 1) { style(STONE, MOON, .55 * amount, .3); arc(.925, .012, 1); } if (rank > 3) arc(1.045, .012, .8);
    for (let i = 0; i < 12; i++) { // the petals of a water lily; the one that goes out sinks and greys
      const want = i < left ? 1 : 0; out[i] += (want - out[i]) * .16; const t = (i + .5) / 12 * TAU, k = out[i], big = (i % 3 ? .075 : .1) * (1 + .16 * (rank - 1)) * (.55 + .45 * k), long = big * unit * d * 1.75, half = big * unit * d * .62; if (i / 12 > open) continue; at(t, 1 - .02 - .02 * (1 - k), A); at(t, .8, B); B.sub(A).normalize(); C.crossVectors(B, Z).normalize();
      const leaf = (turn, s, o) => { const q = sin(turn), r = cos(turn), bx = V0.copy(B).multiplyScalar(r).addScaledVector(C, q), cx = V1.copy(C).multiplyScalar(r).addScaledVector(B, -q); kit.quad('petal3', D.copy(A).addScaledVector(cx, -half * s), V2.copy(A).addScaledVector(cx, half * s), V3.copy(A).addScaledVector(cx, half * s).addScaledVector(bx, long * s), V4.copy(A).addScaledVector(cx, -half * s).addScaledVector(bx, long * s), 0, 1, o, o); };
      if (k > .06) style(0x9fd4ec, 0xffffff, amount * (.3 + .7 * k), .35); else style(0x56677a, 0x8496a6, amount * .55, 0); if (rank > 2) { leaf(.62, .8, .8); leaf(-.62, .8, .8); } leaf(0, 1, 1);
    }
  }
  const V0 = V(), V1 = V(), V2 = V(), V3 = V(), V4 = V();
  return {
    event(e) {
      if (e.stage === 'start') { rank = e.rank; running = true; left = 12; out.fill(1); age = 0; pools.clear(); for (let i = 0; i < (kit.reduced ? 1 : 3); i++) waves.push({ x: e.at.x, y: e.at.y, z: e.at.z, t: -i * .11, life: 1.15, k: 1 - i * .25 }); }
      if (e.stage === 'pulse') left = e.left; if (e.stage === 'end') { running = false; left = 0; }
    },
    step(dt) {
      const h = kit.H, on = running && !!h?.still && h.still.until > (kit.F?.t ?? 0); age += dt; amount += ((on ? 1 : 0) - amount) * (1 - exp(-dt * (on ? 13 : 9))); if (!on && amount < .02) amount = 0;
      const a = h?.action; if (a?.skill === 44) { kit.palm(A); const u = clamp(a.t / a.contact), y = kit.p.y; style(MOON, 0xffffff, .8 * u, .5); kit.flat('ring', A.x, y, A.z, .2 + .5 * u, 0, .06); A.y -= .1; kit.board('glow', A, .4); kit.beam('line', A, B.set(A.x, y + .05, A.z), .02, .05); }
      for (const w of waves) { w.t += dt; if (w.t < 0) continue; const u = w.t / w.life, r = .4 + 12 * (1 - (1 - u) ** 1.7); style(STONE, 0xffffff, .95 * (1 - u) * w.k, .4); kit.hoop('water', w.x, w.y, w.z, max(.1, r - .9), r, { times: 1, h0: .05, h1: .05 + .14 * (1 - u) }); } waves = waves.filter(w => w.t < w.life);
      frame(); veil(); if (!amount) return; dial();
      kit.light(0xe8f6ff, .5 * amount, A.set(kit.p.x, kit.p.y + 2.6, kit.p.z).addScaledVector(Z, .8));
      for (const e of kit.F?.enemies || []) { // every animal stands in its own still water, drops hang in the air round it
        if (!(e.hp > 0) || e.side === 'friend' || e.dummy && e.id === 'air') continue; const r = kit.broad(e), y = e.y, high = kit.tall(e), s = kit.age * .32; kit.tint(e, 0x8ea6ba, .34 * amount);
        for (let i = 0; i < 3; i++) { const u = (s + i / 3 + noise(i)) % 1, q = r * (.8 + 1.5 * u); style(STONE, GLASS, .85 * amount * sin(u * PI), .3); kit.hoop('water', e.x, y, e.z, q * .72, q, { times: 1 }); }
        for (let i = 0; i < (kit.low ? 5 : 8) + rank; i++) { const q = i * 2.399 + e.x, l = r * (1 + .9 * noise(i + 3)); style(0x9cc7de, 0xffffff, .95 * amount, .2); kit.board('drop', A.set(e.x + sin(q) * l, y + (e.lift || 0) + high * (.15 + 1.1 * noise(i + 13)) + .02 * sin(kit.age * .8 + i), e.z + cos(q) * l), .055 + .05 * noise(i + 31), .1 + .07 * noise(i + 31)); }
      }
    },
    clear() { amount = 0; running = false; waves = []; sheet.visible = false; },
    dispose() { sheet.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}

export function ward(kit) {
  const { V, style } = kit, A = V(), B = V(), C = V(), P = Array.from({ length: 21 }, V), skin = createSkin(kit.scene, 'spell-ward'), one = new T.Matrix4();
  let on = false, k = 0, rank = 1, panes = [], flash = 0, gone = 0, t = 0, side = 0, own = null;
  const U = skin.u; U.edge.value.set(BLUE); U.core.value.setRGB(0, .05, .13); U.power.value = 2.9; U.push.value = .014;
  function wear() { const y = kit.you; if (!y.away?.geometry || !y.skeleton) return skin.on(null); if (own?.geometry !== y.away.geometry || own?.skeleton !== y.skeleton) own = { geometry: y.away.geometry, skeleton: y.skeleton, bindMode: T.DetachedBindMode, bindMatrix: one, bindMatrixInverse: one, matrixWorld: one, updateWorldMatrix() {} }; skin.on(own); skin.follow(); }
  function thread(turn, from, to, r, wide, o) { const p = kit.p, m = P.length; for (let i = 0; i < m; i++) { const u = i / (m - 1), y = mix(from, to, u), q = turn + u * 5.2, w = r * (.72 + .34 * sin(clamp(y / 1.7) * PI)); P[i].set(p.x + sin(q) * w, p.y + y, p.z + cos(q) * w); } style(BLUE, GLASS, o, .7); kit.ribbon('line', P, m, u => wide * sin(u * PI) ** .5, u => u); }
  return {
    event(e) {
      rank = e.rank; if (e.stage === 'start') { on = true; t = 0; } if (e.stage === 'end') { on = false; gone = 0; }
      if (e.stage === 'pulse' || e.stage === 'break') { const p = kit.p, weak = clamp((e.amount || 8) / 30, .4, 1), yaw = e.yaw; side = yaw; flash = 1; panes.push({ yaw, t: 0, k: weak, big: e.stage === 'break' ? 1.35 : 1 });
        for (let i = 0; i < (kit.reduced ? 3 : 7); i++) { const q = yaw + (random() - .5) * 1.5; kit.fly({ cell: 'shard', at: A.set(p.x + sin(q) * .55, p.y + .5 + random() * .9, p.z + cos(q) * .55), v: B.set(sin(q) * (1.5 + random() * 2), 1 + random() * 1.6, cos(q) * (1.5 + random() * 2)), g: 7, life: .35 + random() * .2, size: .2, to: .07, spin: 9, edge: BLUE, core: 0xffffff, add: .5 }); } }
      if (e.stage === 'break') { on = false; k = 0; const p = kit.p; for (let i = 0; i < (kit.reduced ? 8 : 26); i++) { const q = i * 2.399, y = .1 + noise(i) * 1.6; kit.fly({ cell: 'shard', at: A.set(p.x + sin(q) * .4, p.y + y, p.z + cos(q) * .4), v: B.set(sin(q) * (1.4 + noise(i + 4) * 2.4), 1.2 + noise(i + 9) * 2, cos(q) * (1.4 + noise(i + 4) * 2.4)), g: 7.5, life: .6 + noise(i) * .3, size: .28 + .16 * noise(i + 1), to: .1, spin: 7, edge: BLUE, core: 0xffffff, add: .45 }); } }
    },
    step(dt) {
      if (!on && kit.H?.ward) { on = true; t = 9; } if (on && !kit.H?.ward) on = false; t += dt; flash = max(0, flash - dt * 6); const a = kit.H?.action, wind = a?.skill === 23 && a.t < a.contact ? clamp(a.t / a.contact) : 0;
      k = on || wind ? min(1, max(k, wind * .5) + dt * 7) : max(0, k - dt * 5); const p = kit.p, seen = k > .01 && kit.hidden <= 0; wear(); skin.mesh.visible = seen && !!skin.of; const breath = .5 + .5 * sin(kit.age * 2.2);
      U.base.value = p.y; U.tall.value = 1.72; U.time.value = kit.age; U.fill.value = k >= 1 ? 2.5 : k * 1.08; U.soft.value = .04; U.line.value = k < 1 ? 1.4 : 0; U.strength.value = (k < 1 ? .9 : .42 + .1 * rank + .08 * breath) * (1 + flash); U.cover.value = .05; U.hit.value = flash * 2.2; U.from.value.set(sin(side), .12, cos(side)).normalize();
      if (seen) { style(0x1f7fe0, 0x8fd0ff, .3 * k, .2); kit.flat('glow', p.x, p.y, p.z, .85); style(0x2f95ff, GLASS, .6 * k, .3); kit.flat('ring', p.x, p.y, p.z, .56 + .03 * breath, 0, .05); if (rank > 1) { style(BLUE, GLASS, .5 * k, .5); kit.flat('ring', p.x, p.y, p.z, .7 + .03 * breath, 0, .05); }
        if (t < .3) { const u = smooth(t / .22); thread(t * 9, 0, 1.75 * u, .62, .1, 1 - clamp((t - .16) / .14)); thread(t * 9 + PI, 0, 1.75 * u, .62, .1, 1 - clamp((t - .16) / .14)); } // the line that draws itself, from your feet up
        for (let j = 0; j < (rank > 2 ? 2 : 1); j++) { const u = (kit.age * .42 + j * .5) % 1, y = mix(-.1, 1.5, u); thread(kit.age * 1.6 + j * PI, y, y + .32, .52 + .05 * j, .05 + .008 * rank, .95 * k * sin(u * PI)); } // and then one that keeps going round
        if (rank > 3) for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + kit.age * .35, l = .34 + .05 * sin(kit.age * 2 + i); A.set(p.x + sin(q) * .58, p.y + .05, p.z + cos(q) * .58); B.set(p.x + sin(q) * .8, p.y + .05 + l, p.z + cos(q) * .8); style(BLUE, 0xffffff, .8 * k, .5); kit.beam('petal3', A, B, .2, .2); } // a flower of light round your feet
      }
      for (const w of panes) { w.t += dt; const u = w.t / .24, o = (1 - u) ** 1.2, r = .72 * w.big * (.7 + .3 * smooth(u * 4)), m = 5; // a curved pane between you and who struck
        for (let i = 0; i < m; i++) { const q = v => w.yaw + (v / m - .5) * 1.7, s = (v, y, out) => out.set(p.x + sin(q(v)) * .78, p.y + .95 + y * r * 1.15, p.z + cos(q(v)) * .78); style(BLUE, 0xffffff, w.k * o, .5, u * .25); kit.quad('pane', s(i, -1, A), s(i + 1, -1, B), s(i + 1, 1, C), s(i, 1, D), 0, 1, 1, 1, i / m, (i + 1) / m); }
        kit.light(0x8fd2ff, 1.3 * o, A.set(p.x + sin(w.yaw) * 1.1, p.y + 1.2, p.z + cos(w.yaw) * 1.1)); }
      panes = panes.filter(w => w.t < .24);
    },
    clear() { on = false; k = 0; panes = []; flash = 0; skin.mesh.visible = false; skin.on(null); own = null; },
    dispose() { skin.on(null); skin.dispose(); },
  };
}
const D = new T.Vector3();
