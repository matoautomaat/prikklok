// What one kind of animal does before its own first blow. The rules (rt_threats.js, `dance`) say when; here is only what you
// see and hear of it. A clip runs along the wind-up: 0 begin, 1 the blow, after that in seconds.
//   Vonkel   scrapes a paw while it walks round you, then puts it down: the wick folds flat and the line stops turning
//   the other sixteen: view_own.js. What a blow on closed plates, on the raised scale or in a recovery looks like: at the end.
//   Porsela  lifts the outer claw and clicks twice, the other claw holds the vase; as your companion she tips that vase
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { compile } from '../echo/beasts/_move.js';
import { INK } from './view_ink.js';
import { OWN, ownClip, shapeOf, sideOf } from './view_own.js';
import { createMoves, leapOf } from './view_moves.js'; import { HERD } from './rt_nature.js';
import { createSigns } from './view_signs.js';
import { createOmens } from './view_omens.js';
import { createStrikes } from './view_strike.js';

const dust = 0xe9c69a, flame = 0xffb13d, water = INK.water;
const SCRAPE = [.12, .27, .42]; // the paw goes back over the ground
const CLICK = [.34, .62];

// foot: h for who stands on its hind legs, f for who walks on four.
function scrape(foot, lock) {
  const x = foot + 'rx', y = foot + 'ry', z = foot + 'rz', p = foot + 'rp', keys = [];
  const step = lock / .5556;
  for (const [i, t] of SCRAPE.entries()) {
    keys.push([(t - .06) * step, { [y]: .1, [z]: .1, [p]: 24, pitch: 9 + i * 2, np: 12, hp: -9 - i * 3, tail: 24, taily: 10 - i * 10, ear: -10, glow: .25 + i * .15, y: -.035, sq: -.03 }, 'out']);
    keys.push([(t + .035) * step, { [y]: .008, [z]: -.13, [p]: -16, pitch: 14 + i * 2, y: -.07, sq: -.06 }, 'in']);
  }
  keys.push([lock - .035, { [x]: 0, [y]: .14, [z]: .12, [p]: 14, tail: 30, taily: 0, pitch: 6, y: 0, sq: .05, glow: .7 }, 'out']);
  // Down. From here on nothing moves any more: that is the moment to go.
  keys.push([lock, { [y]: 0, [z]: .06, [p]: 0, tail: -20, tailc: 4, y: -.13, sq: -.14, pitch: 21, np: 20, hp: -24, ear: -34, glow: 1.15, wide: .3, fwd: -.07 }, 'snap']);
  keys.push([.97, { tail: -20, tailc: 4, y: -.15, sq: -.16, fwd: -.13, glow: 1.4 }, 'io']);
  keys.push([1.05, { fwd: .05, y: -.05, sq: .1, pitch: 15, np: 10, hp: -14, tail: -26, [z]: 0, glow: 1.5, open: .6 }, 'snap']);
  keys.push([1.24, { fwd: 0, y: -.1, sq: -.07, pitch: 4, np: 4, hp: 4, lean: 10, tail: 26, taily: 24, open: .3, glow: .4 }, 'out']);
  keys.push([1.5, { lean: -5, hr: 14, hp: 13, y: -.06, ear: 12, taily: -14, glow: 0, open: .35 }, 'io']);
  keys.push([1.95, {}, 'io']);
  return compile({ dur: 1.95, at: 1, mood: 'keen', keys });
}
const snap = compile({ dur: 1.6, at: 1, mood: 'keen', keys: [
  [.1, { ars: 40, arp: 60, are: 24, alp: 24, als: 30, ale: 78, y: .06, twist: -14, lean: -9, pitch: -8, glow: .3, wide: .4 }, 'out'], [.24, { ars: 58, arp: 104, are: 26, y: .09, twist: -22, yaw: -14, lean: -16, pitch: -14 }, 'out'], // one claw high beside the vase, the other holds it
  [CLICK[0] - .05, { are: 58 }, 'out'], [CLICK[0], { are: 4, y: .03, glow: .8 }, 'snap'], [CLICK[0] + .1, { are: 30, y: .09, glow: .4 }, 'io'],
  [CLICK[1] - .05, { are: 62, twist: -30, yaw: -24, arp: 122 }, 'out'], [CLICK[1], { are: 4, y: .05, glow: 1.1 }, 'snap'],
  [.7, { are: 40, ars: 64, arp: 122, twist: -30, yaw: -24, lean: -16, pitch: -14, y: .08, glow: 1.2 }, 'out'], [.9, { are: 40, ars: 64, arp: 122, twist: -30, yaw: -24, lean: -16, pitch: -14, y: .08 }],
  [1, { are: 4, ars: -14, arp: 48, twist: 25, yaw: 20, lean: 8, pitch: 10, y: -.05, glow: 1.4, open: .5 }, 'in'],
  [1.2, { twist: 17, yaw: 9, ars: -20, arp: 24, glow: .3 }, 'out'], [1.6, {}, 'io'],
] });
// Two clicks of the vase and it goes over towards the place you left; the claws hold it.
const TIP = .2;
const tip = compile({ dur: 1.15, at: TIP, mood: 'keen', keys: [
  [.05, { lean: 6, y: .02, alp: 30, arp: 30, als: 24, ars: 24, ale: 50, are: 50, glow: .4 }, 'snap'], [.1, { lean: -5 }, 'snap'],
  [TIP, { pitch: 40, lean: 0, up: .05, y: -.03, hy: 0, glow: .9, open: .4, wide: .4 }, 'out'], [.62, { pitch: 36, up: .03 }, 'io'], [.82, { pitch: -9, up: 0, y: -.05, sq: -.05 }, 'io'], [1.15, {}, 'io'],
] });
const w1 = new T.Vector3(), w2 = new T.Vector3(), w3 = new T.Vector3(), w4 = new T.Vector3();
const clips = {};
const four = B => B.body?.form.rig.by.fr1 !== undefined;
export function clipOf(B, e) {
  const id = e.cue?.clip || e.cue?.id;
  if (id === 'snap') return snap;
  const mine = id && B.body?.form.acts?.['blow_' + id]; if (mine) return mine; // WICKS: the demons carry their own clips in echo/beasts/<id>.js
  if (id !== 'wick' && id !== 'ram') return ownClip(B, e);
  const foot = four(B) ? 'f' : 'h', lock = e.cue.lock;
  return clips[foot + lock] ||= scrape(foot, lock);
}

