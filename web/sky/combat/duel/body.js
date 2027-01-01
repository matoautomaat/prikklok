// SIVARRE as a body the rest of the game can hold, in the same way as the beasts of echo/beasts (place, fade, do, lookAt ...), on top of rig.js and moves.js.
//   const B = await createDuellist(w);  B.place(x, y, z, yaw)   B.step(dt, { eye, wind, quick })   B.fade(k)   B.clip(name, t)   B.blade(hilt, tip)
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createRig, load, reach } from './rig.js';
import { createMoves } from './moves.js';
import { CLIPS, POSE } from './table.js';

// It is never see-through: it comes and goes in grains of light, from below upward or from above down
function grains(m, u) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (p, r) { was.call(this, p, r); p.uniforms.gone = u.gone; p.uniforms.goneY = u.goneY;
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGone;').replace('#include <project_vertex>', '#include <project_vertex>\n vGone = (modelMatrix * vec4(transformed, 1.)).xyz;');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGone; uniform float gone; uniform vec2 goneY;\nfloat gHash(vec3 q){ return fract(sin(dot(floor(q * 34.), vec3(12.99, 78.23, 37.72))) * 43758.5); }').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float gEdge = 0.;\n if (gone > 0.) { float k = gHash(vGone) * .55 + .45 * clamp((vGone.y - goneY.x) / goneY.y, 0., 1.); if (k < gone * 1.02) discard; gEdge = smoothstep(gone + .10, gone, k); }')
      .replace('#include <premultiplied_alpha_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.72, 1., .96), gEdge * .85);\n#include <premultiplied_alpha_fragment>'); };
  m.customProgramCacheKey = function () { return key.call(this) + 'gone'; }; return m;
}
export async function createDuellist(w) {
  await load(); const rig = createRig(w.look), M = createMoves(rig), root = rig.root, u = { gone: { value: 0 }, goneY: { value: new T.Vector2(0, 4) } }, to = { x: 0, y: 0, z: 0, yaw: 0 };
  grains(rig.paint, u); grains(rig.steel, u); rig.light.userData.full = rig.light.color.clone();
  // what the rest of the game asks of a body: where its chest and its head are
  const names = ['hips', 'chest', 'head', 'hand_r', 'foot_l', 'foot_r'], gp = new Float32Array(names.length * 3), body = { mesh: root, move: { gp, act: new Float32Array(64), gq: new Float32Array(0) }, form: { rig: { by: Object.fromEntries(names.map((k, i) => [k, i])), legs: [], n: names.length }, size: 1, h: 3.8, acts: {}, duel: true, plan: 'two', gait: { type: 'two' } }, mat: {} };
  const B = {
    id: 'sivarre', root, rig, moves: M, body, duel: true, tall: 1, size: 1, h: 3.8, r: 1, veil: 1, in: 1, what: '', time: 0, now: null, flash: 0, gl: 0, clipT: 0, own: 'calm', at: to,
    place(x, y, z, yaw) { to.x = x; to.y = y; to.z = z; to.yaw = yaw; root.position.set(x, y, z); root.rotation.y = yaw; return B; },
    fade(k) { B.veil = k; u.gone.value = 1 - k; const low = B.gone?.[0] ?? to.y - .2; u.goneY.value.set(low, B.gone?.[1] ?? 4.4); rig.light.color.copy(rig.light.userData.full).multiplyScalar(.3 + .7 * k); root.visible = B.hidden ? false : k > .01; rig.meshes.light.visible = k > .6; const shade = k > .5; rig.meshes.body.castShadow = rig.meshes.blade.castShadow = shade; return B; },
    glow(k) { B.gl = k; return B; }, mood: () => B, lookAt: () => B, walk: () => B, scale: () => B, do: () => B, stop: () => B, start: () => B, ink: () => B, touch: null, tick() {}, setSimple: () => B,
    step(dt, o = {}) { M.frame(dt, { ...to, ...o }); let i = 0; for (const k of names) { const p = rig.pos[rig.at[k]]; gp[i++] = p.x; gp[i++] = p.y; gp[i++] = p.z; } return B; },
    clip(name, t) { M.set(name, CLIPS[name] || [[.6, POSE[name] || POSE.guard]], t); return B; },
    blade(hilt, tip) { hilt.copy(rig.S.grip).addScaledVector(rig.S.blade, reach.hilt); tip.copy(rig.S.grip).addScaledVector(rig.S.blade, reach.tip); root.updateMatrixWorld(); root.localToWorld(hilt); root.localToWorld(tip); return B; },
    bone(k, out) { return root.localToWorld(out.copy(rig.pos[rig.at[k]])); },
    fresh() { M.reset(); return B; }, dispose() { root.removeFromParent(); rig.dispose(); },
  };
  return B;
}
