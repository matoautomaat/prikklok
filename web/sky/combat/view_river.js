// 53 Blue River in the picture: you draw one line of light, it opens like an eye and a river runs out of it through everybody before you;
// then it runs dry and the line closes. When and where: rt_does_two.js; the lens: spell_scene.js; the sound: sound_river.js; marks: spell_kit.js.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE } from './spell_pose.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, PI, min, max } = Math, TAU = PI * 2, K = 1 / 60, R = SPELLS[53];
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (t, a, b) => smooth((t / K - a) / (b - a));
//            blade        right arm      chest          weight          left arm
const HOME = [0, .5,  .3, -.5, .25,  -.19, .14, .02,  .012, .06, 0,  .4, -.4, .26];
const DRAW = [14, 38]; // ticks in which the line is drawn

POSE[53] = (row, a, t) => {
  set(row, [1.5, -.75, 1.15, -.95, .6, .55, .42, -.04, .02, .3, -.06, .9, -.7, .4], span(t, 0, 12)); // low, across your body
  set(row, [-.35, 1.15, -.5, .95, 1, -.5, -.06, .05, -.02, .08, .05, .25, -.35, .55], span(t, DRAW[0], DRAW[1])); // one line, up to the other side
  const k = span(t, R.open - 6, R.open + 3); set(row, [-.25, .5, -.22, .1, .95, -.12, .3, 0, -.02, .26, .1, -.05, .06, 1], k); // both hands hold it open
  if (k > .9) { row[7] += .012 * sin(t * 61); row[13] += .02 * sin(t * 47); }
  set(row, [-1.3, -.25, -1.2, -.35, .85, -.45, .12, .03, .02, .12, 0, .5, -.5, .45], span(t, R.shut - 3, R.shut + 9)); // and let it go
  set(row, HOME, span(t, R.free, R.busy));
};

// ------------------------------------------------------------ the water: three bands that wind round each other, one skin, one thing to draw
const LONG = 44, WIDE = 6;
const vertexShader = `
attribute vec3 way; uniform vec3 from; uniform vec2 dir; uniform float far, width, level, time, head, tail; varying vec2 vU; varying float vB; varying float vL; varying vec3 vN; varying vec3 vP;
void main(){
  float u = way.x, v = way.y, b = way.z, d = u * far, open = smoothstep(0., .24, u);
  float a = mix(1.12, .32 * sin(d * .55 - time * 2.6 + b * 2.1), open);                                  // stands up in the gate, lies down further on
  float w = width * .5 * (b == 0. ? mix(.7, 1.12, open) : .6) * smoothstep(-.02, .05, u) * (1. - .55 * smoothstep(.8, 1., u));
  float side = sin(d * .62 - time * 3.4 + b * 2.4) * (b == 0. ? .16 : width * .36) * open;
  float up = cos(d * .62 - time * 3.4 + b * 2.4) * (b == 0. ? .07 : .42) * open + .1 * sin(d * 1.9 - time * 9. + v * 2. + b) * open;
  vec3 s = vec3(dir.y, 0., -dir.x), p = from + vec3(dir.x, 0., dir.y) * d;
  p.y = mix(from.y, level, smoothstep(0., .3, u)) + up; p += s * (side + v * w * cos(a)); p.y += v * w * sin(a) - .14 * v * v * open;
  vN = normalize(vec3(0., cos(a), 0.) - s * sin(a) + vec3(dir.x, 0., dir.y) * .35 * cos(d * 1.9 - time * 9. + v * 2. + b));
  vU = vec2(d, v); vB = b; vL = u; vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const fragmentShader = `
