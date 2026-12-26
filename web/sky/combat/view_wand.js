// The wand in the picture: its shape, the four flicks of the arm, the whip of light and where it lands. When a blow counts: rt_wand.js.
// Everything is drawn with the ribbons of view_ink.js: not one thing more to draw. Friends (echo/mates_magic.js) use the same whip().
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { WAND, lightOf } from './rt_wand.js';

const { sin, cos, PI, min, max } = Math, TAU = PI * 2, V = () => new T.Vector3(), clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const FLY = .11, FADE = .1; // seconds from the tip to the animal, and until the light is gone
export const HUE = { light: 0xffc648, wind: 0x3fe8b4, water: 0x38b8ff, ice: 0x9fe8ff, fire: 0xff6a22, gravity: 0xc77cff, shadow: 0x9a5cff, lightning: 0x5cb8ff };
const hueOf = stats => HUE[lightOf(stats)] || HUE.light;
const noise = n => { const s = sin(n * 91.7) * 43758.5; return s - Math.floor(s); };

// ---- its shape (view_gear.js): a turned grip and a thin bent rod with a small star at the end. -> how long it is
export function carve({ loft, gem }, tint, { gold, dark, glint }) {
  loft([[-.13, 0], [-.115, .026], [-.06, .019], [.02, .023], [.1, .03], [.125, .016]], [dark, gold]); gem(0, -.13, 0, .026, .035, glint);
  loft([[.12, .019], [.3, .0165, .0165, .012], [.48, .0125, .0125, -.008], [.6, .008]], [0x7a4a2c, 0x9c6238]);
  for (const [y, s] of [[.17, 1], [.26, -1], [.35, 1]]) loft([[y - .02, .021], [y + .012, .024, .02, .01 * s], [y + .03, .016]], gold); // knots in the wood
  gem(0, .625, 0, .026, .05, tint); gem(0, .625, 0, .012, .07, glint);
  return .64;
}

// ---- the body. The numbers of a row: view_pose.js. Every flick has its own way: over the shoulder, across, from below, and the great one with a step
//          blade yaw, pitch  arm yaw, up, stretched  chest turn, forward  side  weight, down, forward  left arm yaw, up, stretched
const FROM = [null, [-.5, 2.1, -.55, .85, .42, -.42, -.02, .06, .03, .04, -.02, .6, -.45, .5], [1.5, .5, 1.1, .1, .5, .55, .08, -.08, -.03, .05, 0, 1.0, -.55, .3], [-.7, -.6, -.75, -.95, .55, -.35, .12, .05, .03, .08, 0, .5, -.3, .5], [-.35, 2.3, -.5, 1.0, .35, -.7, -.14, .08, .05, .1, -.1, .55, .15, .75]];
const TO = [null, [.12, .02, .1, .05, 1, .26, .16, -.04, -.03, .05, .06, 1.2, -.4, .55], [-.3, .1, -.25, .1, 1, -.3, .1, .05, .03, .05, .05, .35, -.5, .6], [.1, .5, .08, .35, .98, .24, .02, -.03, -.02, .02, .05, 1.3, -.5, .5], [0, -.02, .05, .06, 1.05, .5, .34, -.06, -.04, .15, .24, 1.75, -.25, .85]];
export function flick(row, a, t) { // -> how far the arm is out
  const i = a.bolt || 1, f = FROM[i], g = TO[i], out = a.contact - FLY, up = smooth(t / (out * .55)), whip = clamp((t - out * .5) / (out * .5)), k = whip * whip * (3 - 2 * whip);
  const post = clamp((t - a.contact) / (a.duration - a.contact)), back = smooth((post - .35) / .65), jolt = sin(PI * clamp((t - out) / .14)) * (i === 4 ? .22 : .12);
  for (let n = 0; n < 14; n++) row[n + 1] = mix(mix(mix(row[n + 1], f[n], up), g[n], k), HOME[n], back * (i === 4 ? .9 : .7));
  row[2] += jolt; row[4] += jolt * .5; return k * (1 - back);
}
const HOME = [-.15, .62, -.38, -.28, .55, -.16, .06, .02, .01, .05, 0, .4, -.45, .35]; // between two flicks, and while you wait: the tip up before you
export const holdWand = (row, breathe) => { for (let n = 0; n < 11; n++) row[n + 1] = HOME[n]; row[2] += .05 * breathe; row[4] += .03 * breathe; };

