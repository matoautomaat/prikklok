// The lens during the greatest spells (47, 48, 49 and Blue River, 53): from the front while you gather, then wide for the blow, then softly back to where it was.
//   const S = createScene({ camera, C, cam });  S.step(F, dt, reduced) after cam.follow : it only moves the picture of this frame. Your stick and the
//   way you look stay as they were (cam.now is never touched). Quiet movement (settings.reduced): it does nothing at all.
import { Vector3 } from '../../vendor/three-0.188.0/three-wok.min.js';
import { clear } from '../camera.js';
import { DT } from './rt_space.js';
import { createFree } from './lens_free.js';
const { sin, cos, tan, abs, atan2, hypot, exp, min, max, PI } = Math;
const clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, turn = a => atan2(sin(a), cos(a));
// Beats in ticks: [from, { yaw: round you, 0 = behind and PI = right in front, dist, high: metres above your feet, at: height it looks at }]
export const FILM = {
  47: [[0, { yaw: PI - .5, dist: 4.4, high: 1.1, at: 1.25 }], [22, { yaw: PI - .28, dist: 5.4, high: .7, at: 2.5 }], [58, { yaw: .5, dist: 9.6, high: 3.4, at: 1.9 }], [150, null]],
  48: [[0, { yaw: PI - .55, dist: 3.9, high: .9, at: 1.35 }], [30, { yaw: PI + .3, dist: 4.4, high: 1.2, at: 1.35 }], [60, { yaw: .55, dist: 9.4, high: 3.6, at: 1.3 }], [150, null]],
  49: [[0, { yaw: PI - .5, dist: 3.7, high: .55, at: .8 }], [30, { yaw: PI - .2, dist: 3.1, high: .5, at: .8 }], [48, { yaw: .35, dist: 7.9, high: 3.7, at: .7, hold: true }], [148, { yaw: PI - .7, dist: 4.6, high: 1, at: .85 }], [196, null]],
  // Starless Hour: from the front while the hand goes up; wide while time stands; round to the side for the blow. Altar of Still Water: close on the two hands, then far enough for the water, whoever stands in it and the altar behind.
  64: [[0, { yaw: PI - .5, dist: 4, high: .9, at: 1.5 }], [40, { yaw: .5, dist: 9.4, high: 3.6, at: 1.1 }], [150, { yaw: .95, dist: 7.6, high: 1.7, at: 1.2 }], [212, null]],
  65: [[0, { yaw: PI - .35, dist: 2.9, high: .35, at: 1.2 }], [36, { yaw: .4, dist: 10.4, high: 3.9, at: 1.9 }], [252, null]],
  // Dance of the Fire Dragon: near his face while the mark lights up, then wide enough for three cuts and the whole turn of the dragon
  66: [[0, { yaw: PI - .45, dist: 2.7, high: .5, at: 1.25 }], [32, { yaw: PI - .2, dist: 1.75, high: .2, at: 1.45 }], [78, { yaw: .5, dist: 8.6, high: 2.9, at: 1.4 }], [150, { yaw: .4, dist: 11, high: 4.2, at: 2 }], [208, null]],
  // 67: from before you, low, while it comes in; then from far and high, for they fly three metres up and the dome is as wide as its reach.
  67: [[0, { yaw: PI - .5, dist: 3.4, high: .6, at: 1.15 }], [34, { yaw: PI - .25, dist: 2.3, high: .5, at: 1.3 }], [66, { yaw: .5, dist: 11.5, high: 4.6, at: 1.7 }], [138, null]],
  // Hot Lines: low beside the blade while it starts to glow, then behind you and high, so that every line hangs in the picture; it hardly moves until they have snapped.
  60: [[0, { yaw: PI - .95, dist: 3.5, high: .5, at: .75 }], [26, { yaw: 1.2, dist: 5, high: 1.3, at: .8, ahead: .6 }], [38, { yaw: .42, dist: 7.6, high: 5.2, at: .7, ahead: 1.9 }], [112, { yaw: .3, dist: 7.1, high: 4.4, at: .8, ahead: 1.8 }], [190, null]],
  // Iron Courier: you whistle, the van races through, then low before the machine while it stands up and roars, whole from head to foot.
  // mark: round the machine, from the one place shot() chose, so many times as far off as it needs to be in the picture whole; yaw: how far the lens drifts round it.
  59: [[0, { yaw: PI - .5, dist: 3.9, high: 1.1, at: 1.3 }], [22, { yaw: .25, dist: 8.2, high: 2.5, at: 1, hold: true }], [70, { yaw: .1, dist: 1, mark: true }], [112, { yaw: 0, dist: 1, mark: true }], [160, { yaw: -.08, dist: .9, mark: true }], [204, null]],
  // Blue River: low beside you, both you and the one before you in the picture from the first tick to the last. flank: whichever side is free;
  // ahead: it looks at a place so many metres before you. On a tall picture it stands more behind you, or one of the two would fall off the side.
  // At first it looks up along you: the worlds stand in a row above your head. When the last of it flies off, it looks after it.
  53: [[0, { yaw: 1.25, dist: 5.6, high: .35, at: 2.6, up: .35, grow: 1.32, ahead: .2, flank: true }], [28, { yaw: 1.1, dist: 3.6, high: .5, at: 1.6, up: .3, grow: 1.35, ahead: .5, flank: true }], [46, { yaw: .9, dist: 4.9, high: 1.25, at: .9, grow: 1.6, ahead: 2.6, flank: true }], [100, { yaw: .7, dist: 5.6, high: .7, at: 2.6, grow: 1.6, ahead: 3.4, flank: true }], [150, null]],
  // Hound of the Deep: near you while you dance, a look down at the sign, then low behind you on the side away from the hound. up: how much higher it looks beside a giant (1.5). trio: [you, the hound, who is before it], how much
  // each of the three pulls the middle of the picture; grow: how much further off beside a giant, wide: and how much further aside. It goes on by itself; do you step aside, then the lens is yours again.
  57: [[0, { yaw: .75, dist: 3.4, high: .7, at: 1, ahead: .6, flank: true, grow: 1.2 }], [40, { yaw: .45, dist: 4.8, high: 2.9, at: .3, flank: true, grow: 1.3, trio: [.4, .6, 0] }], [77, { yaw: .08, wide: .5, dist: 6.9, high: 1, at: 1.7, flank: true, grow: 1.25, trio: [.1, .7, .2] }],
    [163, { yaw: .62, slim: .95, dist: 7, high: 1.8, at: 1.2, flank: true, grow: 1.35, trio: [.1, .45, .45] }], [225, { yaw: .2, dist: 6.3, high: 1.4, at: 1.7, flank: true, grow: 1.4, trio: [.15, .75, .1] }], [262, null]],
  // Summon Enlightenment: near for the joined palms; low before you, so that the figure rises behind you and unfolds its arms; its face; then wide, you, the figure and the one it comes down on together.
  61: [[0, { yaw: PI - .4, dist: 2.7, high: 1.15, at: 1.25 }], [30, { yaw: PI - .16, dist: 8.6, high: .5, at: 5.4 }], [122, { yaw: PI - .08, dist: 7.2, high: 8.2, at: 10.9 }], [154, { yaw: PI - .74, sides: [PI - .74, .74 - PI, PI - 1.15, 1.15 - PI, PI - .35, .35 - PI, 1.4, -1.4], dist: 15, high: 3.4, at: 5.2, ahead: 1.2, hold: true }], [262, null]],
  // Thunder Wyrm: close for the two signs; then low before you, so that you stand small under a black sky and it opens its eyes behind you; round you while it winds over the field;
  // and from behind while it hangs there, dives and rams, with everybody in the picture.
  58: [[0, { yaw: PI - .5, dist: 2.7, high: 1.25, at: 1.2 }], [36, { yaw: PI - .35, dist: 7.4, high: .5, at: 2.55 }], [112, { yaw: .55, dist: 9, high: 1.1, at: 2.7 }], [150, { yaw: .5, dist: 10.6, high: 2.2, at: 3.2, hold: true }], [190, { yaw: .42, dist: 10.8, high: 3.2, at: 2, hold: true }], [268, null]],
};
// Before a giant there is no room in front of you: then the whole film from beside and behind, and always with you between the lens and the giant, also when it runs past you.
export const BIG = { 67: [[0, { yaw: 2.1, sides: [2.1, -2.1, 1.7, -1.7], dist: 2.8, high: .8, at: 1.2 }], [34, { yaw: 2.2, sides: [2.2, -2.2, 1.8, -1.8], dist: 2.2, high: 1, at: 1.35 }], [64, { yaw: .5, dist: 7.8, high: 4, at: 1.6 }], [138, null]],
  66: [[0, { yaw: 2.1, sides: [2.1, -2.1, 1.7, -1.7], dist: 2.3, high: .7, at: 1.25 }], [30, { yaw: 2.2, sides: [2.2, -2.2, 1.8, -1.8], dist: 2, high: 1.1, at: 1.42 }], [76, { yaw: .5, dist: 6.4, high: 2.9, at: 1.4 }], [150, { yaw: .4, dist: 7.6, high: 4.6, at: 1.6 }], [208, null]],
  61: [[0, { yaw: 1.7, dist: 2.7, high: 1.15, at: 1.25 }], ...FILM[61].slice(1, 3) /* the giant is not drawn for that moment */, [154, { yaw: PI - .75, sides: [PI - .75, .75 - PI, PI - 1.1, 1.1 - PI, 1.95, -1.95], dist: 19, high: 4.8, at: 5.6, ahead: 2.5, foe: true, hold: true }], [262, null]],
  60: [[0, { yaw: 1.2, dist: 3.6, high: .7, at: .9 }], [38, { yaw: .5, dist: 10.5, high: 4.6, at: 1.6, ahead: 1.4 }], [112, { yaw: .4, dist: 10, high: 4, at: 1.7, ahead: 1.4 }], [190, null]],
  58: [[0, { yaw: 1.5, dist: 2.8, high: 1.2, at: 1.2 }], [36, { yaw: 1, dist: 8.2, high: .5, at: 3 }], [112, { yaw: .6, dist: 10.5, high: 1.2, at: 3.4 }], [150, { yaw: .5, dist: 12, high: 2.4, at: 3.8, hold: true }], [190, { yaw: .45, dist: 12, high: 3, at: 2.8, hold: true }], [268, null]],
  59: [[0, { yaw: .7, dist: 4.4, high: 1.3, at: 1.4 }], [22, { yaw: .25, dist: 8.6, high: 2.7, at: 1.2, hold: true }], ...FILM[59].slice(2)] }; // the giant is where the front view would be
