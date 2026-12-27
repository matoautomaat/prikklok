// 8 Meteor Rain: your fist strikes the ground and a flame shoots up into the air. Far away the sky turns dark red. Then rocks fall, one after
// the other, round the place: a dark crust that glows in its cracks, a tail of fire and smoke. The last one is the biggest and falls when the
// blow counts (stage `peak`). The small ones are only a picture: the rules (rt_spells.js) know one blow.
import { paint } from './own_paint.js';
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, mix, noise, smooth } from './spell_kit.js';
import { createFire } from './view_fire.js';
import { createAir, warned } from './spell_sky.js';
import { LANDS } from './spell_records.js';
import './view_spell_2_marks.js';
import './view_spell_2_stone.js'; // the movement of the body
const { sin, cos, min, max, PI, sqrt, hypot } = Math, TAU = PI * 2, RED = 0x9c1206, FIRE = 0xe8420c, HOT = 0xffb044, PALE = 0xfff0c0, CRUST = 0x2a1410;
const FALL = .4, LAST = .66, BIG = 1.4; // seconds: how long a rock falls, the last one; from the cast: the last one lands
const MOST = 20;

export const vertexShader = `
attribute float heat; varying vec3 vO; varying vec3 vN; varying vec3 vP; varying float vH;
void main(){ vO = position; vH = heat; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
export const fragmentShader = `
varying vec3 vO; varying vec3 vN; varying vec3 vP; varying float vH;
float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main(){
  vec3 N = normalize(vN); float a = n(vO * 2.6 + 4.), b = n(vO * 5.5 + 9.), v = abs(a + b * .5 - .75), crack = smoothstep(.055, .012, v), wide = smoothstep(.2, .0, v);
  float lit = .5 + .5 * N.y; vec3 stone = mix(vec3(.007, .004, .004), vec3(.05, .029, .025), lit * (.55 + .45 * b));
  vec3 glow = mix(vec3(.75, .07, .01), vec3(1., .72, .28), crack); 
  vec3 c = stone + (glow * crack * 1.2 + vec3(.8, .13, .015) * wide * .5) * vH + vec3(.6, .1, .01) * vH * vH * .12;
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;
export function rockShape(fine = 2) { // finale_8.js makes its rocks of the same stuff
  const g = new T.IcosahedronGeometry(1, fine), p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = .8 + .2 * sin(v.x * 3.1 + 1) * cos(v.y * 2.7 + v.z * 2.2) + .13 * sin(v.z * 6.3 + v.x * 4) + .08 * sin(v.y * 9 + 2); p.setXYZ(i, v.x * k * 1.08, v.y * k * .92, v.z * k); }
  g.computeVertexNormals(); return g;
}

