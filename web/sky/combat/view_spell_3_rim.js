// A second skin of light over a body that is already there: yours, that of an animal, or one of mist (the fox). Dark or
// empty in the middle and bright at the edge, so the body stays readable. One program for all of them, one draw each.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';

const VERT = `
#include <common>
#include <skinning_pars_vertex>
attribute vec4 tone;
uniform float push, base, tall;
varying vec3 vN, vE, vW; varying float vH; varying vec4 vTone;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.);
  vec3 n = normalize(mat3(modelMatrix) * objectNormal);
  w.xyz += n * push;
  vN = n; vW = w.xyz; vE = cameraPosition - w.xyz; vH = (w.y - base) / tall; vTone = tone;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
// rim: the light at the edge. Body colour (premultiplied): glow adds light, cover hides what is behind.
const FRAG = `
uniform vec3 edge, core, from; uniform float strength, power, cover, fill, soft, line, hit, time, mist, own, dark;
varying vec3 vN, vE, vW; varying float vH; varying vec4 vTone;
void main(){
  vec3 N = normalize(vN), E = normalize(vE);
  if (!gl_FrontFacing) N = -N;
  float f = pow(1. - clamp(dot(N, E), 0., 1.), power);
  float wave = sin(vW.x * 7. + time * 2.1) * sin(vW.y * 9. - time * 3.4 + vW.z * 5.) ;
  float up = 1. - smoothstep(fill - soft, fill + soft, vH + wave * .035);
  float run = exp(-pow((vH + wave * .025 - fill) * 15., 2.)) * line;
  float side = pow(clamp(dot(N, from), 0., 1.), 2.2) * hit * (.55 + .45 * sin(vH * 46. - time * 30.));
  float a = strength * f * up;
  vec3 light = edge * (a + run * .85 + side) + vec3(1.) * (pow(f, 3.) * strength * up * .55 + run * f * .6 + side * .5);
  float hide = cover * up; vec3 body = core;
  if (own > .5) { // a body of its own: its colours, lit from above, thin near the ground
    float d = .5 + .5 * N.y;
    body = mix(core, vTone.rgb, .8) * (.62 + .6 * d); light += vTone.rgb * vTone.a * 1.1; body = mix(body, core, dark); light *= 1. - .7 * dark;
    float veil = smoothstep(-.05, .32, vH + wave * .09 * mist); hide *= mix(1., veil, mist); light *= mix(1., .35 + .65 * veil, mist);
  }
  gl_FragColor = vec4(body * hide + light, clamp(hide, 0., 1.));
  #include <colorspace_fragment>
}`;
let shared = null, users = 0;
function program() {
  shared ||= new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, toneMapped: false,
    blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
  return shared;
}
const start = () => ({ edge: { value: new T.Color(1, 1, 1) }, core: { value: new T.Color(0, 0, 0) }, from: { value: new T.Vector3(0, 0, 1) }, strength: { value: 0 }, power: { value: 2.2 }, cover: { value: 0 },
  fill: { value: 2 }, soft: { value: .05 }, line: { value: 0 }, hit: { value: 0 }, time: { value: 0 }, mist: { value: 0 }, own: { value: 0 }, dark: { value: 0 }, push: { value: .012 }, base: { value: 0 }, tall: { value: 1.7 } });

// skin(): one mesh that can lie over any skinned body. on(mesh) = whose; the draw range of an animal is that of its body, without its outline.
export function createSkin(scene, name) {
  users++;
  const mat = program().clone(); mat.uniforms = start(); mat.forceSinglePass = true;
  const mesh = new T.SkinnedMesh(EMPTY, mat); mesh.name = name; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 5; mesh.visible = false; mesh.userData.first = true; // compiled before the scenery
  mesh.boundingSphere = new T.Sphere(); // only for the order of drawing: three.js must not work it out from every point of a body that is not its own
  mesh.bind(new T.Skeleton([new T.Bone()]), new T.Matrix4()); mesh.castShadow = mesh.receiveShadow = false; mesh.raycast = () => {};
  const first = mesh.skeleton; scene.add(mesh);
  let of = null, range = null;
  mesh.onBeforeRender = () => { if (range) { const r = range(); if (r) mesh.geometry.setDrawRange(r[0], r[1]); } };
  return { mesh, u: mat.uniforms, get of() { return of; },
    on(body, form = null) { // body: the mesh it lies over; form: the shape of an animal (echo/beasts.js)
      if (of === body) return; of = body;
      if (!body) { mesh.visible = false; mesh.geometry = EMPTY; mesh.skeleton = first; range = null; return; }
      mesh.geometry = body.geometry; mesh.bindMode = body.bindMode; mesh.skeleton = body.skeleton; mesh.bindMatrix.copy(body.bindMatrix); mesh.bindMatrixInverse.copy(body.bindMatrixInverse);
      range = form ? () => form.ranges[0] : null;
    },
    follow() { // after the body has moved
      if (!of) return; of.updateWorldMatrix(true, false); mesh.matrix.copy(of.matrixWorld); mesh.matrixWorldNeedsUpdate = true;
      if (of.bindMode === T.AttachedBindMode) mesh.bindMatrixInverse.copy(of.matrixWorld).invert(); else mesh.bindMatrixInverse.copy(of.bindMatrixInverse);
    },
    dispose() { mesh.removeFromParent(); mesh.geometry = EMPTY; mat.dispose(); first.dispose(); if (!--users) { shared?.dispose(); shared = null; } } };
}
const EMPTY = (() => { const g = new T.BufferGeometry(), z = new Float32Array(9); g.setAttribute('position', new T.BufferAttribute(z, 3)); g.setAttribute('normal', new T.BufferAttribute(z, 3));
  g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(12), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Float32Array(12), 4)); return g; })();
