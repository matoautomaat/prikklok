// SIVARRE as a body the rest of the game can hold, in the same way as the beasts of echo/beasts (place, fade, do, lookAt ...), on top of rig.js and moves.js.
//   const B = await createDuellist(w);  B.place(x, y, z, yaw)   B.step(dt, { eye, wind, quick })   B.fade(k)   B.clip(name, t)   B.blade(hilt, tip)
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { createRig, load, reach } from './rig.js';
import { createMoves } from './moves.js';
import { CLIPS, FLASH, POSE } from './table.js';

// It is never see-through: it comes and goes in grains of light, from below upward or from above down
function grains(m, u) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (p, r) { was.call(this, p, r); p.uniforms.gone = u.gone; p.uniforms.goneY = u.goneY; p.uniforms.lit = u.lit; p.uniforms.crack = u.crack; p.uniforms.mask = u.mask; p.uniforms.maskY = u.maskY;
    p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGone, vSkin;').replace('#include <project_vertex>', '#include <project_vertex>\n vGone = (modelMatrix * vec4(transformed, 1.)).xyz; vSkin = position;');
    p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGone, vSkin; uniform float gone, lit, crack, mask; uniform vec2 goneY; uniform float maskY;\nfloat gCell(vec3 x){ vec3 i = floor(x), f = fract(x); float a = 9., b = 9.; for (int k = 0; k < 8; k++) { vec3 o = vec3(float(k & 1), float((k >> 1) & 1), float(k >> 2)) + step(.5, f) - 1., h = fract(sin(vec3(dot(i + o, vec3(127.1, 311.7, 74.7)), dot(i + o, vec3(269.5, 183.3, 246.1)), dot(i + o, vec3(113.5, 271.9, 124.6)))) * 43758.5); float d = length(o + h - f); if (d < a) { b = a; a = d; } else b = min(b, d); } return b - a; }\nfloat gSoft(vec3 q){ return .5 + .5 * sin(q.x * 5.1 + 1.7 * sin(q.y * 4.3)) * sin(q.y * 4.7 + 1.3 * sin(q.z * 5.9)) * cos(q.z * 3.9 + q.x * 2.); }\nfloat gHash(vec3 q){ return fract(sin(dot(floor(q * 34.), vec3(12.99, 78.23, 37.72))) * 43758.5); }').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n float gEdge = 0.;\n if (gone > 0.) { float k = gHash(vGone) * .55 + .45 * clamp((vGone.y - goneY.x) / goneY.y, 0., 1.); if (k < gone * 1.02) discard; gEdge = smoothstep(gone + .10, gone, k); }')
      .replace('#include <premultiplied_alpha_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.72, 1., .96), gEdge * .85);\n if (lit > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * .45 + vec3(.50, .62, .72), smoothstep(0., .5, lit * 1.5 - gSoft(vSkin) * .9 * (1. - lit)) * min(1., lit * 1.5));\n if (crack > 0. || mask > 0.) { float h = smoothstep(maskY - .46, maskY - .40, vSkin.y) * smoothstep(maskY + .03, maskY - .03, vSkin.y) * smoothstep(-.02, .04, vSkin.z), c = gCell(vSkin * mix(3.1, 5.2, h)), g = max(smoothstep(.11, .0, c) * smoothstep(0., .25, crack * 1.25 - gSoft(vSkin * .6) * .9), h * smoothstep(.07, .0, c) * step((maskY - vSkin.y) / .46, mask) * step(.001, mask)); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.02, .11, .17), h * smoothstep(.13, .05, c) * step((maskY - vSkin.y) / .46, mask) * .9); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.50, .74, .86), .55 * smoothstep(.3, 1., crack)); gl_FragColor.rgb += vec3(.55, .95, 1.) * g * (.6 + 1.0 * crack); }\n#include <premultiplied_alpha_fragment>'); };
  m.customProgramCacheKey = function () { return key.call(this) + 'gone4'; }; return m;
}
export async function createDuellist(w) {
  await load(); const rig = createRig(w.look), M = createMoves(rig), root = rig.root, u = { gone: { value: 0 }, goneY: { value: new T.Vector2(0, 4) }, lit: { value: 0 }, crack: { value: 0 }, mask: { value: 0 }, maskY: { value: 3 } }; let lit = 0, strong = 0, to = { x: 0, y: 0, z: 0, yaw: 0 };
  rig.meshes.body.geometry.computeBoundingBox(); u.maskY.value = rig.meshes.body.geometry.boundingBox.max.y - .30; grains(rig.paint, u); grains(rig.steel, u); rig.light.userData.full = rig.light.color.clone();
  // what the rest of the game asks of a body: where its chest and its head are
  const names = ['hips', 'chest', 'head', 'hand_r', 'foot_l', 'foot_r'], gp = new Float32Array(names.length * 3), body = { mesh: root, move: { gp, act: new Float32Array(64), gq: new Float32Array(0) }, form: { rig: { by: Object.fromEntries(names.map((k, i) => [k, i])), legs: [], n: names.length }, size: 1, h: 3.8, acts: {}, duel: true, plan: 'two', gait: { type: 'two' } }, mat: {} };
  const B = {
    id: 'sivarre', root, rig, moves: M, body, duel: true, tall: 1, size: 1, h: 3.8, r: 1, veil: 1, in: 1, what: '', time: 0, now: null, flash: 0, gl: 0, clipT: 0, own: 'calm', at: to,
    place(x, y, z, yaw) { to.x = x; to.y = y; to.z = z; to.yaw = yaw; root.position.set(x, y, z); root.rotation.y = yaw; return B; },
    fade(k) { B.veil = k; u.gone.value = 1 - k; const low = B.gone?.[0] ?? to.y - .2; u.goneY.value.set(low, B.gone?.[1] ?? 4.4); rig.light.color.copy(rig.light.userData.full).multiplyScalar(.3 + .7 * k); root.visible = B.hidden ? false : k > .01; rig.meshes.light.visible = k > .6; const shade = k > .5; rig.meshes.body.castShadow = rig.meshes.blade.castShadow = shade; return B; },
    lit(k) { lit = FLASH.time; strong = k; }, crack(mask, k) { u.mask.value = mask; u.crack.value = k; }, // a hit; and the cracks in the glass at the end
    glow(k) { B.gl = k; return B; }, mood: () => B, lookAt: () => B, walk: () => B, scale: () => B, do: () => B, stop: () => B, start: () => B, ink: () => B, touch: null, tick() {}, setSimple: () => B,
    step(dt, o = {}) { lit = Math.max(0, lit - dt); u.lit.value = strong * Math.min(1, lit / FLASH.time * 1.25); M.frame(dt, { ...to, ...o }); let i = 0; for (const k of names) { const p = rig.pos[rig.at[k]]; gp[i++] = p.x; gp[i++] = p.y; gp[i++] = p.z; } return B; },
    clip(name, t) { M.set(name, CLIPS[name] || [[.6, POSE[name] || POSE.guard]], t); return B; },
    blade(hilt, tip) { hilt.copy(rig.S.grip).addScaledVector(rig.S.blade, reach.hilt); tip.copy(rig.S.grip).addScaledVector(rig.S.blade, reach.tip); root.updateMatrixWorld(); root.localToWorld(hilt); root.localToWorld(tip); return B; },
    bone(k, out) { return root.localToWorld(out.copy(rig.pos[rig.at[k]])); },
    fresh() { M.reset(); return B; }, dispose() { root.removeFromParent(); rig.dispose(); },
  };
  return B;
}
