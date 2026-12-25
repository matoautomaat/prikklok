// 50 Returning Shield · 51 Whirl · 52 Long Blue Blade · 53 Blue River · 54 Twin Star in the picture. When and where: rt_does_two.js;
// tools and marks: spell_kit.js; see-through doubles: spell_doubles.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE, BONES, LASTING } from './spell_pose.js';
import { SPELLS } from '../echo/rules/spells.js';
import { createDoubles } from './spell_doubles.js';
import { weapon, disposeMesh } from './view_gear.js';
import { isBo, wok } from './view_own_bo.js';
const { sin, cos, PI, min, max, exp, ceil } = Math, TAU = PI * 2, K = 1 / 60;
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (t, a, b) => smooth((t / K - a) / (b - a));
//            blade        right arm      chest          weight          left arm
const HOME = [0, .5,  .3, -.5, .25,  -.19, .14, .02,  .012, .06, 0,  .4, -.4, .26];

// ------------------------------------------------------------ the body
const S = SPELLS[50], W = SPELLS[51], G = SPELLS[52], R = SPELLS[53], O = SPELLS[54];
POSE[50] = (row, a, t) => { // the hips go first, the arm is late and quick
  set(row, [-.7, -.3, -.8, -.6, .35, 0, .2, -.02, .05, .16, -.06, -.55, -.12, .35], span(t, 0, 7)); row[6] = mix(row[6], -.85, span(t, 0, 8));
  row[6] = mix(row[6], .5, span(t, 7, 13)); row[9] = mix(row[9], -.05, span(t, 6, 11)); row[11] = mix(row[11], .1, span(t, 6, 12));
  const k = span(t, 10, 15); row[12] = mix(row[12], .75, k); row[13] = mix(row[13], .06, k); row[14] = mix(row[14], 1, k); row[7] = mix(row[7], .26, k);
};
LASTING.push((F, row) => { if (!F?.hero?.thrown || F.hero.action) return; row[12] = mix(row[12], .12, .9); row[13] = mix(row[13], -.02, .9); row[14] = mix(row[14], .8, .9); }); // the open hand waits for it
const turns = t => { const n = max(0, t / K - W.wind), all = (W.turns + 1) * W.every; return n >= all ? W.turns + 1 : n / W.every; };
POSE[51] = (row, a, t) => {
  set(row, [-1.7, 0, -1.3, -.1, .7, -.7, .2, 0, .03, .16, 0, -.2, -.3, .4], span(t, 0, W.wind));
  set(row, [-1.25, .02, -1.2, -.04, 1, -.15, .16, 0, 0, .12, .03, 1.35, -.05, .9], span(t, W.wind, W.wind + 5));
  const low = span(t, W.wind + W.turns * W.every - 5, W.wind + W.turns * W.every + 5); set(row, [-1.3, -.42, -1.2, -.62, 1, -.2, .5, .05, 0, .36, .05, 1.2, .35, .85], low);
  set(row, HOME, span(t, W.busy - 8, W.busy));
};
BONES[51] = (B, a, t, w, q) => { const k = turns(t); q.turn(B.hips, q.Y, k * TAU * (w > .5 ? 1 : 0)); q.turn(B.head, q.Y, -.25 * sin(k * TAU)); };
POSE[52] = (row, a, t) => {
  set(row, [-.25, .1, -.3, -.3, .6, -.2, .26, 0, .01, .14, -.02, .1, -.3, .7], span(t, 0, 8));
  set(row, [-.1, 1.05, -.2, .1, .9, 0, .02, 0, 0, .08, .02, .1, .08, .9], span(t, 9, G.wind + 3)); row[2] += .02 * sin(t * 45) * span(t, 10, 18);
};
POSE[53] = (row, a, t) => {
  set(row, [-1, 1.2, -.75, -.95, .2, -.72, .22, 0, .06, .2, -.1, -.62, -.72, .42], span(t, 0, 14)); row[6] += .025 * sin(t * 38) * span(t, 16, R.wind);
  const k = span(t, R.wind - 4, R.wind + 4); set(row, [-.3, 1.35, .03, .04, 1, .04, .34, 0, -.02, .24, .12, -.03, .02, 1], k); if (k > .9) { row[7] += .012 * sin(t * 70); row[11] -= .02 * sin(t * 27); }
  set(row, HOME, span(t, R.busy - 14, R.busy));
};
POSE[54] = (row, a, t) => {
  const n = t / K, k = a.time ? span(t, O.wind + a.time - 2, O.wind + a.time + 4) : 0;
  set(row, [-.8, -.5, -.7, -.7, .5, .3, .2, 0, 0, .14, 0, 1.1, -.35, .75], span(t, 0, 12)); row[13] += .06 * sin(t * 12) * (n < O.wind ? 1 : 0);
  set(row, [-1.1, -.55, -1, -.8, .6, .35, .5, 0, 0, .12, .06, 1.05, -.2, .95], span(t, O.wind - 4, O.wind + 3));
  set(row, [-1.3, -.4, -1.1, -.6, .8, -.25, .5, 0, 0, .22, .2, .1, .05, 1], k); set(row, HOME, span(t, O.busy - 12, O.busy));
};
BONES[54] = (B, a, t, w, q) => { // running: the rules move you, so the legs are ours
  const n = t / K - O.wind; if (!(a.time && n > 0 && n < a.time + 3)) return; const s = sin(n * .52), c = cos(n * .52);
  q.turn(B.thigh_l, q.X, -.85 * s * w); q.turn(B.thigh_r, q.X, .85 * s * w); q.turn(B.shin_l, q.X, (.55 + .55 * c) * w); q.turn(B.shin_r, q.X, (.55 - .55 * c) * w);
};