// ---- a whip of light from `from` to `to`. u: 0..1 how far its head is, k: how bright
const p = V(), q = V(), a = V(), b = V();
// big: wider for who is far away or huge, so a phone shows it. -> where its head is
export function whip(ink, from, to, bolt, yaw, u, k, col, low, big = 1) {
  const great = bolt === 4, n = low ? 9 : 13, head = clamp(u), tail = great ? max(0, u * 1.2 - .95) : max(0, u - .92), far = min(1.7, from.distanceTo(to) * .27) * (1 - .35 * head), x = cos(yaw), z = -sin(yaw);
  const side = bolt === 2 ? 1 : bolt === 3 ? -.75 : .25, up = bolt === 1 ? .9 : bolt === 3 ? -.45 : .15;
  const at = (o, v) => { const w = great ? 0 : sin(v * PI) * far * (1 - .4 * v) + sin(v * 9 + bolt) * .05 * (1 - v); return o.lerpVectors(from, to, v).add(a.set(x * side * w, up * w, z * side * w)); };
  for (let i = 0; i < n; i++) {
    const v = tail + (head - tail) * i / n, e = tail + (head - tail) * (i + 1) / n, thin = .35 + .65 * (i + 1) / n; at(p, v); at(q, e);
    ink.stroke(p, q, (great ? .5 : .21) * big * thin, col, .55 * k, 1.08); ink.stroke(p, q, (great ? .19 : .075) * big * thin, 0xfffdf0, k, 1.08);
    if (great && !low) for (const s of [0, PI]) { const r = .2 * sin(PI * v), h = v * 13 + s; b.set(x * cos(h) * r, sin(h) * r, z * cos(h) * r); p.add(b); const m = e * 13 + s, R = .2 * sin(PI * e); q.add(b.set(x * cos(m) * R, sin(m) * R, z * cos(m) * R)); ink.stroke(p, q, .045, col, .8 * k, 1); at(p, v); at(q, e); }
  }
  return at(p, head);
}
// light on the ground: a very flat cone, bright in the middle
export const pool = (ink, at, y, r, col, k) => ink.loop({ x: at.x, y, z: at.z }, .34, .05, -r, col, k);

