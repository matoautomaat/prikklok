// The five giants in the real-time fight: how a body of ten metres moves, warns, opens, changes and ends. The rules
// (rt_threats.js, rt_joints.js) only say what happens; nothing here is ever read back by them.
// One file per giant (view_giant_wing.js ...): { clips, bare, daze, roar, end, heart, see, cue, last }. This file plays them on the
// clock of the rules, and holds what they share: feathers, dust, light, soft thunder underfoot, the way a storm looks.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { compile } from '../echo/beasts/_move.js';
import { DT } from './rt_space.js';
import { giantSound } from './sound_giant.js';
import { giantVoice, whyOf } from './giant_voice.js'; // RHYTHM
import wing from './view_giant_wing.js';
import four from './view_giant_four.js';
import hart from './view_giant_hart.js'; // BELLHART
import toad from './view_giant_toad.js'; // PEARL CROAKER
import boar from './view_giant_boar.js'; // MAPLE PLOUGH
import sker from './view_giant_sker.js'; // SKERROK
import queen from './view_giant_empress.js'; // THE EMPRESS
import lord from './view_giant_ashyoke.js'; // WARLORD ASHYOKE
import { createHabits } from './view_habits.js'; // what it does between its strings
import { before, cutDepth } from './view_giant_cam.js';
import { createPerils } from './view_peril.js'; // PERIL