const HUGE = 1.9; // beside a giant the lens stands so much further off
// The place beside you with the freest view of both you and what lies before you: no wall, no animal, no friend of yours in between.
// -> what the yaw of the beats is multiplied by. near(): the bodies round you that are not in the fight, [{ x, z }].
function flank(F, p, front, C, near, beats, tall) {
  const X = sin(front), Z = cos(front), list = F.enemies.filter(e => e.hp).map(e => ({ x: e.x, z: e.z, r: e.boss ? 1.6 : .5, foe: true })).concat(near().map(e => ({ x: e.x, z: e.z, r: 1.2 }))); let best = 1, most = -1e9;
  const off = (e, ax, az, bx, bz) => { const x = bx - ax, z = bz - az, l = clamp(((e.x - ax) * x + (e.z - az) * z) / (x * x + z * z || 1)); return hypot(ax + x * l - e.x, az + z * l - e.z) - e.r; };
  for (const s of [1, -1, .6, -.6, 1.4, -1.4]) { let room = -.25 * Math.abs(Math.abs(s) - 1);
    for (const b of beats) { const w = front + PI + s * b.yaw * (tall ? .5 : 1), far = b.dist * (list.some(e => e.r > 1.5) ? HUGE : 1), x = sin(w) * far, z = cos(w) * far, ex = p.x + x, ez = p.z + z;
      if (C) { clear.tight = true; room += 2 * clear(C, p.x, p.y + 1.2, p.z, ex, p.y + b.high, ez); clear.tight = false; }
      for (const e of list) { room -= 1.2 * max(0, .5 - off(e, ex, ez, p.x + x * .15, p.z + z * .15)); if (!e.foe) room -= max(0, .5 - off(e, ex, ez, p.x + X * 3, p.z + Z * 3)); } }
    if (room > most + .05) { most = room; best = s; } }
  return best;
}
// 61: a far shot from the side where the lens keeps its distance. The first of `sides` that has room enough, else the roomiest.
export function roomy(C, p, front, b, tall) {
  if (!C) return b.sides[0]; let best = b.sides[0], most = -1; clear.tight = true; const d = b.dist * (tall ? 1.15 : 1);
  for (const s of b.sides) { const w = front + PI + s, u = clear(C, p.x, p.y + 1.2, p.z, p.x + sin(w) * d, p.y + b.high, p.z + cos(w) * d); if (u > most + .06) { most = u; best = s; } if (u > .85) break; }
  clear.tight = false; return best;
}
// From which side you are seen freely: how far the front view has to go round so that no animal stands before the lens.
function open(F, p, front) {
  let best = 0, most = -1; for (const o of [0, .9, -.4, 1.35, -.9, 1.8, -1.4]) { const w = front + PI + PI - .4 + o, x = sin(w), z = cos(w); let room = 2.2;
    for (const e of F.enemies) { if (!e.hp) continue; const l = clamp(((e.x - p.x) * x + (e.z - p.z) * z) / 4.6) * 4.6; if (l > .4) room = min(room, hypot(p.x + x * l - e.x, p.z + z * l - e.z) - (e.boss ? 1.4 : .5)); }
    if (room > most + .25) { most = room; best = o; } if (room > 1.1) break; }
  return best;
}
// 59: from where the machine is seen whole while it changes and roars: nobody between it and the lens, no wall, and rather its front than its side.
// -> { w: which way from the machine, far, high, at }. fov in degrees; near: bodies outside the fight, [{ x, z }]
const TALL = 4.6, BROAD = 4; // the machine, in metres, with its arms and doors out
const thick = e => e.boss ? e.boss === 'donderwiek' ? 5 : 3 : .6; // half as wide as it is; the bird with its wings
export const gap = (e, ex, ez, m) => e.boss ? min(air(e, ex, ez, m), air({ boss: e.boss, x: e.x + sin(e.yaw || 0) * AHEAD, z: e.z + cos(e.yaw || 0) * AHEAD }, ex, ez, m)) : air(e, ex, ez, m); // a giant: its head too
const AHEAD = 3.6;
function air(e, ex, ez, m) { // metres of air between a body and the machine as the lens sees it; behind the machine: enough
  const x = m.x - ex, z = m.z - ez, l = hypot(x, z) || 1, u = ((e.x - ex) * x + (e.z - ez) * z) / l; if (u > l + .4 || u < -thick(e)) return 9;
  return abs((e.x - ex) * z - (e.z - ez) * x) / l - thick(e) - BROAD / 2 * (m.size || 1) * clamp(u / l);
}
export function shot(F, road, C, near, fov, aspect) {
  const size = road.big ? 1.3 : 1, half = tan(fov * PI / 360), far = max(TALL * size * .64 / half, BROAD * size * .54 / (half * aspect)) + 1.1 * size, high = .7, m = { x: road.post.x, z: road.post.z, size }, list = F.enemies.filter(e => e.hp > 0).concat(near, F.player); let best = 0, least = 1e9;
  for (let i = 0; i < 25; i++) { const o = (i + 1 >> 1) * (i & 1 ? 1 : -1) * PI / 12, w = road.face + o, ex = m.x + sin(w) * far, ez = m.z + cos(w) * far; let c = 1.1 * max(0, abs(o) - .3) + .3 * max(0, .3 - abs(o)) + (abs(o) > 1.4 ? 4 : 0); // its back only when there is a wall everywhere else
    if (C) { clear.tight = true; c += 9 * (1 - min(1, clear(C, m.x, road.post.y + 1.2, m.z, ex, road.post.y + high, ez))); clear.tight = false; }
    for (const e of list) c += (e.boss ? 5 : 1.2) * clamp((.4 - gap(e, ex, ez, m)) / 1.2);
    if (c < least - .01) { least = c; best = w; } }
  return { w: best, far, high, at: TALL * size * .57, m };
}
export function createFilm({ camera, C, cam, near = () => [], body = () => null }) { // body(e): an enemy as balls (giant_shape.js)
  const guard = createFree(), balls = [], pool = [], aim = { x: 0, y: 0, z: 0 }; // LENS: never in a giant
  const now = { k: 0, yaw: 0, dist: 7, high: 3, at: 1.2, ahead: 0 }, me = new Vector3(), mid = new Vector3(), eye = new Vector3(), to = new Vector3(), look = new Vector3(); let seen = null, aside = 0, way = 0, film = null, last = null, front = 0, clock = 0, side = 1, huge = false, view = null; const hidden = new Set();
  const lair = { x: 0, y: 0, z: 0 }, foe = { x: 0, y: 0, z: 0 };
  function three(F, p, [a, b, c]) { // you, the hound of 57 and who stands before it (never further than six metres)
    const h = F.hero.hound; if (h) { lair.x = h.at.x + sin(h.yaw) * 1.5 * (h.big ? 1.5 : 1); lair.z = h.at.z + cos(h.yaw) * 1.5 * (h.big ? 1.5 : 1); /* its head */ const e = h.foe, d = e ? hypot(e.x - lair.x, e.z - lair.z) : 0, k = d ? min(1, 6 / d) : 0; if (d) { foe.x = lair.x + (e.x - lair.x) * k; foe.z = lair.z + (e.z - lair.z) * k; } else { foe.x = lair.x + sin(h.yaw) * 4; foe.z = lair.z + cos(h.yaw) * 4; } }
    return me.set(p.x * a + lair.x * b + foe.x * c, p.y, p.z * a + lair.z * b + foe.z * c);
  }
  // A rush, or going round a giant: you stay in the picture. It looks a little more towards you, only as far as it has to. Not for 59 and 61: there the picture is of the machine and of the figure.
  let seeing = false, home = false; const look_ = (F, body) => { balls.length = 0; if (seeing) for (const e of F.enemies) if (e.boss && !hidden.has(e.id)) for (const b of body(e) || []) { const o = pool[balls.length] ||= { x: 0, y: 0, z: 0, r: 0 }; o.x = b.x; o.y = b.y; o.z = b.z; o.r = b.r; balls.push(o); } };
  let lean = 0; const body_ = new Vector3(), at_ = new Vector3(), seen_ = new Vector3(), seen_look = new Vector3();
  function keep(p, at, dt, on) {
    let want = 0; body_.set(p.x, p.y + 1, p.z); at_.copy(at); if (on) for (; want < 1; want += .1) { camera.lookAt(at.lerpVectors(at_, body_, want)); camera.updateMatrixWorld(); seen_.copy(body_).project(camera); if (seen_.z < 1 && abs(seen_.x) < .8 && abs(seen_.y) < .8) break; }
    lean += (want - lean) * (1 - exp(-(want > lean ? 20 : 3) * dt)); at.lerpVectors(at_, body_, min(1, lean));
  }
  const toFoe = (F, p) => { const e = F.enemies.find(e => e.boss && e.hp > 0); return e ? max(0, min(11, (e.x - p.x) * sin(front) + (e.z - p.z) * cos(front))) : 2.5; }; // how far before you the giant stands
  return {
    get on() { return now.k > .01; },
    get stage() { return film && view ? view.w : null; }, // from which side 59 is looked at: it turns its face there while it stands up (view_more_courier.js)
    hidden, // who stands between the lens and the machine of 59 while it changes: not drawn until the lens goes back (its signs on the ground stay)
    // the fight is over in the middle of it: the usual lens glides on from here
    give(cam) { if (now.k > .05 && cam.now && now.yaw !== null) { const d = hypot(now.dist, now.high - now.at); cam.now.yaw = turn(now.yaw + guard.side + PI); cam.now.dist = d; cam.now.pitch = min(.9, max(.05, atan2(now.high - now.at, now.dist))); } hidden.clear(); film = null; now.k = 0; guard.clear(); },
    clear() { hidden.clear(); film = null; now.k = 0; last = null; guard.clear(); },
    // after the bodies are placed (integration.js). now_(e): the body as it is drawn
    settle(F, now_) { if (!film || home) return; seeing = true; look_(F, now_); /* also in the shots of the machine: there it is only this */ if (guard.settle(camera.position, mid, balls)) camera.lookAt(seen_look); },
    get aside() { return guard.side; }, get pull() { return guard.pull; }, get k() { return now.k; },
    step(F, dt, reduced) {
      const a = F?.hero.action, p = F?.player, road = F?.hero.courier?.road;
      if (a && a !== last && FILM[a.skill] && a.paid && !reduced) { last = a; view = null; hidden.clear(); film = BIG[a.skill] && F.enemies.some(e => e.boss && e.hp > 0) ? BIG[a.skill] : FILM[a.skill]; front = a.yaw; aside = open(F, p, front); side = F.hero.hound ? F.hero.hound.side : film[0][1].flank ? flank(F, p, front, C, near, film.map(f => f[1]).filter(Boolean), camera.aspect < .85) : 1; huge = F.enemies.some(e => e.boss && e.hp > 0); clock = a.t; mid.set(p.x, p.y, p.z); if (now.k < .01) { now.yaw = null; now.ahead = lean = 0; guard.clear(); } }
      if (!film) return; clock = a && a === last ? a.t : clock + dt; // on a slow phone the fight runs behind the clock on the wall
      if (last?.skill === 57 || last?.skill === 61 ? F.hero.dodge > 0 || F.result : !a && last?.skill !== 48) clock = max(clock, film.at(-1)[0] * DT); // your body is free: back (the dragon flies on by itself)
      let beat = film[0][1], fresh = 0; for (const [t, b] of film) if (clock >= t * DT) { beat = b; fresh = clock - t * DT; }
      if (beat?.mark && road && !view) view = shot(F, road, C, near(), camera.fov || 50, camera.aspect);
      if (beat !== seen) { if (beat && !beat.mark && seen?.dist > 7 && beat.dist < 7 && a) { front = a.yaw; aside = open(F, p, front); } if (beat?.sides) way = roomy(C, p, front, beat, camera.aspect < .85); if (!beat && seen && now.yaw !== null) now.yaw += guard.fold(); seen = beat; } // from near again: once more the free side
      // where the lens is by itself, as a place round you
      eye.copy(camera.position); if (beat?.flank && a && a === last) front = a.yaw; if (film === BIG[58]) { const g = F.enemies.find(e => e.boss && e.hp > 0); if (g && hypot(g.x - p.x, g.z - p.z) > 1.2) front = atan2(g.x - p.x, g.z - p.z); } const flat = hypot(eye.x - p.x, eye.z - p.z), usual = atan2(eye.x - p.x, eye.z - p.z), own = eye.y - p.y;
      const off = beat ? 1 : clamp(fresh / .2 + .15); now.k += ((beat ? 1 : 0) - now.k) * (1 - exp(-(beat ? 9 : 4.2 * off) * dt)); /* it leaves softly */ if (!beat && now.k < .25) hidden.clear(); if (!beat && now.k < .012 && !guard.busy) { film = null; now.k = 0; guard.clear(); return; }
      if (now.yaw === null) Object.assign(now, { yaw: usual, dist: flat, high: own, at: 1.2 });
      const ease = 1 - exp(-min(9, 3.2 + fresh * 9) * off * dt), tall = camera.aspect < .85, mark = beat?.mark && view, goal = !beat ? usual : mark ? view.w + beat.yaw : beat.flank ? front + PI + side * (huge && beat.wide || beat.yaw) * (tall ? beat.slim || .5 : 1) : front + PI + (beat.sides ? way : beat.yaw) + (beat.dist < 7 ? aside : 0);
      now.yaw += turn(goal - now.yaw) * ease; now.dist += ((mark ? view.far * beat.dist : beat ? beat.dist * (beat.flank ? (huge ? beat.grow || HUGE : 1) * (tall ? 1.2 : 1) : tall ? beat.dist > 7 ? 1.15 : 1 : 1) : flat) - now.dist) * ease; now.high += ((mark ? view.high : beat?.high ?? own) - now.high) * ease; now.at += ((mark ? view.at : beat ? beat.at + (beat.flank && huge ? beat.up ?? 1.5 : 0) : 1.2) - now.at) * ease; now.ahead += ((beat?.foe ? toFoe(F, p) * (tall ? .95 : .7) : beat?.ahead || 0) - now.ahead) * ease;
      if (!beat?.hold) mid.lerp(beat?.mark && road ? me.set(road.post.x, road.post.y, road.post.z) : beat?.trio ? three(F, p, beat.trio) : me.set(p.x, p.y, p.z), 1 - exp(-(beat?.trio ? 5 : 7) * dt));
      // never through a wall or a hill: the arm gets shorter, as with cam.follow
      let d = now.dist; const x = sin(now.yaw), z = cos(now.yaw);
      if (C) { clear.tight = true; const u = clear(C, mid.x, mid.y + 1.2, mid.z, mid.x + x * d, mid.y + now.high, mid.z + z * d); clear.tight = false; d = max(2, d * max(.25, u - .04)); }
      to.set(mid.x + x * d, mid.y + now.high, mid.z + z * d); look.set(mid.x + sin(front) * now.ahead, mid.y + now.at, mid.z + cos(front) * now.ahead);
      if ((last?.skill === 58 || beat?.sides) && d < now.dist) { const u = min(1, d / now.dist * 1.15); look.y = mid.y + 1.35 + (now.at - 1.35) * u; to.y += (1 - u) * .7; } // little room (a hill, a bush): you stay in the picture
      if (mark) for (const e of F.enemies) if (e.hp > 0 && !hidden.has(e.id) && gap(e, to.x, to.z, view.m) < (e.boss ? .6 : 0)) hidden.add(e.id);
      if (film === BIG[61]) { if (beat && !beat.hold) { if (clock > .3) for (const e of F.enemies) if (e.boss) hidden.add(e.id); } else hidden.clear(); } // 61 before a giant: it stands where the lens must be to see the figure; back when the palm comes
      // a giant that stands there already: round it (lens_free.js). The machine of 59 has its own place, chosen by shot()
      home = !beat && now.k < .012; /* at last, whatever stands there */ seeing = !mark && !home; look_(F, body);
      const far = beat ? beat.dist * (beat.flank ? (huge ? beat.grow || HUGE : 1) * (tall ? 1.2 : 1) : tall && beat.dist > 7 ? 1.15 : 1) : flat, on = beat ? goal : usual; aim.x = mid.x + sin(on) * far; aim.y = mid.y + (beat ? beat.high : own); aim.z = mid.z + cos(on) * far;
      const free = () => guard.step(dt, { eye: camera.position, goal: aim, p, mid, balls, C });
      if (now.k > .995) { camera.position.copy(to); free(); camera.position.y += cam?.dip || 0; keep(p, look, dt, huge && !mark && !beat?.sides && last?.skill !== 61); camera.lookAt(seen_look.copy(look)); return; }
      // between the two: round you, never through you
      const s = smooth(now.k), q = usual + turn(now.yaw - usual) * s, r = flat + (d - flat) * s; me.set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(eye.distanceTo(look)).add(eye);
      camera.position.set(p.x + (mid.x - p.x) * s + sin(q) * r, p.y + (mid.y - p.y) * s + own + (now.high - own) * s, p.z + (mid.z - p.z) * s + cos(q) * r); free(); me.lerp(look, s); keep(p, me, dt, huge && !mark && last?.skill !== 61); camera.lookAt(seen_look.copy(me));
    },
  };
}
