// The lens in a fight with an animal. It stands a little aside and above, so that you see both yourself and the animal, and it rests as long
// as that is so. Only when something is wrong (you stand in front of the animal, somebody goes out of the picture, a hill or a wall comes
// between) it looks for the nearest place where it is right, goes there softly and rests again. Whoever turns the view himself keeps it.
//   const L = createFightLens({ C, cam, camera, view })    view: combatFraming(), what cam.view gets
//   L.begin()                                              a fight begins: from the view as it is, no jump
//   L.step(dt, { me, F, turned, reduced })                 once a picture, before cam.follow
// Every place round you gets a price (price()); the cheapest one wins, but only when it is clearly better than where the lens goes already.
// Only numbers, no three.js: tests/sky/realtime-lens.test.mjs.
import { clear, turn } from '../camera.js';
import { BY_ID } from '../echo/rules/species.js';
import { threat } from './framing.js';
import { ROOMY, aim, createRoom, see } from './room_lens.js'; // ROOM: a fight between walls

const { sin, cos, tan, abs, min, max, sqrt, exp, hypot, atan2, sign, floor, PI } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const YOU = { wide: .31, tall: 1.62 }, GROWN = 1.35; // your own body; an animal is drawn so much larger than species.js says (beasts.js)
export const LENS = {
  pitch: .52, close: .66, steep: .9, // how far it looks down: usually; right beside a small animal; when the ground behind you is in the way
  speed: .95, haste: 2.3, start: 5, dash: 11, open: 3.8, // PHONE: open: the fight begins and the animal stands behind you
  // rad/s and rad/s2: usually; when who strikes is out of the picture
  tall: 6.2, // PHONE: the same for a phone held upright (it was 8.2: the animal was a stamp in a field of grass)
  step: 5, also: 2.4, brisk: 1.5, // PHONE: upright a group did not fit: metres back while another one is at the edge, how much the others count (.6 on a wide screen: there they are in the picture anyway), rad/s round a group
  slide: 1.1, // PHONE: metres the lens goes aside with a group: with you in the middle half of a narrow picture was empty
  under: 1, // how bad it is when whom you fight is under your thumb
  near: 5, reach: .42, // PLAY: metres back on a wide screen, and so much more for every metre between you two
  better: .25, itch: .1, // so much better a place must be, for so long, before the lens leaves where it is
  flat: .3, thumb: [.42, .7], // PHONE: a quick swipe tips the view as well: never further than flat .. steep, and after a while it is back where you can read the animal
  yours: 1.2, keep: 5, // seconds: you turned it, it waits; so long after that it only comes for somebody you cannot see
};
const SIDES = 24, WAY = 2 * PI / SIDES, DOWN = .36; // places round you of which it knows if the ground is in the way
const size = e => { const s = BY_ID[e.species]?.stages[0]; return s ? { w: s.r * GROWN, h: s.size * GROWN } : e.boss ? { w: 1.7, h: 3.6 } : { w: .4, h: .8 }; };