const GLINT = .2; // seconds
export function createTells(ink, music, floor, camera = null) {
  const right = new T.Vector3(1, 0, 0), up = new T.Vector3(0, 1, 0), waves = Array.from({ length: 10 }, () => ({ left: 0, at: new T.Vector3() })); let wave = 0, age = 0;
  const seen = new WeakMap(), a = new T.Vector3(), b = new T.Vector3(), v = new T.Vector3(), v2 = new T.Vector3(), pours = [];
  const bone = (out, B, ...names) => {
    const by = B.body?.form.rig.by, i = by && names.map(k => by[k]).find(k => k !== undefined);
    return i === undefined ? out.copy(B.root.position) : B.body.mesh.localToWorld(out.fromArray(B.body.move.gp, i * 3));
  };
  const ground = p => { const y = floor(p.x, p.z, p.y); if (Number.isFinite(y) && Math.abs(y - p.y) < 1) p.y = y; return p; };
  function kick(p, yaw, n, force, color, up = 1) {
    for (let i = 0; i < n; i++) {
      const h = yaw + (Math.random() - .5) * 1.1, r = force * (.5 + Math.random());
      ink.speck(p, v.set(Math.sin(h) * r, up * (.5 + Math.random() * 1.1), Math.cos(h) * r), color, .24 + Math.random() * .22, .05 + Math.random() * .05, 5);
    }
  }
  const strikes = createStrikes({ ink, bone, right: () => right, up: () => up, lens: camera }); // STRIKES
  const k = { bone, ground, kick, right: () => right, up: () => up, foot: e => { const y = floor(e.x, e.z, e.y || 0); return v2.set(e.x, (Number.isFinite(y) && Math.abs(y - (e.y || 0)) < 1 ? y : e.y || 0) + .05, e.z); },
    wave(at, r, col) { const w = waves[wave++ % waves.length]; w.at.copy(at); w.r = r; w.col = col; w.left = 1; } };
  const tolls = new WeakMap(), moves = createMoves(), signs = createSigns(ink, music, k), omens = createOmens(ink, k);
  // What the rules tell about the others: it springs back, it calls, it mends. true: this was one of the quick blows.
  function heard(e, F, beast) {
    if (e.plain && (e.type === 'warn' || e.type === 'impact')) return true; // a normal attack: view_strike.js shows it, no sign before it
    if (e.type === 'warn') return signs.warn(e); if (e.type === 'impact') return signs.impact(e, F);
    const E = e.from, B = E && beast(E); if (!B?.body || !(E.hp > 0)) return false;
    if (e.type === 'spring') { B.stop(); B.start(leapOf(), 'leap'); k.kick(ground(a.set(E.x, (E.y || 0) + .05, E.z)), E.yaw, 8, 1.8, dust, .8); }
    else if (e.type === 'stumble') { // MOOGUARD: its run hit nothing
      if (B.body.form.acts.stumble) { B.stop(); B.start(B.body.form.acts.stumble, 'stumble'); } a.set(E.x + Math.sin(e.yaw) * .8, (E.y || 0) + .05, E.z + Math.cos(e.yaw) * .8); ground(a); for (const s of [-.9, 0, .9]) k.kick(a, e.yaw + s, 7, 2.6, dust, 1); }
    else if (e.type === 'moo') { if (B.body.form.acts.moo && !E.cue && B.what !== 'stumble') { B.stop(); B.start(B.body.form.acts.moo, 'moo'); } k.wave(bone(a, B, 'head', 'hips'), 1.7, 0xff4a35); k.wave(a, 1, 0xff4a35); }
    else if (e.type === 'call') { B.do('call'); } else if (e.type === 'mend') { signs.mended(e, F); if (e.call) k.wave(bone(a, B, 'head', 'hips'), 1.2, 0xff4a35); }
    return false;
  }
  // Each beat once, also when a picture skips over it.
  function passed(e, q, at, name) {
    let s = seen.get(e); if (!s || s.q !== q) seen.set(e, s = { q, done: new Set() });
    if (q.t < at * q.duration || s.done.has(name)) return false;
    s.done.add(name); return true;
  }
  function after(e, q, t, at, name, o, own) {
    let s = seen.get(e); if (!s || s.q !== q) seen.set(e, s = { q, done: new Set(), o, beats: own.beats(o) });
    if (t < at || s.done.has(name)) return false; s.done.add(name); return true;
  }
  // The rules forget the move once it is over; its last part, in which you may come closer, still has to be seen.
  function ending(e) { const s = seen.get(e), q = s?.q; if (!q || q.t < q.duration - .02 || e.stun) return null; s.end ??= age; return e.open > 0 || age - s.end < .7 ? q : null; }
  // NOTICE: the last moment before every blow lands: a small star of light by its eyes. The same for all of them, so you learn it once.
  function glint(B, e, reduced) {
    const q = e.cue, left = q && !q.plain && !q.started ? q.duration - q.t : 0; if (!(left > 0 && left < GLINT) || !B.body || e.stun) return;
    const u = 1 - left / GLINT, k = reduced ? .6 : Math.sin(Math.min(1, u * 1.15) * Math.PI) ** .6, h = Math.min(.75, Math.max(.22, (B.h || .8) * .26)) * k; if (!(k > .02)) return;
    bone(a, B, 'head', 'neck', 'chest'); a.x += Math.sin(e.yaw) * B.h * .14; a.z += Math.cos(e.yaw) * B.h * .14; a.y += B.h * .06; const x = Math.cos(e.yaw), z = -Math.sin(e.yaw), up = .5 * u;
    for (const [c, s, l] of [[Math.cos(up), Math.sin(up), 1], [-Math.sin(up), Math.cos(up), .7]]) { b.set(a.x - x * c * h * l, a.y - s * h * l, a.z - z * c * h * l); v.set(a.x + x * c * h * l, a.y + s * h * l, a.z + z * c * h * l); ink.stroke(b, v, .05 * k + .012, 0xfff6d8, .95 * k, .1); }
  }
  function show(B, e, low, F = null, dt = 0, { strong = false, reduced = false } = {}) {
    if (F) { moves.stand(B, e, F, dt); signs.show(B, e, low, strong); glint(B, e, reduced); if (e.cue?.light) return; if (B.body && e.cue && !OWN[e.cue.id] && e.cue.id !== 'wick') omens.show(B, e, low, reduced, dt); }
    if (F && HERD.has(B.id) && !e.cue && e.job === 'ring' && e.hp > 0) { const s = tolls.get(e) || { at: age + 1 + Math.random() * 3 }; tolls.set(e, s); if (age > s.at) { s.at = age + 3.6 + Math.random() * 2.6; k.wave(bone(a, B, 'x_bell', 'neck'), .4, 0xffe08a); music.cue({ type: 'own', name: 'clonk', step: 3, to: e }); } } // who waits walks round you and its bell goes
    const q = e.cue || ending(e); if (!B.body || !e.hp) return;
    if (!q) return;
    const n = low ? .5 : 1, own = OWN[q.id];
    if (own) {
      const s = seen.get(e)?.q === q ? seen.get(e) : null, gone = e.cue ? -1 : age - s.end, t = gone < 0 && q.t <= q.duration ? q.t / q.duration : 1 + Math.max(0, q.t - q.duration, gone);
      const o = s?.o || { ...shapeOf(B), lock: q.lock, side: sideOf(e, q), open: q.open }, on = { B, e, q, t, k, n, ink, music, o, age };
      for (const [at, name, act, step = 0] of s?.beats || own.beats(o)) if (after(e, q, t, at, name + step, o, own)) { act?.(on); music.cue({ type: 'own', name, step, to: e }); }
      if (gone >= 0) { if (e.open > 0) own.open?.({ ...on, s: gone }); } else own.see(on);
      return;
    }
    if (!e.cue) return;
    if (q.id === 'wick' || q.id === 'ram') {
      const foot = four(B) ? 'f' : 'h', paw = () => { bone(a, B, foot + 'r3', foot + 'r2'); return ground(a); };
      const step = q.lock / .5556;
      for (const [i, t] of SCRAPE.entries()) if (passed(e, q, t * step, 'scrape' + i)) { kick(paw(), e.yaw + Math.PI, 6 * n, 1.5 + i * .3, dust); music.cue({ type: 'scrape', step: i }); }
      if (passed(e, q, q.lock, 'plant')) { paw(); a.y += .04; kick(a, e.yaw, 9 * n, 2, dust, .7); kick(a, e.yaw + Math.PI, 5 * n, 1.6, flame, .6); music.cue({ type: 'plant' }); }
      const since = q.t - q.lock * q.duration;
      if (since > 0 && since < .22) { const k = 1 - since / .22; ink.loop(paw(), .05, .12 + .62 * (1 - k), .07 * k + .01, flame, k); }
      if (q.id === 'wick' && since > 0 && q.t < q.duration) { bone(a, B, 'x_flame', 'tail4'); bone(b, B, 'tail2', 'tail1'); ink.stroke(b, a, .07, flame, .55, .03); }
      if (q.t > q.duration) kick(ground(b.copy(B.root.position)), e.yaw + Math.PI, 2 * n, 2.6, dust, .6);
    } else if (q.id === 'snap') {
      for (const [i, t] of CLICK.entries()) if (passed(e, q, t, 'click' + i)) { bone(a, B, 'pr3', 'pr2', 'pr1'); ink.burst(a, 0xfff4cf, 6, .5, 2); music.cue({ type: 'click', step: i }); }
      const k = CLICK.map(t => (q.t / q.duration - t) / .14).find(k => k >= 0 && k < 1);
      if (k !== undefined) { bone(a, B, 'pr3', 'pr2', 'pr1'); const up = .1 + .22 * k; for (let i = 0; i < 4; i++) { const h = i * 1.5708 + .6; b.set(a.x + Math.cos(h) * up, a.y + Math.sin(h) * up, a.z); v.copy(a).lerp(b, .45); ink.stroke(v, b, .035 * (1 - k), 0xfff4cf, 1 - k, .2); } }
    }
  }
  function pour(e, B) {
    if (B?.body) { B.stop(); B.start(tip, 'pour'); }
    pours.push({ e, B, t: 0 }); if (pours.length > 3) pours.shift();
  }
  // Where you are told off, or let in: a cut on closed plates, on the raised scale, in a recovery, a head against a rock.
  function answer(e, B, at) {
    const E = e.to, x = e.from ? e.from.x - E.x : 0, z = e.from ? e.from.z - E.z : 0, l = Math.hypot(x, z) || 1;
    if (e.type === 'guard') { // sparks that glide off, a plate that lights up. The second time it lights up angrily.
      a.copy(at); a.x += x / l * B.r * .8; a.z += z / l * B.r * .8; const hard = e.amount > 1;
      for (let i = 0; i < 9; i++) ink.speck(a, v.set(x / l * 1.1 + (Math.random() - .5) * 4, .8 + Math.random() * 2, z / l * 1.1 + (Math.random() - .5) * 4), i % 3 ? 0xffe9b0 : 0xffffff, .2, .045, 8);
      k.wave(a, hard ? .62 : .42, hard ? 0xff9a4d : 0xcfdae2);
    } else if (e.type === 'seam') { bone(a, B, 'tail1', 'hips'); a.y += B.h * .2; k.wave(a, .9, 0xffd764); k.wave(a, .5, 0xffffff); ink.burst(a, 0xffd764, 16, 1.1, 5); }
    else if (e.type === 'shaken') { bone(a, B, 'hips'); ground(a); kick(a, 0, 6, 1.7, dust); kick(a, Math.PI, 6, 1.7, dust); k.wave(at, .75, e.how === 'longer' ? 0xffd764 : 0xbfe9ff); }
    else if (e.type === 'bonk') { bone(a, B, 'head'); const s = e.shape?.yaw ?? E.yaw; a.x += Math.sin(s) * .35; a.z += Math.cos(s) * .35; k.wave(a, 1.1, 0xffffff); ink.burst(a, 0xb795ff, 14, 1.2, 9); kick(ground(b.copy(a)), s + Math.PI, 14, 2.6, dust, 1.3); }
  }
  // The water on its way from the vase to the ground.
  function draw(dt) {
    age += dt; moves.step(dt); signs.draw(dt); strikes.draw(dt); // STRIKES
    if (camera) { right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1); }
    for (const w of waves) { if (w.left <= 0) continue; const u = 1 - w.left, R = w.r * (.25 + .75 * (1 - w.left * w.left)), t = .16 * w.left + .02; w.left -= dt / .3; let px, py; for (let i = 0; i <= 20; i++) { const s = i * Math.PI / 10, X = Math.cos(s), Y = Math.sin(s); if (i) { const at = (x, y, r, o) => o.copy(w.at).addScaledVector(right, x * r).addScaledVector(up, y * r); ink.quad(at(px, py, R, w1), at(X, Y, R, w2), at(X, Y, R * (1 - t), w3), at(px, py, R * (1 - t), w4), w.col, .9 * (1 - u), .1); } px = X; py = Y; } }
    for (let i = pours.length - 1; i >= 0; i--) {
      const p = pours[i], { e, B } = p; p.t += dt;
      if (p.t > .62) { pours.splice(i, 1); continue; }
      const head = Math.min(1, p.t / .16), tail = Math.max(0, (p.t - .36) / .24);
      if (B?.body) { bone(a, B, 'x_vase', 'hips'); a.y += B.size ? B.size * .3 : .2; } else a.set(e.x, e.y + 1, e.z);
      let last = null;
      for (let k = 0; k <= 8; k++) {
        const u = tail + (head - tail) * k / 8, lift = Math.sin(u * Math.PI) * .7;
        b.set(a.x + (e.x - a.x) * u, a.y + (e.y + .06 - a.y) * u + lift, a.z + (e.z - a.z) * u);
        if (last) { ink.stroke(last, b, .17 - .05 * u, water, .78, .1); ink.stroke(last, b, .06, 0xe9feff, .9, .1); }
        last = last ? last.copy(b) : b.clone();
      }
      if (head === 1 && !p.wet) { p.wet = true; v.set(e.x, e.y + .08, e.z); ink.burst(v, water, 14, .8, 7); }
    }
  }
  return { show, pour, draw, strikes, answer, heard, small: signs.small, rest: moves.clear, clear() { strikes.clear(); pours.length = 0; signs.clear(); for (const w of waves) w.left = 0; } };
}