uniform float far, time, head, tail, k; varying vec2 vU; varying float vB; varying float vL; varying vec3 vN; varying vec3 vP;
void main(){
  float x = vU.x - time * 13., v = vU.y, e = abs(v);
  float run = sin(v * 7. + 1.6 * sin(x * .8 + vB * 2.) + .7 * sin(x * 2.1)), thread = pow(.5 + .5 * run, 9.);
  float torn = .13 * sin(x * 2.6 + v * 3.) + .08 * sin(x * 5.3 - vB);
  float edge = smoothstep(.62, .9, e + torn), front = smoothstep(.0, .05, head + torn * .12 - vL), back = smoothstep(.0, .07, vL - tail + torn * .15);
  float a = k * front * back * (1. - smoothstep(.86, 1., e + torn)); if (a < .01) discard;
  float crest = (1. - smoothstep(.0, .16, head - vL)) * step(head, 1.05);
  float rim = pow(1. - abs(dot(normalize(vN), normalize(cameraPosition - vP))), 2.);
  vec3 c = mix(vec3(.01, .10, .52), vec3(.05, .42, .98), clamp(.5 + .4 * sin(x * 1.1 + v * 2.) + rim * .4, 0., 1.));
  c = mix(c, vec3(.55, .88, 1.), clamp(thread * .8 + rim * .25, 0., 1.)); c = mix(c, vec3(.95, 1., 1.), clamp(edge * .85 + crest * .8 + thread * thread * .4, 0., 1.));
  a *= (vB == 0. ? .93 : .84) * mix(1., .8, smoothstep(.12, .35, vL)); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * .94);
}`;
function water() {
  const P = [], W = [], I = [];
  for (let b = 0; b < 3; b++) for (let i = 0; i <= LONG; i++) for (let j = 0; j <= WIDE; j++) { const q = W.length / 3; W.push(i / LONG, j / WIDE * 2 - 1, b); P.push(0, 0, 0); if (i < LONG && j < WIDE) { const n = q + WIDE + 1; I.push(q, n, q + 1, q + 1, n, n + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('way', new T.Float32BufferAttribute(W, 3)); g.setIndex(I);
  const u = {}; for (const n of ['far', 'width', 'level', 'time', 'head', 'tail', 'k']) u[n] = { value: 0 }; u.from = { value: new T.Vector3() }; u.dir = { value: new T.Vector2(0, 1) };
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }));
  m.name = 'spell-river'; m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.userData.first = true; return m;
}

export default { ids: [53], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), low = V(), top = V(), at = V(), lip = Array.from({ length: 13 }, V), BLUE = 0x1c6cf0, SKY = 0x3aa4ff, PALE = 0xe8fbff;
  let skin = null, river = null, line = null, big = 1; // big: against a giant everything is larger, or it is a thread before its feet
  const spark = (p, v, size = .16, life = .5) => kit.fly({ cell: 'dot', at: p, v, life, size, to: .02, edge: SKY, core: 0xffffff, add: .7, g: 5, long: .05 });
  // Where the line hangs: one step before you, from low on your left to high on your right.
  function place(yaw, y) { const p = kit.p, x = sin(yaw), z = cos(yaw), f = .95; low.set(p.x + x * f + z * .5, y + .3, p.z + z * f - x * .5); top.set(p.x + x * f - z * .55, y + (big > 1 ? 3.1 : 2.15), p.z + z * f + x * .55); }
  function gate(n, dt) {
    const s = smooth((n - DRAW[0]) / (DRAW[1] - DRAW[0])), o = smooth((n - R.open + 5) / 9) * (1 - smooth((n - R.shut + 4) / 9)), gone = clamp((n - R.shut - 5) / 9); if (s <= 0 || gone >= 1) return;
    a.copy(low); b.copy(low).lerp(top, s); if (gone) { a.lerp(at, smooth(gone)); b.lerp(at, smooth(gone)); } const k = 1 - gone * .3;
    if (o < .05) { kit.style(BLUE, PALE, .85 * k, .6).beam('line', a, b, .34, .34); kit.style(SKY, 0xffffff, k, .75).beam('line', a, b, .13, .13); }
    else { // two lips of light with deep water between them
      const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; for (let i = 0; i < 13; i++) { lip[i].copy(a).lerp(b, i / 12); }
      kit.style(0x0a3cc0, 0x3c9cff, .5 * o, .35).ribbon('line', lip, 13, u => 1.7 * big * o * sin(u * PI) ** .8 + .02);
      for (const q of [-1, 1]) { for (let i = 0; i < 13; i++) { const u = i / 12, w = .52 * big * o * sin(u * PI) ** .8 * q * (1 + .05 * sin(kit.age * 31 + i)); lip[i].copy(a).lerp(b, u); lip[i].x += x / l * w * .75; lip[i].z += z / l * w * .75; lip[i].y -= w * .45; } kit.style(SKY, 0xffffff, k, .65).ribbon('line', lip, 13, u => .1 + .14 * sin(u * PI)); }
      kit.style(BLUE, PALE, .3 * o, .8).board('glow', at, 2.8 * o);
    }
    if (n < R.open + 4) { // the point that draws, and the thread to your hand
      const t = .7 + .3 * sin(kit.age * 37); if (!kit.blade(c, d)) kit.palm(d, 'r'); kit.style(SKY, PALE, .5 * (1 - o), .7).beam('line', d, b, .05, .1);
      kit.style(SKY, 0xffffff, 1 - o, .7).board('star', b, 1.1 * t, undefined, kit.age * 3); kit.style(SKY, 0xffffff, .7 * (1 - o), .8).board('glow', b, 1.5); if (s < 1 && dt) for (let i = 0; i < 2; i++) spark(b, c.set((noise(kit.age * 7 + i) - .5) * 2, .6 + noise(kit.age * 5 + i), (noise(kit.age * 11 + i) - .5) * 2), .12);
    }
    if (gone) kit.style(SKY, 0xffffff, sin(gone * PI), .8).board('star', at, 2.2 * sin(gone * PI), undefined, gone);
    kit.light(0x5cb4ff, (.35 + .65 * o) * s * k, at);
  }
  function flow(F, dt) {
    const r = river, u = skin.material.uniforms, dry = clamp((r.t - r.time + .06) / .3); r.t += dt; r.flow += dt * (kit.reduced ? .35 : 1); if (dry >= 1) { river = null; skin.visible = false; return; }
    const head = min(1.1, r.t / .2), tail = smooth(dry) * 1.1 - .1; skin.visible = true;
    u.from.value.copy(at); u.dir.value.set(sin(r.yaw), cos(r.yaw)); u.far.value = r.far; u.width.value = r.width * 1.12; u.level.value = r.y + r.level; u.time.value = r.flow; u.head.value = head; u.tail.value = tail; u.k.value = 1 - .5 * dry;
    const x = sin(r.yaw), z = cos(r.yaw), n = kit.low ? 3 : 6;
    for (let i = 0; i < n; i++) { // its light on the ground, and what splashes out of it
      const w = (i + .5) / n; if (w > head || w < tail) continue; const f = w * r.far + 1, X = at.x + x * f, Z = at.z + z * f, y = kit.ground(X, Z, r.y); kit.style(BLUE, 0x8cd0ff, .5 * (1 - dry), .5).flat('glow', X, y, Z, r.width * .8);
      if (dt && noise(kit.age * 41 + i) > .45) { const q = noise(kit.age * 13 + i) - .5; a.set(X + z * q * r.width, r.y + r.level + .3, Z - x * q * r.width); spark(a, b.set(x * 5 + z * q * 3, 1.8 + 1.6 * noise(i + kit.age), z * 5 - x * q * 3), .15); }
    }
    if (head < 1) { a.set(at.x + x * r.far * head, r.y + r.level, at.z + z * r.far * head); kit.style(SKY, 0xffffff, .9, .6).board('star', a, r.width * 1.1, undefined, kit.age * 5); }
    for (const e of F.enemies) if (r.hit.has(e.id) && e.hp > 0) { // round everybody it takes: a collar of foam, so you always see who it is
      kit.chest(d, e); const g = kit.ground(e.x, e.z, e.y), w = max(.55, kit.broad(e) * 1.25), k = 1 - dry; kit.tint(e, 0x9fd8ff, .16 * k);
      for (let i = 0; i < 2; i++) kit.style(SKY, 0xffffff, .8 * k, .5).hoop('wave', e.x, g + (e.boss ? .5 : (e.lift || 0)) + .15 + .35 * i, e.z, w, w * 1.3, { times: 3, from: kit.age * (i ? -8 : 9), arc: 4.4 });
    }
  }
  return {
    event(ev, F) {
      if (ev.skill !== 53) return; const s = ev.stage, y = kit.ground(ev.at.x, ev.at.z, ev.at.y);
      if (s === 'start') { big = F.enemies.some(e => e.boss && e.hp > 0) ? 1.6 : 1; line = { t: K * R.wind, yaw: ev.yaw, y }; for (let i = 0; i < 6; i++) spark(a.set(ev.at.x + sin(i) * .8, y + .1, ev.at.z + cos(i) * .8), b.set(0, 2 + noise(i), 0)); }
      if (s === 'peak' && line) {
        const p = F.player, q = { x: p.x, y: p.y, z: p.z }; let far = 2; for (; far < ev.reach; far += .5) { q.x = p.x + sin(ev.yaw) * far; q.z = p.z + cos(ev.yaw) * far; if (!F.visible(p, q)) break; }
        skin ||= make(); river = { t: 0, flow: 0, time: ev.time, far: max(1.5, min(far, ev.reach) - 1.1), width: ev.width * big, yaw: ev.yaw, y, level: big > 1 ? 1.9 : .3, hit: new Set() }; line.t = K * R.open; line.yaw = ev.yaw;
        for (let i = 0; i < (kit.low ? 8 : 14); i++) { const w = i * 2.399; spark(at, b.set(sin(w) * 3, 1 + 3 * noise(i), cos(w) * 3), .22, .6); } if (!kit.reduced) kit.cam?.kick?.(16);
      }
      if (s === 'pulse' && river) for (const id of ev.targets) { river.hit.add(id); const e = kit.byId(id); if (e) { kit.chest(d, e); d.y += .2; for (let i = 0; i < (kit.low ? 3 : 6); i++) { const w = i * 2.4 + ev.n; spark(d, b.set(sin(w) * 3.4, 2.4 + noise(i + ev.n) * 2, cos(w) * 3.4), .24, .55); } kit.fly({ cell: 'star', at: d, life: .16, size: 1, to: 1.6, edge: SKY, core: 0xffffff, add: .7 }); } }
      if (s === 'land') { a.set(ev.at.x, kit.ground(ev.at.x, ev.at.z, ev.at.y) + .1, ev.at.z); for (let i = 0; i < 8; i++) { const w = i * TAU / 8; spark(a, b.set(sin(w) * 2.4, 2, cos(w) * 2.4), .18); } }
      if (s === 'break') { line = river = null; if (skin) skin.visible = false; }
    },
    step(F, dt, H) {
      if (!skin && F.stats.skills?.includes(53)) skin = make(); // made before it is needed: its paint is ready at the first cast
      const act = H.action?.skill === 53 ? H.action : null; if (line) { line.t = act ? act.t : line.t + dt; if (act) line.yaw = act.yaw; place(line.yaw, line.y); at.copy(low).lerp(top, .47); gate(line.t / K, dt); if (line.t > K * (R.shut + 15)) line = null; }
      if (river) flow(F, dt);
    },
    clear() { line = river = null; if (skin) skin.visible = false; },
    dispose() { if (skin) { skin.removeFromParent(); skin.geometry.dispose(); skin.material.dispose(); skin = null; } },
  };
  function make() { const m = water(); kit.scene.add(m); return m; }
} };
