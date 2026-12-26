// WOLKENTUIN: the far scenery rests during a fight, and more during the film of a great spell. (web only; nothing here knows the rules)
// A spell needs two to five drawings; the wide lens of its film brings forty more into the picture: the pots of another home, an outline at thirty metres, a lantern on a far isle.
// Nobody looks at those while a dragon strikes, and a phone draws each of them one by one.
//   What is out of the picture goes to rest at once: you never see it go. What is in the picture shrinks into its foot in a third of a second, and only when it is small there.
//   Back again in the same way: out of the picture at once, in the picture it grows. So nothing ever jumps.
//   By its layer, so whoever owns a thing may go on showing, hiding and moving it.
// const Q = createQuiet({ scene, camera, nature, seen });   Q.step(dt, level, me)   once a picture, after the lens stands: level 0: no fight, 1: a fight, 2: a great spell
// Q.off = true: never (for measuring)                        Q.clear(): everything back at once (another land)
import * as THREE from '../vendor/three-0.188.0/three-wok.min.js';

// near: closer than this (metres from you, to its edge) nothing rests; size: how large (radius / distance) a thing may be and still rest, out of the picture and in it; grass: how much of the usual distance it keeps
// shade: from here nothing but your foe throws a shadow. most: how far the budget may stretch the size in the picture
export const REST = [null, { near: 13, out: .06, in: .024, most: .1, line: 13, grass: .5, shade: 9 }, { near: 11, out: .5, in: .04, most: .26, line: 4, grass: .36, shade: 6 }];
export const GOAL = 108, EASE = 14; // the phone's budget is 120 drawings: above the goal more goes to rest, a good deal below it things come back
const SOFT = .32, LOOK = .25, AGAIN = 1.1; // seconds: to shrink or grow · between two rounds · after a film before the first round back
const KEEP = /^(sky|nature|herd|veil|gathered|combat|spell|fx_|own|feet|homeshell)/;
const BEAST = /^(beast-|visitor)/; // of what has bones only animals, never a person or a friend

export function createQuiet({ scene, camera, nature, seen, calls = () => 0 }) {
  const resting = new Map(), moving = new Map(), c = new THREE.Vector3(), was = new THREE.Matrix4(); let level = 0, wait = 0, grass = 1, calm = 0, off = false, press = 1;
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
  const glows = new Map(), shaded = new Set();
  function spots() { for (const [o, m] of glows) if (!o.layers.mask) o.layers.mask = m; glows.clear(); if (!level) return; scene.traverse(o => { const a = o.geometry?.attributes; if (!o.layers.mask || o.frustumCulled || !a || resting.has(o)) return;
    if (a.iP?.isInstancedBufferAttribute && a.iP.itemSize === 4 && a.iC?.itemSize === 4 || o.isPoints && a.position.count <= 64 && /light/.test(o.name) || o.isInstancedMesh && o.material.isShaderMaterial && o.count <= 64 && /spots/.test(o.name)) glows.set(o, o.layers.mask); }); }
  function shines(o) {
    const g = o.geometry, a = g.attributes, e = o.matrixWorld.elements, at = (x, y, z, r) => seen(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], r);
    if (a.iP) { const P = a.iP.array, C = a.iC.array, n = Math.min(g.instanceCount, a.iP.count); for (let i = 0; i < n * 4; i += 4) if (C[i + 3] > .003 && at(P[i], P[i + 1], P[i + 2], P[i + 3] * 1.5 + 5)) return true; return false; }
    if (o.isPoints) { const P = a.position; for (let i = 0; i < P.count; i++) if (at(P.getX(i), P.getY(i), P.getZ(i), 3)) return true; return false; }
    const M = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { const k = i * 16; if (at(M[k + 12], M[k + 13], M[k + 14], 4)) return true; } return false;
  }
  function light() { for (const o of shaded) o.castShadow = true; shaded.clear(); }
  function round(me, foes) { // who may rest now
    const L = REST[level], n = calls(); press = n > GOAL ? Math.min(L.most / L.in, press * 1.4) : n < GOAL - EASE ? Math.max(1, press / 1.12) : Math.min(L.most / L.in, press); const inside = L.in * press;
    for (const o of [...resting.keys()]) { const r = ball(o), d = Math.hypot(c.x - me.x, c.z - me.z), line = /^line/.test(o.name) && !o.isSkinnedMesh, size = r / Math.max(1, c.distanceTo(camera.position)), there = seen(c.x, c.y, c.z, r * 1.15 + .3); // you came closer, or there is room again
      if (line ? d < L.line - 1 : d - r < L.near - 2 || size > (there ? inside : Math.max(L.out, inside)) * 1.35) wake(o, there); }
    scene.traverseVisible(o => {
      if (!o.layers.mask) return; const good = may(o); if (!good && !(o.isSkinnedMesh && o.castShadow)) return; const r = ball(o), d = Math.hypot(c.x - me.x, c.z - me.z);
      if (L.shade && o.castShadow && d > L.shade + Math.min(r, 6)) { let foe = false; for (let n = o; n && n !== scene; n = n.parent) if (foes?.has(n)) foe = true; if (!foe) { o.castShadow = false; shaded.add(o); } }
      if (!good) return; const line = !o.isSkinnedMesh && /^line/.test(o.name); if (line ? d < L.line : d - r < L.near) return;
      if (o.isSkinnedMesh) { if (d > 300) { if (level > 1 && !seen(c.x, c.y, c.z, r)) sleep(o); return; } if (level < 2 || d < 18) return; let wild = false; for (let n = o; n && n !== scene; n = n.parent) { if (foes?.has(n)) return; if (BEAST.test(n.name)) wild = true; } if (!wild) return; }
      const size = r / Math.max(1, c.distanceTo(camera.position)), there = seen(c.x, c.y, c.z, r * 1.15 + .3);
      if (line || size < (there ? inside : Math.max(L.out, inside))) { if (there) shrink(o, 1, 0); else sleep(o); } });
  }
  function back(all) { // out of the picture at once, in the picture it grows
    for (const o of [...resting.keys()]) { const r = ball(o), there = seen(c.x, c.y, c.z, r * 1.15 + .3); if (!there) wake(o); else if (all) wake(o, true); }
    for (const [, q] of moving) q.to = 1;
  }
  return {
    get resting() { return resting.size; }, get level() { return level; }, get off() { return off; }, set off(v) { off = v; },
    step(dt, want, me, foes) {
      if (off) want = 0; const down = want < level; if (want !== level) { level = want; if (level < 2) light(); spots(); wait = 0; calm = down ? AGAIN : 0; }
      if (!level) press = 1; const g = level ? REST[level].grass : 1; if (grass !== g) { grass += (g - grass) * (1 - Math.exp(-(g < grass ? 7 : 2.2) * dt)); if (Math.abs(g - grass) < .004) grass = g; nature.rest = grass; }
      for (const [o, q] of moving) { q.k = q.to > q.k ? Math.min(1, q.k + dt / SOFT) : Math.max(0, q.k - dt / SOFT); if (q.k === q.to) { if (q.to) still(o); else sleep(o); } }
      for (const [o, m] of glows) o.layers.mask = shines(o) ? m : 0;
      calm = Math.max(0, calm - dt); if ((wait -= dt) > 0) return; wait = LOOK;
      if (!level) { if (resting.size || moving.size) back(calm <= 0); return; }
      if (calm > 0) { back(false); return; } round(me, foes);
    },
    clear() { for (const o of [...resting.keys()]) wake(o); for (const o of [...moving.keys()]) still(o); light(); level = 0; press = 1; spots(); grass = 1; nature.rest = 1; wait = 0; },
  };
}