// ------------------------------------------------------------ the great blade of 52: one double wedge, grown and eaten away in the shader
const bladeVertex = `varying vec3 vN; varying vec3 vP; varying vec3 vQ; void main(){ vQ = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const bladeFragment = `uniform float grow, melt, time; varying vec3 vN; varying vec3 vP; varying vec3 vQ;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  float y = vQ.y / 3.2, n = h(floor(vQ.xy * vec2(34., 20.)));
  if (y > grow + .04 * n || y > 1. - melt * 1.12 + .12 * n) discard;
  float edge = smoothstep(.1, .33, abs(vQ.x)), run = pow(.5 + .5 * sin(y * 16. - time * 11.), 5.);
  float rim = pow(1. - abs(dot(normalize(vN), normalize(cameraPosition - vP))), 1.4);
  float hot = smoothstep(.09, 0., abs(y - min(grow, 1. - melt * 1.12)));
  vec3 col = mix(vec3(.03, .22, .85), vec3(.22, .72, 1.), clamp(edge * .8 + rim * .5 + run * .4, 0., 1.)); col = mix(col, vec3(.9, 1., 1.), clamp(edge * edge * .55 + hot + run * .2, 0., 1.));
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
  float a = min(1., .84 + .16 * edge + .2 * hot); gl_FragColor = vec4(gl_FragColor.rgb * a, a * .94);
}`;
function blade() {
  const P = [], I = [], R = [[0, .07, .04], [.12, .3, .08], [.5, .34, .08], [2.2, .29, .06], [2.75, .22, .05], [3.2, 0, 0]];
  for (const [y, w, d] of R) P.push(w, y, 0, 0, y, d, -w, y, 0, 0, y, -d);
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; I.push(a, a + 4, b, b, a + 4, b + 4); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

export default { ids: [50, 51, 52, 53, 54], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), grip = V(), tip = V(), Y = V(0, 1, 0), doubles = createDoubles(kit, 1), path = Array.from({ length: 24 }, V);
  const tips = [], pool = [], sweep = []; let rings = [], thrown = null, plate = null, spin = 0, big = null, long = 0, melt = 0, beam = null, orb = 0, burst = null, caught = 0;
  const mark = (x, y, z, r, edge, core, life = .7) => rings.push({ x, y, z, r, edge, core, life, t: 0 });
  const put = (l, p, most) => { l.unshift((pool.pop() || V()).copy(p)); while (l.length > most) pool.push(l.pop()); }, empty = l => { while (l.length) pool.push(l.pop()); };
  const sparks = (p, n, v, edge, core, cell = 'dot', size = .14) => { for (let i = 0; i < n; i++) { const q = i * 2.399; kit.fly({ cell, at: p, v: b.set(sin(q) * v, 1 + noise(i) * v, cos(q) * v), life: .45 + .2 * noise(i + 2), size, to: .03, edge, core, add: .6, g: 7, long: cell === 'dot' ? .05 : 0 }); } };
  function ground(dt) {
    for (let i = rings.length; i--;) { const m = rings[i]; m.t += dt; if (m.t > m.life) { rings.splice(i, 1); continue; } const u = m.t / m.life, r = m.r * (1 - exp(-m.t * 11)); kit.style(m.edge, m.core, .9 * (1 - u * u), .5, .4 * u).hoop('wave', m.x, m.y, m.z, r * .72, r, { times: 4 }); }
  }
  // ---- 50: the shield itself flies, flat, and turns round itself
  function shield(F, dt) {
    thrown = F.fields.find(f => f.kind2 === 'shield') || null; if (caught > 0) { caught -= dt; kit.hand(a, 'l'); kit.style(0xffc860, 0xffffff, caught * 5, .6).board('star', a, .9 * (1.2 - caught)); }
    if (!thrown) { if (plate) plate.visible = false; empty(tips); return; }
    if (plate && plate.userData.bo !== isBo(F)) { plate.removeFromParent(); disposeMesh(plate); plate = null; }
    if (!plate) { plate = isBo(F) ? wok() : weapon('shield', F.stats.shieldTint); plate.userData.bo = isBo(F); if (!isBo(F)) plate.name = 'spell-shield'; plate.scale.setScalar(isBo(F) ? 1.6 : 1.45); kit.scene.add(plate); plate.userData.first = true; }
    spin += dt * 26; const y = thrown.y + .95; plate.visible = true; a.set(thrown.x, y, thrown.z); if (tips.length) a.lerp(tips[0], .25);
    plate.position.copy(a); plate.rotation.set(-PI / 2 + .55, 0, spin); put(tips, a, 12); // tipped a little, so its face is seen from behind you too
    kit.style(0xff9a20, 0xfff0c0, .3, .6).board('glow', a, 1.7);
    kit.style(0xe09028, 0xfff2c8, .85, .5).ribbon('silk', tips, tips.length, u => .95 * (1 - u * .7), u => 1 - u);
    for (let i = 0; i < 2; i++) { const q = spin * -1 + i * PI; b.set(a.x + sin(q) * .72, y, a.z + cos(q) * .72); c.set(a.x + sin(q + 1) * .72, y, a.z + cos(q + 1) * .72); kit.style(0xffb040, 0xffffff, .9, .6).beam('streak', b, c, .16, .04); }
    kit.style(0x201408, 0x201408, .3, 0).flat('glow', a.x, kit.ground(a.x, a.z, thrown.y), a.z, .6);
  }
  // ---- 51: a band of wind on the outer edge
  function whirl(act, t) {
    const n = t / K; if (n < W.wind || n > W.busy - 6) { empty(sweep); return; }
    if (!kit.blade(grip, tip)) { kit.hand(tip, 'r'); } a.set(tip.x - kit.p.x, 0, tip.z - kit.p.z); const l = a.length() || 1, r = kit.reach51 || 2.6; a.multiplyScalar(max(1, r * .93 / l)); d.set(kit.p.x + a.x, tip.y, kit.p.z + a.z); put(sweep, d, kit.low ? 16 : 24);
    const low = n > W.wind + W.turns * W.every - 4; kit.style(low ? 0x24b8a0 : 0x48c8b0, 0xf4fffa, .95, .4).ribbon('silk', sweep, sweep.length, u => (low ? .9 : .6) * (1 - u * .75), u => (1 - u) ** .7);
    kit.style(0x48c8b0, 0xffffff, .85, .55).ribbon('line', sweep, sweep.length, u => .1 * (1 - u), u => 1 - u);
    const y = kit.ground(kit.p.x, kit.p.z, kit.p.y); kit.style(0x7ad8c0, 0xf4fffa, .5, .35).hoop('wave', kit.p.x, y, kit.p.z, r * .7, r, { times: 5, from: turns(t) * TAU });
    if (noise(kit.age * 53) > .55) { const q = kit.age * 9; kit.fly({ cell: 'grass', at: a.set(kit.p.x + sin(q) * r * .8, y + .1, kit.p.z + cos(q) * r * .8), v: b.set(cos(q) * 3, 2, -sin(q) * 3), life: .6, size: .16, to: .06, edge: 0x4a9a3a, core: 0xb8e078, add: .05, spin: 8, g: 4 }); }
  }
  // ---- 52
  function forge() { big = new T.Mesh(blade(), new T.ShaderMaterial({ uniforms: { grow: { value: 0 }, melt: { value: 0 }, time: { value: 0 } }, vertexShader: bladeVertex, fragmentShader: bladeFragment, side: T.DoubleSide, transparent: true, depthWrite: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); big.frustumCulled = false; big.renderOrder = 6; big.userData.first = true; big.name = 'spell-blade'; big.matrixAutoUpdate = false; kit.scene.add(big); big.visible = false; }
  function edge(F, act, dt) {
    const on = F.hero.edge; if (on) { long = min(1, long + dt / .32); melt = 0; } else if (long > 0) { melt += dt / .55; if (melt >= 1) { long = 0; melt = 0; } }
    if (!(long > 0) || !kit.blade(grip, tip)) { if (big) big.visible = false; empty(tips); return; }
    if (!big) forge();
    big.visible = true; big.matrix.makeRotationFromQuaternion(kit.weapon.getWorldQuaternion(kit.q52 ||= new T.Quaternion())); big.matrix.setPosition(grip); big.matrixWorldNeedsUpdate = true; const u = big.material.uniforms; u.grow.value = smooth(long) * 1.02; u.melt.value = melt; u.time.value = kit.age;
    a.copy(tip).sub(grip).normalize(); b.copy(grip).addScaledVector(a, 3.2 * smooth(long) * (1 - melt));
    kit.style(0x1c6cf0, 0xc8f0ff, .4 * (1 - melt), .8).beam('glow', grip, b, .9, .7); if (long < 1 || melt > 0) { kit.style(0x3a9cff, 0xffffff, .9, .6).board('star', b, .9, undefined, kit.age * 3); if (noise(kit.age * 71) > .4) kit.fly({ cell: 'dot', at: b, v: c.set(noise(kit.age) - .5, 1.2, noise(kit.age * 3) - .5), life: .6, size: .13, to: .02, edge: 0x3a9cff, core: 0xffffff, add: .7 }); }
    const s = act?.kind === 'swing'; if (s) { put(sweep, b, 13); kit.style(0x1c6cf0, 0xe8fbff, .9 * (1 - melt), .5).ribbon('silk', sweep, sweep.length, v => 2 * (1 - v * .7), v => 1 - v); } else if (act?.skill !== 51) empty(sweep);
  }
  // ---- 53
  function river(F, act, t, dt) {
    const n = act?.skill === 53 ? t / K : 1e3;
    if (n < R.wind + 4) { // two hands round a ball of light at the hip
      const k = span(t, 6, R.wind - 4); kit.palm(a, 'l'); kit.palm(b, 'r'); d.copy(a).add(b).multiplyScalar(.5); const s = (.35 + .75 * k) * (1 + .08 * sin(kit.age * 40));
      kit.style(0x1c7cf0, 0xffffff, k, .75).board('glow', d, s * 1.5); kit.style(0x3aa4ff, 0xffffff, k, .7).board('star', d, s, undefined, kit.age * 5); kit.style(0x3aa4ff, 0xffffff, k, .8).board('dot', d, s * .4);
      for (let i = 0; i < (kit.low ? 4 : 7); i++) { const u = (kit.age * 1.6 + i / 7) % 1, q = i * 2.399 + kit.age * 3, r = (1 - u) * 1.5; a.set(d.x + sin(q) * r, d.y + sin(i * 4) * r * .6, d.z + cos(q) * r); b.copy(a).lerp(d, .3); kit.style(0x3aa4ff, 0xe8fbff, k * u, .6).beam('streak', b, a, .1, .02); }
      if (n > 8) { const y = kit.ground(kit.p.x, kit.p.z, kit.p.y); kit.style(0x3aa4ff, 0xe8fbff, .6 * k, .5).hoop('wave', kit.p.x, y, kit.p.z, mix(2, .8, (kit.age * 2) % 1), mix(2.5, 1, (kit.age * 2) % 1), { times: 5 }); } kit.light(0x6ac0ff, .6 * k, d);
    }
    if (!beam) return; beam.t += dt; const time = beam.time, out = min(1, beam.t / .1), fade = clamp((beam.t - time) / .28); if (fade >= 1) { beam = null; return; }
    if (act?.skill === 53) beam.yaw = act.yaw; kit.palm(a, 'l'); kit.palm(b, 'r'); d.copy(a).add(b).multiplyScalar(.5); if (act?.skill !== 53) d.copy(beam.from); else beam.from.copy(d);
    const far = beam.far * out * (1 - fade); c.set(d.x + sin(beam.yaw) * far, mix(d.y, beam.y + 1, .5), d.z + cos(beam.yaw) * far); const w = beam.width * (.9 + .12 * sin(kit.age * 55)) * (1 - fade * .5);
    kit.style(0x0a50d8, 0x68c8ff, .85, .45).beam('line', d, c, w * .75, w * 1.35); kit.style(0x2c94ff, 0xffffff, .95, .65).beam('line', d, c, w * .45, w * .8); kit.style(0xc8f0ff, 0xffffff, 1, .8).beam('line', d, c, w * .2, w * .34);
    for (let j = 0; j < 2; j++) { for (let i = 0; i < 18; i++) { const u = i / 17, q = u * 9 - kit.age * 22 + j * PI, r = w * (.35 + .35 * u); path[i].lerpVectors(d, c, u); path[i].x += cos(beam.yaw) * sin(q) * r; path[i].z -= sin(beam.yaw) * sin(q) * r; path[i].y += cos(q) * r; } kit.style(0x2c94ff, 0xf0fcff, .8 * (1 - fade), .5).ribbon('line', path, 18, () => .13, u => .3 + .7 * u); }
    kit.style(0x2c94ff, 0xffffff, .95, .7).board('star', d, 1.5 * w, undefined, kit.age * 9); kit.style(0x2c94ff, 0xffffff, .9, .6).board('star', c, 1.9 * w, undefined, -kit.age * 7); kit.style(0x2c94ff, 0xffffff, .7, .8).board('glow', c, 2.6 * w); kit.light(0x6ac0ff, 1 - fade, d);
    const g = kit.ground(c.x, c.z, beam.y); kit.style(0x2c94ff, 0xe8fbff, .5 * (1 - fade), .5).flat('glow', c.x, g, c.z, 1.6 * w); if (!kit.low || noise(kit.age * 91) > .5) kit.fly({ cell: 'dot', at: c, v: a.set((noise(kit.age * 13) - .5) * 7, 2 + noise(kit.age * 5) * 3, (noise(kit.age * 17) - .5) * 7), life: .4, size: .2, to: .03, edge: 0x2c94ff, core: 0xffffff, add: .7, g: 8, long: .05 });
  }
  // ---- 54
  function star(act, t, dt) {
    if (act?.skill === 54 && (!act.time || t / K < O.wind + act.time + 3)) {
      const n = t / K, k = span(t, 4, 20), x = cos(act.yaw), z = -sin(act.yaw), off = 1.9; doubles.beside(x * off, 0, z * off, 0x4aa0ff, 1.25 * k); // to your left
      kit.palm(a, 'l'); const push = act.time ? span(t, O.wind + act.time - 2, O.wind + act.time + 3) : 0; d.set(kit.p.x + x * off * .52 + sin(act.yaw) * mix(.35, 1, push), mix(kit.p.y + 1, a.y, .4), kit.p.z + z * off * .52 + cos(act.yaw) * mix(.35, 1, push));
      const s = (.3 + .75 * span(t, 8, O.wind)) * (1 + .06 * sin(kit.age * 33)); orb = s; kit.style(0xff9a20, 0xfffbe0, k, .7).board('glow', d, s * 1.45); kit.style(0xffc040, 0xffffff, k, .7).board('star', d, s * 1.35, undefined, kit.age * 8); kit.style(0xffe8a0, 0xffffff, k, .85).board('dot', d, s * .6);
      for (let j = 0; j < 3; j++) { for (let i = 0; i < 12; i++) { const u = i / 11 * 2.6 + kit.age * 15 + j * TAU / 3, r = s * .62; path[i].set(d.x + sin(u) * r * cos(j * 1.1), d.y + cos(u) * r, d.z + sin(u) * r * sin(j * 1.1)); } kit.style(0xffb030, 0xffffff, .9 * k, .6).ribbon('streak', path, 12, () => .12, u => u); }
      kit.light(0xffc860, .7 * k, d); if (n > O.wind && noise(kit.age * 61) > .3) kit.fly({ cell: 'dot', at: d, v: b.set((noise(kit.age * 9) - .5) * 1.5, .6, (noise(kit.age * 5) - .5) * 1.5), life: .5, size: .2, to: .03, edge: 0xffa830, core: 0xffffff, add: .7 });
    }
    if (burst) { burst.t += dt; const u = burst.t / .55; if (u >= 1) burst = null; else { const q = burst, r = q.r * (1 - (1 - u) ** 3); a.set(q.x, q.y + .9, q.z); kit.style(0xff9a20, 0xffffff, 1 - u, .6).board('star', a, r * 2.3, undefined, u * 2); kit.style(0xffc860, 0xffffff, (1 - u) ** 2, .8).board('glow', a, r * 2.4); for (let i = 0; i < (kit.low ? 6 : 10); i++) { const w = i * TAU / (kit.low ? 6 : 10); b.set(q.x + sin(w) * r * .5, q.y + .2 + .5 * u, q.z + cos(w) * r * .5); c.set(q.x + sin(w) * r, q.y + .3 + 1.2 * u, q.z + cos(w) * r); kit.style(0xffb030, 0xffffff, 1 - u, .6).beam('streak', b, c, .1, .42); } } }
  }
  return {
    event(ev, F) {
      const s = ev.stage, y = kit.ground(ev.at.x, ev.at.z, ev.at.y), e = ev.targets?.length ? kit.byId(ev.targets[0]) : null;
      if (ev.skill === 50) { if (s === 'pulse') { if (e) kit.chest(d, e); else d.set(ev.at.x, ev.at.y + .8, ev.at.z); kit.fly({ cell: 'star', at: d, life: .2, size: 1.2, to: 1.7, edge: 0xffb040, core: 0xffffff, add: .7 }); sparks(d, kit.low ? 5 : 9, 3.4, 0xffa830, 0xffffff); mark(ev.at.x, y, ev.at.z, 1.1, 0xe09028, 0xfff2c8, .4); } if (s === 'land') caught = .2; }
      if (ev.skill === 51) { if (ev.reach) kit.reach51 = ev.reach; if (s === 'peak') mark(ev.at.x, y, ev.at.z, ev.reach * 1.15, 0x24b8a0, 0xf4fffa, .7); if (s === 'pulse' || s === 'peak') for (const id of ev.targets) { const q = kit.byId(id); if (q) { kit.chest(d, q); kit.fly({ cell: 'star', at: d, life: .16, size: .9, to: 1.3, edge: 0x48c8b0, core: 0xffffff, add: .6 }); } } }
      if (ev.skill === 52 && s === 'start') { mark(ev.at.x, y, ev.at.z, 2.4, 0x1c6cf0, 0xe8fbff, .8); long = .001; melt = 0; }
      if (ev.skill === 53) { if (s === 'start') { const p = F.player, q = { x: p.x, y: p.y, z: p.z }; let far = 1; for (; far < ev.reach; far += .5) { q.x = p.x + sin(ev.yaw) * far; q.z = p.z + cos(ev.yaw) * far; if (!F.visible(p, q)) break; } beam = { t: 0, time: ev.time, far: min(far, ev.reach), width: ev.width * .95, yaw: ev.yaw, y: p.y, from: V() }; kit.palm(beam.from, 'l'); mark(p.x, y, p.z, 2, 0x2c94ff, 0xe8fbff, .6); if (!kit.reduced) kit.cam?.kick?.(16); } if (s === 'break') beam = null; if (s === 'pulse') for (const id of ev.targets) { const q = kit.byId(id); if (q) { kit.chest(d, q); kit.fly({ cell: 'star', at: d, life: .15, size: 1.3, to: 1.8, edge: 0x2c94ff, core: 0xffffff, add: .7 }); } } }
      if (ev.skill === 54 && s === 'peak') { burst = { x: ev.at.x, y, z: ev.at.z, r: ev.radius, t: 0 }; mark(ev.at.x, y, ev.at.z, ev.radius, 0xff9a20, 0xffffff, .9); d.set(ev.at.x, y + .9, ev.at.z); sparks(d, kit.low ? 9 : 16, 5, 0xffa830, 0xffffff, 'star', .26); if (!kit.reduced) kit.cam?.kick?.(18); }
    },
    step(F, dt, H) { if (!big && F.stats.skills?.includes(52)) forge(); if (F.stats.skills?.includes(54)) doubles.warm(); const act = H.action, t = act ? act.t : 0; shield(F, dt); if (act?.skill === 51) whirl(act, t); else if (act?.kind !== 'swing') empty(sweep); edge(F, act, dt); river(F, act, t, dt); star(act, t, dt); ground(dt); doubles.step(dt); },
    clear() { rings = []; beam = burst = null; long = melt = caught = 0; empty(tips); empty(sweep); if (plate) plate.visible = false; if (big) big.visible = false; doubles.clear(); },
    dispose() { if (plate) disposeMesh(plate); if (big) { big.removeFromParent(); big.geometry.dispose(); big.material.dispose(); } doubles.dispose(); },
  };
} };