export function createWand(ink, camera, floor = (x, z, y) => y) {
  const marks = [], X = V(), Y = V(), c = V(), d = V(), end = V(), feet = V(); let seed = 0;
  function star(at, r, col, k, turn) { for (let i = 0; i < 3; i++) { const h = turn + i * PI / 3, s = sin(h), o = cos(h); c.copy(at).addScaledVector(X, s * r).addScaledVector(Y, o * r); d.copy(at).addScaledVector(X, -s * r).addScaledVector(Y, -o * r); ink.stroke(at, c, r * .24, col, k, .02); ink.stroke(at, d, r * .24, col, k, .02); } }
  function ragged(at, r, w, col, k, s, n) { for (let i = 0; i < n; i++) { if (noise(s + (i >> 1) * 3) < .3) continue; const h = i / n * TAU, m = (i + 1.05) / n * TAU, R = r * (.92 + .16 * noise(s + i)), Q = r * (.92 + .16 * noise(s + (i + 1) % n)); c.copy(at).addScaledVector(X, sin(h) * R).addScaledVector(Y, cos(h) * R); d.copy(at).addScaledVector(X, sin(m) * Q).addScaledVector(Y, cos(m) * Q); ink.stroke(c, d, w * (.4 + .9 * noise(s + i * 7)), col, k, .5); } }
  const wide = (at, e) => clamp((camera.position.distanceTo(at) - 4) / 7) * .7 + 1 + (e?.boss ? .35 : 0);
  // On the front of a big one, not inside it: straight towards your eye, so on the screen it stays where it is; a giant is struck on its chest or head, not between its feet.
  const front = (v, e) => { if (!e) return v; const s = e.boss ? 5.2 : e.elder ? .9 : .35; if (e.boss) v.y = max(v.y, (e.y || 0) + 2.5); return v.lerp(camera.position, min(.55, s / max(.1, camera.position.distanceTo(v)))); };
  return {
    // m: the wand in the hand · to: the breast of whom you aim at, or null
    draw(F, m, tip, to, stats, low) {
      X.setFromMatrixColumn(camera.matrixWorld, 0); Y.setFromMatrixColumn(camera.matrixWorld, 1);
      const A = F.hero.action, col = hueOf(stats); if (A?.kind !== 'swing' || !A.bolt) return;
      const great = A.bolt === 4, out = A.contact - FLY, t = A.t; tip.set(0, m.userData.far /* LONG */ || m.userData.length, 0).applyMatrix4(m.matrixWorld);
      const glow = t < out ? (great ? smooth(t / out) : smooth((t - out + .1) / .1)) : 1 - (t - out) / .12;
      if (glow > 0) { star(tip, (great ? .42 : .2) * glow * (1 + .15 * sin(t * 90)), col, .85 * min(1, glow), t * 9); star(tip, (great ? .2 : .1) * glow, 0xfffdf0, 1, -t * 7); pool(ink, F.player, F.player.y, great ? 1.7 : 1.1, col, .32 * min(1, glow)); }
      const u = (t - out) / FLY; if (u <= 0 || t > A.contact + FADE) return;
      const reach = WAND.reach + (F.hero.edge?.longer || 0) /* LONG */, near = to && Math.hypot(F.target.x - F.player.x, F.target.z - F.player.z) <= reach; // too far away: the light goes out before it gets there
      if (near) front(end.copy(to), F.target); else end.set(F.player.x + sin(A.yaw) * reach * .8, F.player.y + 1.1, F.player.z + cos(A.yaw) * reach * .8);
      const k = 1 - smooth((t - A.contact) / FADE), big = wide(end, F.target), at = whip(ink, tip, end, A.bolt, A.yaw, u + max(0, t - A.contact) / FADE * .5, k, col, low, big);
      if (t < A.contact + .02) { const r = (great ? .62 : .32) * big; star(at, r, col, .9, t * 11); star(at, r * .52, 0xfffdf0, 1, -t * 8); } // its head
    },
    land(e, at) { at = front(at.clone(), e.to); marks.push({ at, x: e.to.x, y: floor(e.to.x, e.to.z, (e.to.y || 0) + .3), z: e.to.z, great: e.bolt === 4, big: wide(at, e.to), col: HUE[e.element] || HUE.light, t: 0, s: ++seed * 17 }); if (marks.length > 8) marks.shift(); },
    step(dt, low) {
      X.setFromMatrixColumn(camera.matrixWorld, 0); Y.setFromMatrixColumn(camera.matrixWorld, 1);
      for (let i = marks.length - 1; i >= 0; i--) {
        const o = marks[i], life = o.great ? .5 : .3, u = o.t / life; if (u >= 1 || !(dt >= 0)) { marks.splice(i, 1); continue; } o.t += dt; const k = 1 - u;
        pool(ink, feet.set(o.x, o.y, o.z), o.y, (o.great ? 2 : 1.2) * o.big, o.col, (o.great ? .36 : .3) * k); star(o.at, (o.great ? 1.05 : .56) * o.big * (.6 + .4 * u) * (1 - u * u), 0xfffdf0, k, o.s);
        const fly = 1 - (1 - u) ** 2, rays = o.great ? low ? 9 : 14 : low ? 5 : 8, far = (o.great ? 1.9 : .85) * o.big; // sparks straight out of it
        for (let j = 0; j < rays; j++) { const h = (j + .7 * noise(o.s + j)) / rays * TAU, R = far * fly * (.6 + .4 * noise(o.s + j * 5)), l = R * .62; c.copy(o.at).addScaledVector(X, sin(h) * l).addScaledVector(Y, cos(h) * l); d.copy(o.at).addScaledVector(X, sin(h) * R).addScaledVector(Y, cos(h) * R); ink.stroke(c, d, (o.great ? .11 : .065) * o.big * k, j % 3 ? o.col : 0xfffdf0, k, .1); }
        if (!o.great) { ragged(o.at, (.2 + .5 * smooth(u * 1.4)) * o.big, .07 * o.big, o.col, k, o.s, low ? 7 : 10); continue; }
        for (let j = 0; j < (low ? 2 : 3); j++) { const v = clamp((o.t - j * .055) / (life - j * .055)); if (v > 0) ragged(o.at, (.25 + (1.35 - j * .3) * (1 - (1 - v) ** 3)) * o.big, (.11 * (1 - v) + .025) * o.big, j === 1 ? 0xfffdf0 : o.col, (1 - v) * .95, o.s + j * 31, low ? 20 : 28); }
      }
    },
    clear() { marks.length = 0; },
  };
}
