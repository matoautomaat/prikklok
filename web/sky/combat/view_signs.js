// Short signs of the quick blows, on the body that gives them: a glint on the teeth, the paw or the shoulder that grows until the line stands still and
// flashes when it comes. On the ground nothing; what falls has its shadow (view_ground.js). Who chose clear signs in the options also sees a red ring and a thin line.
// Also: the crown of the leader, the light of who calls or mends, and the red look of one that has noticed you.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { INK } from './view_ink.js';
import { leftOf, kindOf } from './view_moves.js';

const { sin, cos, PI, min, max, random } = Math, V = () => new T.Vector3();
const GOLD = 0xffcf4a, RED = 0xff4a35, MEND = 0x9df08a, DUST = 0xe9c69a, PALE = 0xfff6dc;
const SHOW = new Set(['dive', 'meteor']); // these fall: their little shadow stays on the ground
const FLASH = { nip: .16, claw: .2, rake: .2, thrust: .2, stab: .2, back: .2, shove: .2, dash: .24, pounce: .26, spit: .2, puff: .26, line: .2, thump: .26, lob: .26, ripple: .2 };

export function createSigns(ink, music, k) {
  const last = new WeakMap(), bodies = new WeakMap(), hits = Array.from({ length: 10 }, () => ({ left: 0, at: V(), from: V() })), looks = [], a = V(), b = V(), c = V(), d = V(), p = V(), g = V(); let next = 0, age = 0, low = false;
  const col = e => INK[e?.element] || PALE;
  const paw = (B, side) => k.bone(a, B, 'f' + side + '3', 'p' + side + '3', 'a' + side + '3', 'h' + side + '3', 'w' + side + '3', 'f' + side + '2', 'p' + side + '2', 'a' + side + '2', 'w' + side + '2', 'tail3', 'head');
  // Where the blow comes from, on the body itself.
  function spot(B, e, q) {
    const s = B.size * .5, h = B.root.rotation.y, x = sin(h), z = cos(h);
    if (['claw', 'back', 'rake', 'thrust', 'stab'].includes(q.id)) return paw(B, leftOf(B, e) ? 'l' : 'r');
    if (q.id === 'pounce' || q.id === 'thump' || q.id === 'ripple') { k.bone(a, B, 'hips'); a.y += .1; a.x += x * s * .4; a.z += z * s * .4; return a; }
    if (q.id === 'shove' || q.id === 'dash') { k.bone(a, B, 'chest', 'hips'); a.x += x * s * .7; a.z += z * s * .7; return a; }
    k.bone(a, B, 'head', 'chest', 'hips'); a.x += x * s * .55; a.z += z * s * .55; return a;
  }
  // A small star of light: four thin points, the long ones standing up.
  function star(at, r, color, alpha, turn = 0) {
    const R = k.right(), U = k.up();
    for (let i = 0; i < 4; i++) { const t = turn + i * PI / 2, l = i % 2 ? r : r * .62; b.copy(at).addScaledVector(R, cos(t) * l).addScaledVector(U, sin(t) * l); ink.stroke(at, b, r * .2, color, alpha, .02); ink.stroke(at, c.copy(at).lerp(b, .55), r * .11, 0xffffff, alpha, .02); }
  }
  // Drawn in the air, seen from the lens: a piece of a circle that is thick in the middle.
  function slash(at, r, from, to, w, color, alpha, R = k.right(), U = k.up()) {
    const n = low ? 5 : 8; let ox, oy;
    for (let i = 0; i <= n; i++) { const t = from + (to - from) * i / n, x = cos(t) * r, y = sin(t) * r; if (i) { const m = sin(PI * (i - .5) / n); b.copy(at).addScaledVector(R, ox).addScaledVector(U, oy); c.copy(at).addScaledVector(R, x).addScaledVector(U, y); ink.stroke(b, c, w * m, color, alpha, 1); ink.stroke(b, c, w * m * .4, 0xffffff, alpha, 1); } ox = x; oy = y; }
  }
  const quick = s => { const q = s?.source && (s.source.cue || last.get(s.source)); return !!q?.light; };
  // Does this one need its big shape on the ground?
  const small = s => quick(s) && !(s.move === 'wave' && s.started); // a ring that runs over the ground you must see
  function warn(e) { const q = e.from?.cue; if (q) last.set(e.from, q); if (q?.light) { music.cue({ type: 'quick', name: q.id, giant: !!e.from.boss, to: e.from }); return true; } return false; }
  function show(B, e, low0, strong = false) {
    low = low0; const q = e.cue; if (q) last.set(e, q); bodies.set(e, B); if (!B.body || !(e.hp > 0)) return;
    if (e.leads) crown(B, e);
    if (e.mend > 0) busy(B, e);
    if (e.spur > 0 && random() < (low ? .06 : .16)) { k.bone(a, B, 'chest', 'hips'); a.x += (random() - .5) * B.r; a.z += (random() - .5) * B.r; ink.speck(a, d.set(0, 1.3, 0), RED, .4, .05, -1); }
    if (!q?.light) return;
    const u = q.t / q.duration, big = e.boss ? 2 : 1; if (u >= 1) return;
    const at = spot(B, e, q), lock = q.lock, w = u < lock ? u / lock : 1, r = (.1 + .16 * w * w + (u > .82 ? .22 * (u - .82) / .18 : 0)) * big;
    if (u > .12) star(at, q.plain ? r * .7 : r, u < lock || q.plain ? col(e.cue) : RED /* red: only what you can dodge */, .35 + .6 * w, u < lock ? (1 - w) * .8 : 0);
    const s = q.marks?.[0]; if (!s || q.plain) return;
    if (SHOW.has(s.move)) { p.set(s.x, s.y ?? e.y, s.z); k.ground(p); const R = s.range; if (strong) { ink.loop(p, .05, R, .045 + .05 * u, RED, .5 + .4 * u); ink.loop(p, .045, R * (.12 + .5 * u), R * .32 * u + .02, 0x5a1020, .16); }
      if (q.id === 'lob') { g.copy(p); g.y += .25 + 4.2 * (1 - u) * (1 - u * .4); const o = min(1, u * 3), z = .16 * big; star(g, z * 1.5, col(q), o, age * 6); ink.stroke(d.copy(g).setY(g.y + .5 + .5 * (1 - u)), g, z, col(q), .5 * o, 1); } }
    else if (strong && (s.move === 'bolt' || s.move === 'beam')) { const l = s.range, x = sin(s.yaw), z = cos(s.yaw), y = .07; for (let i = 0, n = low ? 6 : 10; i < n; i++) { const t = i / n, t2 = (i + .55) / n; a.set(s.x + x * l * t, s.y + y, s.z + z * l * t); b.set(s.x + x * l * t2, s.y + y, s.z + z * l * t2); ink.stroke(k.ground(a), k.ground(b), .045 + .04 * u, RED, (.25 + .5 * u) * (1 - t * .75), .9); } }
  }
  // Where it stands in the picture, and where its blow comes down: on you when you are there, else at the end of its reach.
  const stand = (e, h) => { const B = bodies.get(e), p = B?.body ? B.root.position : e; h.bx = p.x; h.bz = p.z; return h; };
  function impact(e, F) {
    const s = e.shape, E = s?.source, q = E && (E.cue || last.get(E)); if (!q?.light || !E) return false;
    const h = hits[next++ % hits.length]; Object.assign(h, { left: 1, id: q.id, e: E, yaw: s.yaw ?? E.yaw, range: s.range, x: s.x, y: s.y ?? E.y ?? 0, z: s.z, color: col(e), n: 0, big: E.boss ? 1.7 : 1, turn: E.string ? E.beat % 2 : 0 }); stand(E, h);
    const P = F?.player, d = P ? Math.hypot(P.x - h.bx, P.z - h.bz) : 9, a0 = P ? Math.atan2(P.x - h.bx, P.z - h.bz) : 0, off = Math.abs(Math.atan2(sin(a0 - h.yaw), cos(a0 - h.yaw)));
    h.far = P && off < .35 && d < (h.range || 6) + .4 ? max(.3, d - .5) : h.range || 6; h.reach = min(h.range || 1, 1.5 * h.big); if (d < h.reach + .5 && (off < 1.2 || Math.hypot(h.bx - E.x, h.bz - E.z) > .15)) { h.yaw = a0; h.reach = max(.2, d - .12); }
    if (!q.plain && SHOW.has(s.move) || ['shove', 'dash', 'thump', 'pounce'].includes(q.id)) { p.set(h.x, h.y + .06, h.z); if (q.id === 'dash' || q.id === 'shove') p.set(E.x, h.y + .06, E.z); k.ground(p); k.kick(p, h.yaw, low ? 3 : 7, 1.9 * h.big, DUST, .9); k.kick(p, h.yaw + PI, low ? 3 : 7, 1.9 * h.big, DUST, .9); }
    if (q.id === 'lob') { p.set(h.x, h.y + .2, h.z); ink.burst(p, h.color, 9, .8, 6); }
    music.cue({ type: 'quick', name: q.id, land: true, giant: !!E.boss, to: E }); return true;
  }
  // Each blow leaves its own small mark where it lands, and nothing else.
  function mark(h, B) {
    const u = 1 - h.left, o = min(1, h.left * 1.8), x = sin(h.yaw), z = cos(h.yaw), R = h.big, reach = h.reach;
    p.set(h.bx + x * reach, h.y + .62 * R, h.bz + z * reach);
    switch (h.id) {
      case 'nip': { const c0 = .34 * R * (1 - .75 * min(1, u * 2.2)); p.y += c0; slash(p, .3 * R, PI * .1, PI * .9, .11 * R, h.color, o); p.y -= c0 * 2; slash(p, .3 * R, -PI * .9, -PI * .1, .11 * R, h.color, o); break; }
      case 'claw': case 'back': case 'rake': { const f = h.turn ? 1 : -1, t = min(1, u * 2.4 + .25); for (let i = -1; i <= 1; i++) { g.copy(p).addScaledVector(k.right(), f * (i * .15 - .25) * R).addScaledVector(k.up(), (-i * .1 + .1) * R); slash(g, .55 * R, PI * (f > 0 ? .25 : .75) , PI * (f > 0 ? .25 : .75) - f * PI * .62 * t, .1 * R, i ? h.color : PALE, o); } break; }
      case 'shove': case 'dash': { p.set(h.e.x + x * .45, h.y + .55 * R, h.e.z + z * .45); const w = .2 + .5 * u; for (let i = -1; i <= 1; i++) { a.set(p.x - z * i * .22 - x * w * .3, p.y + i * i * .12, p.z + x * i * .22 - z * w * .3); b.set(a.x - x * w * 1.6, a.y, a.z - z * w * 1.6); ink.stroke(a, b, .08 * R * h.left, i ? DUST : PALE, o * .8, .05); } break; }
      case 'pounce': case 'thump': p.set(h.x, h.y, h.z); ink.loop(k.ground(p), .07, max(.3, (h.range || 1) * (.35 + .65 * (1 - h.left * h.left))), .22 * h.left + .02, DUST, .8 * o); break;
      case 'lob': p.set(h.x, h.y, h.z); ink.loop(k.ground(p), .08, (h.range || 1) * (.3 + .7 * u), .2 * h.left + .02, h.color, .85 * o); break;
      case 'line': case 'thrust': case 'stab': { const l = h.range || 6; a.set(h.bx + x * .3, h.y + .6, h.bz + z * .3); b.set(a.x + x * l, a.y - .1, a.z + z * l); ink.stroke(a, b, .16 * h.left, h.color, .8 * o, .5); ink.stroke(a, b, .055, 0xffffff, o, .4); break; }
      // A drop with a tail that ends on you, or flies on when you are out of its way.
      case 'spit': { const l = h.far, t = min(1, u * 1.7 + .12); a.set(h.bx + x * .3, h.y + .62 * R, h.bz + z * .3); b.set(a.x + x * l * t, a.y + .22 * sin(t * PI), a.z + z * l * t);
        if (t < 1) { a.lerpVectors(a, b, max(0, 1 - .75 / max(.1, l * t))); ink.stroke(b, a, .17 * R, h.color, .8, .03); ink.stroke(b, a, .07 * R, 0xffffff, .95, .03); star(b, .22 * R, h.color, 1, age * 9); }
        else { const w = (u - .52) / .48; for (let i = 0; i < 5; i++) { const f = i * PI * .4 + .3, r0 = .1 + .3 * w; c.copy(b).addScaledVector(k.right(), sin(f) * r0 * R).addScaledVector(k.up(), cos(f) * r0 * R); d.copy(b).addScaledVector(k.right(), sin(f) * (r0 + .2) * R).addScaledVector(k.up(), cos(f) * (r0 + .2) * R); ink.stroke(c, d, .08 * R * (1 - w), h.color, o, .1); } } break; }
      // Bent waves of air, one after the other, that get wider and thinner.
      case 'puff': { p.set(h.bx, h.y, h.bz); for (let i = 0, n = low ? 3 : 5; i < n; i++) { const t = u * 1.35 - i * .1; if (t <= 0 || t >= 1) continue; const r = .35 + ((h.range || 3) - .35) * t, arc = 1.15 - .25 * (i % 2); ink.loop(p, .4 + .17 * (i % 3) * R, r, .5 * (1 - t) + .08, i % 2 ? PALE : h.color, .8 * (1 - t * t), h.yaw - arc / 2, arc, .05); } break; }
    }
  }
  // The strongest of a group wears three small points of gold above its head.
  function crown(B, e) {
    k.bone(a, B, 'head', 'chest', 'hips'); a.y += B.h * (B.size / B.tall) * .34 + .16 + .03 * sin(age * 2.4); const R = k.right(), U = k.up(), w = .17 * (e.called ? 1.15 : 1), at = (o, x, y) => o.copy(a).addScaledVector(R, x * w).addScaledVector(U, y * w);
    const c0 = e.called ? RED : GOLD; ink.stroke(at(b, -1, 0), at(c, 1, 0), .06, c0, .95, 1);
    for (const x of [-.8, 0, .8]) { ink.stroke(at(b, x, 0), at(c, x * 1.25, x ? .95 : 1.35), .09, c0, .95, .1); }
    ink.stroke(at(b, 0, .1), at(c, 0, .8), .035, 0xffffff, .8, .2);
  }
  // Busy with calling or mending: rings that rise, longer than any blow, so you can still stop it.
  function busy(B, e) {
    const color = e.calling ? RED : MEND, u = (age * 1.5) % 1; p.set(e.x, e.y || 0, e.z);
    for (let i = 0; i < 2; i++) { const t = (u + i * .5) % 1; if (e.calling) ink.loop(p, .1 + .9 * t, B.r * (1.1 + 1.5 * t), .1 * (1 - t) + .02, color, .8 * (1 - t)); else ink.loop(p, .08 + 1.1 * t, B.r * (1.5 - .5 * t), .07, color, .85 * (1 - t)); }
    if (!e.calling && random() < (low ? .15 : .4)) { a.set(e.x + (random() - .5) * B.r * 2, (e.y || 0) + .1, e.z + (random() - .5) * B.r * 2); ink.speck(a, d.set(0, 1.5, 0), MEND, .5, .07, -.6); }
  }
  // It is done: a light runs to each of its friends.
  function mended(e, F) { for (const q of F?.enemies || []) if (q !== e.from && q.hp > 0 && !q.dummy) { const h = hits[next++ % hits.length]; Object.assign(h, { left: 1, id: 'light', e: e.from, to: q, color: e.call ? RED : MEND }); } }
  function light(h) { const u = 1 - h.left, t = min(1, u * 1.8); a.set(h.e.x, (h.e.y || 0) + .6, h.e.z); b.set(h.to.x, (h.to.y || 0) + .5, h.to.z); const y = sin(t * PI) * .7; g.lerpVectors(a, b, t); g.y += y; c.lerpVectors(a, b, max(0, t - .25)); c.y += sin(max(0, t - .25) * PI) * .7; if (t < 1) { ink.stroke(g, c, .15, h.color, .9, .05); star(d.copy(g), .22, h.color, 1, age * 7); } else ink.loop(h.to, .1 + u * .5, .6, .09 * h.left + .02, h.color, h.left); }
  function draw(dt, beast) {
    age += dt; for (const h of hits) { if (h.left <= 0) continue; if (h.id === 'light') light(h); else mark(h); h.left -= dt / (h.id === 'light' ? .6 : FLASH[h.id] || .2); }
  }
  return { warn, impact, small, show, draw, mended, last: e => last.get(e), clear() { for (const h of hits) h.left = 0; } };
}
