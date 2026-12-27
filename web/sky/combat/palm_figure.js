// The golden figure of 61 Summon Enlightenment: a calm body on a lotus, a wheel of about a hundred arms and the palms of light that come down. Four things to draw, whatever happens:
// the body, all arms of gold, all palms of light, and the violet sky behind it. The shapes and their picture: assets/spells/golden_body.pack and golden_arm.pack (art/sky/forge/golden.py says what they hold), only fetched by who carries the spell.
//   const G = createFigure(kit)   G.load()   G.near = metres: whatever is further away than this it still stands before (hills, trees, the roof of a cave), and what is nearer stands before it
//   G.show({ x, y, z, yaw, size (metres high), k, lit, sky, glow })   G.arm(M, bend, k)  G.palm(M, bend, k, heat): for this picture   G.done()   G.hide()   G.dispose()
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { WHEEL, armAt } from './palms_when.js';
const V = (...a) => new T.Vector3(...a), MOST = 128, NEAREST = 16; // NEAREST: FILM WEIGHT: on a weak phone the long film draws so many hands of light with their real fingers, the nearest; fifty came down at once and cost 35,000 triangles
export const PACKS = ['body', 'arm'].map(n => new URL(`../assets/spells/golden_${n}.pack`, import.meta.url).href);
const DEPTH = `uniform float near_; vec4 seen(vec3 w, float more) { vec4 v = viewMatrix * vec4(w, 1.), p = projectionMatrix * v; float d = -v.z, n = near_ + more; if (d > n) { float q = n + (d - n) * .012; p.z = (projectionMatrix[2][2] * -q + projectionMatrix[3][2]) / q * p.w; } return p; }`;
// the hand bends back at the wrist: from an open palm that greets you to one that presses flat on the ground
const WRISTS = `uniform float wrist; void bend(inout vec3 o, inout vec3 n, float a) { float k = smoothstep(wrist - .035, wrist + .035, o.y) * a, c = cos(k), s = sin(k), y = o.y - wrist; if (y > -.035) { o = vec3(o.x, wrist + y * c + o.z * s, o.z * c - y * s); n = vec3(n.x, n.y * c + n.z * s, n.z * c - n.y * s); } }`;
const vertexShader = `
uniform mat4 place; varying vec3 vN, vP; varying vec4 vC; varying vec2 vU; varying float vK, vY; attribute vec4 mat; ${DEPTH}
#ifdef ARM
attribute vec3 more; ${WRISTS}
#endif
void main(){ vec3 o = position, n = normal; vC = vec4(1., mat.y, 0., 1.); vU = uv; vY = o.y; // shine of the paint
#ifdef ARM
  bend(o, n, more.x); vK = more.y; mat4 m = instanceMatrix;
#else
  vK = 1.; mat4 m = place;
#endif
  vec4 w = m * vec4(o, 1.); vP = w.xyz; vN = normalize(mat3(m) * n);
#ifdef LIGHT
  vC.b = more.z; gl_Position = seen(w.xyz, 40.);
#else
  gl_Position = seen(w.xyz, 0.);
#endif
}`;
// The painted gold in a light of its own, warm at every hour: a made-up room in its shine (dark below, a warm band at the height of the eyes, pale above), a key light, a violet rim from the sky behind it.
const gold = `
uniform float k, lit, glow; uniform vec3 key; uniform sampler2D map; varying vec3 vN, vP; varying vec4 vC; varying vec2 vU; varying float vK, vY;
void main(){ if (smoothstep(5., 10., distance(cameraPosition, vP)) <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard; /* right before the lens it is not there: no petal in the way when the lens goes back to you */
  vec3 v = normalize(cameraPosition - vP), n = normalize(vN); if (dot(n, v) < 0.) n = -n; vec3 r = reflect(-v, n), paint = texture2D(map, vU).rgb; float up = r.y * .5 + .5, f = pow(1. - max(0., dot(n, v)), 3.), ao = 1., gold = smoothstep(.10, .34, paint.r - paint.b);
#ifdef ARM
  ao = smoothstep(.0, .86, vY) * .70 + .12; // in the middle of the wheel they shade each other
#endif
  float d = max(0., dot(n, key)), s = pow(max(0., dot(r, key)), 22.), room = smoothstep(.12, .55, up) * .5 + smoothstep(.55, .92, up) * .75;
  vec3 c = paint * (vec3(.30, .22, .25) + vec3(.92, .72, .50) * d * d + gold * vec3(.52, .33, .13) * room); c += vec3(1., .80, .42) * s * (.12 + .5 * gold) + vec3(.30, .16, .42) * f * .4;
  c = mix(c * vec3(.42, .22, .16), c, ao); c *= .35 + .8 * lit; c += vec3(1., .66, .24) * glow * (.05 + .5 * f) + vC.b * vec3(1.6, 1.2, .7) * lit;
#ifdef ARM
  float a = clamp(k * vK, 0., 1.);
#else
  float a = clamp(k, 0., 1.);
#endif
  gl_FragColor = vec4(min(c, 1.), 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`;