export function meteor(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), q = V(), up = V(), fire = createFire(kit), air = createAir(kit);
  const geo = rockShape(), heat = new T.InstancedBufferAttribute(new Float32Array(MOST), 1).setUsage(T.DynamicDrawUsage); geo.setAttribute('heat', heat);
  const mat = new T.ShaderMaterial({ vertexShader, fragmentShader }), own = paint(mat), mesh = new T.InstancedMesh(geo, mat, MOST); mesh.name = 'spell-rocks'; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.userData.first = true; kit.scene.add(mesh);
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = V(); let n = 0, warm = 0, calm = 1;
  const rock = (p, r, hot, t, i) => { if (n >= MOST || r < .01) return; M.compose(p, Q.setFromEuler(E.set(t * 5 + i, t * 3.2 + i * 2, i * 1.3)), S.setScalar(r)); mesh.setMatrixAt(n, M); heat.setX(n++, hot); };
  const shake = k => { if (!kit.reduced) kit.cam?.kick?.(13 + k); };
  let list = []; const holes = [], bits = [], hurt = [];

  function begin(ev, F) {
    const o = { t: 0, t0: F.t, dark: 0, x: ev.at.x, y: ev.at.y, z: ev.at.z, r: ev.radius, rank: ev.rank, on: true, out: 0, act: F.hero.action, f: null, seed: F.frame % 97, me: { x: kit.p.x, y: kit.p.y, z: kit.p.z }, rocks: [], side: V().copy(kit.right).setY(0).normalize(), back: V().copy(kit.back).setY(0).normalize() };
    const away = Math.atan2(-o.back.x, -o.back.z), all = LANDS(ev.rank); all.forEach((at, i) => { const an = away + ((i % 2 ? Math.ceil(all.length / 2) + (i >> 1) : i >> 1) + .5) / all.length * 3.7 - 1.85 + noise(i + o.seed) * .4 - .2; /* beside them and behind them: never over your own head */ o.rocks.push({ at, long: FALL, i, size: .24 + .13 * noise(i + o.seed) + ev.rank * .015, ox: sin(an), oz: cos(an), far: .62 + .38 * noise(i * 3 + o.seed), p: V(), from: V(), set: false, done: false }); });
    o.rocks.push({ at: BIG, long: LAST, i: 9, size: .72 + ev.rank * .11, ox: 0, oz: 0, far: 0, p: V(), from: V(), set: false, done: false, big: true }); list.push(o);
  }
  // Where it strikes: a flash, a hole with glowing cracks, a wave over the ground, stones and sparks.
  function strike(o, m) {
    const { x, y, z } = m.p, r = m.big ? o.r : .62 + m.size * 1.5, k = kit.low; m.done = true; holes.push({ x, y, z, r, t: 0, big: m.big, i: m.i + o.seed, size: m.size }); shake(m.big ? 9 : 1.2 + m.i * .15);
    a.set(x, y + .12, z); fire.embers(a, m.big ? (k ? 18 : 36) : k ? 6 : 12, m.big ? 5.5 : 2.6, m.big ? 7 : 4, r * .3);
    for (let i = 0, l = m.big ? (k ? 7 : 12) : k ? 2 : 4; i < l; i++) { const an = i * 2.399 + m.i; kit.fly({ cell: 'puff', at: q.set(x + sin(an) * r * .4, y + .2, z + cos(an) * r * .4), v: b.set(sin(an) * (m.big ? 3.4 : 1.3), .5 + noise(i) * 1.1, cos(an) * (m.big ? 3.4 : 1.3)), life: .7 + noise(i) * .5, size: r * .3, to: r * (m.big ? .62 : .9), edge: 0x3c2a24, core: 0x9a7460, add: 0, alpha: .42, cut: .7, drag: 2.6 }); }
    for (let i = 0, l = m.big ? 9 : 2; i < l && bits.length < MOST - 8; i++) { const an = i * 2.399 + o.seed, v = m.big ? 2.6 + noise(i) * 2.6 : 1.2 + noise(i); bits.push({ p: V().set(x, y + .2, z), v: V().set(sin(an) * v, (m.big ? 5.4 : 3.2) + noise(i + 5) * 2.4, cos(an) * v), r: m.size * (m.big ? .16 + .14 * noise(i + 2) : .3), t: 0, i, y }); }
  }
  function falling(o, m, dt) {
    const u = clamp(1 - (m.at - o.t) / m.long); if (o.t < m.at - m.long - .16 || m.done) return;
    if (!m.set && !m.big) for (let i = 0, r = .5 + m.size * 1.2; i < 4 && ![[r, 0], [-r, 0], [0, r], [0, -r]].every(([u, v]) => kit.solid(o.x + m.ox * m.far * o.r + u, o.z + m.oz * m.far * o.r + v, o.y)); i++) m.far *= .6; // no hole in the air over a ravine: then it lands closer by
    if (!m.set || m.big) { const x = o.x + m.ox * m.far * o.r, z = o.z + m.oz * m.far * o.r; m.p.set(x, kit.ground(x, z, o.y), z); if (!m.set) { m.set = true; m.from.copy(o.side).multiplyScalar(3.1 + noise(m.i)).addScaledVector(o.back, -3.4 - noise(m.i + 4)).setY(8.5); if (m.big) m.from.multiplyScalar(1.25); } }
    // the place it will strike: a shadow that closes, with a thin glowing edge
    const near = smooth(clamp((o.t - m.at + m.long + .16) / (m.long + .1))), wide = m.big ? o.r * mix(1, .5, u) : m.size * mix(3.4, 1.9, near), w = m.p;
    kit.style(0x140605, 0x140605, .62 * near, 0).flat('glow', w.x, w.y, w.z, wide * 1.15); if (!m.big) kit.style(FIRE, HOT, .85 * near, .45).hoop('line', w.x, w.y, w.z, wide * .82, wide * .96, { times: 2, fine: .8 });
    if (u <= 0) return; const s = 1 - u ** 1.25, R = m.size; a.copy(w).addScaledVector(m.from, s); a.y += R * .5; up.copy(m.from).normalize(); const pulse = .92 + .08 * sin(o.t * 60 + m.i);
    // tail: a red wide one, an orange one, a pale heart; torn tongues along it; smoke stays behind
    b.copy(a).addScaledVector(up, R * 11);
    kit.style(RED, FIRE, .95, .35).beam('streak', q.copy(a).addScaledVector(up, -R * .9), b, R * 4.6 * pulse, R * 1.2); kit.style(0xf4650f, HOT, 1, .5).beam('streak', q, c.copy(a).addScaledVector(up, R * 7.6), R * 3.2 * pulse, R * .7);
    for (let i = 0, l = (kit.low ? 4 : 7) + (m.big ? 3 : 0); i < l; i++) { const v = (o.t * 3.4 + noise(i + m.i)) % 1, t = i * 2.4; c.copy(a).addScaledVector(kit.right, sin(t) * R * .75).addScaledVector(kit.up, cos(t) * R * .75).addScaledVector(up, v * R * 1.5); fire.tongue(i + m.i, c, R * 1.5, v, .95, up); }
    { const l = min(R * 7.5, (a.y - w.y + .15) * 2.6); kit.style(FIRE, 0xff9a3c, .5, .8).board('glow', a, l); } /* never through the ground: that shows a straight edge */ rock(a, R, 1, o.t, m.i); b.copy(a).addScaledVector(up, -R * .55); kit.style(0xff7a1c, PALE, .55 * pulse, .75).board('glow', b, R * 2.9); // the side that meets the air is white hot
    if (dt > 0 && (!kit.low || (kit.F.frame + m.i) % 2)) kit.fly({ cell: 'puff', at: c.copy(a).addScaledVector(up, R * 2), v: b.set(0, .5, 0), life: .75, size: R * 1.7, to: R * 3.6, edge: 0x3a2a26, core: 0x8a6a5c, add: 0, alpha: .3, cut: .8 });
    if (m.big) kit.light(0xff6a24, .9 * u, a, .15 * u);
  }
  function hole(o) {
    const t = o.t, big = o.big, long = big ? 1.7 : 1.15, cool = clamp(t / long), seen = (1 - smooth((cool - .55) / .45)) * calm, { x, y, z, r } = o, hot = cool > .4 ? 0x8c1e0a : 0xe04a0c, out = 1 - (1 - min(1, t / .34)) ** 3;
    kit.style(CRUST, CRUST, .72 * seen, 0).flat('glow', x, y, z, r * 1.1, 0, .055); kit.style(hot, cool > .4 ? 0xe06a2c : PALE, seen, cool > .4 ? .25 : .45, cool * .5).flat('b_web', x, y, z, r * (big ? 1.06 : 1.25) * min(1, .45 + t * 7), o.i, .065);
    kit.style(hot, HOT, .75 * calm * (1 - cool) ** 1.5, .6).flat('glow', x, y, z, r * (big ? .8 : .95), 0, .07);
    kit.style(0x3a231a, 0x8a6048, .85 * seen, 0, .1).hoop('wave', x, y, z, r * (big ? .34 : .4), r * (big ? .52 : .66), { times: 3, h0: .03, h1: big ? .3 : .16, from: o.i }); // the rim of the hole
    if (t < .42) { const w = 1 - t / .42; kit.style(FIRE, PALE, w, .5).hoop('wave', x, y, z, max(.05, r * (.3 + 1.05 * out) - (big ? .7 : .35)), r * (.3 + 1.05 * out), { times: big ? 6 : 3, h0: .05, h1: (big ? .7 : .28) * w }); }
    if (t < .13) { const w = 1 - t / .13; a.set(x, y + (big ? .7 : .25), z); kit.style(HOT, 0xffffff, w, .7).board('star', a, r * (big ? 1.5 : 1.9)); kit.style(FIRE, HOT, .8 * w, .75).flat('glow', x, y, z, r * 1.5, 0, .09); }
    if (!big) { if (t < long * .82) rock(a.set(x, y + o.size * mix(.12, -.75, smooth((t - .5) / .45)), z), o.size * .92, max(0, 1 - t * 1.3), .4, o.i); if (t < .5) fire.burn(a.set(x, y, z), r * .35, r * .75 * (1 - t), kit.low ? 3 : 5, 1 - t / .5, null, o.i); return; }
    if (t < .62) { // fire stands up along the rim, lower on your side so that you keep seeing who is in it
      const l = kit.low ? 11 : 18; for (let i = 0; i < l; i++) { const an = i / l * TAU + o.i, f = (sin(an) * kit.back.x + cos(an) * kit.back.z) * .5 + .5, u = clamp(t / (.4 + .2 * noise(i))); if (u >= 1) continue; a.set(x + sin(an) * r * (.62 + .2 * u), 0, z + cos(an) * r * (.62 + .2 * u)); a.y = kit.ground(a.x, a.z, y); fire.tongue(i, a, (.6 + r * .42 * noise(i + 9)) * (1.25 - f), u, 1); }
      const w = 1 - t / .62; kit.light(0xff6a24, 1.2 * w, a.set(x, y + .8, z), .2 * w);
    }
  }
  function step(F, dt) {
    n = 0; calm += ((warned(F) ? .3 : 1) - calm) * min(1, dt * 9); const ours = F.stats.skills?.includes(8);
    let dark = 0, D = null;
    for (let j = list.length; j--;) {
      const o = list[j], act = F.hero.action === o.act ? o.act : null, real = F.t - o.t0, held = act && act.t > real + .04; o.t = held ? real : max(real, min(o.t + dt, real + 1 / 60)); const mine = act && o.t < act.contact ? max(o.t, act.t) : o.t; /* the moment of an ultimate (scene.js) holds the rules: then the body goes on alone, and so does what burns round it */ if (o.f) { o.x = o.f.x; o.z = o.f.z; o.y = o.f.y; } else if (act?.at) { o.x = o.act.at.x; o.z = o.act.at.z; }
      if (!o.on) o.out += dt; const last = o.t > BIG ? smooth((o.t - BIG - .15) / .75) : 0, k = (o.dark = max(o.dark, smooth(mine / .5))) * (1 - last) * (1 - smooth(o.out / .3)); if (o.t > 2.4 || o.out > .3) { list.splice(j, 1); continue; } if (k > dark) { dark = k; D = o; }
      if (mine < .95) { // the fist: a burning web, and a flame that goes up to fetch them
        const w = smooth((mine - .16) / .08) * (1 - smooth((mine - .55) / .35)), s = o.sent ? 2 : (mine - .2) / .34; kit.palm(a, 'l'); a.y = min(a.y, o.me.y + .3); const gy = kit.ground(a.x, a.z, o.me.y);
        if (w > 0) { kit.style(FIRE, PALE, w, .5).flat('b_web', a.x, gy, a.z, (.5 + .16 * o.rank) * min(1, .3 + (mine - .16) * 5), 0, .06); kit.style(FIRE, HOT, .7 * w, .7).flat('glow', a.x, gy, a.z, 1.1); for (let i = 0; i < (kit.low ? 5 : 8); i++) { const an = i * 2.399 + o.seed, u = (mine * 2.6 + noise(i)) % 1; q.set(a.x + sin(an) * .62, gy, a.z + cos(an) * .62); fire.tongue(i, q, .3, u, .85 * w); } /* round your fist, low: you stay in sight */ kit.light(0xff5a1c, .8 * w, q.set(a.x, gy + .1, a.z), .2 * w); }
        if (s >= 1 && mine > .5) o.sent = true; if (s > 0 && s < 1) { q.copy(o.side).multiplyScalar(.28).addScaledVector(o.back, -.3).setY(1); b.set(a.x, gy, a.z).addScaledVector(q, 11 * s ** 1.3); c.copy(b).addScaledVector(q, -3.4 * s); kit.style(FIRE, PALE, 1 - s ** 4, .6).beam('streak', b, c, .7, .2); kit.style(HOT, 0xffffff, 1 - s ** 4, .7).board('dot', b, .55); }
      }
      if (o.on) for (const m of o.rocks) { if (!m.big && !m.done && o.t >= m.at) strike(o, m); falling(o, m, held ? 0 : dt); }
    }
    if (D) air(dark, 0xa8240c, 0x260a0c, D.x, D.y, D.z, D.r, calm);
    for (let i = holes.length; i--;) { const o = holes[i]; o.t += dt; if (o.t > (o.big ? 1.7 : 1.15)) holes.splice(i, 1); else hole(o); }
    for (let i = bits.length; i--;) { const o = bits[i]; o.t += dt; if (o.t > 1.25) { bits.splice(i, 1); continue; } o.v.y -= 17 * dt; o.p.addScaledVector(o.v, dt); const gy = o.y + o.r * .4; if (o.p.y < gy) { o.p.y = gy; o.v.multiplyScalar(.45); o.v.y = Math.abs(o.v.y) > .8 ? -o.v.y : 0; } rock(o.p, o.r * (1 - smooth((o.t - .9) / .35)), max(0, 1 - o.t * .9), min(o.t, .8) * 2, o.i); }
    for (let i = hurt.length; i--;) { const o = hurt[i]; o.t += dt; if (o.t > .55) hurt.splice(i, 1); else kit.tint(o.e, 0xff5a18, .62 * (1 - o.t / .55) ** 2); }
    mesh.count = n; mesh.visible = n > 0; if (n) { mesh.instanceMatrix.needsUpdate = heat.needsUpdate = true; }
    own.set(kit.ramp); if (!n && ours && warm < 40) { warm++; M.makeScale(0, 0, 0); mesh.setMatrixAt(0, M); mesh.count = 1; mesh.visible = true; } // its paint is made ready before you use it
  }
  return {
    event(ev, F) {
      if (ev.stage === 'wind') { begin(ev, F); return; } const o = list.at(-1); if (!o) return;
      if (ev.stage === 'start') o.f = F.fields.findLast?.(f => f.kind2 === 'crack') || [...F.fields].reverse().find(f => f.kind2 === 'crack') || null;
      if (ev.stage === 'break') o.on = false;
      if (ev.stage === 'peak') { o.f = null; Object.assign(o, { x: ev.at.x, y: ev.at.y, z: ev.at.z }); const m = o.rocks.at(-1); m.p.set(o.x, kit.ground(o.x, o.z, o.y), o.z); strike(o, m); for (const id of ev.targets) { const e = kit.byId(id); if (e) hurt.push({ e, t: 0 }); } }
    },
    step, clear() { list = []; holes.length = bits.length = hurt.length = 0; mesh.visible = false; mesh.count = 0; },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}
