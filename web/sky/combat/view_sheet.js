// One large sheet over the whole picture, behind you and the ones you fight: the world is gone, only you, they and what you draw are left. Then it burns away, from lines or places
// on the screen, and the world stands behind it again. For Hot Lines (60); whoever wants the world away for a moment can use it. One thing to draw, and nothing is made in a fight.
//   const S = createSheet(kit);   S.step({ cover, burn, look }, bodies)   every picture; nothing for so long: S.step(null)
//     cover: 0..1, how far it has run in from `from` (a place on the screen, -1..1) · burn: seconds since the fire began, or -1 · look: { deep, high, rim, hot, white }: colours, 0xrrggbb
//   S.fire(lines, at): where the fire starts. lines: [[x, y, x, y, ...] on the screen, 0..1], at: seconds after the beginning for each of them, speed: heights of the screen a second
// How: it is painted after everything that is solid, over everything, and lays itself close before the lens in the depth. What may stand on it is painted after that, in a thin slice of
// the depth that is closer still (gl.depthRange). So no body is drawn twice.
const W = 80, H = 40, LONG = 1.6; // the paper on which the hour of the fire is written; seconds that fit in it
const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2., -.96, 1.); }';
const fragmentShader = `
uniform sampler2D hour; uniform vec3 deep, high, rim, hot, white; uniform vec2 from; uniform float cover, burn, wide; varying vec2 vUv;
float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float soft(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }
void main(){
  vec2 q = vec2(vUv.x * wide, vUv.y); float n = soft(q * 9.) * .62 + soft(q * 27.) * .38;
  float run = cover * (length(vec2(wide, 1.)) + .5) - distance(q, vec2(from.x * wide, from.y)) - (n - .5) * .34; // it runs in like ink on wet paper
  if (run < 0.) discard;
  float left = 9.; if (burn >= 0.) { left = texture2D(hour, vUv).r * ${LONG.toFixed(1)} + (n - .5) * .13 - burn; if (left < 0.) discard; }
  float d = distance(q, vec2(wide * .5, .46)); vec3 c = mix(high, deep, smoothstep(.1, .95, d)); c *= 1. + (n - .5) * .16;
  c = mix(c, mix(deep, rim, .25), smoothstep(.05, .0, run));
  float char_ = smoothstep(.17, .035, left); c = mix(c, rim * .12, char_ * .55); // black before the fire
  float e = smoothstep(.05, .012, left); c = mix(c, rim, e); c = mix(c, hot, smoothstep(.028, .008, left)); c = mix(c, white, smoothstep(.013, .002, left));
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;
// Is the last corner under the ink? The same sum as `run` in the shader, with its roughest edge (.17) and its glowing rim (.05): from there on nobody sees the world, long before cover is 1.
export const covers = (cover, from, wide) => cover >= 1 || cover * (Math.hypot(wide, 1) + .5) > Math.hypot(Math.max(from.x, 1 - from.x) * wide, Math.max(from.y, 1 - from.y)) + .22;
const ONLY = 1 << 29; // the layer of what can still be seen while the sheet is whole
const FRONT = 60; // painted last of all that is solid
export function createSheet(kit) {
  const T = kit.T, data = new Uint8Array(W * H).fill(255); if (!T?.Mesh || !kit.scene) return { step() {}, fire() {}, clear() {}, dispose() {}, get on() { return false; } }; // the tests have no paper
  const when = new Float32Array(W * H), hour = new T.DataTexture(data, W, H, T.RedFormat); hour.minFilter = hour.magFilter = T.LinearFilter; hour.needsUpdate = true;
  const col = v => new T.Color(v), U = { hour: { value: hour }, deep: { value: col(0) }, high: { value: col(0) }, rim: { value: col(0) }, hot: { value: col(0) }, white: { value: col(0) }, from: { value: new T.Vector2(.5, .5) }, cover: { value: 0 }, burn: { value: -1 }, wide: { value: 1 } };
  const mat = new T.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, depthTest: true, depthFunc: T.AlwaysDepth, depthWrite: true, toneMapped: false, fog: false }), mesh = new T.Mesh(new T.PlaneGeometry(1, 1), mat);
  mesh.name = 'spell-sheet'; mesh.frustumCulled = false; mesh.renderOrder = FRONT; mesh.visible = false; mesh.userData.first = true; kit.scene.add(mesh);
  const near = r => r.getContext().depthRange(0, .012), far = r => r.getContext().depthRange(0, 1), held = new Map(); let mark = 0;
  function hold(o) { // this one stands on the sheet
    if (!o?.isMesh && !o?.isSprite) return; if (o.layers.mask) o.layers.mask |= ONLY; const was = held.get(o); if (was) { was.mark = mark; return; }
    const q = { mark, order: o.renderOrder, before: Object.hasOwn(o, 'onBeforeRender') ? o.onBeforeRender : null, after: Object.hasOwn(o, 'onAfterRender') ? o.onAfterRender : null }; held.set(o, q);
    if (o.material?.transparent !== true) o.renderOrder = FRONT + 1 + max0(q.order); o.onBeforeRender = function (...a) { q.before?.apply(this, a); near(a[0]); }; o.onAfterRender = function (...a) { far(a[0]); q.after?.apply(this, a); };
  }
  const max0 = n => Math.max(0, Math.min(20, n || 0)), letGo = (o, q) => { o.layers.mask &= ~ONLY; if (o.renderOrder >= FRONT) o.renderOrder = q.order; if (q.before) o.onBeforeRender = q.before; else delete o.onBeforeRender; if (q.after) o.onAfterRender = q.after; else delete o.onAfterRender; held.delete(o); };
  const free = () => { for (const [o, q] of held) letGo(o, q); };
  // While the sheet is whole nobody sees the world: then it is not drawn either. Only inside the drawing itself, so nothing else ever finds the lens like this; the shadows stay as they were.
  let whole = false, lamps = false, kept = null; const own = { before: kit.scene.onBeforeRender, after: kit.scene.onAfterRender };
  const before = function (gl, scene, camera, ...a) { own.before?.call(this, gl, scene, camera, ...a); if (whole && mesh.visible && camera === kit.camera && !kept) { const m = gl.shadowMap; kept = [camera.layers.mask, m.autoUpdate, m.needsUpdate]; camera.layers.mask = ONLY; m.autoUpdate = m.needsUpdate = false; } };
  const after = function (gl, scene, camera, ...a) { if (kept && camera === kit.camera) { [camera.layers.mask, gl.shadowMap.autoUpdate, gl.shadowMap.needsUpdate] = kept; kept = null; } own.after?.call(this, gl, scene, camera, ...a); };
  kit.scene.onBeforeRender = before; kit.scene.onAfterRender = after; mesh.layers.enable(29);
  return {
    get on() { return mesh.visible; }, mesh,
    fire(lines, at, speed = 1.3, end = .72) { // end: then it is all gone, however far the last corner
      const a = kit.camera.aspect || 1; let o = 0, most = 0; const half = end / 2;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++, o++) { const x = (i + .5) / W * a, y = (j + .5) / H; let best = LONG;
        for (let l = 0; l < lines.length; l++) { const p = lines[l]; let d = 1e9; for (let k = 0; k + 3 < p.length; k += 2) { const x0 = p[k] * a, y0 = p[k + 1], dx = p[k + 2] * a - x0, dy = p[k + 3] - y0, u = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))), ex = x - x0 - dx * u, ey = y - y0 - dy * u, q = ex * ex + ey * ey; if (q < d) d = q; } const t = at[l] + Math.sqrt(d) / speed; if (t < best) best = t; }
        when[o] = best; if (best > most) most = best; }
      const k = most > end ? half / (most - half) : 1; for (o = 0; o < W * H; o++) data[o] = Math.min(255, (when[o] > half ? half + (when[o] - half) * k : when[o]) / LONG * 255);
      hour.needsUpdate = true;
    },
    step(o, bodies = null) {
      if (!o || o.cover <= 0) { if (mesh.visible) { mesh.visible = whole = lamps = false; free(); } return; }
      mesh.visible = true; U.cover.value = o.cover; U.burn.value = o.burn ?? -1; U.wide.value = kit.camera.aspect || 1; if (o.from) U.from.value.copy(o.from); for (const k of ['deep', 'high', 'rim', 'hot', 'white']) U[k].value.set(o.look[k]);
      whole = !(o.burn >= 0) && covers(o.cover, U.from.value, U.wide.value); if (whole && !lamps) { lamps = true; kit.scene.traverse(q => { if (q.isLight) q.layers.mask = q.layers.test(kit.camera.layers) ? q.layers.mask | ONLY : q.layers.mask & ~ONLY; }); }
      mark++; bodies?.(b => b?.traverseVisible ? b.traverse(hold) : null); for (const [q, w] of held) if (w.mark !== mark) letGo(q, w);
    },
    clear() { mesh.visible = whole = lamps = false; free(); }, dispose() { free(); if (kit.scene.onBeforeRender === before) kit.scene.onBeforeRender = own.before; if (kit.scene.onAfterRender === after) kit.scene.onAfterRender = own.after; mesh.removeFromParent(); mesh.geometry.dispose(); mat.dispose(); hour.dispose(); },
  };
}
