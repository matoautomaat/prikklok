// WOLKENTUIN, the lands: the flying lion turtles and the boat with the paper fan, as things on the stage (assets/turtle.pack, art/sky/turtle.py).
//   const T = await createTurtles({ look, pieces })
//   T.near({ x, y, z, size, yaw })   the one you are on: shell, four paws that paddle slowly, tail, and a head that looks round and blinks
//   T.far('castle')                  a whole one in one light piece, with its land on its back; T.boat(), T.jetty()
// Each gives { group, update(dt, t, eye), dispose }. The pack holds a turtle at 1/8 of its size.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet } from '../fetch.js';

const S = 8, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = u => u * u * (3 - 2 * u), wrap = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
// where the parts hang on the shell, in metres (the same numbers as in turtle.py): shoulder, yaw, roll, size, side
const HEAD = [80, -9.5, 0], TAIL = [-83, -10.5, 0], EYE = [37.35, 10.85, 5.35], LEGS = [[50, -10, 49, -0.95, -0.16, 1, 1], [50, -10, -49, 0.95, -0.16, 1, -1], [-52, -11, 46, -2.25, -0.2, 0.84, 1], [-52, -11, -46, 2.25, -0.2, 0.84, -1]];
const here = p => new URL(p, import.meta.url).href;

