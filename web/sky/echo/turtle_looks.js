// WOLKENTUIN, the lion turtles: one body and one skin for all, and for every land its own coat over it: tone of the hide, what grows on it, what lies on top
// (snow, dust), the eyes and old wounds. Only numbers: no model, no picture and no drawing more than for the first one (art/sky/lion.py).
//   coated(veil, key) -> the same veil with the coat of that land; give it to haze() (turtles.js) or as `veil` to B.make (turtle_body.js). Without a coat: the skin as painted.
//   tone: times the hide. grow: colour of moss and leaves (linear). cap: colour and how much of what lies up is under it. iris: [edge, middle]. lid: how far the eye is open (0.33).
//   scars: [ax, ay, az, width, bx, by, bz] in metres from the middle of the skull: x to the nose, y up, z to the side.
export const COATS = {
  skerry: { lid: 0.33 },                                                                                                                                  // salt and barnacles, as painted
  isles: { tone: [1.06, 1.02, 0.80], grow: [0.13, 0.30, 0.06], iris: [[0.30, 0.13, 0.03], [0.78, 0.46, 0.10]], lid: 0.35 },                                    // home: the oldest and greenest
  castle: { tone: [1.02, 1.12, 1.46], grow: [0.33, 0.37, 0.30], cap: [0.60, 0.62, 0.64, 0.30], iris: [[0.34, 0.20, 0.04], [0.92, 0.68, 0.24]], scars: [[7.5, 5.2, 2.2, 0.34, 13.2, 1.6, 5.4]] }, // pale as its towers, silver lichen
  haunt: { tone: [0.60, 0.58, 0.70], grow: [0.24, 0.27, 0.28], cap: [0.20, 0.21, 0.27, 0.35], iris: [[0.10, 0.20, 0.06], [0.46, 0.74, 0.28]], lid: 0.27, scars: [[2.0, 1.4, 8.6, 0.42, 12.4, -3.2, 5.9], [4.0, 3.2, 8.2, 0.30, 13.4, -1.4, 5.6], [10.2, 4.8, -1.6, 0.36, 15.6, 0.4, -4.6]] }, // ash and dead lichen, three claws over its cheek
  fair: { tone: [1.16, 0.88, 0.74], grow: [0.30, 0.25, 0.07], iris: [[0.32, 0.12, 0.03], [0.86, 0.42, 0.10]], scars: [[6.0, -2.0, 8.0, 0.26, 10.0, -4.6, 6.6]] }, // copper, autumn moss
  peak: { tone: [0.64, 0.72, 0.86], grow: [0.18, 0.27, 0.27], cap: [0.78, 0.86, 0.96, 0.90], iris: [[0.07, 0.17, 0.28], [0.42, 0.68, 0.88]], lid: 0.30, scars: [[4.6, 6.0, 0.8, 0.46, 14.6, 2.4, -3.4]] }, // slate, with snow on brow and back
  park: { tone: [1.26, 1.06, 0.80], grow: [0.24, 0.36, 0.08], iris: [[0.26, 0.11, 0.03], [0.88, 0.50, 0.15]], lid: 0.44 },                                     // honey, wide awake, no wounds: a kind old one
  bellwater: { tone: [0.92, 0.98, 0.90], grow: [0.10, 0.27, 0.07], lid: 0.27, iris: [[0.20, 0.15, 0.06], [0.62, 0.52, 0.24]], scars: [[9.0, 5.0, 1.0, 0.28, 14.0, 2.4, 3.4]] },      // blue-green, water weed
};
const made = new WeakMap();
export function coated(veil, key) {
  const c = COATS[key]; if (!veil || !c) return veil; let l = made.get(veil); if (!l) made.set(veil, l = {});
  return l[key] ||= { ...veil, id: veil.id + key, coat: c, inside: veil };
}
const INK = `#include <map_fragment>
  { vec3 tc = diffuseColor.rgb; float tl = dot(tc, vec3(0.30, 0.59, 0.11)), tg = smoothstep(0.03, 0.34, (tc.g - max(tc.r, tc.b)) / max(tl, 0.02)); // what is green on it grew there
    tc = mix(tc * uTone, uGrow * tl * 4.2, tg); float tu = dot(normalize(vNormal), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
    tc = mix(tc, uCap.rgb * (0.70 + 1.1 * tl), min(uCap.a, 1.0) * smoothstep(0.30, 0.80, tu + (tl - 0.16) * 1.4)); diffuseColor.rgb = tc; }`;
export function clothe(s, c) {
  const V = (a, d) => ({ value: a || d }); s.uniforms.uTone = V(c.tone, [1, 1, 1]); s.uniforms.uGrow = V(c.grow, [0.17, 0.25, 0.06]); s.uniforms.uCap = V(c.cap, [0, 0, 0, 0]);
  s.fragmentShader = 'uniform vec3 uTone, uGrow; uniform vec4 uCap;\n' + s.fragmentShader.replace('#include <map_fragment>', INK);
}
// old wounds, on the skin of the head only: three at most (depth counts for less: the skin is round, a wound is one line); `at` brings a place of the skull to where it lies on the sewn body
export const WOUND = `
  for (int i = 0; i < 3; i++) if (uScarA[i].w > 0.0) { vec3 q = vBody - uScarA[i].xyz, w = uScarB[i] - uScarA[i].xyz; q.z *= 0.4; w.z *= 0.4; float d = length(q - w * clamp(dot(q, w) / dot(w, w), 0.0, 1.0)) / uScarA[i].w, r = 0.35 * sin(vBody.x * 2.1 + vBody.y * 3.3);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.42, 0.34), 0.60 * smoothstep(2.6, 1.3, d + r)); diffuseColor.rgb *= 1.0 - 0.66 * smoothstep(0.95, 0.30, d + 0.4 * r); }`;
export const LAMP = [30.6, -15.5, 0]; // the temple lantern in its beard, in metres of the head (lion.py); it burns from dusk on
export function wounds(coat, at, THREE) {
  const A = [], B = []; let k = at.getMaxScaleOnAxis(); for (let i = 0; i < 3; i++) { const s = coat?.scars?.[i], a = new THREE.Vector3(), b = new THREE.Vector3(1, 0, 0); if (s) { a.set(16 + s[0], 2.5 + s[1], s[2]).applyMatrix4(at); b.set(16 + s[4], 2.5 + s[5], s[6]).applyMatrix4(at); } A.push(new THREE.Vector4(a.x, a.y, a.z, s ? s[3] * k : 0)); B.push(b); } const l = new THREE.Vector3(...LAMP).applyMatrix4(at); return { uScarA: { value: A }, uScarB: { value: B }, uLamp: { value: new THREE.Vector4(l.x, l.y, l.z, 4.4 * k) } };
}