const light = `
varying vec3 vN, vP; varying vec4 vC; varying float vK, vY; uniform float wrist;
void main(){ vec3 v = normalize(cameraPosition - vP), n = normalize(vN); float f = 1. - abs(dot(n, v)), hand = smoothstep(wrist - .30, wrist + .02, vY), a = vK * (.06 * smoothstep(.0, .5, vY) + hand * .94);
  vec3 c = mix(vec3(1., .56, .13), vec3(1., .88, .56), clamp(vC.b + f * f * .9, 0., 1.)) * (.34 + .55 * f + .45 * vC.b);
  gl_FragColor = vec4(min(c, 1.), 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * .52); }`;
const skyVertex = `varying vec3 vD; ${DEPTH} void main(){ vD = position; gl_Position = seen(cameraPosition + position * 90., 15.); }`;
const skyFragment = `
varying vec3 vD; uniform float sky, glow, time; uniform vec3 to;
float h(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main(){ vec3 d = normalize(vD); float y = d.y, w = sin(d.x * 5. + sin(d.z * 4. + time * .05) * 1.3) * sin(d.z * 6. - d.y * 4. + 1.) * .5 + .5; w = w * w * (.5 + .5 * sin(d.y * 9. + d.x * 3.));
  vec3 c = mix(vec3(.050, .022, .105), vec3(.008, .006, .032), smoothstep(-.05, .75, y)); c += vec3(.085, .028, .15) * w * smoothstep(-.1, .3, y);
  vec3 g = floor(d * 46.), q = fract(d * 46.) - .5; float s = h(g), r = length(q - (vec3(h(g + 3.), h(g + 7.), h(g + 11.)) - .5) * .5); c += smoothstep(.17, .0, r) * step(.86, s) * vec3(.8, .78, 1.) * (.25 + .75 * h(g + 5.)) * (.75 + .25 * sin(time * 2. + s * 90.)) * smoothstep(-.02, .2, y);
  float t = max(0., dot(d, to)); c += vec3(1., .52, .16) * glow * (pow(t, 7.) * .20 + pow(t, 40.) * .38);
  float a = sky * smoothstep(-.42, -.06, y); gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`;
const blend = { transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor, toneMapped: false };

// The near and the light shape of a pack: the same points, each with its own triangles.
const shapes = f => { const all = { position: new T.BufferAttribute(f.P, 3), normal: new T.BufferAttribute(f.N, 3, true), uv: new T.BufferAttribute(f.UV, 2, true), mat: new T.BufferAttribute(f.M, 4, true) }; return f.ranges.slice(0, 2).map(([a, n]) => { const g = new T.BufferGeometry(); for (const k in all) g.setAttribute(k, all[k]); g.setIndex(new T.BufferAttribute(f.I.slice(a, a + n), 1)); return g; }); };

