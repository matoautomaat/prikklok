// WOLKENTUIN: the far scenery rests during a fight, and more during the film of a great spell. (web only; nothing here knows the rules)
// A spell needs two to five drawings; the wide lens of its film brings forty more into the picture: the pots of another home, an outline at thirty metres, a lantern on a far isle.
// Nobody looks at those while a dragon strikes, and a phone draws each of them one by one.
//   What is out of the picture goes to rest at once: you never see it go. What is in the picture shrinks into its foot in a third of a second, and only when it is small there.
//   Back again in the same way: out of the picture at once, in the picture it grows. So nothing ever jumps.
//   By its layer, so whoever owns a thing may go on showing, hiding and moving it.
// const Q = createQuiet({ scene, camera, nature, seen });   Q.step(dt, level, me)   once a picture, after the lens stands: level 0: no fight, 1: a fight, 2: a great spell
// Q.off = true: never (for measuring)                        Q.clear(): everything back at once (another land)
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

// near: closer than this (metres from you, to its edge) nothing rests; size: how large (radius / distance) a thing may be and still rest, out of the picture and in it; grass: how much of the usual distance it keeps
// shade: from here nothing but your foe throws a shadow. most, less, dark: how far the budget may stretch the size in the picture, the grass, and the shadows
export const REST = [null, { near: 11, out: .06, in: .024, most: .2, line: 13, grass: .5, less: .34, shade: 9, dark: 6 }, { near: 8, out: .5, in: .04, most: .5, line: 4, grass: .36, less: .3, shade: 6, dark: 4 }];
export const GOAL = 98, EASE = 14; // the phone's budget is 120 drawings: above the goal more goes to rest, a good deal below it things come back
const SOFT = .32, LOOK = .25, FAST = .1, AGAIN = 1.1; // seconds: to shrink or grow · between two rounds, and during a film, where the lens jumps · after a film before the first round back
const KEEP = /^(sky|nature|herd|veil|gathered|combat|spell|fx_|own|feet|homeshell)/;
const AIR = /^(mist|mist_up|wings)$/; // spray at a fall, butterflies and birds: each has its own place (aA: x, y, z, how wide)
const BEAST = /^(beast-|visitor)/; // of what has bones only animals, never a person or a friend

