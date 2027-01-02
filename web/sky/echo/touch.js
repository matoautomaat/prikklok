// CLOUD GARDEN: stroking an animal. You go to it, kneel or stand, hold out your hand; it smells it first; then the palm really lies on
// the fur and goes along it with the hair, and the animal answers with its whole body. After that something small and lovely happens
// (touch_wonder.js), for every creature its own. Nothing here is a rule: what a heart is worth, the server says (store.do('pet')).
//
//   const T = createTouch(o)         what main.js gives every part, and o.turn(yaw): where you look, o.nav()
//   await T.play({ B, id, stage, temper, hearts, hold })   -> { strokes, wonder, broke }   B: a creature of beasts.js; hold(on): somebody keeps off it
//   T.update(dt, t)                  every picture, before the camera      T.late(dt)   after the creatures are drawn up
//   T.steer(stick) -> { x, z }       where your feet go meanwhile          T.stop()      over, softly
// How long: a tap is one short visit: one whole stroke and what it does for you, at most four seconds, your walk to it included (the owner, twice: it takes too long). A thumb on the
// glass, still or to and fro, and it goes on, with all its time; a push one way, and you walk off.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';
import { BY_ID } from './rules/species.js';
import { CH } from './beasts/_move.js';
import { STROKE } from './beasts/_acts.js';
import { ripen, pathOf, feeler, seatOf } from './touch_skin.js';
import { createStroker } from './touch_body.js';
import { createWonders } from './touch_wonder.js';
import { charms } from './befriend.js';
import { floorAt } from '../sim.js';

const { Vector3 } = THREE, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), TAU = Math.PI * 2;
const { sin, cos, min, max, abs, atan2, hypot, exp, PI } = Math, clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), mix = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
const C = Object.fromEntries(CH.map((k, i) => [k, i]));
const BOTH = { fy: ['fly', 'fry'], hfy: ['hly', 'hry'], ap: ['alp', 'arp'], as: ['als', 'ars'] }; // left and right alike
// how long it takes before it wants your hand, s; and what it does until then
const WAIT = { playful: 0.15, brave: 0.2, calm: 0.25, shy: 0.5, proud: 0.5 }, SPEED = { playful: 0.34, brave: 0.3, calm: 0.24, shy: 0.22, proud: 0.26 };
const GAIT = { quad: 'four', hopper: 'four', bird: 'bird', crab: 'crab', float: 'air', flyer: 'air', serpent: 'air' };
const BRISK = 4.6, FLIES = 5.6; // how much quicker than at leisure the small thing afterwards goes after a tap; who flies a round needs its time
const PRESS = 0.007, DENT = 0.011; // m: how deep the palm goes into the fur, and how far the fur gives way