export function createFigure(kit) {
  const own = { place: { value: new T.Matrix4() }, key: { value: V(0, .6, .8) }, to: { value: V(0, 0, 1) }, wrist: { value: .765 }, map: { value: null } }; for (const n of ['k', 'lit', 'glow', 'sky', 'time', 'near_']) own[n] = { value: 0 };
  let coarse = null, slim = null, fine = null, plain = null, body = null, arms = null, rays = null, close = null, dome = null, asked = null, dead = false, a = 0, p = 0; const list = [], q = new T.Quaternion(), Y = V(0, 1, 0), v = V(), s = V();
  const put = (m, order) => { m.name = 'spell-palms'; m.frustumCulled = false; m.renderOrder = order; m.visible = false; m.userData.first = true; m.matrixAutoUpdate = false; kit.scene.add(m); list.push(m); return m; };
  const paint = (fragmentShader, defines, more = {}) => new T.ShaderMaterial({ uniforms: own, defines, vertexShader, fragmentShader, side: T.DoubleSide, depthWrite: true, ...blend, ...more });
  const many = (geo, mat, order) => { const g = geo.clone(), m = new T.InstancedMesh(g, mat, MOST); g.setAttribute('more', new T.InstancedBufferAttribute(new Float32Array(MOST * 3), 3).setUsage(T.DynamicDrawUsage)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.count = 0; return put(m, order); };
  const lay = (mesh, i, M, x, y, z) => { mesh.setMatrixAt(i, M); mesh.geometry.attributes.more.setXYZ(i, x, y, z); };
  const send = (mesh, n) => { mesh.count = n; mesh.visible = n > 0; if (!n) return; for (const [t, k] of [[mesh.instanceMatrix, 16], [mesh.geometry.attributes.more, 3]]) { t.clearUpdateRanges(); t.addUpdateRange(0, n * k); t.needsUpdate = true; } };
  // the nearest hands of light go into a drawing of their own, the last ones of the rest take their places
  const far = new Float32Array(MOST), order = [], one = new T.Matrix4(), nearest = () => {
    const I = rays.instanceMatrix.array, A = rays.geometry.attributes.more.array, E = kit.camera.position; order.length = 0; for (let i = 0; i < p; i++) { far[i] = v.set(I[i * 16 + 12], I[i * 16 + 13], I[i * 16 + 14]).distanceTo(E); order.push(i); }
    order.sort((x, y) => far[x] - far[y]).length = NEAREST; order.sort((x, y) => y - x); order.forEach((i, k) => { lay(close, k, one.fromArray(I, i * 16), A[i * 3], A[i * 3 + 1], A[i * 3 + 2]); const l = p - 1 - k; if (i !== l) { I.copyWithin(i * 16, l * 16, l * 16 + 16); A.copyWithin(i * 3, l * 3, l * 3 + 3); } }); return NEAREST;
  };
  const G = { chest: V(0, .55, -.10), near: 8, get wrist() { return own.wrist.value; }, get ready() { return !!body; }, get meshes() { return list; }, get counts() { return [a, p]; },
    load() { return asked ||= Promise.all([import('../echo/beasts.js'), ...PACKS.map(u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }))]).then(async ([{ readPack }, ...packs]) => {
      const [figure, limb] = packs.map(b => readPack(new Uint8Array(b))[1]), picture = await createImageBitmap(new Blob([figure.web], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); if (dead) return picture.close(); // both packs hold the same picture
      const map = own.map.value = new T.Texture(picture); map.flipY = false; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true; const [near, far] = shapes(figure.geo), [hand, light_] = shapes(limb.geo);
      dome = put(new T.Mesh(new T.SphereGeometry(1, 24, 14), new T.ShaderMaterial({ uniforms: own, vertexShader: skyVertex, fragmentShader: skyFragment, side: T.BackSide, depthWrite: false, ...blend })), 4);
      arms = many(kit.low ? light_ : hand, paint(gold, { ARM: 1 }), 5); fine = near; plain = kit.low ? far : near; body = put(new T.Mesh(fine, paint(gold, {})), 5); rays = many(kit.low ? light_ : hand, paint(light, { ARM: 1, LIGHT: 1 }, { depthWrite: false }), 6); coarse = slim = rays.geometry; if (kit.low) { slim = hand.clone(); slim.setAttribute('more', coarse.attributes.more); close = many(hand, rays.material, 6); } // in the long film the hands of light come close: there with their real fingers
    }).catch(e => { asked = null; if (!dead) console.warn('the golden figure did not come', e?.message || e); }); },
    show(o) { a = p = 0; if (body) { body.geometry = o.plain ? plain : fine; rays.geometry = o.slim ? slim : coarse; } G.x = o.x; G.y = o.y; G.z = o.z; G.yaw = o.yaw; G.size = o.size; own.place.value.compose(v.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.yaw), s.setScalar(o.size)); own.k.value = o.k; own.lit.value = o.lit; own.sky.value = o.sky; own.glow.value = o.glow; own.time.value = o.time || 0; own.near_.value = G.near;
      own.key.value.set(-.35, .75, .8).applyQuaternion(q).normalize(); own.to.value.copy(v).setY(o.y + o.size * .72).sub(kit.camera.position).normalize(); },
    spot(out, x, y, z) { return out.set(x, y, z).applyMatrix4(own.place.value); }, // a place on the figure, in its heights
    arm(M, bend = 0, k = 1) { if (arms && a < MOST) lay(arms, a++, M, bend, k, 0); }, palm(M, bend = 0, k = 1, heat = 0) { if (rays && p < MOST) lay(rays, p++, M, bend, k, heat); },
    done() { if (!body) return;  body.visible = own.k.value > .01; dome.visible = own.sky.value > .01; send(arms, own.k.value > .01 ? a : 0); const n = close && rays.geometry === slim && p > NEAREST ? nearest() : 0; if (n) rays.geometry = coarse; if (close) send(close, n); send(rays, p - n); },
    hide() { for (const m of list) m.visible = false; a = p = 0; },
    dispose() { dead = true; for (const m of list) { m.removeFromParent(); m.material.dispose(); if (m.isInstancedMesh || m === dome) m.geometry.dispose(); m.dispose?.(); } list.length = 0; fine?.dispose(); plain?.dispose(); coarse?.dispose(); slim?.dispose(); own.map.value?.image?.close?.(); own.map.value?.dispose(); own.map.value = null; body = arms = rays = close = dome = null; } };
  return G;
}