export function createQuiet({ scene, camera, nature, seen, calls = () => 0 }) {
  const resting = new Map(), moving = new Map(), c = new THREE.Vector3(), was = new THREE.Matrix4(); let level = 0, wait = 0, grass = 1, calm = 0, off = false, press = 1, motes = 1, cut = 0, tight = 0, you = { x: 0, z: 0 };
  const eye = new THREE.Vector3(), way = new THREE.Quaternion();
  // a film cuts: the lens stands somewhere else from one picture to the next. Nobody can see something go there, so for those two pictures it goes at once
  function cuts() { const e = camera.position, q = camera.quaternion, jump = e.distanceTo(eye) > 1.2 || Math.abs(q.dot(way)) < .985; eye.copy(e); way.copy(q); if (jump) cut = 3; else cut = Math.max(0, cut - 1); return cut > 0; }
  const full = () => { const L = REST[level]; return (press - 1) / (L.most / L.in - 1); }; // 0..1: how much of its room the budget uses
  function ball(o) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const b = g.boundingSphere; c.copy(b.center).applyMatrix4(o.matrixWorld); return b.radius * o.matrixWorld.getMaxScaleOnAxis(); }
  // smaller and smaller round its own foot, only for the drawing: its owner never notices
  function shrink(o, from, to) {
    const m = moving.get(o); if (m) { m.to = to; return; } const q = { k: from, to, before: o.onBeforeRender, after: o.onAfterRender, own: Object.hasOwn(o, 'onBeforeRender'), ownAfter: Object.hasOwn(o, 'onAfterRender') }; moving.set(o, q);
    o.onBeforeRender = function (...a) { q.before.apply(this, a); const r = ball(o), e = o.matrixWorld.elements, s = Math.max(.001, q.k * q.k * (3 - 2 * q.k)), y = c.y - r * .7; was.copy(o.matrixWorld); for (let i = 0; i < 12; i++) if (i % 4 < 3) e[i] *= s; e[12] = c.x + (e[12] - c.x) * s; e[13] = y + (e[13] - y) * s; e[14] = c.z + (e[14] - c.z) * s; };
    o.onAfterRender = function (...a) { o.matrixWorld.copy(was); q.after.apply(this, a); };
  }
  function still(o) { const q = moving.get(o); if (!q) return; moving.delete(o); if (q.own) o.onBeforeRender = q.before; else delete o.onBeforeRender; if (q.ownAfter) o.onAfterRender = q.after; else delete o.onAfterRender; }
  const sleep = o => { if (!resting.has(o)) resting.set(o, o.layers.mask); o.layers.mask = 0; still(o); };
  const wake = (o, soft) => { const m = resting.get(o); if (m !== undefined) { o.layers.mask = m; resting.delete(o); } if (soft) shrink(o, 0, 1); else still(o); };
  function names(o) { for (let n = o; n && n !== scene; n = n.parent) if (n.name && KEEP.test(n.name)) return true; return false; }
  const home = o => { for (let n = o; n && n !== scene; n = n.parent) if (/^habitat /.test(n.name)) return !o.material.isShaderMaterial; return false; }; // a flag at a home waves by itself, and says so by never being culled
  const may = o => (o.userData.rests ??= (o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh && (o.frustumCulled || home(o)) && !!o.geometry?.attributes.position && !(o.geometry.isInstancedBufferGeometry)) && !names(o));

  // Glows, prints and spots are many of one thing in one stroke, and three.js cannot know where they are: so they were drawn when none of them was in the picture. Now only when one is: that takes nothing away.
  const AWAY = 1 << 28, CHECK = 3, ASIDE = /^small light$/; let always = false, due = 0; // on a simple phone that goes on outside a fight as well. AWAY: a layer nobody looks at, so that what another part puts away (layer 0) stays away · CHECK: seconds between two looks for new ones · ASIDE: a game at a table hushes these itself (ball/table.js)
  const glows = new Map(), shaded = new Set(), bare = new Map(); let led = 0; const first = new WeakMap(), FAINT = 26; // bare: outlines nobody can see · FAINT: the soft dark spot under somebody that far off, m
  function spots() { for (const [o, m] of glows) if (o.layers.mask === AWAY || level + led && !o.layers.mask) o.layers.mask = m; led = level; glows.clear(); if (!level && !always) return; scene.traverse(o => { const a = o.geometry?.attributes; if (!o.layers.mask || o.frustumCulled || !a || resting.has(o)) return;
    if (a.iP?.isInstancedBufferAttribute && a.iP.itemSize === 4 && a.iC?.itemSize === 4 || o.isPoints && a.position.count <= 160 && /light/.test(o.name) || o.isPoints && o.name === 'glows' && a.k?.itemSize === 4 || o.name === 'rainbow' || o.name === 'wake' && a.aAt && a.aHow || AIR.test(o.name) && a.aA?.isInstancedBufferAttribute && a.aA.itemSize === 4 || o.isInstancedMesh && o.material.isShaderMaterial && o.count <= 64 && /spots/.test(o.name)) if (level || !ASIDE.test(o.name)) { if (o.layers.mask === AWAY) o.layers.mask = first.get(o) || 1; first.set(o, o.layers.mask); glows.set(o, o.layers.mask); } }); }
  function shines(o) {
    const g = o.geometry, a = g.attributes, e = o.matrixWorld.elements, at = (x, y, z, r) => seen(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], r);
    if (a.iP) { // kind 4 of the animals' own layer (alive.js) lies over the whole picture; kind 2 of a wonder is a column nine times as high as wide
      const P = a.iP.array, C = a.iC.array, K = a.iK, n = Math.min(g.instanceCount, a.iP.count); for (let i = 0; i < n; i++) { const j = i * 4, k = K ? K.array[i * K.itemSize] : 0; if (C[j + 3] <= .003) continue; if (k > 3.5 && o.name === 'alive:flat' || at(P[j], P[j + 1], P[j + 2], P[j + 3] * (k > 1.5 && k < 2.5 && o.name === 'wonders:shine' ? 9.5 : 1.5) + 5)) return true; } return false; }
    if (o.name === 'rainbow') { const P = a.position.array; return o.userData.far || at(P[0], P[1], P[2], 15); }
    if (a.aAt) { const P = a.aAt.array, H = a.aHow.array, k = o.matrixWorld.getMaxScaleOnAxis(), n = Math.min(g.instanceCount, a.aAt.count) * 4; for (let i = 0; i < n; i += 4) if (H[i + 1] > .004 && at(P[i], P[i + 1], P[i + 2], P[i + 3] * k * .8)) return true; return false; } // the cloud the turtle's paws pull along
    if (a.aA) { const P = a.aA.array, n = Math.min(g.instanceCount, a.aA.count) * 4; for (let i = 0; i < n; i += 4) if (at(P[i], P[i + 1], P[i + 2], P[i + 3] * 1.7 + 6)) return true; return false; }
    if (o.name === 'glows') { const P = a.position.array, K = a.k.array, dusk = o.material.uniforms.dusk.value; for (let i = 0; i < a.k.count; i++) if (dusk > K[i * 4 + 2] && at(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], K[i * 4] * .6 + 1)) return true; return false; } // the lamps of the night: how wide, and from what dusk they burn
    if (o.isPoints) { const P = a.position; const n = Math.min(P.count, g.drawRange.count); for (let i = 0; i < n; i++) if (at(P.getX(i), P.getY(i), P.getZ(i), 3)) return true; return false; }
    const M = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { const k = i * 16; if (Math.hypot(e[12] + M[k + 12] - you.x, e[14] + M[k + 14] - you.z) < (level ? FAINT : 90) && at(M[k + 12], M[k + 13], M[k + 14], 4)) return true; } return false;
  }
  function light() { for (const o of shaded) o.castShadow = true; shaded.clear(); for (const [o, m] of bare) o.layers.mask = m; bare.clear(); }
  function thin(o, me, far) { // the line round a folded umbrella, and round rocks that all lie further off
    if (!/^line/.test(o.name) || bare.has(o)) return; if (o.isInstancedMesh) { const M = o.instanceMatrix.array, e = o.matrixWorld.elements; for (let i = 0; i < o.count; i++) if (Math.hypot(M[i * 16 + 12] + e[12] - me.x, M[i * 16 + 14] + e[14] - me.z) < far) return; } else if (o.parent?.name !== 'umbrella') return;
    bare.set(o, o.layers.mask); o.layers.mask = 0;
  }
  function round(me, foes) { // who may rest now
    const L = REST[level], n = calls(), goal = GOAL - (level > 1 ? 6 : 0); press = n > goal ? Math.min(L.most / L.in, press * (cut ? 1.8 : level > 1 ? 1.25 : 1.4)) : n < goal - EASE ? Math.max(1, press / 1.12) : Math.min(L.most / L.in, press); const inside = L.in * press, shade = L.shade + (L.dark - L.shade) * full();
    for (const o of [...resting.keys()]) { const r = ball(o), d = Math.hypot(c.x - me.x, c.z - me.z), line = /^line/.test(o.name) && !o.isSkinnedMesh, size = r / Math.max(1, c.distanceTo(camera.position)), there = seen(c.x, c.y, c.z, r * 1.15 + .3); // you came closer, or there is room again. Not for size during a film: what was out of sight when it began must not grow up in the middle of it
      if (line ? d < L.line - 1 : d - r < L.near - 2 || level < 2 && size > (there ? inside : Math.max(L.out, inside)) * 1.35) wake(o, there); }
    scene.traverseVisible(o => {
      if (!o.layers.mask) return; const good = may(o); if (!good) thin(o, me, L.line + 4); if (!good && !(o.castShadow && (o.isSkinnedMesh || o.name === 'umbrella'))) return; const r = ball(o), d = Math.hypot(c.x - me.x, c.z - me.z);
      if (o.castShadow && (d > shade + (o.isSkinnedMesh ? 0 : Math.min(r, 6)) || o.name === 'umbrella')) { let foe = false; for (let n = o; n && n !== scene; n = n.parent) if (foes?.has(n)) foe = true; if (!foe) { o.castShadow = false; shaded.add(o); } }
      if (!good) return; const line = !o.isSkinnedMesh && /^line/.test(o.name); if (line ? d < L.line : d - r < L.near) return;
      if (o.isSkinnedMesh) { if (d > 300) { if (level > 1 && !seen(c.x, c.y, c.z, r)) sleep(o); return; } if (level < 2 || d < 18) return; let wild = false; for (let n = o; n && n !== scene; n = n.parent) { if (foes?.has(n)) return; if (BEAST.test(n.name)) wild = true; } if (!wild) return; }
      const size = r / Math.max(1, c.distanceTo(camera.position)), there = seen(c.x, c.y, c.z, r * 1.15 + .3);
      if (line || size < (there ? inside : Math.max(L.out, inside))) { if (there && !cut) shrink(o, 1, 0); else sleep(o); } });
  }
  function back(all) { // out of the picture at once, in the picture it grows
    for (const o of [...resting.keys()]) { const r = ball(o), there = seen(c.x, c.y, c.z, r * 1.15 + .3); if (!there) wake(o); else if (all) wake(o, true); }
    for (const [, q] of moving) q.to = 1;
  }
  return {
    get resting() { return resting.size; }, get level() { return level; }, get tight() { return tight; }, // tight: 0..1, how hard the budget presses, slowly
    get off() { return off; }, set off(v) { off = v; if (v && !level) { const a = always; always = false; spots(); always = a; } }, get always() { return always; }, set always(v) { v = !!v; if (v === always) return; always = v; due = 0; if (!level) spots(); },
    step(dt, want, me, foes) {
      you = me; if (off) want = 0; const down = want < level; if (want !== level) { level = want; if (!level) light(); if (level > 1) press = Math.max(press, 3.5); spots(); wait = 0; calm = down && !level ? AGAIN : 0; }
      if (!level) press = 1; const T = level ? full() : 0; tight += (T - tight) * (1 - Math.exp(-(T > tight ? 5 : 1.5) * dt)); if (Math.abs(T - tight) < .004) tight = T; const g = level ? REST[level].grass + (REST[level].less - REST[level].grass) * full() : 1; if (grass !== g) { grass += (g - grass) * (1 - Math.exp(-(g < grass ? 7 : 2.2) * dt)); if (Math.abs(g - grass) < .004) grass = g; nature.rest = grass; }
      const air = level && (level > 1 || full() > .5) ? 0 : 1; if (motes !== air) nature.motes = motes = air ? Math.min(1, motes + dt * .7) : Math.max(0, motes - dt * 1.6); // dust and leaves on the wind: one by one
      for (const [o, q] of moving) { q.k = q.to > q.k ? Math.min(1, q.k + dt / SOFT) : Math.max(0, q.k - dt / SOFT); if (q.k === q.to) { if (q.to) still(o); else sleep(o); } }
      if (!level && always && !off && (due -= dt) <= 0) { due = CHECK; spots(); } for (const [o, m] of glows) if (level) o.layers.mask = shines(o) ? m : 0; else if (o.layers.mask) o.layers.mask = shines(o) ? m : AWAY;
      const now = cuts() && level > 1; if (!now) cut = 0; calm = Math.max(0, calm - dt); if ((wait -= dt) > 0 && !now) return; wait = level > 1 ? FAST : LOOK;
      if (!level) { if (resting.size || moving.size) back(calm <= 0); return; }
      round(me, foes);
    },
    clear() { for (const o of [...resting.keys()]) wake(o); for (const o of [...moving.keys()]) still(o); light(); level = 0; press = 1; spots(); tight = 0; grass = 1; nature.rest = 1; nature.motes = motes = 1; wait = 0; },
  };
}
