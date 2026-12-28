// See-through doubles of yourself: a figure of cold light in the pose you had at that moment, or one that runs along beside you.
//   const D = createDoubles(kit, most)      D.leave({ life, color, k }) : stays where you were · D.beside(dx, dy, dz, color, k) : this picture only
// Each is your own light far figure (you.away) with bones of its own, so it costs one thing to draw and nothing to load.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
const vertexShader = `
#include <common>
#include <skinning_pars_vertex>
varying vec3 vN; varying vec3 vP;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const fragmentShader = `
uniform vec3 color; uniform float k; varying vec3 vN; varying vec3 vP;
void main(){
  float rim = pow(1. - abs(dot(normalize(vN), normalize(cameraPosition - vP))), 1.6);
  float line = .85 + .15 * sin(vP.y * 46.);
  gl_FragColor = vec4(mix(color, vec3(1.), rim * .6), 1.);
  #include <colorspace_fragment>
  float a = k * (.34 + .66 * rim) * line; gl_FragColor = vec4(gl_FragColor.rgb * a, a * .68);
}`;
const light = () => new T.ShaderMaterial({ uniforms: { color: { value: new T.Color() }, k: { value: 0 } }, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
export function doublePaint() { const g = new T.BufferGeometry(), A = { position: 3, normal: 3, skinIndex: 4, skinWeight: 4 }; for (const k in A) g.setAttribute(k, new T.BufferAttribute(new Float32Array(A[k] * 3), A[k])); return new T.SkinnedMesh(g, light()); } // its paint only, for a film that makes it ready (finale_49.js)
export function createDoubles(kit, most = 8) {
  const list = [], M = new T.Matrix4(), R = new T.Matrix4(), none = new T.Matrix4(); let next = 0;
  function make() {
    const mat = light();
    const m = new T.SkinnedMesh(kit.you.away.geometry, mat); m.name = 'spell-double'; m.frustumCulled = false; m.boundingSphere = new T.Sphere(); m.renderOrder = 6; m.userData.first = true; m.visible = false; m.bindMode = T.DetachedBindMode; kit.scene.add(m);
    return { m, left: 0, life: 1, k: 1, bones: null, of: null };
  }
  function take(d, dx = 0, dy = 0, dz = 0, round = 0) { // the pose of this moment, moved so far and turned (round: radians)
    const S = kit.you.skeleton; if (d.of !== S) { d.of = S; d.bones = S.bones.map(() => ({ matrixWorld: new T.Matrix4() })); d.m.skeleton?.dispose?.(); d.m.bind(new T.Skeleton(d.bones, S.boneInverses), none); }
    if (d.m.geometry !== kit.you.away.geometry) d.m.geometry = kit.you.away.geometry;
    kit.you.root.updateMatrixWorld(true); M.makeTranslation(dx, dy, dz); if (round) { const p = kit.you.root.position; M.setPosition(p.x + dx, p.y + dy, p.z + dz).multiply(R.makeRotationY(round)).multiply(R.makeTranslation(-p.x, -p.y, -p.z)); } S.bones.forEach((b, i) => d.bones[i].matrixWorld.multiplyMatrices(M, b.matrixWorld));
  }
  const ready = () => kit.you.away?.geometry && kit.you.skeleton && kit.you.root;
  const one = i => list[i] ||= make();
  return {
    warm() { if (!list.some(Boolean) && ready()) one(most); }, // made before it is needed: a new thing is only shown when its paint is ready
    leave({ life = .8, color = 0x7fd4ff, k = 1, dx = 0, dy = 0, dz = 0 } = {}) { if (!ready()) return; const d = one(next++ % (kit.low ? Math.min(5, most) : most)); take(d, dx, dy, dz); d.left = d.life = life; d.k = k; d.m.material.uniforms.color.value.set(kit.dye ? kit.dye(color) : color); },
    beside(dx, dy, dz, color, k, round) { if (!ready()) return; const d = one(most); take(d, dx, dy, dz, round); d.left = d.life = .001; d.now = true; d.k = k; d.m.material.uniforms.color.value.set(kit.dye ? kit.dye(color) : color); },
    step(dt) { for (const d of list) { if (!d) continue; const on = d.now || d.left > 0; d.m.visible = on && d.k > .01; d.m.material.uniforms.k.value = d.now ? d.k : d.k * Math.min(1, d.left / d.life * 1.6); if (d.now) { d.now = false; d.left = 0; } else d.left -= dt; } },
    clear() { for (const d of list) if (d) { d.left = 0; d.now = false; d.m.visible = false; } },
    dispose() { for (const d of list) if (d) { d.m.removeFromParent(); d.m.skeleton?.dispose?.(); d.m.material.dispose(); } list.length = 0; },
  };
}
