// Where the lens is while a giant rises (entrance.js): for each of the eleven its own path, in shots. A shot goes softly from its first place to its last; between two shots is a cut.
//   [from, to, whose, first eye, last eye, look, fov]      from, to: seconds, or the name of a moment of the clip: 'sees' 'up' 'roar' 'end', with + or -
//   whose 'it': [ahead of it, up, to its left] in heights of the giant      'you': [behind you, up, to the side] in metres, on the line from the giant through you
//   look: a bone ('head'), or [ahead, up, side] of the giant in heights
// Upright the picture is narrow: the lens then stands further off (TALL). It never stands in rock or under the floor.
import { clear } from '../camera.js';
import { floorAt } from '../sim.js';
export const TALL = 1.34, NEAR = .35, HEAD = .82, BACK = .75; // upright so much further; metres above the floor; never nearer to its head than this share of its height; seconds from the last shot to the lens of the fight
const { sin, cos, atan2, hypot, max, min, exp, tan } = Math, soft = k => { k = min(1, max(0, k)); return k * k * (3 - 2 * k); };
// the shot from behind you: you small, all of it from below
const you = (side = 1.5, back = 5, up = .75, look = [0, .55, 0]) => ['up-1.1', 'roar-.25', 'you', [back, up, side], [back + .9, up - .15, side * .7], look, 56];
export const PATHS = {
  nian: [[0, 'up-1.1', 'it', [1.2, .14, 1], [1.45, .16, .75], 'head', 44], you(1.6), ['roar-.25', 'end', 'it', [1.5, .16, -.5], [1.25, .12, -.3], 'head', 54]],
  krakel: [[0, 'up-1.1', 'it', [.55, .75, .75], [.95, .3, .5], [.1, .22, 0], 50], you(-1.7, 4.6, .6, [0, .6, 0]), ['roar-.25', 'end', 'it', [.95, .1, .75], [.8, .1, .5], 'head', 58]],
  diepbek: [[0, 'up-1.3', 'you', [1.2, 1.25, .8], [-.6, .95, .3], [.35, .12, 0], 44], you(1.2, 5.2, .7, [0, .5, 0]), ['roar-.25', 'end', 'it', [1.7, .2, .45], [1.4, .24, .2], [.1, .5, 0], 56]],
  donderwiek: [[0, 'up-1.1', 'it', [.95, .2, -.7], [.95, .5, -.1], 'head', 46], you(-1.4, 5.4, .55, [0, .6, 0]), ['roar-.25', 'end', 'it', [1.9, .1, 0], [1.55, .14, .1], [0, .6, 0], 62]],
  holle: [[0, 'up-1.1', 'it', [.75, .5, .12], [.95, .34, 0], 'head', 42], you(1.9, 5.4, .5, [0, .55, 0]), ['roar-.25', 'end', 'it', [1.2, .3, -.6], [1.15, .36, -.2], 'head', 56]],
  ashyoke: [[0, 'up-1.1', 'it', [1.1, .1, -.45], [.85, .16, -.1], 'head', 46], you(1.8, 5.2, .6), ['roar-.25', 'end', 'it', [1.35, .1, .2], [1.1, .14, 0], 'head', 56]],
  empress: [[0, 'up-1.2', 'it', [-1.1, .28, .5], [-.9, .4, .15], 'head', 46], you(-1.6, 5, .6, [0, .6, 0]), ['roar-.25', 'end', 'it', [.95, .14, .3], [.88, .18, .1], [0, .68, 0], 68]],
  uninvited: [[0, 2.8, 'it', [-.62, .3, .62], [-.5, .36, .4], 'head', 46], [2.8, 'roar-.35', 'you', [5, .8, -1.6], [5.8, .6, -1.1], [0, .5, 0], 56], ['roar-.35', 'end', 'it', [1.5, .12, .3], [1.2, .16, .1], [0, .72, 0], 58]],
  bellhart: [[0, 'up-1.1', 'it', [.9, .35, .9], [1.05, .4, .5], 'head', 44], you(1.4, 4.8, .8), ['roar-.25', 'end', 'it', [1.35, .12, -.55], [1.3, .14, -.4], [.05, .7, 0], 60]],
  croaker: [[0, 'up-.9', 'it', [1.5, .4, -1.15], [1.2, .34, -.95], 'head', 44], ['up-.9', 'roar-.25', 'you', [5, .9, -2.4], [5.8, .8, -2], [0, .85, 0], 62], ['roar-.25', 'end', 'it', [2, .26, -1], [1.75, .24, -.75], [0, .72, 0], 56]] /* never from its left: there stand the reeds */,
  plough: [[0, 'up-1', 'it', [1.2, .2, .9], [1.2, .24, .5], 'head', 46], ['up-1', 'roar-.25', 'you', [4.4, .7, 1.4], [5, .6, .9], [0, .5, 0], 54], ['roar-.25', 'end', 'it', [2, .16, -.55], [1.7, .18, -.4], [.3, .75, 0], 58]],
  skerrok: [[0, 'up-1.1', 'it', [1.5, .2, 1], [1.3, .24, .6], 'head', 44], you(-1.6, 5, .6), ['roar-.25', 'end', 'it', [1.8, .1, .4], [1.5, .12, .15], 'head', 58]],
};
export const QUICK = [[0, 'end', 'you', [5.6, .7, 1.4], [6.2, .6, 1.1], [0, .6, 0], 64]];
export const HONOR = [[0, 'up', 'it', [1.2, .2, .5], [1.1, .3, .3], 'head', 46], ['up', 'end', 'you', [4.2, .8, 1.4], [4.7, .7, 1], [0, .55, 0], 55]];
export const second = (P, v) => { if (typeof v === 'number') return v; const m = /^([a-z]+)([+-][\d.]+)?$/.exec(v); return max(0, P[m[1]] + (+m[2] || 0)); };
export const shotsOf = (id, P) => (P.kind === 'quick' ? QUICK : P.kind === 'honor' ? HONOR : PATHS[id] || PATHS.nian).map(([a, b, whose, e0, e1, look, fov]) => ({ a: second(P, a), b: second(P, b), whose, e0, e1, look, fov }));

