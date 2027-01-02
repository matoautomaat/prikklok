// WOLKENTUIN, your companions: up to three that walk with you, each in its own way. One runs ahead and looks back at you, one
// trots beside you, one dawdles, sniffs at everything and has to hurry after you. They follow the way you went yourself: over
// bridges, up a ledge with a hop. Who is hopelessly lost comes back in a soft puff of light. When you stand still they come and
// sit with you, greet each other, and one of them points at what lies hidden near you.
//
//   const pack = createPack({ W, C, w, beasts, me, say })
//   pack.set(creatures)       who walks with you now (0..3); a new friend comes from the place where you made friends
//   pack.update(dt, t)        every picture
//   pack.calm(on)             true while a battle, a song or a growing up runs: they stop and watch. Who takes a B from at() in
//                             that time may move it as it likes; afterwards it walks on from where it was left
//   pack.greet()              they are glad to see you
//   pack.stay(id)             'Pet' is on your screen for this one: it waits where it is (said again ten times a second; not said, it goes on)
//   pack.at(id) -> B or null  pack.has(id)
// What is still hidden comes from lights.js (nav.finds). Nothing here is made anew while you walk.
import { createNav, actor, plan, drop, idle, gaze, feel, live, show, dice, clamp, wrap, TAU } from './nav.js';
import { bodyOf, voice, sight } from './wild.js';
import { charms } from './befriend.js';
import { hides } from './seat_clear.js'; // nobody before you at a table
import { BY_ID } from './rules/species.js';

// where each of them likes to be: metres ahead (and more when you run) and to the side, and how it fills its time
const ROLES = [
  { key: 'scout', ahead: 2.3, more: 0.42, side: 1.75, every: [6, 10] },
  { key: 'mate', ahead: 0.35, more: 0.06, side: 1.5, every: [9, 15] },
  { key: 'dawdler', ahead: -1.7, more: -0.12, side: 1.7, every: [7, 12] },
];
const WAYS = [-1.35, 1.35, -0.75, 0.75, 0]; // somebody who walks with you stands within reach of your hands (carry.js), on the other side when there is no room on her own
const LIKES = { playful: [3, 1, 1], brave: [2.6, 2, 0], proud: [1.4, 2.6, 1], calm: [0, 2.2, 2.4], shy: [0, 1.6, 3] }; // which temper likes which place
const CRUMBS = 72, STEP = 0.75, LOST = 17, NEAR = 11; // the way you went: how many places, how far apart; so far away is lost; so far it smells a find