export async function createTurtles({ look, pieces }) {
  const tier = look.tier?.name || look.tier || 'medium', pic = async f => { const s = sheet(here(`../assets/${f}.webp`), tier, look.lean), t = new THREE.Texture(await picture(s.url).catch(() => picture(here(`../assets/${f}.webp`)))); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.anisotropy = tier === 'low' ? 1 : 4; once(t).needsUpdate = true; return t; };
  // All meshes below supply their own shell or skin material. Loading a
  // second shell sheet in pieces.add would decode the same texture twice.
  const [shell, skin] = await Promise.all([pic('turtle'), pic('turtle_skin'), pieces.add('turtle', {}, false)]), all = [];
  const M = {
    shell: look.toon({ kind: 'stone', map: shell, vertexColors: true }), skin: look.toon({ kind: 'stone', map: skin, vertexColors: true, rim: 1.2, glow: 0.06 }), eye: look.toon({ kind: 'metal', vertexColors: true, gloss: 0.5, glow: 0.12 }), glow: look.toon({ kind: 'cloth', vertexColors: true, glow: 0.9, rim: 0.3 }),
    paper: look.toon({ kind: 'stone', vertexColors: true, glow: 0.3 }), mist: look.toon({ kind: 'cloth', vertexColors: true, glow: 0.2, transparent: true, opacity: 0.55 }),
  };
  // haze of their own (near, far, and the heights where the clouds begin and end): far ones are seen from every land, and the one you are on keeps its paws and chin above the clouds
  const hazes = new Map(), haze = (m, v) => { const k = m.uuid + v.id; if (!hazes.has(k)) { const c = m.clone(), f = m.onBeforeCompile; c.onBeforeCompile = (s, r) => { f.call(c, s, r); s.uniforms.skFogN = v.value; }; const q = m.customProgramCacheKey; c.customProgramCacheKey = () => q.call(m) + 'far' + v.id; hazes.set(k, c); } return hazes.get(k); }, deep = { id: 'near', value: { value: new THREE.Vector4(60, 900, -27, -78) } }, N = Object.fromEntries(['shell', 'skin', 'eye', 'glow'].map(k => [k, haze(M[k], deep)]));
  const make = (name, k = 1, { line = 0, shadow = false } = {}) => { const g = new THREE.Group(); g.name = name; for (const p of pieces.parts(name)) { const m = new THREE.Mesh(p.geometry, name.startsWith('lt_far') || !/^lt_(shell|head|lid|arm|paw|tail)/.test(name) ? M[p.name] || M.skin : N[p.name] || N.skin); m.name = p.name; m.castShadow = shadow; m.receiveShadow = shadow; if (line && p.name !== 'eye' && p.name !== 'glow') look.outline(m, line); g.add(m); } g.scale.setScalar(k); return g; };
  const add = o => { all.push(o); const d = o.dispose; o.dispose = () => { d?.(); o.group.removeFromParent(); const i = all.indexOf(o); if (i >= 0) all.splice(i, 1); }; return o; };

  // a harbour in the rim: where the jetty is, the old shell is worn down, so the boat lies free. at: [x, z, which way out] in metres of the shell
  function notch(g, [jx, jz, a]) {
    const c = g.clone(), P = c.attributes.position, N = c.attributes.normal, sx = Math.sin(a), sz = Math.cos(a);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) * S - jx, y = P.getY(i) * S, z = P.getZ(i) * S - jz, d = x * sx + z * sz, q = (x * sz - z * sx) / 6.4, w = Math.exp(-(q ** 4)); if (d < -14 || y < -12.4 || w < 0.02) continue; const low = Math.min(y, -1.5 - 0.42 * Math.max(0, d)); P.setY(i, mix(y, low, w) / S); if (y > low) N.setXYZ(i, mix(N.getX(i), sx * 0.3, w * 0.8), mix(N.getY(i), 0.95, w * 0.8), mix(N.getZ(i), sz * 0.3, w * 0.8)); }
    return c;
  }
  function near({ x = 0, y = 0, z = 0, size = 1, yaw = 0 } = {}, dock = null) {
    const group = new THREE.Group(); group.name = 'turtle'; group.position.set(x, y, z); group.rotation.y = yaw; group.scale.setScalar(size); const back = make('lt_shell', S), cut = dock && (() => { const dx = (dock.x - x) / size, dz = (dock.z - z) / size, c = Math.cos(yaw), q = Math.sin(yaw); return [dx * c - dz * q, dx * q + dz * c, dock.yaw - yaw]; })(); if (cut) for (const m of back.children) m.geometry = notch(m.geometry, cut); group.add(back);
    const head = make('lt_head', S, { line: 1 }), lids = [1, -1].map(s => { const l = make('lt_lid', 1); l.position.set(EYE[0] / S, EYE[1] / S, s * EYE[2] / S); l.rotation.order = 'YZX'; head.add(l); return l; }); head.position.set(...HEAD); head.rotation.order = 'YZX'; group.add(head);
    const legs = LEGS.map(([a, b, c, yw, rl, k, s]) => { const o = new THREE.Group(), arm = make('lt_arm', S, { line: 1 }), paw = make('lt_paw', S, { line: 1 }); arm.scale.z *= s; paw.scale.z *= s; paw.position.set(25, -1.5, 0); paw.rotation.order = o.rotation.order = 'YZX'; o.add(arm, paw); o.position.set(a, b, c); o.scale.setScalar(k); group.add(o); return { o, paw, yw, rl, s, back: a < 0 }; });
    const ta = new THREE.Group(), tb = make('lt_tail_b', S, { line: 1 }); ta.add(make('lt_tail_a', S, { line: 1 }), tb); tb.position.set(-21, -0.6, 0); ta.position.set(...TAIL); ta.rotation.order = tb.rotation.order = 'YZX'; group.add(ta);
    let until = 4, from = [0, 0], to = [0, 0], turn = 1, long = 3, blink = 2.5, shut = 0; const eye = new THREE.Vector3();
    const pose = t => { // a slow stroke: the front paws together, the back ones after them; each paw comes a little later than its arm
      for (const l of legs) { const a = t * 0.62 + (l.back ? 2.1 : 0), b = Math.sin(a), c = Math.sin(a - 0.9); l.o.rotation.set(0, l.yw + l.s * (0.30 * b + 0.05), l.rl + 0.17 * Math.sin(a + 1.5)); l.paw.rotation.set(l.s * 0.22 * c, l.s * (0.26 * c - 0.12), -0.14 + 0.24 * Math.sin(a + 0.7)); }
      ta.rotation.set(0, 0.16 * Math.sin(t * 0.5), 0.05 + 0.07 * Math.sin(t * 0.37)); tb.rotation.set(0, 0.3 * Math.sin(t * 0.5 - 0.9), 0.1 + 0.12 * Math.sin(t * 0.37 - 0.8));
    }; pose(0);
    return add({ group, head, legs, dispose() { if (cut) for (const m of back.children) m.geometry.dispose(); }, look(a, b, s = 3) { from = [head.rotation.y, head.rotation.z]; to = [clamp(a, -0.6, 0.6), clamp(b, -0.25, 0.3)]; turn = 0; long = s; until = 8 + s; }, get gaze() { return [head.rotation.y, head.rotation.z]; }, close(s = 2) { shut = Math.max(shut, s); },
      update(dt, t, me) {
        pose(t); if ((until -= dt) < 0) { until = 9 + Math.random() * 8; let a = (Math.random() - 0.5) * 1.0, b = (Math.random() - 0.4) * 0.25; if (me && Math.random() < 0.55) { eye.set(me.x, me.y, me.z); group.worldToLocal(eye); eye.set(eye.x - HEAD[0], eye.y - HEAD[1], eye.z); if (eye.x > -30 && eye.length() < 130) { a = Math.atan2(-eye.z, eye.x); b = 0.12; } } this.look(a, b, 2.6 + Math.random() * 1.6); } // now and then at you
        if (turn < 1) { turn = Math.min(1, turn + dt / long); const k = soft(turn); head.rotation.y = mix(from[0], to[0], k); head.rotation.z = mix(from[1], to[1], k); } head.position.y = HEAD[1] + 0.5 * Math.sin(t * 0.62 + 0.8); head.rotation.x = 0.03 * Math.sin(t * 0.31);
        if ((blink -= dt) < -0.42) blink = 3 + Math.random() * 5; shut = Math.max(0, shut - dt); const c = blink < 0 ? Math.sin(Math.PI * clamp(-blink / 0.42, 0, 1)) : 0, k = Math.max(c, clamp(shut * 2, 0, 1)); for (const l of lids) l.rotation.z = mix(0.42, 0.0, k);
      } });
  }
  function far(key, v = null) {
    const group = new THREE.Group(), body = make(pieces.parts('lt_far_' + key)?.length ? 'lt_far_' + key : 'lt_far_isles', S); group.name = 'far_' + key; group.add(body); if (v) for (const m of body.children) m.material = haze(m.material, v); body.children.forEach(m => { m.frustumCulled = true; }); const ph = key.length * 1.7;
    return add({ group, key, body, update(dt, t) { body.position.y = 1.6 * Math.sin(t * 0.3 + ph); body.rotation.z = 0.02 * Math.sin(t * 0.23 + ph); body.rotation.x = 0.025 * Math.sin(t * 0.19 + ph * 2); } });
  }
  function boat() {
    const group = new THREE.Group(), hull = make('lt_boat', 1, { line: 1, shadow: true }), wings = [1, -1].map(s => { const w = make('lt_wing', 1, { shadow: true }); w.position.set(s * 0.98, 0.5, -0.2); w.scale.x = s; w.rotation.order = 'YXZ'; hull.add(w); return w; }); group.name = 'boat'; group.add(hull); let beat = 0.4, still = 0; // calm: 1 while somebody stands in it, then the floor stays under your feet
    return add({ group, hull, wings, set beat(v) { beat = v; }, set calm(v) { still = v; }, update(dt, t) { const f = 1 - still; hull.position.y = 0.09 * f * Math.sin(t * 1.3); hull.rotation.z = 0.035 * f * Math.sin(t * 0.9); hull.rotation.x = 0.03 * f * Math.sin(t * 1.1 + 1); const a = Math.sin(t * (1.6 + beat * 3)); wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.25 + (0.12 + beat * 0.4) * a); }); } });
  }
  const jetty = () => add({ group: make('lt_jetty', 1, { line: 1, shadow: true }), update() {} });
  return { near, far, boat, jetty, add, haze, M, update(dt, t, me) { const f = look.U?.fogN?.value; if (f) { deep.value.value.x = f.x; deep.value.value.y = f.y; } for (const o of all) o.update(dt, t, me); }, dispose() { for (const o of [...all]) o.dispose(); shell.dispose(); skin.dispose(); for (const m of hazes.values()) m.dispose(); } };
}