// ------------------------------------------------------------ how its arms stand: the same for your own and for a friend's (echo/mates_palms.js)
const { sin, cos, PI } = Math, a = V(), b = V(), c = V(), d = V(), f = V(), X = V(), Y = V(), Z = V(), up = V(0, 1, 0), M = new T.Matrix4(), one = {};
// One hand from above, flat on the ground at `at`, y metres over it, fingers towards h. solid: the gold arm, else a palm of light.
export function pressPalm(G, at, h, L, lean, y, solid, k, heat = 0) {
  f.set(sin(h), 0, cos(h)); Y.copy(up).multiplyScalar(-cos(lean)).addScaledVector(f, sin(lean)); Z.copy(f).multiplyScalar(-cos(lean)).addScaledVector(up, -sin(lean)); X.crossVectors(Y, Z);
  a.copy(at).addScaledVector(f, -.10 * L); a.y += y + .02 * L; a.addScaledVector(Y, -G.wrist * L); M.makeBasis(X, Y, Z).scale(b.setScalar(L)).setPosition(a); if (solid) G.arm(M, PI / 2 - lean, k); else G.palm(M, PI / 2 - lean, k, heat);
}
// The wheel at t (palms_when.js). ghosts: every so-manieth arm leaves two of light behind it while it opens; 0: none.
export function turnWheel(G, s, t, B, yaw, ghosts = 0) {
  if (s.k < .02) return; const S = G.size;
  for (let i = 0; i < WHEEL.length; i++) { const w = WHEEL[i]; for (let g = 0; g < 3; g++) {
    if (g && (!ghosts || i % ghosts || t > B.arms[1])) break; const q = armAt(w, t - g * .075, B, one); if (!q) break; const n = q.turn + .012 * sin(t * 1.3 + w.turn * 3) + .05 * s.all * sin(w.turn * 2), sx = w.side * sin(n), cx = cos(n);
    G.spot(c, G.chest.x + sx * .055, G.chest.y + cx * .055, G.chest.z - w.back); d.set(sin(yaw), 0, cos(yaw)); X.set(d.z, 0, -d.x); Y.copy(X).multiplyScalar(sx).addScaledVector(up, cx).addScaledVector(d, w.bow).normalize(); Z.copy(d).addScaledVector(Y, -d.dot(Y)).normalize(); X.crossVectors(Y, Z); if (w.side < 0) X.negate(); // the arm of the pack is a left one
    M.makeBasis(X, Y, Z).scale(b.setScalar(w.long * q.long * S * (1 + .05 * s.all))).setPosition(c); if (g) G.palm(M, .15, .5 * q.k * s.k / g, .2); else G.arm(M, .15 + .12 * s.all, q.k);
  } }
}
