// WOLKENTUIN, the lands: the flying lion turtles and the boat with the paper fan, as things on the stage (assets/turtle.pack, art/sky/turtle.py).
//   const T = await createTurtles({ look, pieces })
//   T.near({ x, y, z, size, yaw }, jetty, key)   the one you are on: an old shell with what grows on it, and the living animal in it (turtle_body.js)
//   T.far('castle')                  a light one with its land on its back, that swims too; T.boat(), T.jetty()
// Each gives { group, update(dt, t, eye), dispose }. The pack holds a turtle at 1/8 of its size.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { picture, once, sheet } from '../fetch.js';
import { createBodies } from './turtle_body.js';
import { CALL } from './turtle_voice.js';

const S = 8, mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const here = p => new URL(p, import.meta.url).href;

export async function createTurtles({ look, pieces }) {
  const tier = look.tier?.name || look.tier || 'medium', pic = async (f, times = 4, color = true) => { const s = sheet(here(`../assets/${f}.webp`), tier, look.lean), t = new THREE.Texture(await picture(s.url).catch(() => picture(here(`../assets/${f}.webp`)))); if (color) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; if (times > 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(times, times); } t.anisotropy = tier === 'low' ? 1 : tier === 'high' ? 8 : 4; once(t).needsUpdate = true; return t; };
  // All meshes below supply their own shell or skin material. Loading a
  // second shell sheet in pieces.add would decode the same texture twice.
  const rich = tier === 'high', [shell, skin, scute, bump] = await Promise.all([pic('turtle'), pic('turtle_skin'), pic('scute', 1), rich ? pic('scute_n', 1, false) : null, pieces.add('turtle', {}, false), pieces.add('shellnear', {}, false)]), all = [];
  const M = {
    shell: look.toon({ kind: 'stone', map: shell, vertexColors: true }), skin: look.toon({ kind: 'stone', map: skin, vertexColors: true, rim: 1.2, glow: 0.06 }), eye: look.toon({ kind: 'metal', vertexColors: true, gloss: 0.5, glow: 0.12 }), glow: look.toon({ kind: 'cloth', vertexColors: true, glow: 0.9, rim: 0.3 }),
    scute: look.toon({ kind: 'stone', map: scute, vertexColors: true, rim: 1.1 }),
    paper: look.toon({ kind: 'stone', vertexColors: true, glow: 0.3 }), mist: look.toon({ kind: 'cloth', vertexColors: true, glow: 0.2, transparent: true, opacity: 0.55 }),
  };
  if (M.scute.sk) M.scute.sk.u.skQ.value.x = 0.22;
  if (tier !== 'low') { const m = M.scute, f = m.onBeforeCompile, q = m.customProgramCacheKey, fine = { value: shell }; m.onBeforeCompile = function (s, r) { f.call(this, s, r); s.uniforms.uFine = fine; s.fragmentShader = 'uniform sampler2D uFine;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 fu = vMapUv * vec2(17.5, 26.0); vec3 fc = texture2D(uFine, fu).rgb, fd = texture2D(uFine, fu.yx * 3.1).rgb; float fg = dot(fc, vec3(0.45)) + 0.6 * dot(fd, vec3(0.45)); diffuseColor.rgb *= clamp(1.0 + (fg - 1.31) * 1.5, 0.55, 1.35); }'); }; m.customProgramCacheKey = function () { return q.call(this) + '|fine'; }; } // close by, the grain of old horn
  if (bump) M.scute.normalMap = bump;
  // haze of their own (near, far, and the heights where the clouds begin and end): far ones are seen from every land, and the one you are on keeps its paws and chin above the clouds
  const hazes = new Map(), haze = (m, v) => { const k = m.uuid + v.id; if (!hazes.has(k)) { const c = m.clone(), f = m.onBeforeCompile; if (m.normalMap) c.normalMap = m.normalMap; c.onBeforeCompile = (s, r) => { f.call(c, s, r); s.uniforms.skFogN = v.value; }; const q = m.customProgramCacheKey; c.customProgramCacheKey = () => q.call(m) + 'far' + v.id; hazes.set(k, c); } return hazes.get(k); }, deep = { id: 'near', value: { value: new THREE.Vector4(60, 900, -27, -78) } }, N = {};
  const B = await createBodies({ look, pieces, haze }); if (B.hair) { M.leaf = look.toon({ kind: 'leaf', map: B.hair.map, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }); } else M.leaf = M.skin; for (const k of ['scute', 'leaf']) N[k] = haze(M[k], deep);
  const make = (name, k = 1, { line = 0, shadow = false } = {}) => { const g = new THREE.Group(); g.name = name; for (const p of pieces.parts(name)) { const m = new THREE.Mesh(p.geometry, /^lt_(shell|growth)/.test(name) ? N[p.name] || N.scute : M[p.name] || M.skin); m.name = p.name; m.castShadow = shadow; m.receiveShadow = shadow; if (line && p.name !== 'eye' && p.name !== 'glow') look.outline(m, line); g.add(m); } g.scale.setScalar(k); return g; };
  // now and then the one that carries you calls, its mouth goes open, and a while later another one far away answers. voice: turtle_voice.js, set by travel.js; without it only the mouth moves
  const between = ([a, b]) => a + Math.random() * (b - a); let voice = null, next = between(CALL.first), answer = 0;
  function calls(dt) { const o = all.find(q => q.open); if (!o) return; if ((next -= dt) < 0) { next = between(CALL.every); answer = between(CALL.answer); o.open(CALL.long); voice?.call({ size: o.size || 1 }); } if (answer > 0 && (answer -= dt) <= 0) { const l = all.filter(q => q.live && q.group.visible); if (l.length) { l[Math.floor(Math.random() * l.length)].live.open(CALL.long * 0.9); voice?.call({ far: true }); } } }
  const add = o => { all.push(o); const d = o.dispose; o.dispose = () => { d?.(); o.group.removeFromParent(); const i = all.indexOf(o); if (i >= 0) all.splice(i, 1); }; return o; };

  // a harbour in the rim: where the jetty is, the old shell is worn down, so the boat lies free. at: [x, z, which way out] in metres of the shell
  function notch(g, [jx, jz, a]) {
    const c = g.clone(), P = c.attributes.position, N = c.attributes.normal, sx = Math.sin(a), sz = Math.cos(a);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) * S - jx, y = P.getY(i) * S, z = P.getZ(i) * S - jz, d = x * sx + z * sz, q = (x * sz - z * sx) / 6.4, w = Math.exp(-(q ** 4)); if (d < -14 || y < -12.4 || w < 0.02) continue; const low = Math.min(y, -1.5 - 0.42 * Math.max(0, d)); P.setY(i, mix(y, low, w) / S); if (y > low) N.setXYZ(i, mix(N.getX(i), sx * 0.3, w * 0.8), mix(N.getY(i), 0.95, w * 0.8), mix(N.getZ(i), sz * 0.3, w * 0.8)); }
    return c;
  }
  // what has grown on the rim: rocks, small trees, roots. Not where the boat lies, and on the fair not on the side of the rides
  function grown(g, cut, clear) {
    const P = g.attributes.position, I = g.index.array, l = [], sx = cut ? Math.sin(cut[2]) : 0, sz = cut ? Math.cos(cut[2]) : 0; const free = i => { const x = P.getX(i) * S, z = P.getZ(i) * S; if (clear && z > 14) return false; if (!cut) return true; const dx = x - cut[0], dz = z - cut[1]; return Math.abs(dx * sz - dz * sx) > 17 || dx * sx + dz * sz < -20; };
    for (let i = 0; i < I.length; i += 3) if (free(I[i]) && free(I[i + 1]) && free(I[i + 2])) l.push(I[i], I[i + 1], I[i + 2]); const c = g.clone(); c.setIndex(l); return c;
  }
  // dock: the jetty. key: which land it carries (for what may grow where)
  function near({ x = 0, y = 0, z = 0, size = 1, yaw = 0 } = {}, dock = null, key = '') {
    key ||= '';
    const group = new THREE.Group(); group.name = 'turtle'; group.position.set(x, y, z); group.rotation.y = yaw; group.scale.setScalar(size); const back = make('lt_shell', S), cut = dock && (() => { const dx = (dock.x - x) / size, dz = (dock.z - z) / size, c = Math.cos(yaw), q = Math.sin(yaw); return [dx * c - dz * q, dx * q + dz * c, dock.yaw - yaw]; })(), own = []; if (cut) for (const m of back.children) own.push(m.geometry = notch(m.geometry, cut)); group.add(back);
    const moss = tier === 'low' ? null : make('lt_growth', S); if (moss) { for (const m of moss.children) own.push(m.geometry = grown(m.geometry, cut, key === 'fair')); group.add(moss); }
    const body = B.make({ level: B.level, veil: deep, puffs: true, seed: key.length || 3 }), rest = body.meshes.slice(1); group.add(body.group);
    return add({ group, body, head: body.head, legs: body.legs, dispose() { body.dispose(); for (const g of own) g.dispose(); }, look: body.look, get gaze() { return body.gaze; }, close: body.close, open: body.open, get calling() { return body.calling; },
      update(dt, t, me) { body.update(dt, t, me); const v = body.head.visible; for (const m of rest) if (m.name !== 'lt_limbs') m.visible = v; } }); // the castle hides the head behind its walls: its hair and eyes go with it
  }
  function far(key, v = null) {
    const group = new THREE.Group(), rock = new THREE.Group(), body = make(pieces.parts('lt_far_' + key)?.length ? 'lt_far_' + key : 'lt_far_isles', S); group.name = 'far_' + key; group.add(rock); rock.add(body); if (v) for (const m of body.children) m.material = haze(m.material, v); body.children.forEach(m => { m.frustumCulled = true; }); const ph = key.length * 1.7, live = B.make({ level: tier === 'high' ? 'm' : 'f', veil: v, seed: ph, hairy: false }); rock.add(live.group);
    return add({ group, key, body, live, dispose() { live.dispose(); }, update(dt, t) { if (!group.visible) return; rock.position.y = 1.6 * Math.sin(t * 0.3 + ph); rock.rotation.z = 0.02 * Math.sin(t * 0.23 + ph); rock.rotation.x = 0.025 * Math.sin(t * 0.19 + ph * 2); live.update(dt, t, null); } });
  }
  function boat() {
    const group = new THREE.Group(), hull = make('lt_boat', 1, { line: 1, shadow: true }), wings = [1, -1].map(s => { const w = make('lt_wing', 1, { shadow: true }); w.position.set(s * 0.98, 0.5, -0.2); w.scale.x = s; w.rotation.order = 'YXZ'; hull.add(w); return w; }); group.name = 'boat'; group.add(hull); let beat = 0.4, still = 0; // calm: 1 while somebody stands in it, then the floor stays under your feet
    return add({ group, hull, wings, set beat(v) { beat = v; }, set calm(v) { still = v; }, update(dt, t) { const f = 1 - still; hull.position.y = 0.09 * f * Math.sin(t * 1.3); hull.rotation.z = 0.035 * f * Math.sin(t * 0.9); hull.rotation.x = 0.03 * f * Math.sin(t * 1.1 + 1); const a = Math.sin(t * (1.6 + beat * 3)); wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.25 + (0.12 + beat * 0.4) * a); }); } });
  }
  const jetty = () => add({ group: make('lt_jetty', 1, { line: 1, shadow: true }), update() {} });
  return { near, far, boat, jetty, add, haze, M, B, set voice(v) { voice = v; }, call() { next = 0; }, update(dt, t, me) { calls(dt); B.wind(t, 0.75 + 0.25 * Math.sin(t * 0.17) + 0.15 * Math.sin(t * 0.61)); const f = look.U?.fogN?.value; if (f) { deep.value.value.x = f.x; deep.value.value.y = f.y; } for (const o of all) o.update(dt, t, me); }, dispose() { for (const o of [...all]) o.dispose(); B.dispose(); shell.dispose(); skin.dispose(); scute.dispose(); bump?.dispose(); for (const m of hazes.values()) m.dispose(); } };
}