export function createTouch(o) {
  const { cam, you, X, p } = o, S = createStroker(you), wonders = createWonders(Object.create(o, { floor: { value: (x, z, y) => (o.C ? floorAt(o.C, x, z, y) : y) } })), charm = charms(o.w, null), T = { on: false, phase: '', strokes: 0, S, seat: null, A: null, wonders, cam: { side: 0.8, big: 0.15, pitch: 0.34 } };
  let B = null, who = null, way = null, F = null, seat = null, done = null, t = 0, pt = 0, all = 0, quiet = 0, row = 0, dir = 1, touch = 0, hover = 0.12, lastBody = null, answer = null, wonder = null, wT = 0, ask = 0, pace = 1, asked = false, broke = false, sound = null, go = { x: 0, z: 0 }, aside = 0;
  const A = { x: 0, y: 0, z: 0, yaw: 0, tx: 0, ty: 0, tz: 0, tyaw: 0, v: 0 }, G = { x: 0, z: 0, yaw: 0, sx: 0, sz: 0, walk: false }, P = V(), N = V(0, 1, 0), D = V(0, 0, -1), Q = V(), a = V(), b = V(), c = V(), d = V(), e = V(), Nn = V(0, 1, 0), nose = V(), eye = V();
  const f = { head: 0, back: 0, lean: 0, lid: 0, joy: 0, lift: 0, sniff: 0, away: 0, near: 0, purr: 0 }; // how much of every answer there is now
  const run = k => STROKE[GAIT[BY_ID[who.id]?.rig] || 'four'][k];

  // ------------------------------------------------------------ the thumb
  const thumb = { on: false, id: null, x: 0, y: 0, x0: 0, y0: 0, t: 0, held: 0, rub: 0, push: 0, far: 0, turns: 0, lx: 0, sgn: 0 }, win = typeof window === 'undefined' ? null : window;
  const down = q => { if (!T.on || thumb.on) return; Object.assign(thumb, { on: true, id: q.pointerId, x: q.clientX, y: q.clientY, x0: q.clientX, y0: q.clientY, held: 0, push: 0, sgn: 0, lx: q.clientX }); };
  const move = q => { if (!thumb.on || q.pointerId !== thumb.id) return; const dx = q.clientX - thumb.lx; if (abs(dx) > 9) { const s = Math.sign(dx); if (thumb.sgn && s !== thumb.sgn) { thumb.rub = min(1, thumb.rub + 0.35); thumb.push = 0; thumb.x0 = thumb.x; thumb.y0 = thumb.y; } thumb.sgn = s; thumb.lx = q.clientX; } if (hypot(q.clientX - thumb.x, q.clientY - thumb.y) > 2.5) thumb.push = 0; thumb.x = q.clientX; thumb.y = q.clientY; };
  const up = q => { if (q.pointerId === thumb.id) thumb.on = false; };
  function listen(on) { if (!win) return; const k = on ? 'addEventListener' : 'removeEventListener'; for (const [n, h] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]]) win[k](n, h, { capture: true, passive: true }); }
  function finger(dt) { thumb.rub = max(0, thumb.rub - dt * 0.5); if (!thumb.on) return; thumb.held += dt; const l = hypot(thumb.x - thumb.x0, thumb.y - thumb.y0); thumb.push = l > 33 ? thumb.push + dt : 0; /* the stick runs at full speed from 34 px: that far must be far enough */ if (thumb.push > 0.5) leave(); } // held still far out like a stick: you want to go. A thumb that moves is stroking, however wide
  const more = () => thumb.on && thumb.held > 0.12;

  // ------------------------------------------------------------ the beginning
  function play(what) {
    if (T.on || !what?.B?.body) return Promise.resolve(null); if (lastBody) finish(true);
    who = what; B = what.B; T.on = true; T.strokes = 0; T.A = A; all = quiet = wT = ask = 0; asked = broke = false; way = F = seat = wonder = null; touch = 0; row = 0; thumb.on = false; thumb.rub = 0; for (const k in f) f[k] = 0; const r = B.root; Object.assign(A, { x: r.position.x, y: r.position.y, z: r.position.z, yaw: r.rotation.y, v: 0 }); A.tx = A.x; A.ty = A.y; A.tz = A.z; A.tyaw = A.yaw;
    T.asleep = B.what === 'sleep' && !what.meal; T.fed = 0; T.air = /float|flyer|serpent/.test(BY_ID[who.id]?.rig || ''); lastBody = B; B.touch = feel; X.body = S.pose; S.on = 0; S.low = 0; S.reach = 0; S.look = null; answer = null; what.hold?.(true); listen(true); set('see');
    if (!T.asleep) { B.mood(who.temper === 'shy' ? 'worried' : 'keen'); if (B.now && !B.hold) B.stop(); }
    return new Promise(res => { done = res; });
  }
  const set = k => { T.phase = k; pt = 0; };
  const side0 = () => { const x = p.x - A.x, z = p.z - A.z, l = x * cos(A.yaw) - z * sin(A.yaw); return l >= 0 ? 1 : -1; };
  // where you go and how it turns: you stay on your own side, it turns the rest
  function choose() {
    const lift = A.y - p.y; if (T.air) A.ty = p.y + clamp(0.92 - way.rest(way.n >> 2, 1)[1] * way.tall, 0.02, 1); const upNow = T.air ? A.ty - p.y : lift; F ||= feeler(way); seat = seatOf(F, B, upNow, T.air ? { sit: 0 } : {}); if (!seat) return false; if (who.meal && !T.air && B.h < 1.3) seat = { ...seat, low: 1 }; /* to feed you kneel */ T.seat = seat;
    const al = atan2(seat.x, seat.z), dist = hypot(seat.x, seat.z), want = atan2(p.x - A.x, p.z - A.z), free = o.nav?.()?.free, ok = (x, z) => !free || free(x, p.y + 0.6, z, 0.26, null); let best = null, cost = 1e9;
    for (let i = 0; i < 13; i++) { const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.42, x = A.x + sin(want + off) * dist, z = A.z + cos(want + off) * dist, turn = abs(wrap(want + off - al - A.yaw)), v = abs(off) * 1.4 + max(0, turn - 0.6) * 0.5 + (ok(x, z) ? 0 : 6); if (v < cost) { cost = v; best = { x, z, yaw: wrap(want + off - al) }; } }
    G.x = best.x; G.z = best.z; A.tyaw = best.yaw; G.yaw = wrap(best.yaw + seat.yaw); if (T.asleep || who.still) { A.tyaw = A.yaw; const c0 = cos(A.yaw), s0 = sin(A.yaw); G.x = A.x + seat.x * c0 + seat.z * s0; G.z = A.z - seat.x * s0 + seat.z * c0; G.yaw = wrap(A.yaw + seat.yaw); }
    if (who.temper === 'shy' && !T.asleep && !who.still) { const x = G.x - A.x, z = G.z - A.z, l = hypot(x, z) || 1, k = min(0.7, max(0, hypot(p.x - A.x, p.z - A.z) - l)); G.x += x / l * k; G.z += z / l * k; A.tx = A.x + x / l * k; A.tz = A.z + z / l * k; aside = k; } else aside = 0; // it comes to you, not you to it
    G.walk = hypot(G.x - p.x, G.z - p.z) > 0.42; return true;
  }

  // ------------------------------------------------------------ one picture
  function steer(r) {
    go.x = go.z = 0; if (r && hypot(r.x, r.z) > 0.6 && !thumb.on && T.phase !== 'see') leave(); if (!T.on || T.phase !== 'come' || !G.walk) return go; const dx = G.x - p.x, dz = G.z - p.z, l = hypot(dx, dz); if (l < 0.3) { G.walk = false; return go; } const k = clamp(l * 1.2, 0.25, 0.8); go.x = dx / l * k; go.z = dz / l * k; return go;
  }
  const near = (x, y, k, dt) => x + (y - x) * (1 - exp(-k * dt));
  function update(dt, now) {
    if (!lastBody) { wonders.update(dt); return; } if (!T.on) { rest(dt); wonders.update(dt); return; }
    t += dt; pt += dt; all += dt; finger(dt); if (!T.on) return; const k = T.phase, temper = T.asleep ? 'calm' : who.temper || 'calm'; if (!B.body || !B.root.parent) return finish(true); B.bored = 5;
    if (k === 'see') { way ||= ripen(B.body.form, G.side ||= side0(), B.tall, 7); if (way && pt > 0.12) { G.side = 0; if (!choose()) return finish(true); T.way = way; wonders.build(); /* its things are ready for the graphics card long before you see them */ set('come'); if (!T.asleep) B.lookAt(p.x, p.y + 1.1, p.z); } }
    else if (k === 'come') come(dt, temper); else if (k === 'offer') offer(dt, temper); else if (k === 'stroke') stroke(dt, temper); else if (k === 'eat') eat(dt); else if (k === 'ask') plead(dt); else if (k === 'wonder') { wT -= dt * pace; f.lid = near(f.lid, 0, 13, dt); f.head = near(f.head, 0, 5, dt); f.back = near(f.back, 0, 5, dt); wonder?.step?.(dt * pace); if (!wonder?.hand) { if (pace > 1 && wT < 1.1) S.low = max(0, S.low - dt * 2); } /* after a tap you get up while it still does it */ if (!wonder?.hand) S.reach = max(0, S.reach - dt * 2.2); if (wT <= 0) { if (wonder?.moves) { A.tx = A.x; A.tz = A.z; } S.look = nose; set('up'); } } else if (k === 'up') { S.reach = max(0, S.reach - dt * 3); if (pt > (pace > 1 ? 0 : 0.25)) { S.low = max(0, S.low - dt * (pace > 1 ? 2.4 : 1.5)); S.look = null; } S.on = S.low > 0 || pt < 0.6 ? 1 : 0; if (pt > (pace > 1 ? 0.2 : seat.low ? 0.85 : 0.5)) return end(); }
    if (!T.on) return; settle(dt); view(dt); wonders.update(dt);
  }
  // you walk up, it turns its good side to you
  function come(dt, temper) {
    X.face = 'happy'; const l = hypot(G.x - p.x, G.z - p.z), stuck = pt > 1.1; if (G.walk && !stuck) return; if (!G.sat) { G.sat = 1; o.turn?.(G.yaw); pt = 0; G.go = l > 0.03 || seat.low; G.px = p.x; G.pz = p.z; G.tx = l < 0.75 ? G.x : p.x; G.tz = l < 0.75 ? G.z : p.z; if (l >= 0.75) { /* something was in the way: then it comes to you */ A.tx += p.x - G.x; A.tz += p.z - G.z; } S.arm = seat.arm; }
    if (pt < 0.2) return; if (!G.planted) { G.planted = 1; S.on = 1; S.kneels = !!seat.low; S.plant(); S.look = nose; } S.on = 1; const T1 = seat.low ? 0.7 : 0.5, u = clamp((pt - 0.2) / T1); S.low = seat.low * u; S.step = u; S.lean = mix(0, seat.lean, smooth(u)); const m = smooth(u); p.x = mix(G.px, G.tx, m); p.z = mix(G.pz, G.tz, m); S.ahead.x = G.tx - p.x; S.ahead.z = G.tz - p.z; S.reach = clamp((u - 0.45) / 0.75) * 0.75; if (u >= 1) { S.planted = false; set('offer'); G.sat = G.planted = 0; o.audio?.play?.('land', { vol: 0.12, pitch: 0.8 }); }
  }
  // the hand waits before its nose, open. It smells it; who is shy comes to it, who is proud lets you wait
  function offer(dt, temper) {
    S.reach = min(1, S.reach + dt * 2.4); const w = T.asleep ? 0.25 : WAIT[temper] ?? 0.7, come = aside > 0 && !who.still; let u = pt / w; f.sniff = 0; f.away = 0;
    if (temper === 'proud' && !T.asleep) { f.away = u < 0.62 ? 1 : 0; if (u > 0.62) f.sniff = 1; } else if (come) { if (u > (more() ? 0.55 : 0.1)) { A.go = true; f.sniff = 1; } } else f.sniff = u > 0.2 ? 1 : 0;
    if (!T.asleep) { if (f.away) B.lookAt(A.x + sin(A.yaw - S.arm * 1.2) * 3, A.y + 0.8, A.z + cos(A.yaw - S.arm * 1.2) * 3); else gaze(S.p, 0, dt); B.mood(f.sniff ? 'happy' : temper === 'shy' ? 'worried' : 'calm'); } if (f.sniff && !T.smelt) { T.smelt = true; o.audio?.play?.('notice', { vol: 0.35, species: who.id, stage: who.stage }); }
    const arrived = hypot(A.x - A.tx, A.z - A.tz) < 0.04 && abs(wrap(A.yaw - A.tyaw)) < 0.07; if (u >= 1 && arrived || pt > w + 2.2) { T.smelt = false; row = seat.from; hover = 0.1; dir = 1; touch = 0; T.u = 0; set(who.meal ? 'eat' : 'stroke'); }
  }
  // it eats what you put before it (meal.js): the bowl on the ground, or on your open hand for who holds its nose high or hangs in the air
  function eat(dt) {
    const m = who.meal; f.head = f.back = f.sniff = f.away = 0; f.lean = near(f.lean, 0.2, 3, dt); if (!T.fed) { T.fed = 1; T.high = T.air || nose.y - p.y > 0.95; B.lookAt(null); B.mood('happy'); m.begin({ B, nose, yaw: A.yaw, y: A.y, up: T.high }); }
    if (!T.high) S.reach = max(0, S.reach - dt * 2.4); m.step(dt, T.high ? palm(a) : null); if (m.over) { S.look = nose; set('up'); }
  }
  // along the way, over and over. u: 0..1 down with the hair, 1..2 back through the air
  function stroke(dt, temper) {
    const n = seat.to - seat.from, long = max(0.08, (way.far[seat.to] - way.far[seat.from]) * B.size), v = (SPEED[temper] || 0.26) * (1 + 0.5 * thumb.rub), T1 = clamp(long / v, more() ? 0.9 : 0.8, more() ? 1.9 : 0.8), T2 = 0.38; T.u += T.u < 1 ? dt / T1 : dt / T2; f.away = f.sniff = 0;
    const q = T.u; if (q < 1) { row = mix(seat.from, seat.to, smooth(q) * 0.45 + q * 0.55); const land = smooth(q / 0.11), off = smooth((q - 0.9) / 0.1); hover = 0.06 * (1 - land) + 0.045 * off; touch = min(land, 1 - off); } else { const w = smooth(q - 1); row = mix(seat.to, seat.from, w); hover = 0.045 + (0.05 + long * 0.12) * sin(PI * clamp(q - 1)) + 0.015 * w; touch = 0; }
    if (touch > 0.5 && !T.felt) { T.felt = true; o.input?.tick?.(6); if (T.strokes === 0) purr(true); o.audio?.play?.('brush', { vol: 0.09, pitch: 0.7 }); }
    const s = clamp((row - seat.from) / (n || 1)); f.head = near(f.head, touch * (1 - smooth(s * 2.2)), 7, dt); f.back = near(f.back, touch * smooth(s * 1.8 - 0.35), 6, dt); f.lean = near(f.lean, 0.35 + 0.65 * touch, 2.6, dt); f.joy = min(1, f.joy + dt * 0.8); f.lid = near(f.lid, f.joy > 0.2 ? 1 : 0, 13, dt); /* shut or open, never half: that looks cross */ f.purr = near(f.purr, 1, 1.5, dt);
    if (!T.asleep) { if (T.strokes === 0 && q < 0.5) B.mood('happy'); else B.mood(f.joy > 0.45 && f.lid > 0.5 ? 'closed' : 'happy'); headOf(eye); gaze(eye, -0.25, dt); }
    if (T.u >= 2 || T.u >= 1 && (T.last || !more() && T.strokes < 2)) { T.felt = false; T.strokes++; T.u = 0; soft(); const held = more(), enough = held ? all > 45 : T.strokes >= 1; if (T.last || held && !enough) { if (T.last) wonderNow(); return; } if (!asked && !held && T.strokes > 2) { asked = true; set('ask'); return; } if (enough || !held) wonderNow(); }
  }
  // it looks at you, but a big head stays out of your face: the nearer its nose, the more it looks past you
  let room = 1; const gaze = (v, up, dt) => { const h = you.bones.head.matrixWorld.elements, l = hypot(nose.x - h[12], nose.y - h[13] - 0.05, nose.z - h[14]), want = clamp((l - 0.24) / 0.16); room = near(room, want, want < room ? 7 : 1.2, dt); const k = room * clamp(0.75 / B.tall, 0.45, 1); B.lookAt(mix(A.x + sin(A.yaw) * 2, v.x, k), mix(A.y + B.tall * 0.8, v.y + up, k), mix(A.z + cos(A.yaw) * 2, v.z, k)); };
  // you stopped: it puts its head under your hand again
  function plead(dt) {
    touch = 0; const u = pt / 0.8; f.head = near(f.head, 0, 5, dt); f.back = near(f.back, 0, 5, dt); ask = sin(PI * clamp(u * 1.05)) * (0.75 + 0.25 * sin(u * 19)); row = seat.from; hover = 0.075 - 0.055 * smooth(u * 1.6); f.lid = near(f.lid, 0, 13, dt); if (!T.asleep) { B.mood('happy'); headOf(eye); gaze(eye, -0.1, dt); } if (u > 0.3 && !T.said) { T.said = true; o.audio?.play?.('happy', { vol: 0.28, species: who.id, stage: who.stage }); } if (u >= 1) { ask = 0; T.said = false; T.u = 0; T.felt = false; set('stroke'); }
  }
  function soft() { if (T.strokes === 1 || T.strokes % 3 === 0) { palm(a); charm?.hearts?.(a.x, a.y + 0.12, a.z, 1 + (T.strokes === 1 ? 1 : 0), 0.08, 0.055); } }
  const palm = v => S.palmAt(v), headOf = v => { const h = you.bones.head; return v.setFromMatrixPosition(h.matrixWorld).add(a.set(0, 0.08, 0)); };
  function wonderNow() {
    touch = 0; ask = 0; const good = (who.hearts | 0) >= 4 && all > 11; wonder = wonders.start({ air: T.air, B, id: who.id, stage: who.stage | 0, A, S, seat, you, p, X, great: good, upright: abs(way.rest(0, 1)[1] - way.rest(way.n - 1, 1)[1]) > 0.8 * abs(way.rest(0, 1)[2] - way.rest(way.n - 1, 1)[2]), asleep: T.asleep, palm, head: headOf, lookAt: v => { S.look = v || nose; }, walk: null }); wT = wonder?.dur ?? 0.6; pace = T.strokes > 2 || wonder?.great ? 1 : wonder?.moves ? FLIES : BRISK; T.wonder = wonder?.name || ''; purr(false); f.purr = 0; if (!T.asleep) B.mood('happy'); set('wonder'); o.input?.tick?.(14);
  }
  // over: the buttons come back at once, the rest ebbs away
  function leave() { if (!T.on) return; broke = true; if (T.phase === 'wonder') wonders.soften?.(); end(); }
  function end() { who.meal?.end(); const r = { strokes: T.strokes, fed: !!T.fed, wonder: T.wonder || '', broke }; T.on = false; T.phase = ''; T.last = T.smelt = T.said = T.felt = false; G.sat = G.planted = G.side = 0; purr(false); listen(false); S.look = null; ask = 0; touch = 0; delete X.face; if (B?.body && !T.asleep) { B.lookAt(null); if (T.strokes) B.mood('happy'); } if (B?.body?.mat?.eb.ebHand) B.body.mat.eb.ebHand.value.w = 0; B?.walk?.(0); who.hold?.(false); const f0 = done; done = null; f0?.(r); }
  function rest(dt) { S.reach = max(0, S.reach - dt * 4.5); S.low = max(0, S.low - dt * 3.2); S.lean *= exp(-dt * 7); S.on = max(S.low > 0 ? 0.2 : 0, S.on - dt * 2.6); for (const k in f) f[k] *= exp(-dt * 5); if (S.on <= 0 && S.reach <= 0 && f.lean < 0.02) finish(false); }
  function finish(hard) { if (T.on) { broke = broke || hard; end(); } if (lastBody && lastBody.touch === feel) lastBody.touch = null; lastBody = null; S.on = S.reach = S.low = 0; if (X.body === S.pose) X.body = null; B = null; F = null; }

  // it stands (or hangs in the air) where it should: it turns on its feet, it comes when it is shy
  function settle(dt) {
    if (wonder?.moves && T.phase === 'wonder') return; if (who.still) return; const turn = wrap(A.tyaw - A.yaw), w = clamp(turn * 5, -4, 4) * (T.phase === 'see' ? 0 : 1); A.yaw = wrap(A.yaw + w * dt); let v = 0;
    if (!aside || A.go) { const dx = A.tx - A.x, dz = A.tz - A.z, l = hypot(dx, dz); if (l > 0.004) { v = more() ? min(0.75, l * 3 + 0.05) : min(1.5, l * 5 + 0.05); const k = min(1, v * dt / l); A.x += dx * k; A.z += dz * k; } else A.go = false; } A.y = T.air ? near(A.y, A.ty, 2.4, dt) : A.y; if (T.asleep) return; const push = G.push ? 0 : 0.024; G.push = 1; B.place(A.x + push, A.y, A.z, A.yaw).walk(v > 0.08 ? v : 0, w);
  }

  // ------------------------------------------------------------ what the animal does with its body: on top of whatever it does already (beasts.js calls it in every picture)
  function feel(M, dt, mood) {
    const s = -S.arm, R = who ? run : null; if (!R) return mood; const w = f.lean, big = clamp(0.5 / (B?.tall || 0.5), 0.3, 1), br = sin(t * TAU * 0.42), q = M.act, k = R('k') ?? 1, add = (n, v) => { if (BOTH[n]) for (const e of BOTH[n]) q[C[e]] += v; else q[C[n]] += v; };
    if (T.phase === 'wonder' && wonder?.act) wonder.act(add, pt * pace); add('lean', -s * R('lean') * w * k * big); add('x', s * R('x') * w * (0.4 + 0.6 * big)); add('y', R('sink') * w + br * 0.011 * f.purr + R('rise') * f.back); add('sq', br * 0.012 * f.purr); add('pitch', R('arch') * f.back); add('bend', -R('arch') * 0.7 * f.back);
    add('hr', -s * R('roll') * (f.head * 1 + f.back * 0.35)); add('np', R('up') * f.head + 9 * f.back * (R('nod') ?? 1)); add('hp', R('push') * f.head + 6 * f.back); add('ny', s * 7 * w); add('twist', s * 4 * w);
    add('ear', -16 * f.head - 6 * f.back + ask * 10); add('earo', 11 * f.head); add('tail', R('tail') * (0.4 * w + 0.6 * f.back)); add('taily', sin(t * 2.1) * R('wag') * w); add('lid', f.lid); if (R('wing')) { add('w', R('wing') * w); }
    if (ask > 0.01) { add('np', -15 * ask); add('hp', -7 * ask); add('y', 0.05 * ask); add('fwd', 0.03 * ask); add('hr', -s * 8 * ask); } // the nose goes up under your hand
    if (f.sniff > 0) { const n = sin(t * 26) * 1.6; add('np', 6 + n * 0.5); add('hp', -3 + n); add('fwd', 0.05); add('ear', 12); } if (f.away) { add('np', -10); add('ear', -5); }
    if (f.purr > 0.2) add('hr', sin(t * TAU * 12) * 0.35 * f.purr); for (const n of [2, 5]) if (q[n] !== q[n]) q[n] = 0; return mood;
  }

  // ------------------------------------------------------------ after the creatures: the hand on the skin that is there now
  const grid = V(), U = V(), W = V(), T0 = V(), at = (r, k, v) => F.at(r, k, v);
  function late(dt) {
    if (!lastBody || S.on <= 0) return; if (T.on && F && B?.body && T.phase !== 'come' && T.phase !== 'see' || T.on && T.phase === 'come' && S.reach > 0) {
      F.read(B); noseOf(nose);
      if (T.phase === 'offer' || T.phase === 'come') { // open before its nose, a little under it
        headOf(eye); a.set(you.root.position.x, 0, you.root.position.z); b.copy(nose); b.y = 0; d.copy(a).sub(b).setLength(0.07 + 0.03 * sin(t * 2)); P.copy(nose).add(d); P.y = nose.y - 0.045; N.set(0, -1, 0).addScaledVector(d, -4).normalize(); /* the palm half open to it */ N.negate(); D.copy(b).sub(a).normalize(); N.set(-D.x * 0.55, -0.83, -D.z * 0.55).normalize(); S.n.lerp(N, 1 - exp(-dt * 12)).normalize(); S.f.lerp(D.set(D.x, 0.15, D.z), 1 - exp(-dt * 12)).normalize(); if (T.phase === 'come' && S.reach < 0.1) { S.n.copy(N); S.f.copy(D); S.p.copy(P); } else S.p.lerp(P, 1 - exp(-dt * 11)); S.bend += (0.12 - S.bend) * min(1, dt * 8); touchDent(0);
      } else if (T.phase === 'stroke' || T.phase === 'ask') {
        const h = 0.03 / max(0.01, way.len / (way.n - 1)); at(row - h, 1, a); at(row + h, 1, b); T0.copy(b).sub(a).normalize(); at(row, 0, c); at(row, 2, d); U.copy(d).sub(c).normalize(); // along the hair; over the top
        N.crossVectors(T0, U).multiplyScalar(way.sign).normalize(); at(row, 1, P);
        // the fingers: over the top and away from you, the way the arm comes
        a.setFromMatrixPosition(you.bones[S.arm > 0 ? 'forearm_l' : 'forearm_r'].matrixWorld); W.copy(P).sub(a); W.addScaledVector(N, -W.dot(N)).normalize(); D.copy(U).multiplyScalar(0.75).addScaledVector(W, 0.8); D.addScaledVector(N, -D.dot(N)).normalize();
        // what lies under the palm and under the fingers now: the hand rests on the highest of it, tips over with the slope, and the fingers bend down behind it
        const lift = press(touch > 0.02 ? dt : 1);
        const k = T.phase === 'stroke' && T.u < 0.02 && T.strokes === 0 ? 1 - exp(-dt * 9) : 1; Q.copy(P).addScaledVector(N, lift - PRESS * touch + hover); S.p.lerp(Q, blendIn(dt)); Nn.copy(N); S.n.lerp(Nn, min(1, blendIn(dt))).normalize(); S.f.lerp(D, min(1, blendIn(dt))).normalize();
        // and the fingers bend after the form
        const want = mix(0.22, H.bend, 0.3 + 0.7 * touch); S.bend += (want - S.bend) * min(1, dt * 16);
        touchDent(touch);
      } else { touchDent(0); if (T.phase === 'wonder') wonder?.hand?.(dt, S, nose, headOf); }
      const miss = T.phase === 'stroke' || T.phase === 'offer' ? S.far - 0.4 : -1; S.more = clamp((S.more || 0) + (miss > 0 ? miss * 5 : -0.25) * dt * 2, 0, 0.45); if (T.phase === 'offer' || T.phase === 'stroke' || T.phase === 'ask') S.lean = near(S.lean, seat.lean + S.more, 9, dt); else if (T.phase !== 'come' && !wonder?.hand) S.lean = near(S.lean, 0.02, 3.5, dt);
    } else touchDent(0);
    S.late();
  }
  // the skin round the hand, in the axes of the hand: x along the fingers, y to the thumb, z away from the skin
  const H = { lift: 0, bend: 0.2, tilt: 0, xs: new Float32Array(900), ys: new Float32Array(900), zs: new Float32Array(900) };
  function press(dt) {
    const l = F.round(row), { xs, ys, zs } = H; b.crossVectors(N, D); let n = 0; for (let i = 0; i < l.n && n < 900; i++) { F.blend(l, i, grid, W); const x = grid.x - P.x, y = grid.y - P.y, z = grid.z - P.z, h = x * N.x + y * N.y + z * N.z; if (h < -0.09 || h > 0.13) continue; const u = x * D.x + y * D.y + z * D.z, v = x * b.x + y * b.y + z * b.z; if (u < -0.1 || u > 0.12 || abs(v) > 0.045) continue; xs[n] = u; ys[n] = v; zs[n++] = h; }
    let fore = -0.04, aft = -0.04; for (let i = 0; i < n; i++) { if (xs[i] > 0.004 && xs[i] < 0.045) fore = max(fore, zs[i]); else if (xs[i] > -0.085 && xs[i] < -0.004) aft = max(aft, zs[i]); } const steep = clamp(Math.atan2(fore - aft, 0.062), -0.42, 0.42); H.tilt += (steep - H.tilt) * min(1, dt * 12); const ta = Math.tan(H.tilt);
    let top = -0.012; for (let i = 0; i < n; i++) if (xs[i] > -0.085 && xs[i] < 0.045) top = max(top, zs[i] - ta * xs[i]); H.lift += (clamp(top, -0.012, 0.1) - H.lift) * min(1, dt * (top > H.lift ? 30 : 14)); let bend = 1.1; const thin = S.palm - 0.015 + 0.004; for (let i = 0; i < n; i++) if (xs[i] > 0.042) bend = min(bend, Math.atan2(thin - (zs[i] - ta * xs[i] - H.lift + PRESS), xs[i] - 0.023)); H.bend = clamp(bend, -0.5, 0.75);
    c.copy(D); D.addScaledVector(N, ta).normalize(); N.addScaledVector(c, -ta).normalize(); return H.lift;
  }
  let bl = 0; const blendIn = dt => { if (T.phase === 'stroke' || T.phase === 'ask') bl = min(1, bl + dt * 3.2); return T.strokes === 0 && T.phase === 'stroke' && bl < 1 ? smooth(bl) ** 2 : 1; };
  const noseOf = v => { const M = B.body.move, g = B.body.form, E = g.face?.eyes; F.read(B); const z = E?.length ? (E[0].at[2] + 0.07 / B.tall) : g.r, y = E?.length ? E[0].at[1] - 0.05 / B.tall : g.h * 0.7; if (M.gp && g.rig.by.head !== undefined) { const i = g.rig.by.head, bm = B.body.frame.boneMatrices, j = i * 16; v.set(bm[j + 4] * y + bm[j + 8] * z + bm[j + 12], bm[j + 5] * y + bm[j + 9] * z + bm[j + 13], bm[j + 6] * y + bm[j + 10] * z + bm[j + 14]); const m = F.m; v.set(m[0] * v.x + m[4] * v.y + m[8] * v.z + m[12], m[1] * v.x + m[5] * v.y + m[9] * v.z + m[13], m[2] * v.x + m[6] * v.y + m[10] * v.z + m[14]); } return v; };
  const inv = new THREE.Matrix4(), mm = new THREE.Matrix4();
  function touchDent(k) { const u = B?.body?.mat?.eb?.ebHand?.value; if (!u) return; if (k <= 0.01) { u.w = 0; return; } mm.multiplyMatrices(B.root.matrixWorld, B.body.mesh.matrix); a.copy(P).applyMatrix4(inv.copy(mm).invert()); u.set(a.x, a.y, a.z, DENT * k / B.size); }

  // ------------------------------------------------------------ the picture: lower and closer, so that you see both faces and the hand
  const O = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0.2, dist: 3, fov: 44, up: 0.6 }; let glid = false, glad = false;
  function view(dt) {
    if (!cam?.orbit || T.phase === 'see') { glid = glad = false; return; } if (!glid) { glid = true; cam.glide?.(1.5); const w = typeof innerWidth === 'number' ? innerWidth / innerHeight : 0.46; T.tall = w < 0.85; }
    const h = hypot(p.x - A.x, p.z - A.z), big = max(B.h, seat.low ? 0.95 : 1.35), ay = A.tyaw; if (!glad) { glad = true; const to = atan2(G.x - A.tx, G.z - A.tz), sg = wrap(ay - to) >= 0 ? 1 : -1; T.eye = to + sg * (PI / 2 + (B.h > 1.15 || B.r > 0.9 ? T.cam.big : T.cam.side)) + PI; } // across from the two of you, on the side of its nose, a little behind the animal: its face, yours, and the hand between
    const at = B.h > 1.15 || B.r > 0.9 ? 0.4 : 0.48; O.x = mix(A.x, p.x, at); O.z = mix(A.z, p.z, at); O.y = p.y; O.yaw = T.eye + 0.1 * sin(all * 0.25); const close = T.phase === 'stroke' || T.phase === 'ask' || T.phase === 'eat' ? 1 : 0; O.pitch = T.pitch = near(T.pitch ?? 0.2, close ? T.cam.pitch : 0.2, 1.6, dt); O.fov = T.tall ? 46 : 36; O.dist = (T.tall ? 2.75 : 2.5) * (0.55 + 0.5 * big) + h * 0.5 - close * 0.3 + clamp(B.r - 0.55, 0, 0.9) * 0.9; O.up = seat.low ? 0.52 : 0.92; if (wonder?.view && T.phase === 'wonder') wonder.view(O); cam.orbit(O, dt, 2.2);
  }

  // ------------------------------------------------------------ a deep purr, made here: breath in, breath out
  function purr(on) {
    if (sound) { const s = sound; sound = null; try { s.g.gain.setTargetAtTime(0, s.ctx.currentTime, 0.25); setTimeout(() => { try { s.all.forEach(q => q.stop?.()); s.g.disconnect(); } catch { /* gone */ } }, 1200); } catch { /* gone */ } } if (!on) return; const tap = o.audio?.tap; if (!tap?.ctx || !tap.loud) return;
    try { const { ctx, sfx } = tap, now = ctx.currentTime, size = clamp(B.h, 0.4, 1.7), kind = run('voice'), g = ctx.createGain(), low = ctx.createBiquadFilter(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), tr = ctx.createGain(), lf = ctx.createOscillator(), lg = ctx.createGain(), br = ctx.createOscillator(), bg = ctx.createGain();
      const f0 = kind === 'purr' ? 78 / size ** 0.5 : kind === 'coo' ? 235 / size ** 0.6 : kind === 'ring' ? 392 / size ** 0.4 : 165 / size ** 0.5; o1.type = kind === 'purr' ? 'sawtooth' : 'sine'; o1.frequency.value = f0; o2.type = 'sine'; o2.frequency.value = f0 * (kind === 'ring' ? 1.503 : 2.01); low.type = 'lowpass'; low.frequency.value = kind === 'purr' ? 260 : 900; tr.gain.value = 0.55; lf.frequency.value = kind === 'purr' ? 24 / size ** 0.3 : kind === 'coo' ? 15 : 5; lg.gain.value = kind === 'purr' ? 0.45 : 0.25; lf.connect(lg).connect(tr.gain); br.frequency.value = 0.42; bg.gain.value = 0.35;
      const v = ctx.createGain(); v.gain.value = 0.65; br.connect(bg).connect(v.gain); const h = ctx.createGain(); h.gain.value = 0.3; o1.connect(low); o2.connect(h).connect(low); low.connect(tr).connect(v).connect(g).connect(sfx); g.gain.value = 0; g.gain.setTargetAtTime((kind === 'purr' ? 0.2 : 0.07) * clamp(tap.loud, 0, 1), now, 0.8); const list = [o1, o2, lf, br]; list.forEach(q => q.start()); sound = { ctx, g, all: list }; } catch { sound = null; }
  }

  Object.defineProperties(T, { touch: { get: () => touch }, row: { get: () => row }, F: { get: () => F }, B: { get: () => B } }); return Object.assign(T, { play, update, late, steer, leave, stop: () => finish(true), dispose() { finish(true); charm?.dispose?.(); wonders.dispose(); }, f, H, nose, thumb });
}
