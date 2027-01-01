// THE MIRROR SEA. When the duel begins, the court opens: what stood round it sinks away, and the two of you fight on a round floor in the middle of a wide still sea, as it lay
// there before the school drowned. A low sun, rose and blue, the last ruins far out. One thin shell just outside the columns, drawn first: whatever lies behind it costs nothing any more.
// What you see on it goes by the way you look, so it is as far away as a horizon. Only for who fights in the court; from outside the land is as it was.
import * as T from '../../../vendor/three-0.188.0/three-wok.min.js';
import { COURT } from '../../places/skerry_court.js';
const { min, max, sin, cos } = Math;
export const SEA = { r: 16.45, sun: 3.95, high: .15, in: .9, out: .7 }, TALL = 2.2; // TALL: how much higher than wide the shell is
export { over }; // sun: where it stands (radians from +z) and how high; in, out: seconds
// Once it stands, nothing of the land behind it can be seen: then it is not drawn either, and the fight costs the phone less than half. Only for the length of a picture: everybody's own
// switches stay as they are.
// From high above (the film of an ultimate) you look over it: then the land is there as always, and the court in it.
const over = c => Math.hypot(c.x - COURT.x, (c.y - COURT.y) / TALL, c.z - COURT.z) > SEA.r - .2;
const LAND = /^(sky|skerry|north sea|tide sea|beach|far_|folk|turtle|boat|lt_|gathered|wonders|frost land|palace|alive|d_|discover|feet|flit|dragons|night|finds|habitat|lanterns)/;
function cover(scene) {
  const off = [], kind = new WeakMap(), land = o => { let k = kind.get(o); if (k === undefined && o.children.length) { k = LAND.test(o.name); if (!k && !o.name && o.type === 'Group') { k = true; o.traverse(m => { if (m.isSkinnedMesh || m.isLight) k = false; }); } kind.set(o, !!k); } return k ?? LAND.test(o.name); };
  let on = false; const was = scene.onBeforeRender, then = scene.onAfterRender, back = () => { for (const o of off) o.visible = true; off.length = 0; };
  const before = function (r, s, c, t) { was.call(this, r, s, c, t); if (off.length) back(); if (!on || !c.isPerspectiveCamera || over(c.position)) return; for (const o of scene.children) if (o.visible && (land(o) || /^beast-/.test(o.name) && Math.hypot(o.position.x - COURT.x, o.position.z - COURT.z) > SEA.r + 1)) { o.visible = false; off.push(o); } }, after = function (r, s, c) { back(); then.call(this, r, s, c); };
  scene.onBeforeRender = before; scene.onAfterRender = after;
  return { set on(v) { on = v; }, free() { back(); on = false; if (scene.onBeforeRender === before) scene.onBeforeRender = was; if (scene.onAfterRender === after) scene.onAfterRender = then; } };
}
export function createSea(G, low, scene) {
  let veil = null;
  const U = { open: { value: 0 }, sunAt: { value: new T.Vector3(sin(SEA.sun) * cos(SEA.high), sin(SEA.high), cos(SEA.sun) * cos(SEA.high)) }, seaT: { value: 0 } };
  const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...G.uniforms, ...U }, vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `${G.pars}
varying vec3 vW; uniform float open, seaT; uniform vec3 sunAt;
vec3 L(float r, float g, float b){ return pow(vec3(r, g, b), vec3(2.2)); }
float h1(float x){ return fract(sin(x * 91.7) * 437.5); }
vec3 heaven(vec3 d){ float e = max(d.y, 0.), s = max(dot(d, sunAt), 0.); vec3 c = mix(L(.98, .72, .64), L(.76, .70, .86), smoothstep(0., .16, e)); c = mix(c, L(.40, .60, .86), smoothstep(.10, .62, e)); c = mix(c, L(.20, .40, .72), smoothstep(.5, 1., e));
  float w = atan(d.x, d.z), b = sin(w * 5. + sin(e * 31.) * .7 + seaT * .01) * sin(w * 2.3 - 1. + e * 9.) + .5 * sin(w * 11. + e * 47.); c = mix(c, L(1., .90, .86), smoothstep(.25, 1.25, b) * smoothstep(.02, .12, e) * smoothstep(.62, .22, e) * .62);
  c = mix(c, vec3(.010, .022, .060) + vec3(.02, .05, .09) * (1. - smoothstep(0., .4, e)), skNight * .94); vec3 g = mix(vec3(1., .60, .34), vec3(.5, .7, 1.), skNight); c += g * (.13 * pow(s, 7.) + .42 * pow(s, 80.)) * (1. - .5 * skNight) + mix(vec3(1., .86, .62), vec3(.8, .9, 1.), skNight) * 1.5 * smoothstep(.9982, .9989, s); return c; }
float ruins(vec3 d, float e){ float w = atan(d.x, d.z), a = 0.; for (int i = 0; i < ${low ? 7 : 9}; i++) { float f = float(i), at = -3. + f * ${low ? '.86' : '.67'} + .3 * h1(f + 3.), x = abs(w - at), W = .035 + .06 * h1(f + 7.), H = .035 + .075 * h1(f + 1.); float top = H * (1. - .35 * step(.45, fract((w - at) * 31. + h1(f)))); float q = smoothstep(.002, 0., x - W) * smoothstep(.002, 0., e - top);
    float hole = smoothstep(.003, 0., length(vec2(mod(w - at + W, W * .9) - W * .45, max(0., e - H * .38) * 1.1)) - W * .27); q *= 1. - hole * step(.4, h1(f + 11.)); q = max(q, smoothstep(.0016, 0., abs(w - at - W * 1.9) - .006) * smoothstep(.002, 0., e - H * 1.5)); a = max(a, q * (.45 + .4 * h1(f + 5.))); } return a; }
vec3 view(vec3 d){ vec3 c = heaven(d); float r = ruins(d, d.y); vec3 far = mix(heaven(normalize(vec3(d.x, .03, d.z))), mix(L(.52, .55, .72), vec3(.02, .03, .06), skNight), .55); return mix(c, far, r); }
void main(){ if (length((cameraPosition - vec3(${COURT.x.toFixed(2)}, ${COURT.y.toFixed(2)}, ${COURT.z.toFixed(2)})) / vec3(1., ${TALL.toFixed(1)}, 1.)) > ${(SEA.r - .2).toFixed(2)}) discard; if (open < .999) { float k = fract(sin(dot(floor(vW * 9.), vec3(12.99, 78.23, 37.72))) * 43758.5) * .35 + .65 * clamp((vW.y - ${COURT.y.toFixed(2)}) / 15., 0., 1.); if (k > open * 1.02) discard; }
  vec3 d = normalize(vW - cameraPosition), c; if (d.y > 0.) c = view(d); else { float t = min(900., (cameraPosition.y - ${(COURT.y - .25).toFixed(2)}) / max(1e-4, -d.y)); vec2 p = cameraPosition.xz + d.xz * t; float q = 1. / (1. + t * .05);
    vec2 n = vec2(sin(p.x * .9 + p.y * .5 + seaT * .9) + .6 * sin(p.y * 2.1 - p.x * .7 - seaT * 1.3), cos(p.y * .8 - p.x * .4 - seaT * .7) + .6 * sin(p.x * 2.4 + seaT * 1.1)) * (.012 + .03 * q); vec3 r = normalize(vec3(d.x + n.x, -d.y + .012 + abs(n.y) * .5, d.z + n.y)); float f = pow(1. - min(1., -d.y), 4.);
    c = mix(mix(L(.30, .55, .62), vec3(.008, .02, .035), skNight), view(r), .30 + .66 * f); float s = max(dot(normalize(vec3(r.x, r.y * .55 + sunAt.y * .45, r.z)), sunAt), 0.); c += mix(vec3(1., .74, .48), vec3(.5, .66, .9), skNight) * (.55 * pow(s, 160.) + .16 * pow(s, 18.)) * (.55 + .45 * sin(p.x * 3.1 + p.y * 2.3 + seaT * 2.)); }
  gl_FragColor = vec4(c, 1.); ${G.end} }` });
  const a = new T.SphereGeometry(SEA.r, low ? 28 : 40, low ? 10 : 14, 0, Math.PI * 2, 0, Math.PI / 2 + .06).scale(1, TALL, 1).translate(COURT.x, COURT.y, COURT.z), b = new T.RingGeometry(COURT.r + .28, SEA.r, low ? 40 : 64, 1).rotateX(-Math.PI / 2).translate(COURT.x, COURT.y + .06, COURT.z);
  const shell = new T.Mesh(a, mat), edge = new T.Mesh(b, mat), root = new T.Group(); for (const m of [shell, edge]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = -20; m.name = 'court sea'; root.add(m); } root.visible = false; let want = 0;
  return { root, get k() { return U.open.value; }, uniform: U.open, open(on) { want = on; },
    // near: you stand close to it, so its paint is made before it is needed
    update(dt, near) { U.seaT.value += dt; const o = U.open; o.value = want ? min(1, max(.001, o.value) + dt / SEA.in) : max(0, o.value - dt / SEA.out); root.visible = want > 0 || o.value > 0 || near === 'soon'; if (o.value >= 1 && want) (veil ||= cover(scene)).on = true; else if (veil) { veil.free(); veil = null; } }, dispose() { veil?.free(); a.dispose(); b.dispose(); mat.dispose(); } };
}