// How much of the animal is behind you (0..1), seen from the eye. Two upright shapes, so it goes from one to the other without steps.
// COURIER: how much a big helper (59 Iron Courier: q, r wide, h tall) stands between the eye and p, 0..1.
export function between(eye, p, q, r = 1.5, h = 4.4) {
  const x = p.x - eye.x, z = p.z - eye.z, l = x * x + z * z || 1, u = ((q.x - eye.x) * x + (q.z - eye.z) * z) / l; if (u > .97 || u < -.25) return 0;
  const k = max(0, u), off = hypot(eye.x + x * k - q.x, eye.z + z * k - q.z), y = eye.y + (p.y + 1 - eye.y) * k - q.y; return clamp((r + .6 - off) / .8, 0, 1) * clamp((h + .5 - y) / .8, 0, 1);
}
export function covered(eye, me, e, w, h) {
  const ax = e.x - eye.x, az = e.z - eye.z, a = hypot(ax, az), bx = me.x - eye.x, bz = me.z - eye.z, b = hypot(bx, bz); if (b >= a || b < .2) return 0;
  const side = (ax * bz - az * bx) / a, along = (ax * bx + az * bz) / a; if (along <= .1) return 0;
  const k = a / along, wide = max(0, min(w, side * k + YOU.wide * k) - max(-w, side * k - YOU.wide * k)) / (2 * w);
  const at = y => eye.y + (me.y + y - eye.y) * k - e.y, high = max(0, min(h, at(YOU.tall)) - max(0, at(0))) / h;
  return min(1, wide) * min(1, high);
}
// Where a point stands in the picture: x and y from -1 to 1, z the metres before the lens. o: yaw, pitch, dist, up, look, fov, aspect
export function spot(o, me, x, y, z, out = {}) {
  const cp = cos(o.pitch), sp = sin(o.pitch), fx = sin(o.yaw), fz = cos(o.yaw), dx = x - me.x + fx * cp * o.dist, dy = y - me.y - o.up - sp * o.dist, dz = z - me.z + fz * cp * o.dist;
  const down = atan2(sp * o.dist + sp / cp * 3 - o.look, cp * o.dist + 3), f = dx * fx + dz * fz, r = -dx * fz + dz * fx + (o.slide || 0), c = cos(down), s = sin(down), T = tan(o.fov * PI / 360);
  const deep = f * c - dy * s, high = f * s + dy * c; out.z = deep; out.x = deep > .1 ? r / deep / T / o.aspect : 9 * (sign(r) || 1); out.y = deep > .1 ? high / deep / T : -9; return out;
}
const over = (v, a, b) => clamp((abs(v) - a) / (b - a), 0, 1);
// PHONE: how much of a place in the picture lies under your thumbs (0..1): the stick at the bottom left, the buttons at the bottom right.
export function thumbs(x, y, tall) {
  const k = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  return tall ? max(k(-x, .35, .6) * k(-y, .15, .32), k(x, -.12, .12) * k(-y, .4, .6)) : max(k(-x, .4, .62) * k(-y, .1, .4), k(x, .42, .64) * k(-y, -.1, .2));
}

