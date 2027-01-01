// WOLKENTUIN, the lands: the flying lion turtles, as things on the stage (the ship: ship.js) (assets/turtle.pack, art/sky/turtle.py).
//   const T = await createTurtles({ look, pieces })
//   T.near({ x, y, z, size, yaw }, jetty, key)   the one you are on: an old shell with what grows on it, and the living animal in it (turtle_body.js)
//   T.far('castle')                  a light one with its land on its back, that swims too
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
  if (tier !== 'low') { const m = M.scute, f = m.onBeforeCompile, q = m.customProgramCacheKey, fine = { value: shell }; m.onBeforeCompile = function (s, r) { f.call(this, s, r); s.uniforms.uFine = fine; s.fragmentShader = 'uniform sampler2D uFine;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{ vec2 fu = vMapUv * vec2(15.0, 10.5); vec3 fc = texture2D(uFine, fu).rgb, fd = texture2D(uFine, fu.yx * 3.1).rgb; float fg = dot(fc, vec3(0.45)) + 0.6 * dot(fd, vec3(0.45)); diffuseColor.rgb *= clamp(1.0 + (fg - 1.31) * 1.5, 0.55, 1.35); }'); }; m.customProgramCacheKey = function () { return q.call(this) + '|fine'; }; } // close by, the grain of old horn
  if (bump) M.scute.normalMap = bump;
  // haze of their own (near, far, and the heights where the clouds begin and end): far ones are seen from every land, and the one you are on keeps its paws and chin above the clouds
  const hazes = new Map(), haze = (m, v) => { const k = m.uuid + v.id; if (!hazes.has(k)) { const c = m.clone(), f = m.onBeforeCompile; if (m.normalMap) c.normalMap = m.normalMap; c.onBeforeCompile = (s, r) => { f.call(c, s, r); s.uniforms.skFogN = v.value; }; const q = m.customProgramCacheKey; c.customProgramCacheKey = () => q.call(m) + 'far' + v.id; hazes.set(k, c); } return hazes.get(k); }, deep = { id: 'near', value: { value: new THREE.Vector4(60, 900, -27, -78) } }, N = {};
  const B = await createBodies({ look, pieces, haze }); if (B.hair) { M.leaf = look.toon({ kind: 'leaf', map: B.hair.map, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }); } else M.leaf = M.skin; for (const k of ['scute', 'leaf']) N[k] = haze(M[k], deep);
  const make = (name, k = 1, { line = 0, shadow = false } = {}) => { const g = new THREE.Group(); g.name = name; for (const p of pieces.parts(name)) { const m = new THREE.Mesh(p.geometry, /^lt_(shell|growth)/.test(name) ? N[p.name] || N.scute : M[p.name] || M.skin); m.name = p.name; m.castShadow = shadow; m.receiveShadow = shadow; if (line && p.name !== 'eye' && p.name !== 'glow') look.outline(m, line); g.add(m); } g.scale.setScalar(k); return g; };
  // now and then the one that carries you calls, its mouth goes open, and a while later another one far away answers. voice: turtle_voice.js, set by travel.js; without it only the mouth moves
  const between = ([a, b]) => a + Math.random() * (b - a); let voice = null, next = between(CALL.first), answer = 0;
  function calls(dt) { const o = all.find(q => q.open); if (!o) return; if ((next -= dt) < 0) { next = between(CALL.every); answer = between(CALL.answer); o.open(CALL.long); voice?.call({ size: o.size || 1 }); } if (answer > 0 && (answer -= dt) <= 0) { const l = all.filter(q => q.live && q.group.visible); if (l.length) { l[Math.floor(Math.random() * l.length)].live.open(CALL.long * 0.9); voice?.call({ far: true }); } } }
  const add = o => { all.push(o); const d = o.dispose; o.dispose = () => { d?.(); o.group.removeFromParent(); const i = all.indexOf(o); if (i >= 0) all.splice(i, 1); }; return o; };

  // a harbour in the rim: where the quay is, the old shell is worn down, so the ship lies free. at: [x, z, which way out, how wide to each side] in metres of the shell
  function notch(g, [jx, jz, a, wide = 6.4]) {
    const c = g.clone(), P = c.attributes.position, N = c.attributes.normal, sx = Math.sin(a), sz = Math.cos(a);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i) * S - jx, y = P.getY(i) * S, z = P.getZ(i) * S - jz, d = x * sx + z * sz, q = (x * sz - z * sx) / wide, w = Math.exp(-(q ** 4)); if (d < -14 || y < -12.4 || w < 0.02) continue; const low = Math.min(y, -1.5 - 0.42 * Math.max(0, d)); P.setY(i, mix(y, low, w) / S); if (y > low) N.setXYZ(i, mix(N.getX(i), sx * 0.3, w * 0.8), mix(N.getY(i), 0.95, w * 0.8), mix(N.getZ(i), sz * 0.3, w * 0.8)); }
    return c;
  }
  // the picture of the shell is stretched over a wide one: its moss becomes grass with a grain that stays as fine as on a small one
  let turf = null; const mossy = size => { if (turf) return turf; const m = N.scute, c = m.clone(), f = m.onBeforeCompile, grain = { value: shell }, k = size.toFixed(1); if (m.normalMap) c.normalMap = m.normalMap;
    c.onBeforeCompile = (s, r) => { f.call(c, s, r); s.uniforms.uGrain = grain; s.fragmentShader = 'uniform sampler2D uGrain;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n{ float mg = smoothstep(0.0, 0.05, diffuseColor.g - diffuseColor.r); vec3 ga = texture2D(uGrain, vMapUv * vec2(9.0, 6.0) * ${k}).rgb, gb = texture2D(uGrain, vMapUv.yx * vec2(2.1, 3.3) * ${k}).rgb; float gr = dot(ga, vec3(0.4)) * 0.75 + dot(gb, vec3(0.4)) * 0.5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.15, 0.27, 0.035) * clamp(gr * 1.6, 0.45, 1.5), mg * 0.85); }`); };
    const q = m.customProgramCacheKey; c.customProgramCacheKey = () => q.call(m) + 'wide' + k; return turf = c; };
  // on a wide land the rim would be a hill of ten metres: above the land it is pressed down to `rim` of its height
  function pressed(g, rim) { const c = g.clone(), P = c.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setY(i, P.getY(i) * rim); c.computeVertexNormals(); c.computeBoundingBox(); c.computeBoundingSphere(); return c; }
  // what grows on it (rocks and ferns, several meshes) comes down with it, each plant as a whole, and half as large: a fern of six metres, not of twelve. What hangs below the rim stays
  function planted(list, shells, rim, less = 0.5) {
    const under = (x, z) => { let y = -Infinity; for (const g of shells) { const P = g.attributes.position, I = g.index.array; for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], ax = P.getX(a) - x, az = P.getZ(a) - z, bx = P.getX(b) - x, bz = P.getZ(b) - z, cx = P.getX(c) - x, cz = P.getZ(c) - z, u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx, n = u + v + w; if (n && u / n >= 0 && v / n >= 0 && w / n >= 0) y = Math.max(y, (u * P.getY(a) + v * P.getY(b) + w * P.getY(c)) / n); } } return y; }; // the shell there, as it was
    const parts = [], out = list.map(g => { const c = g.clone(), P = c.attributes.position, I = c.index.array, at = Int32Array.from({ length: P.count }, (_, i) => i), top = i => { while (at[i] !== i) i = at[i] = at[at[i]]; return i; }, same = new Map(), of = new Map(); // of one mesh: the pieces that hang together
      for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 4e3)},${Math.round(P.getY(i) * 4e3)},${Math.round(P.getZ(i) * 4e3)}`; if (same.has(k)) at[top(i)] = top(same.get(k)); else same.set(k, i); }
      for (let i = 0; i < I.length; i += 3) { at[top(I[i])] = top(I[i + 1]); at[top(I[i + 2])] = top(I[i + 1]); }
      for (const i of new Set(I)) { const k = top(i), x = P.getX(i), y = P.getY(i), z = P.getZ(i); let o = of.get(k); if (!o) parts.push(o = { P, l: [], x0: x, x1: x, z0: z, z1: z, y0: y, y1: y }), of.set(k, o); o.l.push(i); o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.z0 = Math.min(o.z0, z); o.z1 = Math.max(o.z1, z); o.y0 = Math.min(o.y0, y); o.y1 = Math.max(o.y1, y); } return c; });
    const free = new Set(parts.filter(o => o.y1 > 0)), near = 2.2 / S; for (const o of free) { o.x = (o.x0 + o.x1) / 2; o.z = (o.z0 + o.z1) / 2; }
    while (free.size) { const [first] = free, plant = [first]; free.delete(first); for (let n = 0; n < plant.length; n++) for (const o of free) if (Math.hypot(o.x - plant[n].x, o.z - plant[n].z) < near) { free.delete(o); plant.push(o); }
      let x = 0, z = 0; for (const o of plant) { x += o.x / plant.length; z += o.z / plant.length; }
      const y0 = plant.reduce((a, o) => Math.min(a, o.y0), Infinity), at = under(x, z), foot = Math.max(at, y0), /* loose from the ground: down to it */ low = (at > 0 ? at * rim : at > -Infinity ? at : Math.max(0, y0) * rim) - (y0 > at ? 0.3 / S : 0); for (const o of plant) for (const i of o.l) o.P.setXYZ(i, x + (o.P.getX(i) - x) * less, low + (o.P.getY(i) - foot) * less, z + (o.P.getZ(i) - z) * less); }
    for (const c of out) { c.computeBoundingBox(); c.computeBoundingSphere(); } return out;
  }
  // what has grown on the rim: rocks, small trees, roots. Not where the boat lies, and on the fair not on the side of the rides
  function grown(g, cut, clear) {
    const P = g.attributes.position, I = g.index.array, l = [], sx = cut ? Math.sin(cut[2]) : 0, sz = cut ? Math.cos(cut[2]) : 0; const free = i => { const x = P.getX(i) * S, z = P.getZ(i) * S; if (clear && z > 14) return false; if (!cut) return true; const dx = x - cut[0], dz = z - cut[1]; return Math.abs(dx * sz - dz * sx) > 17 || dx * sx + dz * sz < -20; };
    for (let i = 0; i < I.length; i += 3) if (free(I[i]) && free(I[i + 1]) && free(I[i + 2])) l.push(I[i], I[i + 1], I[i + 2]); const c = g.clone(); c.setIndex(l); return c;
  }
  // dock: the berth of the ship ({ x, z, yaw, wide }). key: which land it carries (for what may grow where)
  function near({ x = 0, y = 0, z = 0, size = 1, yaw = 0, rim = 1 } = {}, dock = null, key = '') {
    key ||= '';
    const group = new THREE.Group(); group.name = 'turtle'; group.position.set(x, y, z); group.rotation.y = yaw; group.scale.setScalar(size); const back = make('lt_shell', S), cut = dock && (() => { const dx = (dock.x - x) / size, dz = (dock.z - z) / size, c = Math.cos(yaw), q = Math.sin(yaw); return [dx * c - dz * q, dx * q + dz * c, dock.yaw - yaw, dock.wide]; })(), own = []; if (cut) for (const m of back.children) own.push(m.geometry = notch(m.geometry, cut)); const old = rim < 1 ? back.children.map(m => m.geometry) : null; if (old) for (const m of back.children) { own.push(m.geometry = pressed(m.geometry, rim)); if (m.material === N.scute) m.material = mossy(size); } group.add(back);
    const moss = tier === 'low' ? null : make('lt_growth', S); if (moss) { for (const m of moss.children) own.push(m.geometry = grown(m.geometry, cut, key === 'fair')); if (old) planted(moss.children.map(m => m.geometry), old, rim).forEach((g, i) => own.push(moss.children[i].geometry = g)); group.add(moss); }
    const body = B.make({ level: B.level, veil: deep, puffs: true, seed: key.length || 3 }), rest = body.meshes.slice(1); group.add(body.group);
    return add({ group, body, head: body.head, legs: body.legs, dispose() { body.dispose(); for (const g of own) g.dispose(); }, look: body.look, get gaze() { return body.gaze; }, close: body.close, open: body.open, get calling() { return body.calling; },
      update(dt, t, me) { body.update(dt, t, me); const v = body.head.visible; for (const m of rest) if (m.name !== 'lt_limbs') m.visible = v; } }); // the castle hides the head behind its walls: its hair and eyes go with it
  }
  function far(key, v = null) {
    const group = new THREE.Group(), rock = new THREE.Group(), body = make(pieces.parts('lt_far_' + key)?.length ? 'lt_far_' + key : 'lt_far_isles', S); group.name = 'far_' + key; group.add(rock); rock.add(body); if (v) for (const m of body.children) m.material = haze(m.material, v); body.children.forEach(m => { m.frustumCulled = true; }); const ph = key.length * 1.7, live = B.make({ level: tier === 'high' ? 'm' : 'f', veil: v, seed: ph, hairy: false }); rock.add(live.group);
    return add({ group, key, body, live, dispose() { live.dispose(); }, update(dt, t) { if (!group.visible) return; rock.position.y = 1.6 * Math.sin(t * 0.3 + ph); rock.rotation.z = 0.02 * Math.sin(t * 0.23 + ph); rock.rotation.x = 0.025 * Math.sin(t * 0.19 + ph * 2); live.update(dt, t, null); } });
  }
  return { near, far, add, haze, M, B, set voice(v) { voice = v; }, call() { next = 0; }, update(dt, t, me) { calls(dt); B.wind(t, 0.75 + 0.25 * Math.sin(t * 0.17) + 0.15 * Math.sin(t * 0.61)); const f = look.U?.fogN?.value; if (f) { deep.value.value.x = f.x; deep.value.value.y = f.y; } for (const o of all) o.update(dt, t, me); }, dispose() { for (const o of [...all]) o.dispose(); B.dispose(); shell.dispose(); skin.dispose(); scute.dispose(); bump?.dispose(); for (const m of hazes.values()) m.dispose(); } };
}