export function createLens({ C, camera, cam, me, K }) {
  const last = { t: 9, p: camera.position.clone(), q: camera.quaternion.clone(), a: camera.position.clone(), b: camera.quaternion.clone(), fov: 50 };
  let shots = null, G = null, B = null, now = null, wave = 0, T = 0, jolt = 0; const L = { x: 0, y: 0, z: 0 }, E = { x: 0, y: 0, z: 0 }, first = {};
  const place = (o, whose, [a, u, s], far) => {
    const h = B.h, R = B.root.position, yaw = G.yaw; if (whose === 'it') { const c = cos(yaw), n = sin(yaw); o.x = R.x + (n * a + c * s) * h; o.y = R.y + u * h; o.z = R.z + (c * a - n * s) * h; }
    else { const dx = me.x - R.x, dz = me.z - R.z, l = hypot(dx, dz) || 1, x = dx / l, z = dz / l; o.x = me.x + x * a * far + z * s; o.y = me.y + u; o.z = me.z + z * a * far - x * s; } return o; };
  // from what it looks at outward, as far as it is free; and above the floor there
  function free(from) {
    const y = min(from.y, G.top), k = clear(C, from.x, y, from.z, E.x, E.y, E.z); if (k < 1) { const q = max(.12, k - .04); E.x = from.x + (E.x - from.x) * q; E.y = y + (E.y - y) * q; E.z = from.z + (E.z - from.z) * q; }
    const f = floorAt(C, E.x, E.z, max(E.y, from.y - 1) + 1); if (Number.isFinite(f) && f > -1e5 && E.y < f + NEAR) E.y = f + NEAR;
  }
  return {
    begin(g, body, P) { G = { ...(g.at || g), top: body.root.position.y + body.h }; B = body; shots = shotsOf(g.id, P); now = null; wave = jolt = T = 0; Object.assign(first, cam.now, { fov: camera.fov, k: P.kind === 'wake' ? .35 : .5 }); cam.dip = cam.dipV = 0; cam.glide?.(first.k); },
    ripple() { wave = 1; },
    frame(t, dt, reduced) {
      if (!shots) return; T += dt; let s = shots[0]; for (const q of shots) if (t >= q.a) s = q; const cut = s !== now; now = s; const tall = camera.aspect < .85, k = soft((t - s.a) / max(.1, s.b - s.a)), e = s.e0.map((v, i) => v + (s.e1[i] - v) * k);
      const want = typeof s.look === 'string' ? K.bone(K.q, B, s.look) : place(K.q, 'it', s.look, 1), g = cut ? 1 : 1 - exp(-9 * dt); L.x += (want.x - L.x) * g; L.y += (want.y - L.y) * g; L.z += (want.z - L.z) * g;
      place(E, s.whose, e, tall ? 1.1 : 1); if (tall && s.whose === 'it') { E.x = L.x + (E.x - L.x) * TALL; E.z = L.z + (E.z - L.z) * TALL; }
      if (s.whose === 'it') { const H = K.bone(K.r, B, 'head'), d = hypot(E.x - H.x, E.y - H.y, E.z - H.z) || 1, w = B.h * HEAD; if (d < w) { E.x = H.x + (E.x - H.x) / d * w; E.y = H.y + (E.y - H.y) / d * w; E.z = H.z + (E.z - H.z) / d * w; } } // it turns its head towards you: the lens gives way
      s.whose === 'you' ? free({ x: me.x, y: me.y + 1.5, z: me.z }) : free(L);
      if (cam.dipV < 0) { jolt = max(jolt, min(1, -cam.dipV / 2.2)); } cam.dip = cam.dipV = 0; jolt *= exp(-3.2 * dt); wave *= exp(-2.6 * dt); const j = reduced ? 0 : jolt * jolt * .13; E.x += j * sin(T * 47); E.y += j * sin(T * 53 + 1); E.z += j * sin(T * 41 + 2);
      const dx = L.x - E.x, dy = L.y - E.y, dz = L.z - E.z, fov = (s.fov + (tall ? 12 : 0)) * (reduced ? 1 : 1 + .035 * wave * sin(T * 34));
      // the numbers of camera.js: a lens that stands in its own point (dist 0), so that it can glide on from here to the lens of the fight
      const o = { x: E.x, y: E.y, z: E.z, yaw: atan2(dx, dz), pitch: .03, dist: 0, side: 0, up: 0, look: 3 * dy / max(.4, hypot(dx, dz)) + 3 * tan(.03), fov, shift: 0, gaze: 0, room: 0 };
      if (t < first.k && s === shots[0]) cam.orbit(o, dt); else cam.cut(o);
      if (j) camera.rotateZ(j * .12 * sin(T * 29));
    },
    // The lens of the fight has its own numbers from its first picture on; only what you see comes from here to there, softly.
    // Was the last thing you saw its head, far from you: then no flight (you were out of the picture for up to half a second), but a cut, as between two shots.
    end(to) { if (!shots) return; const glide = now?.whose === 'you'; shots = null; last.t = glide ? 0 : BACK; last.p.copy(camera.position); last.q.copy(camera.quaternion); last.fov = camera.fov; cam.yaw = atan2(to.x - me.x, to.z - me.z); const { fov, k, ...was } = first; cam.cut({ ...was, fov, x: me.x, y: me.y, z: me.z, yaw: cam.yaw }); if (!glide) return; camera.position.copy(last.p); camera.quaternion.copy(last.q); },
    after(dt) {
      if (last.t >= BACK) return; last.t += dt; const k = soft(last.t / BACK); last.a.copy(camera.position); last.b.copy(camera.quaternion); camera.position.lerpVectors(last.p, last.a, k); camera.position.y += .9 * sin(Math.PI * k); camera.quaternion.slerpQuaternions(last.q, last.b, k); camera.fov = last.fov + (camera.fov - last.fov) * k; camera.updateProjectionMatrix();
    },
  };
}