const { sin, cos, PI, min, max, abs, random, hypot } = Math, TAU = PI * 2, V = () => new T.Vector3();
const KINDS = { donderwiek: wing, ...four, ...hart, ...sker, ...toad, ...boar, ...queen, ...lord }, OWN = new Set(['phase', 'death', 'impact', 'weak', 'weakhit', 'shut', 'stuck', 'clasp', 'bonk', 'guard', 'seam', 'shaken', 'bell', 'knee', 'toll', 'regrow', 'tide', 'surge', 'ebb', 'choke', 'spit', 'gulp', 'lies', 'act', 'under', 'rise', 'caught', 'squeeze', 'loose', 'brood']);
export const giantOf = e => KINDS[e?.boss];
const clamp = x => min(1, max(0, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const HOLE = { r: 1.3, up: .95, near: .45 }; // the opening round you in what stands before you: metres wide, its middle above your feet, how far in front of you it ends
const MORE = 2.4; // so many metres more than its own `room` at the most
const SEEN = .62; // how much is left of a giant that stands between the lens and you

export function createGiants({ ink, look, camera, cam, floor, beast, audio }) {
  const habits = createHabits(), states = new Map(), voice = audio ? giantVoice(audio) : null, sound = giantSound(audio), made = sound.play, p = V(), q = V(), r = V(), u = V(), v = V(), w = V(), ax = V(), ay = V();
  const flakes = Array.from({ length: 72 }, () => ({ left: 0, at: V(), v: V() })), puffs = Array.from({ length: 22 }, () => ({ left: 0, at: V(), v: V() }));
  const view = [ax, ay]; let own = -9; sound.play = (k, ...a) => { if (k !== 'roar' || age - own > 1.2) made(k, ...a); }; // RHYTHM: its own voice (giant_voice.js) in the place of the roar they all shared
  let age = 0, nf = 0, np = 0, low = false, reduced = false, now = null;

  // ---- tools for the files of the giants
  const K = {
    ink, sound, compile, p, q, r, u: V(), v: V(), view, smooth, clamp,
    get age() { return age; }, get eye() { return camera.position; }, get low() { return low; }, get reduced() { return reduced; }, get fight() { return now; },
    bone(out, B, name, x = 0, y = 0, z = 0) { // a place on the body; x y z in metres along the way it looks
      const b = B.body, i = b?.form.rig.by[name]; if (i === undefined) return out.set(B.root.position.x, B.root.position.y + 4, B.root.position.z);
      b.mesh.localToWorld(out.fromArray(b.move.gp, i * 3)); const a = B.root.rotation.y; out.x += x * cos(a) + z * sin(a); out.z += z * cos(a) - x * sin(a); out.y += y; return out;
    },
    ground: (x, z, y) => { const g = floor(x, z, y); return Number.isFinite(g) ? g : y; },
    // a round light towards the lens, soft at its edge
    orb(at, size, col, a0, a1 = 0, n = 14) {
      for (let i = 0; i < n; i++) { const s = i * TAU / n, t = s + TAU / n; u.copy(at).addScaledVector(ax, cos(s) * size).addScaledVector(ay, sin(s) * size); v.copy(at).addScaledVector(ax, cos(t) * size).addScaledVector(ay, sin(t) * size); ink.quad(at, at, u, v, col, a0, a1); }
    },
    // a flat shape on the ground: points [x, z] seen from above, turned to yaw
    flat(at, yaw, points, col, a0, a1 = a0) {
      const c = cos(yaw), s = sin(yaw), put = (o, [x, z]) => { o.set(at.x + x * c + z * s, 0, at.z + z * c - x * s); o.y = K.ground(o.x, o.z, at.y) + .09; }; u.set(at.x, at.y + .09, at.z);
      for (let i = 0; i < points.length; i++) { put(v, points[i]); put(w, points[(i + 1) % points.length]); ink.quad(u, u, v, w, col, a0, a1); }
    },
    ring: (at, y, size, wide, col, a) => ink.loop(at, y, size, wide, col, a),
    feather(at, speed, col, life = 2.4, size = .5, up = 1) { const f = flakes[nf++ % flakes.length], t = random() * TAU, s = speed * (.4 + random()); f.at.copy(at); f.v.set(sin(t) * s, up * (.5 + random()) * speed * .6, cos(t) * s); f.left = f.life = life * (.7 + random() * .6); f.col = col; f.size = size * (.6 + random() * .8); f.spin = random() * TAU; f.turn = (random() - .5) * 7; },
    dust(at, n, size, out, col = 0xd9ccb4, up = .5) { for (let i = 0; i < n * (low ? .5 : 1); i++) { const f = puffs[np++ % puffs.length], t = i * TAU / n + random() * .4; f.at.set(at.x + sin(t) * size * .8, K.ground(at.x, at.z, at.y) + .25, at.z + cos(t) * size * .8); f.v.set(sin(t) * out, up, cos(t) * out); f.left = f.life = .75 + random() * .35; f.size = size * (.35 + random() * .25); f.col = col; } },
    // the ground gives a little: never more than a few centimetres of the lens, and not when shaking is off
    quake(k) { if (!reduced) cam?.kick?.(13 + 12 * clamp(k)); },
  };

  const perils = createPerils(K, look, !cam); // PERIL
  const act = (G, name) => { const c = G.clips[name] || G.clips[G.like?.[name]] || G[name]; return c && (c.tracks ? c : compile(c)); };
  function state(B, e) {
    let s = states.get(B); if (!s) states.set(B, s = { clip: null, cue: null, open: 0, end: -1, strikes: [], x: e.x, z: e.z, walk: 0, side: 1, phase: e.phase, storm: 0, jolt: 0 }); return s;
  }
  function play(B, s, clip, name) { if (s.clip === clip && B.now === clip) return; const hit = B.what === 'hit' && !B.time; B.stop(); B.start(clip, name); s.clip = clip; if (hit) { const f = B.flash; B.do('hit'); B.flash = f; } } // the blow was already lit once, as softly as a giant may be
  // A clip never reaches its own end by itself, so a blow can still make the body flinch on top of it.
  const stay = (B, dt) => { if (B.now && !B.now.loop && B.time + dt >= B.now.dur - .02) B.time = B.now.dur - .02 - dt; };

  function creature(F, e, dt) {
    const G = giantOf(e), B = beast(e); if (!B?.body) return; if (G.build && !G.built) { G.build(B.body.form.acts); G.built = true; } const s = state(B, e);
    // so big a body needs room: it is drawn a little further back when it stands on top of you, so you always see yourself (the rules know nothing of it)
    const to = F.player, ry = B.root.rotation.y, dx = e.x - to.x, dz = e.z - to.z, d = hypot(dx, dz), near_ = d > .6; if (e.hp > 0) room_(G, s, B, e, to, dt);
    if (e.hp > 0) { const off = e.lift > 1.2 || (e.cue?.move === 'charge' || e.cue?.id === 'acre') && e.cue.t > e.cue.duration ? 0 : max(0, s.room - d), k = 1 - Math.exp(-7 * dt); s.sx += ((near_ ? dx / d : -sin(ry)) * off - s.sx) * k; s.sz += ((near_ ? dz / d : -cos(ry)) * off - s.sz) * k; } // away from you, whichever way it looks: along its own back it once came to stand right on you
    B.root.position.x += s.sx; B.root.position.z += s.sz;
    if (e.hp <= 0) return dying(G, s, B, e, dt);
    const c = e.cue, wind = c ? c.t / c.duration : 0, clip = c && act(G, G.pick?.(c) || c.id);
    habits.hook(B, e); const M = B.body.move; if (!B.body.form.rig.legs.length && M) { if (c && wind < 1) { s.flap ??= M.flap; s.flap += ((s.flap > .5 ? 1 : 0) - s.flap) * min(1, dt * 14); M.flap = s.flap % 1; } else s.flap = null; } // what floats hangs still while a blow is coming
    if (s.roar > 0) s.roar -= dt;
    if (e.broken > 0 || e.stun > .3 || e.stuck > 0) { play(B, s, act(G, 'daze'), 'g-daze'); stay(B, dt); s.cue = null; B.mood('worried'); }
    else if (c && clip) {
      if (s.cue !== c) { s.cue = c; s.roar = 0; play(B, s, clip, 'g-' + c.id); B.time = 0; }
      if (wind < 1) { const t = min(wind, max(wind - DT / c.duration, B.time + dt / c.duration)); B.time = max(0, t - dt); } else if (B.time < 1) B.time = 1 - dt; // the blow and the picture of the blow are one
      stay(B, dt); B.mood('keen');
    } else if (s.roar > 0) { play(B, s, act(G, 'roar'), 'g-roar'); B.mood('keen'); }
    else if (e.weak > .12 && !e.holds) { if (s.clip === act(G, 'bare') || B.time > 1.12 || !B.now) { play(B, s, act(G, 'bare'), 'g-bare'); stay(B, dt); } B.mood('worried'); }
    else if (e.holds) { /* THE EMPRESS: her hands are full (view_giant_empress.js) */ }
    else if (s.clip === act(G, 'bare') || s.clip === act(G, 'daze')) { play(B, s, act(G, 'shut'), 'g-shut'); s.clip = null; }
    if (!c) s.cue = null;
    const bare = e.weak > 0 || e.broken > 0 ? 1 : 0; s.open += (bare - s.open) * (1 - Math.exp(-(bare ? 9 : 5) * dt)); s.jolt = max(0, s.jolt - dt * 3);
    B.glow(max(c && wind < 1 ? wind * .7 : 0, s.open * .8, s.jolt));
    // its own weight: every few steps the ground answers
    const gone = hypot(e.x - s.x, e.z - s.z); s.x = e.x; s.z = e.z; if (G.steps !== false && gone < 2 && !(e.lift > .1) && (s.walk += gone) > 1.9) { s.walk = 0; s.side = -s.side; K.bone(p, B, s.side > 0 ? 'hl3' : 'hr3'); K.dust(p, 5, .55, 1.1); K.quake(.1); sound.play('step', .34); }
    // it ran or fell right over you and the lens is inside it: then it is a thin shape until it is past, and you still see yourself
    let near = 99; for (const n of ['head', 'chest', 'hips']) near = min(near, K.bone(p, B, n).distanceTo(camera.position)); let thin = SEEN + (1 - SEEN) * smooth((near - G.tall * .36) / (G.tall * .24));
    K.bone(p, B, 'head'); let hid = before(p, camera.position, to, G.tall * (G.cover ?? .3)); p.x += sin(e.yaw) * G.tall * (G.ahead ?? .35); p.z += cos(e.yaw) * G.tall * (G.ahead ?? .35); hid = max(hid, before(p, camera.position, to, G.tall * (G.cover ?? .3))); thin = min(thin, 1 - (1 - SEEN) * hid); // never thinner than this: whom you fight you always see
    if (cam && B.body.mat.eb?.ebCut) thin = 1; // your own lens: the nearest part goes away whole (cut), no grain all over it
    s.veil = (s.veil ?? 1) + (thin - (s.veil ?? 1)) * (1 - Math.exp(-(thin < (s.veil ?? 1) ? 16 : 6) * dt)); if (abs(s.veil - B.veil) > .01) B.fade(s.veil > .985 ? 1 : s.veil);
    hole(B, to); cut(B, e, s, to, dt);
    if (cam?.hidden?.has(e.id)) return; // COURIER: it is not drawn now, then its lights are not either
    G.see(K, B, e, s, dt, wind);
    draw(G, B, e, s, dt);
  }
  function draw(G, B, e, s, dt) { for (let i = s.strikes.length - 1; i >= 0; i--) { const k = s.strikes[i]; k.t += dt; if (k.t > k.life) s.strikes.splice(i, 1); else G.strike?.(K, B, e, s, k, k.t / k.life); } }

  // How much room it needs now: as far as its low parts reach towards you at rest, so its head never hangs over you. A blow may reach you.
  function room_(G, s, B, e, me, dt) {
    s.room ||= G.room; s.sx ||= 0; s.sz ||= 0; const c = e.cue && e.cue.t < e.cue.duration * 1.3; if (c || e.lift > .3) return; const S = body(e), R = B.root.position, x = me.x - R.x, z = me.z - R.z, l = hypot(x, z); let far = 0;
    if (S && l > .6) for (const b of S) { if (b.y - b.r - me.y > 2.4) continue; const u = ((b.x - R.x) * x + (b.z - R.z) * z) / l; if (abs((b.x - R.x) * z - (b.z - R.z) * x) / l < b.r + .7) far = max(far, u + b.r); }
    const want = max(G.room, min(G.room + MORE, far + .5)); s.room += (want - s.room) * (1 - Math.exp(-(want > s.room ? 3.5 : .5) * dt)); // back at once, near again slowly: it does not rock with every breath
  }
  const open_ = new Set(); // whose body has an opening now
  function hole(B, me) { // you are never lost behind a head: it opens round you (beasts/_skin.js). A friend's giant (no lens of its own) stays whole
    const h = cam && B.body.mat.eb?.ebHole?.value; if (!h) return; const P = camera.projectionMatrix.elements; p.set(me.x, me.y + HOLE.up, me.z).applyMatrix4(camera.matrixWorldInverse); const d = -p.z;
    if (d > 1.5) { h.set(p.x * P[5] / d, p.y * P[5] / d, HOLE.r * P[5] / d, d - HOLE.near); open_.add(h); } else h.w = 0;
  }
  const cuts = new Set(); // whose nearest part is away now (view_giant_cam.js, cutDepth). It goes at once and comes back softly
  function cut(B, e, s, me, dt) {
    const u = cam && B.body.mat.eb?.ebCut; if (!u) return; const S = body(e), want = S ? cutDepth(S, camera, me, s.cut > .5) : 0; s.cut ||= 0;
    s.cut += (want - s.cut) * (1 - Math.exp(-(want > s.cut ? 16 : 5) * dt)); u.value = s.cut > .3 ? s.cut : 0; cuts.add(u);
  }
  // The body as balls, spread over its skin: the lens looks past them (view_giant_cam.js). Horns, jaws and wings count as they are.
  const shapes = new WeakMap(), balls = [];
  function shape(B) {
    const f = B.body.form; let S = shapes.get(f); if (S) return S; const g = B.body.mesh.geometry.attributes, X = g.position.array, J = g.skinIndex.array, W = g.skinWeight.array, P = f.rig.P, n = X.length / 6, c = f.h * .1, cells = new Map(); // half of the points are the outline
    for (let i = 0; i < n; i++) { let b = 0; for (let k = 1; k < 4; k++) if (W[i * 4 + k] > W[i * 4 + b]) b = k; const o = J[i * 4 + b], x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], key = Math.floor(x / c) + ' ' + Math.floor(y / c) + ' ' + Math.floor(z / c); if (!cells.has(key)) cells.set(key, [o, x - P[o * 3], y - P[o * 3 + 1], z - P[o * 3 + 2], c * .62]); }
    S = [...cells.values()]; shapes.set(f, S); return S;
  }
  function body(e) {
    const B = beast(e); if (!B?.body) return null; const S = shape(B), m = B.body.move, mesh = B.body.mesh, k = mesh.getWorldScale(p).x; balls.length = S.length;
    for (let i = 0; i < S.length; i++) { const [o, x, y, z, r1] = S[i], b = balls[i] ||= { x: 0, y: 0, z: 0, r: 0 }, qx = m.gq[o * 4], qy = m.gq[o * 4 + 1], qz = m.gq[o * 4 + 2], qw = m.gq[o * 4 + 3], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
      p.set(x + qw * tx + qy * tz - qz * ty + m.gp[o * 3], y + qw * ty + qz * tx - qx * tz + m.gp[o * 3 + 1], z + qw * tz + qx * ty - qy * tx + m.gp[o * 3 + 2]).applyMatrix4(mesh.matrixWorld); b.x = p.x; b.y = p.y; b.z = p.z; b.r = r1 * k; }
    return balls;
  }

  function dying(G, s, B, e, dt) {
    hole(B, now.player); cut(B, e, s, now.player, dt);
    if (s.end < 0) { s.end = 0; s.beat = 0; s.strikes.length = 0; play(B, s, act(G, 'end'), 'g-end'); B.time = 0; if (performance.now() - B.felled < 1500) { s.end = s.beat = (G.down || 1.9) + .1; B.time = B.now ? B.now.dur - .05 : 0; } } B.felled = 0; // FINALE: his long film left him on the ground (finale_fall.js), he does not get up to fall again
    s.end += dt; s.open = max(0, s.open - dt * .5); if (B.veil < 1) B.fade(min(1, B.veil + dt * 3)); B.mood(s.end > 1.6 ? 'closed' : 'worried'); stay(B, dt); G.last(K, B, e, s, dt); draw(G, B, e, s, dt);
  }

  function cue(ev) {
    // -> true: nothing else has to answer this
    const e = [ev.from, ev.source, ev.to, ev].find(q => q?.boss && giantOf(q)), G = giantOf(e); if (!G) return false; const B = beast(e); if (!B?.body) return false; const s = state(B, e);
    if (ev.type === 'roar') { if (ev.why === 'start' && voice?.greeted(e.boss)) return true; /* it roared in its entrance */ s.roar = ev.why === 'great' ? 0 : ev.why === 'act' ? 2 : 1.7; const r = now?.practice ? null : voice?.roar(e.boss, whyOf(ev)); if (r) { own = age; voice.under(r.words, document.querySelector('.sky')?.lang === 'zh', r.seconds); } if (ev.why === 'start') { K.quake(.5); K.dust(e, 10, 2, 4); } return true; } // RHYTHM
    if (ev.type === 'phase') s.roar = 2;
    if (ev.type === 'impact' && ev.from === e && ev.shape) { const k = { id: e.cue?.id, shape: ev.shape, t: 0, life: .55, seed: random() * 9, n: s.strikes.length }; s.strikes.push(k); G.lands?.(K, B, e, s, k); }
    if (ev.type === 'weakhit') s.jolt = 1;
    G.cue?.(K, B, e, s, ev); perils.cue(ev, e); // PERIL
    return OWN.has(ev.type);
  }

  function flakesDraw(dt) {
    for (const f of flakes) { if (f.left <= 0) continue; f.left -= dt; f.v.multiplyScalar(Math.exp(-1.5 * dt)); f.v.y -= (f.v.y > -1.3 ? 5 : 0) * dt; f.at.addScaledVector(f.v, dt); f.at.x += sin(age * 2.2 + f.spin) * .5 * dt; const g = K.ground(f.at.x, f.at.z, f.at.y) + .06; if (f.at.y < g) f.at.y = g; else f.spin += f.turn * dt * .5;
      const a = min(1, f.left * 2), t = f.spin, l = f.size; p.set(sin(t) * cos(t * .7), sin(t * .7) * .5, cos(t) * cos(t * .7)).setLength(l); q.set(-p.z, l * .25 * sin(t * 1.3), p.x).setLength(l * .2);
      u.copy(f.at).add(p); v.copy(f.at).add(q); w.copy(f.at).sub(q); r.copy(f.at).addScaledVector(p, -.8); ink.quad(u, u, v, w, f.col, a, a); ink.quad(v, w, r, r, f.col, a, a * .7); ink.stroke(u, r, l * .035, 0xeaf0ff, a * .8); }
    for (const f of puffs) { if (f.left <= 0) continue; f.left -= dt; f.at.addScaledVector(f.v, dt); f.v.multiplyScalar(Math.exp(-2.6 * dt)); const k = f.left / f.life; K.orb(f.at, f.size * (1.9 - k), f.col, .42 * k, 0, 9); }
  }
  return {
    is: e => !!giantOf(e), creature, cue, K,
    // the place where a blow of yours lands on so big a body: the near side of it, at the height of a blade, or its bare place
    spot(out, e, me, B = beast(e)) { const s = B && states.get(B), G = giantOf(e); if (s?.open > .5 && B.body) { K.bone(out, B, ...G.heart); out.y = min(out.y, e.y + 3.4); return out; } const d = me ? hypot(me.x - e.x, me.z - e.z) || 1 : 1; out.set(e.x + (me ? (me.x - e.x) / d * min(d, 1.3) : 0), e.y + (e.lift || 0) + 1.7, e.z + (me ? (me.z - e.z) / d * min(d, 1.3) : 0)); return out; },
    at: e => beast(e)?.root.position || e, // where you see it: never right on top of you
    body, // the balls of its body now, in the world
    away: (e, me) => { const s = states.get(beast(e)); return hypot(e.x + (s?.sx || 0) - me.x, e.z + (s?.sz || 0) - me.z); }, // from you to where it is drawn: at() can still be without its step back
    room: e => states.get(beast(e))?.room || giantOf(e).room, // never drawn closer to you than this (creature)
    // how high it reaches now, for the lens
    top(e) { const B = beast(e), h = giantOf(e).tall; if (!B?.body) return h; K.bone(r, B, 'head'); return max(h * .95, min(h * 1.5, r.y - e.y + h * .1)); },
    frame(F, dt, o) { now = F; age += dt; habits.step(dt); ax.setFromMatrixColumn(camera.matrixWorld, 0); ay.setFromMatrixColumn(camera.matrixWorld, 1); low = !!o.low; reduced = !!o.reduced; sound.update(F, KINDS); if (voice && F.t < 3) for (const e of F.enemies) if (e.boss) voice.load(e.boss); /* RHYTHM */ flakesDraw(dt); perils.frame(o.others || F, dt, beast); /* PERIL */ },
    ending: e => { const s = states.get(beast(e)); return giantOf(e) && (!s || s.end < giantOf(e).endTime); },
    // ENTRANCE: only what flies and lies in the air, while a giant rises and nobody fights yet (entrance.js)
    voice, ready(id) { voice?.load(id); sound.update({ enemies: [{ boss: id }] }, KINDS); }, // its sounds are made while you walk up to it
    air(dt, o) { age += dt; ax.setFromMatrixColumn(camera.matrixWorld, 0); ay.setFromMatrixColumn(camera.matrixWorld, 1); low = !!o.low; reduced = !!o.reduced; flakesDraw(dt); },
    clear(keep = false) { for (const h of open_) h.w = 0; open_.clear(); for (const u of cuts) u.value = 0; cuts.clear(); habits.clear(); perils.clear(); states.clear(); voice?.hush(); if (!keep) { for (const f of flakes) f.left = 0; for (const f of puffs) f.left = 0; } now = null; },
  };
}