// person: a princess who walks with you (guest.js) follows the same way, on your other side, and does not do what only animals do
// She is never further away than HERS, and she comes back beside you in a fight too: then a few steps aside
const HERS = 14, PERSON = { r: .3, h: 1.62, walk: 1.5, run: 8.6 }, HER = { key: 'mate', ahead: .15, more: .04, side: 1.35, every: [8, 14] };
export function createPack({ W, C, w, beasts, me, say = null, person = false }) {
  const nav = createNav(C), R = dice(77), tell = voice(W, say), seen = sight(w), charm = charms(w, nav), cid = charm.join(), pack = [], gone = [];
  // the way you went: a ring of places where your feet were
  const cx = new Float64Array(CRUMBS), cy = new Float64Array(CRUMBS), cz = new Float64Array(CRUMBS); let cn = 0; // cn: how many ever, so the newest is cn - 1
  const at = i => i % CRUMBS, told = new Map(); // told: what they pointed at, and when
  let T = 0, still = 0, speed = 0, face = 0, side = 1, quiet = false, tight = false, air = 0, talk = 6, nose = 1, hello = 0;
  const sound = (o, kind, vol = 0.7) => tell(kind, { species: o.c.species, stage: o.c.stage || 0, x: o.b.x, y: o.b.y, z: o.b.z, vol });
  const waits = o => o.stay > T; const dist = o => Math.hypot(o.b.x - me.x, o.b.z - me.z);

  // ------------------------------------------------------------ who walks with you
  function set(list) {
    for (let i = pack.length - 1; i >= 0; i--) { const o = pack[i]; if (!list.some(c => c.id === o.id)) { pack.splice(i, 1); bye(o); } }
    list.slice(0, 3).forEach((c, i) => {
      let o = pack.find(q => q.id === c.id);
      if (o) { if ((o.c.stage || 0) !== (c.stage || 0) || o.c.hue !== c.hue) { o.c = c; if (o.B) swap(o); } o.c = c; o.n = i; return; }
      beasts.load(c.species).catch(() => {});
      pack.push(actor({ id: c.id, c, n: i, B: null, b: null, role: ROLES[1], mode: '', mt: 0, next: 4 + R() * 4, think: 0, side: 1, lost: 0, tx: 0, tz: 0, way: '', px: 0, py: 0, pz: 0, taken: false, stay: -1, puff: 0, find: null, cam: 0, wait: 0 }));
    });
    cast();
  }
  // everybody gets the place that suits its temper best, and no place twice
  function cast() {
    if (person) { for (const o of pack) { o.role = HER; o.side = 1; } return; }
    let best = -1, how = null; const n = pack.length, like = (o, r) => (LIKES[o.c.temper] || LIKES.calm)[r];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) {
      if (a === b || b === c || a === c) continue; const s = (n > 0 ? like(pack[0], a) : 0) + (n > 1 ? like(pack[1], b) : 0) + (n > 2 ? like(pack[2], c) : 0); if (s > best) { best = s; how = [a, b, c]; }
    }
    pack.forEach((o, i) => { o.role = ROLES[how[i]]; o.side = how[i] === 1 ? -1 : how[i] === 0 ? 1 : 1; });
  }
  function figure(o, x, y, z, yaw) {
    const c = o.c, B = beasts.make(c.species, c.stage || 0, { hue: c.hue || 'plain' }); if (!B) return false; const f = person ? { ...PERSON } : bodyOf(c.species, c.stage || 0); f.r = B.r || f.r; f.h = B.h || f.h;
    f.run = Math.max(f.run, 8.6); // it can always keep up with you
    o.B = B; o.b = nav.join({ ...f, tag: 'pack', x, y, z, yaw }); o.b.o = o; nav.put(o.b, x, y, z, yaw); o.shown = -1; o.pose = ''; o.mood = ''; o.taken = false; drop(o); w.scene?.add(B.root); if (B.root) B.root.visible = false; return true;
  }
  // it appears: from the place where you became friends, from its nest, or beside you
  function appear(o) {
    const c = o.c, g = nav.born, h = nav.hand?.get(o.id); let ok = false;
    if (g && !g.used && g.species === c.species && c.from !== 'camp') { ok = figure(o, g.x, g.y, g.z, g.yaw); if (ok) { g.used = true; o.fade = 1; plan(o, 'turn', me.x, 0, me.z, 0.8); plan(o, 'do', 'happy', 0); hello = Math.max(hello, 1.2); } }
    else if (h && T - (h.t ?? T) < 3 && Math.hypot(h.x - me.x, h.z - me.z) < LOST) { ok = figure(o, h.x, h.y, h.z, h.yaw); if (ok) { o.fade = 1; plan(o, 'do', 'happy', 0); } }
    else { const f = person ? PERSON : bodyOf(c.species, c.stage || 0), P = spot(f.r, null); if (!P) { o.wait = 0.4; return; } ok = figure(o, P.x, P.y, P.z, Math.atan2(me.x - P.x, me.z - P.z)); if (ok) { o.fade = 0; w.fx?.burst('glow', P.x, P.y + 0.4, P.z, { scale: 0.7 }); } }
    nav.hand?.delete(o.id); if (!ok) { o.wait = 1; return; } o.want = 1; feel(o, 'happy'); o.think = 0;
  }
  function free(o) { if (!o.B) return; nav.leave(o.b); w.scene?.remove(o.B.root); beasts.free(o.B); o.B = o.b = null; }
  function bye(o) { // it goes home: at the camp it simply stays there, elsewhere it goes in light
    if (!o.B) return; const a = C.areaAt?.(o.b.x, o.b.z); if (a?.key === 'camp' && !o.taken) { (nav.hand ||= new Map()).set(o.id, { x: o.b.x, y: o.b.y, z: o.b.z, yaw: o.b.yaw }); free(o); return; }
    drop(o); o.want = 0; o.b.off = true; gone.push(o); w.fx?.burst('glow', o.b.x, o.b.y + 0.4, o.b.z, { scale: 0.7 }); sound(o, 'call', 0.5);
  }
  function swap(o) { const b = o.b, p = o.B.root?.position, x = p ? p.x : b.x, y = p ? p.y : b.y, z = p ? p.z : b.z; const yaw = b.yaw; free(o); if (figure(o, x, y, z, yaw)) { o.fade = o.want = 1; plan(o, 'do', 'happy', 0); feel(o, 'happy'); } }

  // ------------------------------------------------------------ the way
  // a free place close to you, not in the picture when there is one
  const P0 = { x: 0, y: 0, z: 0 };
  function spot(r, b) { let ok = false; for (let i = 0; i < 6; i++) { const P = person && quiet ? nav.find(me.x, me.y, me.z, r, 4, 7, R, b, 8) : nav.find(me.x, me.y, me.z, r, 1.5, 4.2, R, b, 5); if (!P || Math.abs(P.y - me.y) > 1.2 || person && quiet && nav.song?.good && i < 5 && !nav.song.good(P.x, P.z)) continue; P0.x = P.x; P0.y = P.y; P0.z = P.z; ok = true; if (!seen(P.x, P.y + 0.3, P.z, 0.3)) break; } return ok ? P0 : null; }
  function crumb() {
    const f = nav.floor(me.x, me.z, me.y + 0.1), foot = me.ground !== undefined ? !!me.ground : f > me.y - 0.25; air = foot ? 0 : air + 1; if (!foot) return false; const i = at(cn - 1);
    if (cn) { const d = Math.hypot(me.x - cx[i], me.z - cz[i]); if (d < STEP && Math.abs(me.y - cy[i]) < 0.5) return true; if (d > 13) { cn = 0; for (const o of pack) if (o.B && dist(o) > 8) o.lost = 9; } }
    const j = at(cn); cx[j] = me.x; cy[j] = me.y; cz[j] = me.z; cn++; return true;
  }
  function run(o, x, z, v) { // while you go on it aims a little past the place, or it would brake for every step of the way
    if (o.pose) { plan(o, 'turn', x, 0, z, 0.2); return; } const b = o.b; let dx = x - b.x, dz = z - b.z, l = Math.hypot(dx, dz) || 1; const mx = me.x - b.x, mz = me.z - b.z, u = (mx * dx + mz * dz) / l, q = (mx * dz - mz * dx) / l, room = b.r + 0.85;
    if (u > 0 && u < l + 0.5 && Math.abs(q) < room && Math.abs(me.y - b.y) < 1.5) { const m = (q > 0 ? -1 : 1) * room / l, ox = dx; dx = mx + dz * m; dz = mz - ox * m; x = b.x + dx; z = b.z + dz; l = Math.hypot(dx, dz) || 1; } // round you, not through you
    const k = speed > 1 ? speed * 0.85 / l : 0; nav.go(b, x + dx * k, z + dz * k, v);
  }
  // where it wants to be now, and how to get there
  function follow(o, grounded) {
    const b = o.b, r = o.role, s = Math.sin(face), c = Math.cos(face), d = dist(o), ahead = tight ? 1.15 + speed * 0.14 + o.n * 0.3 : r.ahead + r.more * speed, wide = tight ? 0.75 : r.side; /* between the tables: before you, never between you and the lens */ const k = o.side, pace = clamp(speed * 1.03 + (d - 2.2) * 0.9, b.walk, b.run);
    if (Math.abs(b.y - me.y) < 1.6) for (let i = 0; i < 4; i++) { // its own place, the other side, or closer behind you
      const f = i < 2 ? ahead : tight ? 0.5 : ahead * 0.3 - 0.8, g = (i === 1 ? -k : k) * wide * (i < 2 ? 1 : 0.6), x = me.x + s * f + c * g + (me.vx || 0) * 0.3, z = me.z + c * f - s * g + (me.vz || 0) * 0.3;
      if (!nav.free(x, me.y + 0.3, z, b.r, b) || Math.abs(nav.F - me.y) > 1.3 || !nav.straight(b, x, z, 10)) continue;
      if (i === 1) o.side = -k; o.lost = 0; o.way = 'slot'; if (speed < 0.6 && Math.hypot(x - b.x, z - b.z) < 0.8) { nav.stop(b); return; }
      const lag = (x - b.x) * s + (z - b.z) * c; if (speed > 1 && lag < -0.4 && Math.hypot(x - b.x, z - b.z) < 5) { run(o, b.x + s * 3 + (x - b.x) * 0.5, b.z + c * 3 + (z - b.z) * 0.5, clamp(speed + lag * 1.2, 0.5, b.run)); return; } // it is ahead of its place: you come along
      run(o, x, z, speed > 1 ? clamp(speed + lag * 1.3 + 0.4, b.walk, b.run) : Math.max(b.walk, Math.min(b.run, lag * 1.5))); return;
    }
    // along the way you went: the newest place it can walk to
    const from = Math.max(0, cn - CRUMBS); let near = -1, m = 1e9;
    for (let i = cn - 1; i >= from; i -= 3) { const j = at(i), dx = cx[j] - b.x, dz = cz[j] - b.z, l = dx * dx + dz * dz; if (l > 90 || Math.abs(cy[j] - b.y) > 2.2) continue; if (nav.straight(b, cx[j], cz[j], 9) && Math.abs(nav.F - cy[j]) < 0.6) { if (l > 0.3 || i > cn - 4) { o.way = 'trail'; o.lost = Math.max(0, o.lost - 0.1); run(o, cx[j], cz[j], Math.max(pace, 3.4)); return; } } }
    // no way for feet: hop from the nearest place of your way to the next one it can reach
    for (let i = from; i < cn; i++) { const j = at(i), l = Math.hypot(cx[j] - b.x, cz[j] - b.z) + Math.abs(cy[j] - b.y) * 1.5; if (l <= m) { m = l; near = i; } }
    if (near >= 0 && m < 6) for (let i = Math.min(cn - 1, near + 9); i > near - 2 && i >= from; i--) {
      const j = at(i), l = Math.hypot(cx[j] - b.x, cz[j] - b.z), up = cy[j] - b.y; if (l > 5.4 || l < 0.4 || up > 3 || up < -7) continue; if (!nav.free(cx[j], cy[j] + 0.3, cz[j], b.r * 0.8, b) || Math.abs(nav.F - cy[j]) > 0.5) continue;
      const h = 0.45 + l * 0.12 + Math.max(0, up) * 0.32; if (!nav.open(b, cx[j], cy[j], cz[j], h)) continue; if (o.pose) { run(o, cx[j], cz[j], 1); return; }
      nav.leap(b, cx[j], nav.F, cz[j], h); o.B.do?.('hop'); sound(o, 'hop', 0.4); o.way = 'hop'; o.lost = Math.max(0, o.lost - 0.4); return;
    }
    o.way = 'none'; o.lost += grounded ? 0.16 : 0.05; if (idle(o)) { nav.stop(b); nav.turn(b, me.x, me.z); gaze(o, me.x, me.y + 1, me.z); if (o.lost > 0.6 && o.mood !== 'worried') { feel(o, 'worried'); sound(o, 'call', 0.6); } }
  }
  function puff(o, dt) { // lost: it goes in light and comes in light beside you
    const b = o.b; if (person && o.puff === 1 && dist(o) > HERS * 1.5) { o.fade = 0; o.wait = 0; } /* you are in another place at once: so is she */ if (o.puff === 1) { o.want = 0; o.B.glow?.(1 - o.fade); if (o.fade > 0) return; o.puff = 2; o.wait = person ? 0.1 : 0.25; }
    if ((o.wait -= dt) > 0) return; const P = quiet && !person ? null : spot(b.r, b); if (!P || (me.ground !== undefined && !me.ground)) { o.wait = 0.3; return; }
    nav.put(b, P.x, P.y, P.z, Math.atan2(me.x - P.x, me.z - P.z)); drop(o); o.want = 1; o.puff = 0; o.lost = 0; o.B.glow?.(0); w.fx?.burst('glow', P.x, P.y + 0.4, P.z, { scale: 0.8 }); w.fx?.burst('puff', P.x, P.y + 0.1, P.z, { n: 4, scale: 0.6 }); feel(o, 'happy'); plan(o, 'do', 'happy', 0); sound(o, 'happy', 0.5);
  }

  // ------------------------------------------------------------ small habits
  function habit(o, d) { // while you walk
    const b = o.b; if ((o.next -= 0.15) > 0 || speed < 1.2 || d > 6.5) return; o.next = o.role.every[0] + R() * (o.role.every[1] - o.role.every[0]);
    if (o.role.key === 'scout') { if ((b.x - me.x) * Math.sin(face) + (b.z - me.z) * Math.cos(face) < 1.2) { o.next = 1; return; } plan(o, 'turn', me.x, 0, me.z, 0.4); plan(o, 'look', me.x, me.y + 1.1, me.z, 0.25); if (R() < 0.5) { plan(o, 'run', q => sound(q, 'call', 0.5)); } }
    else if (o.role.key === 'dawdler') { const a = b.yaw + (R() - 0.5) * 1.6; plan(o, 'look', b.x + Math.sin(a) * 0.8, b.y, b.z + Math.cos(a) * 0.8, 0.7); plan(o, 'do', R() < 0.5 ? 'look' : 'eat', 1.1); }
    else { gaze(o, me.x, me.y + 1.2, me.z, 1.2); if (R() < 0.35 && !o.B.busy) { o.B.do('hop'); sound(o, 'happy', 0.4); } }
  }
  function rest(o, d) { // you stand still: they come and stay with you
    const b = o.b; if (person && d > 2.1 && !w.seated) o.next = Math.min(o.next, 0.6); /* she does not wait where you cannot reach her */ if (w.seated && o.next > 0.5 && hides(w.seated, w.camera.position, b) > 0.1) o.next = 0.5; if (!idle(o) || (o.next -= 0.15) > 0) return; const eye = me.y + 1.1;
    const eye_ = w.seated && w.camera?.position; if (eye_ && !waits(o) && hides(w.seated, eye_, b) > 0.1) { // you sit at a table: out of the picture of you and your plate
      const S = w.seated; for (let i = 0; i < 14; i++) { const a = R() * TAU, l = 1.1 + b.r + R() * 1.5, x = S.x + Math.sin(a) * l, z = S.z + Math.cos(a) * l; if (!nav.free(x, me.y + 0.3, z, b.r, b) || Math.abs(nav.F - me.y) > 0.9 || hides(S, eye_, { x, y: b.y, z, r: b.r, h: b.h }) > 0 || !nav.straight(b, x, z, 9)) continue; if (o.pose) plan(o, 'turn', x, 0, z, 0.2); plan(o, 'go', x, b.walk * 1.5, z); plan(o, 'turn', S.x, 0, S.z, 0.9); break; } o.next = 0.8; return; }
    const e = w.camera?.matrixWorld?.elements, back = e ? Math.atan2(e[12] - me.x, e[14] - me.z) : face + Math.PI;
    if (!waits(o) && !w.seated && (d > (person ? 2.1 : 3.1) || d < 0.9 + b.r || (b.x - me.x) * Math.sin(back) + (b.z - me.z) * Math.cos(back) > 0.75)) { for (let i = 0; i < 5; i++) { // never between you and the camera
      const a = back + Math.PI + (person ? WAYS[i] : o.role === ROLES[0] ? 0.5 : o.role === ROLES[1] ? -1.35 : 1.5) + (R() - 0.5) * 0.7, l = person ? 1.35 + R() * 0.45 : 1.5 + b.r + R() * 0.7, x = me.x + Math.sin(a) * l, z = me.z + Math.cos(a) * l; if (nav.free(x, me.y + 0.3, z, b.r, b) && Math.abs(nav.F - me.y) < 0.9 && nav.straight(b, x, z, 9)) { if (o.pose) plan(o, 'turn', x, 0, z, 0.2); plan(o, 'go', x, b.walk * 1.5, z); plan(o, 'turn', me.x, 0, me.z, 0.9); break; } } o.next = 0.8; return; }
    const q = R(); if (o.pose === 'sleep') { o.next = 6; return; }
    if (still > 26 && o.role !== ROLES[0] && q < 0.5) { plan(o, 'do', 'sleep', 3); o.next = 12; return; }
    if (o.pose === 'sit') { gaze(o, me.x, eye, me.z, 1.6); o.next = 3 + R() * 4; if (q < 0.25) { plan(o, 'turn', me.x, 0, me.z, 0.6); plan(o, 'do', 'happy', 0); } return; }
    if (q < 0.5) { plan(o, 'turn', me.x, 0, me.z, 0.8); plan(o, 'do', 'sit', 2.5); feel(o, 'calm'); } else if (q < 0.7) { const a = R() * TAU; plan(o, 'look', b.x + Math.sin(a) * 0.9, b.y, b.z + Math.cos(a) * 0.9, 0.8); plan(o, 'do', 'eat', 0); } else if (q < 0.85) plan(o, 'do', 'look', 0); else { plan(o, 'turn', me.x, 0, me.z, 0.8); plan(o, 'do', 'play', 0); sound(o, 'happy', 0.5); }
    o.next = 2.5 + R() * 3.5;
  }
  // while you sing or fight: a step back when it is too close to what happens, and then it sits and looks
  function watch(o) {
    const q = nav.song, b = o.b, x = q ? q.x : me.x, z = q ? q.z : me.z; const good = q?.good || ((px, pz) => Math.hypot(px - x, pz - z) > (person ? 3.7 : 2.65)); /* a fight says itself where it is out of the way: beside you, out of the picture */ if (q && !good(b.x, b.z)) for (let i = 0; i < 10; i++) { const P = nav.find(me.x, me.y, me.z, b.r, person ? 3.7 : 1, person ? 6 : 2.6, R, b, 3); if (P && good(P.x, P.z)) { if (o.pose) plan(o, 'turn', P.x, 0, P.z, 0.2); plan(o, 'go', P.x, b.walk * 1.8, P.z); break; } }
    if (o.pose && !o.q.length) return; plan(o, 'turn', x, 0, z, 0.7); plan(o, 'do', 'sit', 2);
  }
  // two of them meet and say hello
  function chat() {
    const l = pack.filter(o => o.B && !waits(o) && !o.mode && !o.puff && o.pose !== 'sleep' && dist(o) < 5); if (l.length < 2) return; const i = Math.floor(R() * l.length), a = l[i], b = l[(i + 1) % l.length], x = (a.b.x + b.b.x) / 2, z = (a.b.z + b.b.z) / 2, gap = Math.hypot(a.b.x - b.b.x, a.b.z - b.b.z); if (gap > 5) return;
    for (const [o, q] of [[a, b], [b, a]]) { drop(o); const g = o.b.r + 0.28, u = (o.b.x - x) / (gap || 1) * 2, v = (o.b.z - z) / (gap || 1) * 2, px = x + u * g, pz = z + v * g; o.next = 5 + R() * 3; if (gap > a.b.r + b.b.r + 0.7 && nav.straight(o.b, px, pz, 5)) { if (o.pose) plan(o, 'turn', px, 0, pz, 0.2); plan(o, 'go', px, o.b.walk * 1.2, pz); } plan(o, 'turn', q.b.x, 0, q.b.z, 0.9); gaze(o, q.b.x, q.b.y + q.b.h * 0.7, q.b.z, 4); plan(o, 'do', o === a ? 'call' : 'happy', 0); plan(o, 'run', p => { sound(p, 'happy', 0.5); if (p === a) charm.hearts((a.b.x + b.b.x) / 2, Math.max(a.b.y + a.b.h, b.b.y + b.b.h), (a.b.z + b.b.z) / 2, 3, 0.2); }); }
  }
  // something lies hidden near here: one of them stops, sniffs, and shows where
  function smell() {
    const L = nav.finds; if (!L || person) return; let best = null, m = NEAR; for (let i = 0; i < L.length; i++) { const q = L[i]; if (q.gone) continue; const f = q.f, d = Math.hypot(f.x - me.x, f.z - me.z); if (d < m && d > 3.2 && Math.abs(f.y - me.y) < 5 && T - (told.get(f.id) ?? -99) > 45) { m = d; best = q; } }
    if (!best) return; let who = null, k = 9; for (const o of pack) { if (!o.B || waits(o) || o.mode || o.puff || o.lost > 0.3 || dist(o) > 6) continue; const s = Math.hypot(o.b.x - best.f.x, o.b.z - best.f.z) - (o.role === ROLES[0] ? 2 : 0); if (s < k + 9 && (!who || s < k)) { k = s; who = o; } }
    if (!who) return; told.set(best.f.id, T); const o = who, f = best.f, b = o.b, go = Math.max(1.6, Math.min(m - 1.3, 5)); let ok = false; quit(o); o.mode = 'point'; o.mt = 11; o.find = best; feel(o, 'keen'); plan(o, 'do', 'look', 0.7); sound(o, 'notice', 0.8);
    for (let i = 0; i < 3 && !ok; i++) { const l = go * (1 - i * 0.28), x = me.x + (f.x - me.x) / m * l, z = me.z + (f.z - me.z) / m * l; if (nav.free(x, me.y + 0.3, z, b.r, b) && nav.straight(b, x, z, 9)) { plan(o, 'go', x, b.walk * 2, z); ok = true; } }
    plan(o, 'turn', f.x, 0, f.z, 0.9); plan(o, 'do', 'call', 0); plan(o, 'run', q => sound(q, 'call', 0.9));
  }
  function point(o, dt) { // it stands there, looks at it and at you, until you come or walk on
    const q = o.find, f = q.f; o.mt -= dt; if (o.mt <= 0 || q.gone || Math.hypot(f.x - me.x, f.z - me.z) > NEAR + 4 || dist(o) > 9) { const won = q.gone; quit(o); feel(o, 'happy'); if (won) { plan(o, 'do', 'happy', 0); sound(o, 'happy', 0.7); } return; }
    if (!idle(o)) return; if ((o.wait -= dt) > 0) return; o.wait = 1.5; const me_ = R() < 0.4; if (me_) gaze(o, me.x, me.y + 1.1, me.z, 1.2); else { nav.turn(o.b, f.x, f.z); gaze(o, f.x, f.y + 0.6, f.z, 1.4); if (R() < 0.5) plan(o, 'do', 'hop', 0); }
  }
  const quit = o => { o.mode = ''; o.find = null; o.wait = 0; drop(o); };

  // ------------------------------------------------------------ every picture
  function update(dt, t) {
    T += dt; const v = Math.hypot(me.vx || 0, me.vz || 0); speed += (v - speed) * Math.min(1, dt * 6); still = speed < 0.35 ? still + dt : 0;
    if (v > 0.8) face = wrap(face + wrap(Math.atan2(me.vx, me.vz) - face) * Math.min(1, dt * 3.2));
    const grounded = crumb(); if (!quiet) {
      if ((nose -= dt) <= 0) { nose = 0.7; if (grounded && speed < 7.5) smell(); }
      if (!person && still > 3 && (talk -= dt) <= 0) { talk = 13 + R() * 12; chat(); }
      if (hello > 0 && (hello -= dt) <= 0) all('happy');
    }
    const e = w.camera?.matrixWorld?.elements;
    for (let i = 0; i < pack.length; i++) { const o = pack[i];
      if (!o.B) { if ((o.wait -= dt) <= 0 && beasts.ready(o.c.species) && (!quiet || person)) appear(o); continue; }
      const b = o.b; if (o.taken) continue;
      const p = o.B.root?.position; if (quiet && p && Math.abs(p.x - o.px) + Math.abs(p.y - o.py) + Math.abs(p.z - o.pz) > 0.02) { o.taken = true; b.off = true; drop(o); continue; } // somebody else moves it now
      const d = dist(o);
      if (o.puff) puff(o, dt);
      else if (person && quiet && (d > HERS || b.y < me.y - 6 || b.y > me.y + 6)) { o.puff = 1; o.lost = 0; quit(o); nav.stop(b); } // the fight went on without her
      else if (quiet) { if (!o.shh || nav.song && o.shh !== nav.song) { o.shh = nav.song || 1; quit(o); o.hush = 0.8; o.asked = 0; if (d < 7) watch(o); } else if (nav.song?.good && d < 9 && o.asked < 8 && idle(o) && !nav.song.good(b.x, b.z) && (o.hush -= dt) <= 0) { o.hush = 0.6; o.asked++; watch(o); } } /* once more when the place of the fight is known, and again until it is out of the picture: you walk to your own place first */
      else {
        o.shh = 0; if (d > (person ? HERS : LOST) || o.lost > 2.4 || b.y < me.y - 14) { o.puff = 1; o.lost = 0; quit(o); nav.stop(b); w.fx?.burst('fireflies', b.x, b.y + b.h * 0.5, b.z, { n: 5 }); }
        else if (o.mode === 'point') point(o, dt);
        else if ((o.think -= dt) <= 0) { o.think = 0.15; const go = speed > 0.6 || d > 4.6 || Math.abs(b.y - me.y) > 1.7;
          if (go) { if (!idle(o) && (d > 5.5 || still <= 0 && o.lazy)) { drop(o); o.lazy = false; } if (idle(o) && !b.J.on) { habit(o, d); if (idle(o)) { follow(o, grounded); if (o.mood !== 'happy' && o.way !== 'none') feel(o, 'happy'); } } }
          else { if (b.going && idle(o)) nav.stop(b); o.lazy = true; if (o.way === 'none') { o.way = ''; o.lost = 0; } if (still > 1) rest(o, d); } }
      }
      if (b.wing) { b.up = o.pose ? 0 : (d > 3 || speed > 2 ? 1.15 : 0.55) * (o.fly ||= BY_ID[o.c.species]?.rig === 'flyer' ? 1 : 0.4); if (!grounded && !quiet && me.y > b.base + 0.5) b.base += (me.y - 0.4 - b.base) * Math.min(1, dt * 1.6); } // who flies stays beside you in the air
      live(nav, o, dt, me); nav.move(b, dt, me); if (b.landed) w.fx?.burst('puff', b.x, b.y + 0.05, b.z, { n: 3, scale: 0.5 });
      // close to the camera it becomes thin, so it never hides anything
      if (e) { const l = Math.hypot(b.x - e[12], b.y + b.h * 0.5 - e[13], b.z - e[14]); const q = tight ? Math.hypot(me.x - e[12], me.z - e[14]) || 1 : 1, u = tight ? ((b.x - e[12]) * (me.x - e[12]) + (b.z - e[14]) * (me.z - e[14])) / q : 0, off = tight && !w.seated?.cushions && u > 0 && u < q - 0.2 ? Math.abs((b.x - e[12]) * (me.z - e[14]) - (b.z - e[14]) * (me.x - e[12])) / q : 9; o.shy += (Math.max(w.seated ? 0.94 * (w.seated.thin ? 1 : hides(w.seated, w.camera.position, b)) : 0, clamp(((tight ? 1 : 2.1) + b.r - l) / 0.9), clamp((b.r + 0.6 - off) / 0.4) * 0.8) - o.shy) * Math.min(1, dt * 8); if (o.shy < 0.01) o.shy = 0; }
      show(o, dt); if (p) { o.px = p.x; o.py = p.y; o.pz = p.z; }
    }
    for (let i = gone.length - 1; i >= 0; i--) { const o = gone[i]; o.B.glow?.(1 - o.fade); show(o, dt); if (o.fade <= 0) { free(o); gone.splice(i, 1); } }
    charm.update(dt, cid);
  }
  function all(what) { for (const o of pack) if (o.B && !o.taken && !o.puff && dist(o) < 9) { quit(o); o.next = 2.5; plan(o, 'turn', me.x, 0, me.z, 0.7); plan(o, 'do', what, 0); feel(o, 'happy'); sound(o, what, 0.6); charm.hearts(o.b.x, o.b.y + o.b.h, o.b.z, 2, 0.2); } }

  return {
    set, update, greet() { if (pack.some(o => !o.B)) hello = 1.2; else all('happy'); },
    calm(on) {
      quiet = nav.quiet = !!on; if (on) return; still = 0;
      for (const o of pack) { o.shh = 0; if (!o.taken || o.ridden) continue; /* it carries you: it still does */ const p = o.B.root.position; o.taken = false; o.b.off = false; const yaw = o.B.root.rotation?.y ?? o.b.yaw; nav.put(o.b, p.x, p.y, p.z, yaw); o.shown = -1; o.fade = o.want = 1; o.pose = ''; o.mood = ''; feel(o, 'happy'); o.px = p.x; o.py = p.y; o.pz = p.z; } // back on its own feet
    },
    aside() { for (const o of pack) if (o.B && !o.taken && !o.puff) { quit(o); o.puff = 1; } }, // a fight begins: they go away in light and are back beside you when it is over (puff waits for calm(false))
    ride(id) { const o = pack.find(q => q.id === id) || (id ? null : pack.find(q => q.ridden)); if (!o?.B || id && (quiet && !person || o.taken || o.puff && !person)) return false; if (id) { o.puff = 0; o.B.glow?.(1); quit(o); nav.stop(o.b); o.ridden = o.taken = o.b.off = true; o.fade = o.want = 1; o.B.fade?.(1); o.B.root.visible = true; o.B.lookAt(null); return true; } o.ridden = o.taken = o.b.off = false; const p = o.B.root.position; nav.put(o.b, p.x, p.y, p.z, o.B.root.rotation.y); o.shown = -1; o.pose = o.mood = ''; o.px = p.x; o.py = p.y; o.pz = p.z; o.next = 3; return true; }, // it carries you (ride.js), or no more: then it walks on from there
    stay(id) { const o = pack.find(q => q.id === id); if (o?.B) o.stay = T + 0.4; }, going(id) { const o = pack.find(q => q.id === id); return !!o && (!!o.puff || !!o.mode || o.b?.going || !!o.b?.J.on); }, // going: on its way somewhere, so not yet to be asked
    at(id) { const o = pack.find(q => q.id === id); return o?.B || null; }, away: id => pack.some(o => o.id === id && o.puff) /* gone in light for now: nobody to stroke */, has: id => pack.some(o => o.id === id), get list() { return pack; }, nav, set tight(v) { tight = v; }, // tight: you are indoors
    dispose() { for (const o of pack) free(o); for (const o of gone) free(o); pack.length = gone.length = 0; charm.dispose(); },
  };
}
