// The lens in a fight with a giant: it stays behind you, a little higher, and goes so far back and looks so far up that your feet and
// its head are both in the picture. It only leans on the view of the player: whoever turns it himself is left alone (integration.js, quiet).
// Under the open sky the lens never goes into the rock: with a wall or a standing stone behind you it goes round you to a side where there is
// room, and you and the giant stand next to each other in the picture. In the caves it does the same for the pillars, but it
// may stand in the rock of the wall, which is not drawn from there.
import { clear } from '../camera.js';
import { hit, MARGIN } from '../lens.js';
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const { atan2, tan, sin, cos, min, max, abs, exp, sqrt, sign, hypot, PI } = Math;
// near .. far: how far it may go back; feet, head: where these two may come, from the middle (0) to the edge (1) of the picture
export const LENS = { wide: { near: 10, far: 17, pitch: .27, feet: .74, head: .66 }, tall: { near: 11, far: 16, pitch: .33, feet: .62, head: .74 } };
// PHONE: a rock behind you used to lift the lens until it hung over your own head, and the giant was out of the picture. No steeper than this: what is left brings it closer.
export const STEEP = .7;
// Its snout shot past you towards the lens: does this point of its body (as wide as r) stand between the eye and you? 0: no .. 1: right before you.
export function before(at, eye, me, r) {
  const x = me.x - eye.x, y = me.y + .9 - eye.y, z = me.z - eye.z, l = x * x + y * y + z * z || 1, ax = at.x - eye.x, ay = at.y - eye.y, az = at.z - eye.z, u = (ax * x + ay * y + az * z) / l;
  if (u < -.1 || u > .95) return 0; const dx = ax - x * u, dy = ay - y * u, dz = az - z * u, d = Math.sqrt(dx * dx + dy * dy + dz * dz) / r;
  return max(0, min(1, (1.35 - d) / .5)) * min(1, (.95 - u) / .12);
}
// How much of you (chest and knees) its body hides from an eye there, 0..1. body: balls { x, y, z, r } (view_giant.js, body)
export function hidden(body, ex, ey, ez, me) {
  let all = 0; for (const h of [1.4, .5]) {
    const x = me.x - ex, y = me.y + h - ey, z = me.z - ez, l = x * x + y * y + z * z || 1; let most = 0;
    for (const b of body) { const ax = b.x - ex, ay = b.y - ey, az = b.z - ez, u = (ax * x + ay * y + az * z) / l; if (u < .02 || u > .98) continue; const dx = ax - x * u, dy = ay - y * u, dz = az - z * u, d = sqrt(dx * dx + dy * dy + dz * dz); if (d < b.r + .3) most = max(most, min(1, (b.r + .3 - d) / .4)); }
    all += most / 2;
  }
  return all;
}
export const FULL = { from: .34, back: .28, most: .24, near: 2.2, open: 1.3, x: 24, y: 14 }; // of the picture: once its body before you fills more than `from`, it goes from the lens on until `most` of the picture is still its body, and it is back below `back`. VANISH: most was .06, and then whom you fought was gone, up to 1.5 s at a time (tests/sky/tools/vanish.cjs). near: metres before the lens in which nothing of it stays; open: metres round you where its body is open anyway (view_giant.js, HOLE): what stays there nobody sees, so it does not count as staying
const deep = new Float32Array(FULL.x * FULL.y), order = []; // cutDepth.full: how much of the picture it took to be covered (tests/sky/tools/vanish.cjs)
// How deep the lens has to look into a body that fills the picture before you, in metres from the lens; 0: not at all. body: as in hidden(); on: it does so already
export function cutDepth(body, camera, me, on) {
  const P = camera.projectionMatrix.elements, m = camera.matrixWorldInverse.elements, { x: X, y: Y } = FULL, N = X * Y, you = -(m[2] * me.x + m[6] * (me.y + 1) + m[10] * me.z + m[14]) - .5; deep.fill(0); order.length = 0; if (you < 1) return 0;
  for (const b of body) { // on a coarse screen: how far away the front of the last of it is that stands before you there (its skin is seen from outside only: cut deeper than this and nothing is left there)
    const z = -(m[2] * b.x + m[6] * b.y + m[10] * b.z + m[14]); if (z > you || z < -b.r) continue;
    const d = max(.35, z), x = ((m[0] * b.x + m[4] * b.y + m[8] * b.z + m[12]) * P[0] / d + 1) / 2 * X, y = ((m[1] * b.x + m[5] * b.y + m[9] * b.z + m[13]) * P[5] / d + 1) / 2 * Y, rx = b.r * P[0] / d / 2 * X, ry = b.r * P[5] / d / 2 * Y, x1 = min(X - 1, Math.floor(x + rx - .5)), y1 = min(Y - 1, Math.floor(y + ry - .5));
    for (let j = max(0, Math.ceil(y - ry - .5)); j <= y1; j++) for (let i = max(0, Math.ceil(x - rx - .5)); i <= x1; i++) if (((i + .5 - x) / rx) ** 2 + ((j + .5 - y) / ry) ** 2 > 1) continue; else if (deep[j * X + i] < z - b.r) deep[j * X + i] = z - b.r; else deep[j * X + i] ||= .01;
  }
  const ox = (1 + (m[0] * me.x + m[4] * (me.y + .95) + m[8] * me.z + m[12]) * P[0] / you) / 2 * X, oy = (1 + (m[1] * me.x + m[5] * (me.y + .95) + m[9] * me.z + m[13]) * P[5] / you) / 2 * Y, wx = FULL.open * P[0] / you / 2 * X, wy = FULL.open * P[5] / you / 2 * Y; let full = 0;
  for (let k = 0; k < N; k++) if (deep[k] > 0) { full++; if (((k % X + .5 - ox) / wx) ** 2 + ((Math.floor(k / X) + .5 - oy) / wy) ** 2 > 1) order.push(deep[k]); } cutDepth.full = full / N; if (full <= (on ? FULL.back : FULL.from) * N) return 0;
  order.sort((a, b) => a - b); return min(you, max(FULL.near, order[order.length - 1 - Math.floor(FULL.most * N)] || 0));
}
// how far beside the line to the giant it may stand (radians), and what it costs: no room behind it, the giant at the edge, being aside at all
export const COVER = { price: 1, spin: 2.7, calm: 1.7 /* rad/s the lens turns at the most: it ran past you and strikes; nobody strikes */, slow: 2.5, rest: 1.4, much: 1.7 }; // its body before you: what that costs, and how soon it counts (a claw that passes by does not turn the lens). rest: so long it keeps a side it has chosen, unless another one is so much better
// Upright the picture is narrow. go: what a turn costs, so that it takes the side nearest to where it looks already; room, edge, cap, hid: what a rock behind the lens, a giant at the edge and a body before you cost; slide: how much of half the picture you may stand aside;
// step: metres further back when it goes aside; fov: and so wide at the most, for a rock behind the lens; ahead: seconds it looks ahead when the giant runs past you. None of it turns the lens faster.
export const TALL = { go: .5, room: 12, edge: 6, cap: 1.5, hid: 3, slide: .74, won: .45, step: 4, fov: 84, ahead: .4 };
export const ASIDE = { at: [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.45, -2.45], room: 5, body: 3.6, edge: 5, wide: 16, turn: .22, better: .3, slide: 3.2, speed: 2.2, haste: 4.6 };
export const LOW = .84; // lower than this in the picture your feet never come, whatever a blow, a step or a rock did to the lens
export function giantLens(camera, cam) {
  let high = 0, on = 0, back_ = 0, aim_ = null, fix = 0, side = 0, plain = 0, to = 0, run = 0, next = 0, slide = 0, claw = 99, wait = 0, way = null, wide_ = 0, seen_ = null; const go = { x: 0, z: 0 }, free = new Float32Array(ASIDE.at.length).fill(1), shade = new Float32Array(ASIDE.at.length);
  // how much of its way back is open there, 0..1. Loose stones count too: camera.js never leaves the lens inside one
  function room(C, me, yaw, pitch, dist) {
    const y = me.y + 1.35, dx = -sin(yaw), dz = -cos(yaw), far = cos(pitch) * dist, up = sin(pitch) * dist; clear.tight = true; let u = clear(C, me.x, y, me.z, me.x + dx * far, y + up, me.z + dz * far); clear.tight = false;
    let c = 1; if (cam.walls) for (const s of cam.walls) if (s.kind === 'cyl' && !s.gone && s.cy > y && s.cy - s.h < y + up) c = min(c, hit(s, me.x, me.z, dx, dz, far, MARGIN) / far); // the claws round the nest: too slim for clear(), and wide enough to hide you
    if (cam.walls) for (const s of cam.walls) if (s.rim && s.kind === 'land' && y < s.cy) { const px = me.x - s.x, pz = me.z - s.z, R = s.hx - 1, b = px * dx + pz * dz, k = b * b - px * px - pz * pz + R * R; if (px * px + pz * pz < R * R) c = min(c, max(0, sqrt(max(0, k)) - b - .4) / far); } // the quarry: you can stand in a fold of its wall, the lens never goes out through the back of it
    claw = c * dist; return min(u, c);
  }
  const share = () => self.won ? TALL.won : TALL.slide, self = {
    // where it is in a moment, seen from you: it runs past you, and the lens sets off with it instead of after it (upright: there is no width to wait in)
    ahead(at, me, dt) {
      if (dt > 0) { const k = 1 - exp(-12 * dt), vx = (at.x - (seen_ ? seen_.x : at.x)) / dt, vz = (at.z - (seen_ ? seen_.z : at.z)) / dt; if (hypot(vx, vz) < 40) { go.x += (vx - go.x) * k; go.z += (vz - go.z) * k; } seen_ = { x: at.x, z: at.z }; }
      const t = camera.aspect < .85 ? TALL.ahead * min(1, max(0, hypot(go.x, go.z) - 4) / 4) : 0; return atan2(at.x + go.x * t - me.x, at.z + go.z * t - me.z);
    },
    won: false /* he is down: nobody strikes, so you stand further from the edge (won_cam.js) */, get side() { return side; }, get line() { return way; }, open: (C, me, yaw) => room(C, me, yaw, .25, 7) /* is there room for the ordinary lens on that side? 0..1 */,
    // which side of you, and how far aside so that both are in the picture. line: where the giant is, seen from you; d: how far
    round(view, dt, C, me, line, d, quiet, body = null, mid = d) {
      if (mid < 1.6 && way !== null) line = way; else way = line; if (camera.aspect < .85) d = max(d, mid); wide_ = max(d, mid); // right under it there is no direction: the last one holds
      const tall = camera.aspect < .85, L = tall ? LENS.tall : LENS.wide, half = tan((camera.fov || 50) * PI / 360) * camera.aspect, N = ASIDE.at.length, reach = a => tall && abs(a) > 1 ? ASIDE.wide : max(L.near, plain), want = reach(ASIDE.at[to]);
      for (let k = 0; k < 3; k++) { const i = next++ % N; free[i] = room(C, me, line + ASIDE.at[i], L.pitch, reach(ASIDE.at[i])); }
      const soon = 1 - exp(-COVER.slow * dt); for (let i = 0; i < N; i++) { let h = 0; if (body) { const a = line + ASIDE.at[i], D = reach(ASIDE.at[i]) * free[i], out = cos(L.pitch) * D; h = hidden(body, me.x - sin(a) * out, me.y + 1.35 + sin(L.pitch) * D, me.z - cos(a) * out, me); } shade[i] += (h - shade[i]) * soon; }
      const price = i => { const a = ASIDE.at[i], D = max(3, reach(a) * free[i]) * cos(L.pitch), off = d * abs(sin(a)), s = tall ? min(ASIDE.slide, off / 2, D * half * .6) : 0, x = max(s / D, (off - s) / max(1, D + d * cos(a))) / half; return (tall ? TALL.room : ASIDE.room) * (1 - min(1, reach(a) * free[i] / max(L.near, plain))) + (tall ? TALL.edge : ASIDE.edge) * max(0, min(tall ? TALL.cap : 1, (x - .5) / 1.2)) + ASIDE.turn * abs(a) + (tall ? TALL.hid : COVER.price) * shade[i] + (abs(a) > 1.5 ? 1.6 * max(0, min(1, (ASIDE.body - off) / 1.5)) : 0) + (self.won ? 4 * max(0, abs(a) - 1.2) : 0) /* he is down: never from behind him */; }; // so far round, it must not stand between you and the lens itself
      const real = max(-2.6, min(2.6, turn(cam.yaw - line))); let best = to, least = price(to) + (tall ? TALL.go * abs(ASIDE.at[to] - real) : 0) - ((wait = max(0, wait - dt)) > 0 ? COVER.much : ASIDE.better); for (let i = 0; i < N; i++) { const c = price(i) + .1 * abs(ASIDE.at[i] - side) + (tall ? TALL.go * abs(ASIDE.at[i] - real) : 0); if (c < least) { least = c; best = i; } } if (best !== to) { wait = COVER.rest; if (tall && abs(real - side) > .5) { side = real; run = 0; } } to = best;
      const shut = free[to] - room(C, me, cam.yaw, L.pitch, max(want, tall ? back_ : 0) + 1) > .25 || (cam.now?.dist || want) < want * .6; /* something stands before you now: quicker */ if (quiet) run = 0; else { const left = tall ? turn(ASIDE.at[to] - side) : ASIDE.at[to] - side, v = sign(left) * min(self.won ? 1.5 /* no haste any more: you stay off the edge */ : shut ? ASIDE.haste : ASIDE.speed, sqrt(8 * abs(left)), abs(left) * 6); run += max(-20 * dt, min(20 * dt, v - run)); side = turn(side + run * dt); }
      const off = tall ? d * sin(line - cam.yaw) / 2 : 0, near = self.won && camera.position ? min(1, hypot(camera.position.x - me.x, camera.position.y - me.y - 1.35, camera.position.z - me.z) / (cam.now?.dist || want)) : 1 /* in a cave the lens stands nearer than it wants to, and the same step aside put you over the edge */, most = near * min(ASIDE.slide, (cam.now?.dist || want) * half * (tall ? share() : .6)); slide += (max(-most, min(most, off)) - slide) * (1 - exp(-(tall ? 4.5 : 3) * dt)); view.slide = -slide; view.slim = tall ? near * half * share() : 0; /* never more than this share of the real distance: a wall behind you brings the lens close, and the shift for ten metres would put you out of the picture (camera.js) */
    },
    // top: how high the giant reaches above the ground you stand on (half as much again when it flies: you read the dive from its head and talons. Your feet always win);
    // d: how far away it stands. Changes what cam.view wants: dist and look.
    aim(view, dt, d, top, quiet, me) {
      const L = camera.aspect < .85 ? LENS.tall : LENS.wide, zoom = max(.8, min(1.35, cam.zoom || 1)), half = (camera.fov || 50) * PI / 360; high ||= top; high += (top - high) * (1 - exp(-(top > high ? 2.6 : 1.6) * dt));
      if (!quiet) cam.pitch += (L.pitch - cam.pitch) * (1 - exp(-3 * dt));
      const far = wide_ || d, half_ = tan(half) * camera.aspect; d *= cos(side); // beside you it is as near to the lens as you are yourself
      let dist = L.near, feet, head, back, rise; // step back until both fit
      for (;; dist += .5) { rise = sin(L.pitch) * dist; back = cos(L.pitch) * dist; feet = atan2(1.45 + rise, back - .5); head = atan2(high * 1.03 - 1.35 - rise, back + d); if (feet + head < half * (L.feet + L.head) || dist >= L.far) break; }
      plain = dist; if (abs(side) > 1 && camera.aspect < .85) dist = max(dist, ASIDE.wide); /* upright and beside you: the two of you need the width */ if (camera.aspect < .85 && way !== null) { const a = way - cam.yaw, D = dist * cos(L.pitch); dist += max(0, min(TALL.step, (abs(far * sin(a)) - min(abs(slide), D * half_ * share())) / half_ / .95 - D - far * cos(a))); } /* upright: it goes aside: a little further back rather than round faster */ back_ ||= dist; back_ += (dist - back_) * (1 - exp(-3.2 * dt));
      const now = cam.now || { dist: back_, pitch: L.pitch }, P = max(.03, now.pitch), D = now.dist || back_; rise = sin(P) * D; back = cos(P) * D; feet = atan2(1.45 + rise, back); head = atan2(high * 1.03 - 1.35 - rise, back + d); // as the lens stands this moment, also when a rock keeps it close
      const middle = max(feet - half * L.feet, min(feet - half * .3, half * L.head - head)); // your own feet are never given up: then its crest may touch the edge
      if (me) { // where your feet really were in the last picture
        camera.updateMatrixWorld(); const m = camera.matrixWorldInverse.elements, y = m[1] * me.x + m[5] * me.y + m[9] * me.z + m[13], z = -(m[2] * me.x + m[6] * me.y + m[10] * me.z + m[14]), low = z > .5 ? atan2(-y, z) - atan2(LOW * tan(half), 1) : 0;
        fix = max(0, min(.35, fix + (low > 0 ? low * 9 : -.12) * dt));
      }
      const look = rise + tan(min(P, 1.3)) * 3 - tan(middle + fix) * (back + 3) - .7; aim_ = aim_ === null ? look : aim_ + (look - aim_) * (1 - exp(-7 * dt)); on = min(1, on + dt * 1.6);
      if (camera.aspect < .85 && way !== null) { const a = way - cam.yaw, deep = back + far * cos(a); view.fov = min(TALL.fov, 360 / PI * atan2(max(0, abs(far * sin(a)) - abs(slide)) / .85 / camera.aspect, max(1, deep))); } else view.fov = 0; // and with a rock behind the lens: a wider picture
      view.steep = STEEP; view.dist = claw < back_ * zoom ? max(5, claw) : back_ * zoom; /* never behind the claws of the nest */ view.look = on * on * (3 - 2 * on) * aim_ * max(0, min(1, (1.35 - P) / .3)); /* CAMERA: right over your head, with a rock beside you, it only looks at you; looking up from there turned the whole picture over */ return view;
    },
    reset() { high = on = back_ = fix = side = plain = to = run = slide = wait = 0; claw = 99; aim_ = way = seen_ = null; go.x = go.z = 0; free.fill(1); shade.fill(0); },
  }; return self;
}