export function createFightLens({ C, cam, camera, view }) {
  const house = createRoom({ C }), look = {}, spare = {}, crowd = []; let inn = false; // ROOM
  const low = new Float32Array(SIDES), high = new Float32Array(SIDES), eye = {}, at = {}, o = { yaw: 0, pitch: 0, dist: 0, up: 1.35, look: .7, fov: 50, aspect: 1 };
  let was = 0 /* ROOM: how much of whom you fight was out of the picture just now */, goal = 0, itch = 0, spin = 0, rest = 0, own = 0, held = null, next = 0, up = 0, far = 0, more = 0, slide = 0, begun = false, first = 0, fresh = 0, full = 7, shut = 0, odd = false;
  const cross = (table, yaw) => { const s = ((yaw / WAY) % SIDES + SIDES) % SIDES, i = floor(s), k = s - i; return table[i % SIDES] * (1 - k) + table[(i + 1) % SIDES] * k; };
  const place = (me, yaw, pitch, dist) => { eye.x = me.x - sin(yaw) * cos(pitch) * dist; eye.y = me.y + o.up + sin(pitch) * dist; eye.z = me.z - cos(yaw) * cos(pitch) * dist; return eye; };
  // Is there ground or a wall between you and the lens there? 0: free, 1: it would have to stand on your neck. What goes thin by itself (trees, stones) does not count.
  function room(me, i, pitch, e, h) {
    const q = place(me, i * WAY, pitch, full); clear.firm = clear.tight = true; const u = clear(C, me.x, me.y + o.up, me.z, q.x, q.y, q.z);
    let v = clamp((.9 - u) / .5, 0, 1); if (v < 1 && e) { const k = u - .02; if (clear(C, e.x, e.y + h, e.z, me.x + (q.x - me.x) * k, me.y + o.up + (q.y - me.y - o.up) * k, me.z + (q.z - me.z) * k) < 1) v = max(v, .45); }
    clear.firm = clear.tight = false; return v;
  }
  function feel(me, i, e) { const h = e ? size(e).h : 0; low[i] = room(me, i, LENS.pitch, e, h); high[i] = low[i] ? room(me, i, LENS.steep, e, h) : 0; }
  // How far aside the lens stands there, so that you and everybody round you lie evenly about the middle. + is the side of spot()'s x
  function evenly(yaw, s) {
    if (camera.aspect >= .85) return 0; const fx = sin(yaw), fz = cos(yaw); let lo = 0, hi = 0, n = 0;
    for (const q of s.F.enemies) { if (q.hp <= 0 || q.dummy) continue; const dx = q.x - s.me.x, dz = q.z - s.me.z; if (dx * dx + dz * dz > 49) continue; const r = dz * fx - dx * fz; n++; lo = min(lo, r); hi = max(hi, r); }
    return n < 2 ? 0 : clamp(-(lo + hi) / 2, -LENS.slide, LENS.slide);
  }
  // ROOM: where the lens would really stand if it looks that way, and what a place right against a wall costs
  function stand(me, yaw) { const { back, rise } = house.back(yaw, spare); eye.x = me.x - sin(yaw) * back; eye.y = me.y + ROOMY.up + rise; eye.z = me.z - cos(yaw) * back; aim(eye, me, crowd, o.fov, o.aspect, look); return ROOMY.wall * clamp((3 - back) / 2.4, 0, 1); }
  const point = (me, x, y, z) => inn ? see(eye, look, x, y, z, o.fov, o.aspect, at) : spot(o, me, x, y, z, at);
  // What a place costs. e: the one you look at, danger: whose blow is on its way
  function price(yaw, s, e, danger, calm) {
    const me = s.me; o.yaw = yaw; o.slide = evenly(yaw, s); if (!inn) place(me, yaw, o.pitch, o.dist); let sum = inn ? stand(me, yaw) : 4 * min(cross(low, yaw), .18 + cross(high, yaw)), lost = 0, other = 0;
    for (const q of s.F.enemies) {
      if (q.hp <= 0 || q.dummy) continue; const main = q === e, hot = q === danger, w = hot ? 3 : main ? 2.4 : camera.aspect < .85 ? LENS.also : .6, { w: wide, h } = size(q), d = hypot(q.x - me.x, q.z - me.z); if (!main && !hot && d > 7) continue;
      point(me, q.x, q.y + h * .5, q.z); const gone = max(over(at.x, .5, .95), at.y > 0 ? over(at.y, .72, .95) : over(at.y, .6, .9), s.touch ? (camera.aspect >= .85 ? .6 : main || hot ? LENS.under : .3) * thumbs(at.x, at.y, camera.aspect < .85) : 0);
      sum += w * gone * (inn && (main || hot) ? ROOMY.keen : 1); if (inn && (main || hot)) sum += ROOMY.before * clamp((ROOMY.clear - at.z) / 1.2, 0, 1); /* ROOM: not with the animal right before the lens */ if (main || hot) lost = max(lost, gone); else other = max(other, gone); if (!calm) sum += w * max(0, covered(eye, me, q, wide, h) - .08);
    }
    const c = s.F.hero?.courier?.p; if (c && !(own > 0)) { sum += 2.6 * between(eye, me, c) + (e ? 1.6 * between(eye, e, c) : 0); spot(o, me, c.x, c.y + 2.4, c.z, at); sum += .3 * over(at.x, .7, 1.2); } // COURIER: the lens goes where the machine is not in the way, and still in the picture
    price.lost = lost; price.other = other; return sum;
  }
  function begin(wait = 0) { begun = false; house.clear(); view.inn = null; first = wait; view.steep = LENS.steep; view.slide = 0; }
  function step(dt, s) {
    const { me, F, turned, reduced } = s, e = F.target || F.primary, danger = threat(F), d = hypot(e.x - me.x, e.z - me.z), tall = camera.aspect < .85;
    if (!begun) { begun = true; goal = cam.yaw; itch = spin = own = up = shut = more = slide = view.slide = 0; rest = first; fresh = 1.4; held = null; far = view.dist = cam.now?.dist || 7; for (let i = 0; i < SIDES; i++) low[i] = high[i] = 0; next = 0; }
    inn = !!s.indoors; view.inn = null; if (inn) { crowd.length = 0; for (const q of [e, danger, ...F.enemies]) if (q && q.hp > 0 && !q.dummy && !crowd.includes(q) && (q === e || hypot(q.x - me.x, q.z - me.z) < ROOMY.near)) crowd.push(q); house.feel(me, far || 4.5); view.inn = crowd; } // ROOM
    o.fov = camera.fov; o.aspect = camera.aspect; o.up = tall ? 1.3 : 1.35; o.look = tall ? .75 : .7;
    // ---- how far away, how far down
    let many = 0; for (const q of F.enemies) if (q !== e && q.hp > 0 && !q.dummy && hypot(q.x - me.x, q.z - me.z) < 7) many = tall ? 1.1 : .8; // a group: a step further back
    const big = tall || e.boss ? 0 : clamp(size(e).h - 1.2, 0, 1.6) * 1.1; // PLAY: a big animal needs the room, a small one was 7 % of the picture on a pc
    const zoom = clamp(cam.zoom || 1, .8, 1.35), near = clamp((3 - d) / 1.2, 0, 1), want = ((e.boss ? 12 : tall ? LENS.tall : LENS.near + big) + min(d, e.boss ? 12 : 7) * (e.boss ? .46 : LENS.reach) + many + more + clamp((me.y - e.y - 1.5) * .7, 0, 4)) * zoom, room_ = inn ? (tall ? ROOMY.tall : ROOMY.wide) * zoom : 0; // and when you jump high above it
    const wish = room_ || want; far += (wish - far) * (1 - exp(-2.2 * dt)); view.dist = far; full = wish; o.dist = inn ? wish : min(wish, (cam.now?.dist || wish) + .8);
    // ---- the ground: every picture one place round you and the one you look from
    // and whether you yourself are behind it at this moment. Then it does not wait: who sees nothing but grass cannot play.
    const here = floor(cam.yaw / WAY + .5), n = camera.position; clear.firm = clear.tight = true; shut = clear(C, me.x, me.y + 1.1, me.z, n.x, n.y, n.z) < .97 ? shut + dt : max(0, shut - 2 * dt); clear.firm = clear.tight = false;
    if (inn) shut = 0; const blind = shut > .08; if (shut > .4) shut = .4;
    for (let k = blind ? 4 : 1; k--; next++) feel(me, ((here + (next & 1 ? (next >> 1) % SIDES : (next >> 1) % 3 - 1)) % SIDES + SIDES) % SIDES, e);
    if (s.touch && (turned || cam.hands > 0)) cam.pitch = clamp(cam.pitch, LENS.flat, LENS.steep);
    if (fresh > 0) { fresh = turned ? 0 : fresh - dt; if (inn) { stand(me, cam.yaw); point(me, e.x, e.y + size(e).h * .5, e.z); } else spot(o, me, e.x, e.y + size(e).h * .5, e.z, at); if (fresh > 0 && (abs(at.x) > .8 || abs(at.y) > .9)) rest = 0; else if (rest > 0) fresh = 0; } // you began with your back to it: it does not wait
    if (turned) { rest = LENS.yours; own = LENS.keep; spin = 0; goal = cam.yaw; held = cam.pitch; } else if (rest > 0) { rest -= dt; if (blind && rest < LENS.yours - .3) rest = 0; } else own = max(0, own - dt);
    if (cam.hands > 0) held = cam.pitch;
    const usual = LENS.pitch + (LENS.close - LENS.pitch) * near, blocked = cross(low, cam.yaw), better = blocked - cross(high, cam.yaw);
    up += ((blind ? 1 : better > .12 ? min(1, better * 2) : 0) - up) * (1 - exp(-(blind ? 9 : better > .12 ? 3 : 1.2) * dt));
    if (rest <= 0) { const p = held === null ? usual : own > 0 ? held : s.touch ? clamp(held, ...LENS.thumb) : clamp(held, LENS.flat, LENS.steep), wish = max(p, p + (LENS.steep - p) * up); cam.pitch += clamp((wish - cam.pitch) * (blind ? 8 : 3), -.7, blind ? 1.4 : .7) * dt * (reduced ? .6 : 1); }
    o.pitch = max(.1, cam.pitch);
    // ---- where to stand
    if (rest > 0) { goal = cam.yaw; spin = 0; return; }
    const calm = reduced || own > 0, far_ = inn ? was > .35 ? ROOMY.turn : ROOMY.stay : .3, now = price(cam.yaw, s, e, danger, calm), lost = price.lost, side = price.other, old = goal === cam.yaw ? now : price(goal, s, e, danger, calm) + far_ * abs(turn(goal - cam.yaw)); let best = now, to = cam.yaw;
    // Looking round costs something: every second picture is soon enough.
    odd = !odd; if (odd) for (let i = 1; i <= 26; i++) for (const k of [-1, 1]) { const a = k * i * .12, c = price(cam.yaw + a, s, e, danger, calm) + far_ * abs(a); if (c < best - .001) { best = c; to = cam.yaw + a; } }
    const hurry = lost > .35 || blind; was = lost; if (odd) itch = best + LENS.better < old ? itch + 2 * dt : 0;
    if (odd && itch > (hurry ? .03 : LENS.itch)) { goal = turn(to); itch = 0; }
    more += ((tall ? LENS.step * min(1, side * 2) : 0) - more) * (1 - exp(-(side > .1 ? 2.5 : .5) * dt)); // the second one at the edge of an upright picture: a step back for as long as that lasts
    slide += (evenly(cam.yaw, s) - slide) * (1 - exp(-3 * dt)); view.slide = -slide; // camera.js counts it to the right, spot() what it does to the others
    // ---- and going there: it sets off softly, and slows down in time
    const left = turn(goal - cam.yaw), soon = hurry && fresh > 0, A = soon ? LENS.dash * 2 : hurry ? LENS.dash : LENS.start, top = (soon ? LENS.open : hurry ? inn ? ROOMY.haste : LENS.haste : tall && many ? LENS.brisk : LENS.speed) * (reduced ? .7 : 1), v = sign(left) * min(top, sqrt(2 * A * .5 * abs(left)), abs(left) * 6);
    spin += clamp(v - spin, -A * dt, A * dt); if (abs(left) < .004 && abs(spin) < .05) spin = 0; cam.yaw = turn(cam.yaw + spin * dt);
  }
  return { begin, step, get yours() { return held != null; }, get goal() { return goal; }, get spin() { return spin; }, get wide() { return inn ? camera.aspect < .85 ? ROOMY.fov.tall : ROOMY.fov.wide : 0; } /* ROOM */, low, high };
}
// A flick of the view: a short quick swipe that stops at once. -1 or 1 in the picture after it, otherwise 0. Going on turning is just looking.
export const FLICK = { far: 70, time: .2, still: .05 };
export function flicker() {
  let sum = 0, time = 0, still = 9;
  return (x, dt) => {
    if (x) { if (still > .12) sum = time = 0; sum += x; time += dt; still = 0; return 0; }
    const was = still; still += dt; if (was >= FLICK.still || still < FLICK.still) return 0;
    const ok = abs(sum) >= FLICK.far && time <= FLICK.time, way = sign(sum); sum = time = 0; return ok ? way : 0;
  };
}
