// 58 Thunder Wyrm in the picture. Seconds from the first tick: 0 two hand signs · .6 the lens falls low, clouds close, the day goes black · 1.1 one arm up, a thread climbs from it ·
// 1.3 two red eyes · 1.5 the storm dragon comes out and winds once round over the field · 2.6 one breath of silence: it hangs there, its head turns to its prey · 3.1 the arm comes down and
// it dives · 3.5 STRIKE: it rams its prey, everybody at once, and its body follows it into the ground · then side bolts from one to the other, smoke, and the sky opens. When and where: rt_does_thunder.js; the lens: FILM in spell_scene.js; the dragon: spell_wyrm.js;
// the black sky: eclipse() in look.js; the sound: sound_more_thunder.js; marks: spell_kit.js.
import { cell, blob, clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE, BONES } from './spell_pose.js';
import { createWyrm } from './spell_wyrm.js';
import { createAir } from './spell_sky.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, PI, min, max, exp, hypot, atan2, sqrt } = Math, TAU = PI * 2, K = 1 / 60, R = SPELLS[58], HIT = R.strike * K, STILL = R.quiet * K, DIVE = R.dive * K, END = R.busy * K;
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (t, a, b) => smooth((t - a) / (b - a));
const BLUE = 0x1f6bff, SKY = 0x74ccff, WHITE = 0xffffff, DARK = 0x05070d;

// ------------------------------------------------------------ marks
cell('t_crack', 256, 256, (g, w) => { // the ground breaks from one point: crooked arms that split
  g.translate(w / 2, w / 2); const arm = (x, y, a, l, t, d) => { let n = Math.ceil(l / 9); for (let i = 0; i < n; i++) { const b = a + (noise(x * 3 + y * 7 + i) - .5) * 1.25, q = x + sin(b) * 9, r = y + cos(b) * 9; g.lineWidth = max(.8, t * (1 - i / n)); g.beginPath(); g.moveTo(x, y); g.lineTo(q, r); g.stroke(); x = q; y = r; if (d && noise(x + y * 3) > .62) arm(x, y, a + (noise(x) > .5 ? .8 : -.8), l * (1 - i / n) * .55, t * .6, d - 1); } };
  blob(g, 0, 0, w * .1, .8); for (let i = 0; i < 9; i++) arm(0, 0, i / 9 * TAU + noise(i) * .4, w * (.3 + .17 * noise(i + 20)), 3.6, 2);
});

// ------------------------------------------------------------ the body
const HOME = [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26], SIGN = [0, .3, .1, -.2, .3, 0, .05, 0, 0, .13, 0, -.1, -.2, .3];
POSE[58] = (row, a, t) => {
  set(row, SIGN, span(t, 0, .12)); row[7] += .03 * span(t, .3, .38) * (1 - span(t, .5, .6)); // both hands before the breast (BONES), feet apart
  set(row, [0, .6, -.32, 1.42, 1, -.14, -.1, .02, 0, .12, -.03, .75, -.72, .62], span(t, .92, 1.14)); // one arm to the sky, the other low and open
  if (t > 1.1 && t < STILL) { row[4] += .02 * sin(t * 37); row[7] += .012 * sin(t * 29); }
  set(row, [0, .6, -.42, 1.5, 1, -.24, -.17, .03, 0, .06, -.05, .8, -.6, .7], span(t, STILL - .12, STILL + .1)); // draws himself up
  set(row, [0, -.6, .22, -.92, 1, .5, .56, -.05, -.02, .36, .16, 1.15, .1, .85], span(t, DIVE - .05, DIVE + .1)); // and down: it comes
  set(row, [0, -.3, .1, -.72, .9, .3, .34, 0, 0, .26, .08, .7, -.4, .6], span(t, HIT + .55, HIT + 1)); set(row, HOME, span(t, END - .45, END));
};
// Where a bone begins, in the space of your own body.
const spot = (B, name, out) => { out.set(0, 0, 0); for (let b = B[name]; b?.isBone; b = b.parent) out.applyQuaternion(b.quaternion).add(b.position); return out; };
let v1, v2, v3, v4, v5;
export function reach(B, side, to, w, q, palm) { // the hand to a place: shoulder and elbow follow, the elbow low and outward
  const up = B['upperarm_' + side], fore = B['forearm_' + side], hand = B['hand_' + side]; if (!up || !fore || !hand) return; v1 ||= q.V.clone(); v2 ||= q.V.clone(); v3 ||= q.V.clone(); v4 ||= q.V.clone(); const s = side === 'l' ? 1 : -1, l1 = fore.position.length(), l2 = hand.position.length();
  spot(B, 'upperarm_' + side, v1); v2.subVectors(to, v1); const d = min(l1 + l2 - .001, max(.08, v2.length())); v2.normalize(); v3.set(.75 * s, -.8, -.1); v3.addScaledVector(v2, -v3.dot(v2)).normalize(); const x = (d * d + l1 * l1 - l2 * l2) / (2 * d);
  v4.copy(v2).multiplyScalar(x).addScaledVector(v3, sqrt(max(0, l1 * l1 - x * x))); q.align(up, fore.position, v4, w); q.align(fore, hand.position, v2.multiplyScalar(d).sub(v4), w); if (B['fingers_' + side]) q.align(hand, B['fingers_' + side].position, palm, w);
}
BONES[58] = (B, a, t, w, q) => {
  v1 ||= q.V.clone(); v2 ||= q.V.clone(); v3 ||= q.V.clone(); v4 ||= q.V.clone(); v5 ||= q.V.clone(); const k = w * span(t, .02, .14) * (1 - span(t, .84, 1.0));
  if (k > .01) { // first sign: palms crossed, fingers up; second: turned over, one fist on the flat hand. In between they strike apart for a blink
    const two = span(t, .31, .38), apart = sin(PI * clamp((t - .27) / .13)) * .1 + sin(PI * clamp((t - .02) / .14)) * .06; spot(B, 'chest', v5); const y = v5.y + .1, z = v5.z + .33 + .03 * two, hum = .004 * sin(t * 71) * span(t, .4, .5);
    reach(B, 'r', q.V.set(v5.x - .045 - apart, y + .02 + .07 * two + hum, z + .02), k, q, v2.set(.5 * (1 - two) + .95 * two, .86 * (1 - two) + .15, .2)); reach(B, 'l', q.V.set(v5.x + .045 + apart, y - .02 - .05 * two - hum, z), k, q, v2.set(-.5 * (1 - two) - .9 * two, .86 * (1 - two) + .2 * two, .2 + .3 * two));
    if (B.fingers_r) q.turn(B.fingers_r, q.Z, .9 * two * k); q.turn(B.head, q.X, .1 * k);
  }
  const high = w * span(t, .98, 1.2) * (1 - span(t, DIVE - .05, DIVE + .07)); if (high > .01 && B.fingers_r) q.align(B.hand_r, B.fingers_r.position, q.V.set(.02, 1, .08), high); q.turn(B.head, q.X, -.3 * high);
  const down = w * span(t, DIVE - .02, DIVE + .08) * (1 - span(t, HIT + .7, HIT + 1.1)); if (down > .01 && B.fingers_r) q.align(B.hand_r, B.fingers_r.position, q.V.set(.1, -.75, .7), down); q.turn(B.head, q.X, .16 * down);
};

export default { ids: [58], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), u = V(), v = V(), hand = V(), left = V(), goal = V(), mid = V(), from = V(), line = Array.from({ length: 26 }, V), fork = Array.from({ length: 6 }, V), air = createAir(kit), W = createWyrm(kit);
  const mark = V(), prey = { e: null }; let on = null, blow = null, body = '', far0 = 0; // on: the call, blow: the strike and what follows; body: '' it hangs and winds, 'dive', 'sink' (into the ground), 'flee' (called off in the air)
  // ---- one bolt from A to B: crooked, other bends for every seed, with a few side branches
  function crook(out, n, A, B, seed, wild) { d.copy(B).sub(A); const l = d.length() || 1; u.set(-d.z, 0, d.x); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); v.copy(d).cross(u).normalize(); const amp = min(1.5, .1 + l * .06) * wild;
    for (let i = 0; i < n; i++) { const q = i / (n - 1), e = min(1, min(q, 1 - q) * 7), z = (i % 2 ? 1 : -1) * .3; out[i].copy(A).addScaledVector(d, q).addScaledVector(u, e * amp * (noise(seed + i * 1.3) - .5 + z * noise(seed * 3 + i))).addScaledVector(v, e * amp * (noise(seed * 1.7 + i * 2.1) - .5)); } }
  function bolt(A, B, seed, w, k, more = 2, wild = 1) { if (k < .02) return; const n = max(6, min(26, Math.round(A.distanceTo(B) * 1.3) + 5)); crook(line, n, A, B, seed, wild);
    if (!kit.low) kit.style(BLUE, BLUE, .3 * k, .8).ribbon('line', line, n, () => w * 7); kit.style(BLUE, SKY, .95 * k, .6).ribbon('line', line, n, () => w * 2.8); kit.style(SKY, WHITE, k, .8).ribbon('line', line, n, () => w * 1.2);
    for (let j = 0; j < more; j++) { const q = line[1 + Math.floor(noise(seed + j * 5) * (n - 3))], h = noise(seed * 2 + j) * TAU, r = .6 + A.distanceTo(B) * .13; b.set(q.x + sin(h) * r, q.y + (noise(seed + j) - .7) * r, q.z + cos(h) * r); a.copy(q); crook(fork, 6, a, b, seed + j, 1.3); kit.style(BLUE, SKY, .85 * k, .7).ribbon('line', fork, 6, x => w * 1.7 * (1 - x * .8)); } }
  const spark = (p, vel, size, life, g = 6) => kit.fly({ cell: 'dot', at: p, v: vel, life, size, to: .01, edge: BLUE, core: WHITE, add: .8, g, long: .05 });
  // A place in the sky by where it stands in the picture: always in view, sideways and upright, wherever the lens goes. far: metres from the lens.
  function seen(x, y, far, out) { const C = kit.camera, m = C.projectionMatrix.elements; if (on.page && C.aspect > 1) x = x * .4 - .68; /* the card with the words lies over the right side */ out.set((x + m[8]) / m[0], (y + m[9]) / m[5], -1).applyQuaternion(C.quaternion).normalize().multiplyScalar(far).add(C.position); const least = kit.p.y + 4.4 * on.size; if (out.y < least) out.y = least; return out; }

  function gather(t) { // sparks between the fingers, then one hand that carries the storm
    const sign = span(t, .1, .2) * (1 - span(t, .84, 1)), beat = Math.floor(t * 17), low = kit.low; kit.palm(hand, 'r'); kit.palm(left, 'l');
    if (sign > .02) { mid.copy(hand).lerp(left, .5); const pop = max(0, 1 - Math.abs(t - .16) / .1) + max(0, 1 - Math.abs(t - .42) / .12); kit.style(BLUE, SKY, .45 * sign, .8).board('glow', mid, .75 + .5 * pop); kit.style(SKY, WHITE, min(1, .5 * sign + pop), .8).board('star', mid, .34 + .5 * pop, undefined, beat);
      for (let i = 0; i < (low ? 3 : 5); i++) { const h = noise(beat * 3 + i) * TAU, r = .16 + .3 * noise(beat + i * 7); a.copy(i % 2 ? hand : left); c.set(mid.x + sin(h) * r, mid.y + (noise(beat * 5 + i) - .4) * .45, mid.z + cos(h) * r); crook(fork, 6, a, c, beat + i * 9, .9); kit.style(BLUE, SKY, sign, .7).ribbon('line', fork, 6, x => .05 * (1 - x * .7)); kit.style(SKY, WHITE, sign, .8).ribbon('line', fork, 6, x => .02 * (1 - x * .6)); }
      kit.light(0x5cb4ff, .75 * sign + .5 * pop, mid, .1); if (kit.dt && noise(beat * 11) > .4) spark(mid, c.set((noise(t * 91) - .5) * 3, 1 + noise(t * 57) * 1.6, (noise(t * 73) - .5) * 3), .07, .3); }
    const up = span(t, 1.05, 1.18) * (1 - span(t, DIVE + .01, DIVE + .08)); if (up < .02) return; const hush = span(t, STILL - .05, STILL + .08), g = .55 + .45 * hush;
    kit.style(BLUE, SKY, .6 * up * g, .85).board('glow', hand, 1.1 + 1.1 * hush); kit.style(SKY, WHITE, up * g, .85).board('star', hand, .5 + .85 * hush, undefined, hush ? 0 : beat); kit.light(0x74c4ff, .9 * up * g, a.copy(hand).setY(hand.y + .3), .1);
    c.copy(kit.camera.position).sub(kit.p).setY(0).normalize(); c.set(hand.x - 9 * c.z, hand.y + 24, hand.z + 9 * c.x); /* aside, not over its face */ const climb = span(t, 1.08, 1.24); c.lerpVectors(hand, c, climb); bolt(hand, c, Math.floor(t * 12), .035 + .02 * hush, up * (1 - hush) * (.65 + .35 * noise(beat)), 2, .8); if (hush > .02) kit.style(SKY, WHITE, .8 * hush * up, .85).beam('line', hand, c, .07, .02);
    for (let i = 0; i < 2 && hush < .1; i++) { const h = noise(beat * 2 + i) * TAU; b.set(hand.x + sin(h) * .4, hand.y - .5 * noise(beat + i), hand.z + cos(h) * .4); a.copy(hand); crook(fork, 6, a, b, beat + i, 1); kit.style(SKY, WHITE, .9 * up, .8).ribbon('line', fork, 6, x => .03 * (1 - x * .7)); }
  }
  // The clouds close: heavy dark billows round the sky behind him; now and then one glows from inside, without a sound.
  function clouds(t, k, hot) {
    const n = kit.low ? 9 : 14, S = on.size, w = atan2(from.x, from.z); for (let i = 0; i < n; i++) { const q = (i + .5) / n * 2 - 1, r = (25 + 5 * noise(i)) * S, h = (9 + 8 * noise(i * 3.3) + 4 * (1 - q * q)) * S, y = w + q * 1.9 + .02 * sin(t + i), big = (13 + 7 * noise(i + 5)) * S; a.set(on.x + sin(y) * r, kit.p.y + h + 5 * S * (1 - k), on.z + cos(y) * r); W.pull(a, 2.5); const f = min(1, a.distanceTo(kit.camera.position) / (r + 1)), lean = .22 * sin(i * 2.3), glow = clamp(hot * (1.3 - Math.abs(q - on.hotAt) * 1.6));
      kit.style(0x0a0f1b, 0x1d2940, .8 * k, 0).board('puff', a, big * 1.25 * f, big * .8 * f, lean); if (glow > .02) kit.style(0x2b5fc0, 0xcfeaff, .6 * glow, .8).board('puff', a, big * .8 * f, big * .5 * f, -lean); }
  }
  function dragon(t, dt) { // all of it by where it stands in the picture, so it winds round you because the lens does; from the dive on where it is in the world
    if (t >= STILL - .02) hunt(dt); if (body === 'dive' || t >= DIVE && on.out) { dive(t, dt); return shine(t, dt); }
    const S = on.size; W.near = kit.camera.position.distanceTo(a.set(kit.p.x, kit.p.y + 1, kit.p.z)) + 2.2 * S; if (t < 1.24) return;
    const out = span(t, 1.5, 1.95), wind = clamp((t - 1.9) / .72), hush = span(t, STILL - .1, STILL + .06); const slim = kit.camera.aspect < 1, X = slim ? .16 : .26, Y = slim ? .38 : .34; let x = X, y = mix(Y - .04, Y, out), far = W.near + (mix(17, 11, out) + (slim ? 7 : 1)) * S;
    if (wind > 0) { x = mix(X, slim ? .16 : .2, smooth(wind)) - (slim ? .34 : .5) * sin(wind * TAU) * (1 - .3 * wind); y = Y + .1 * sin(wind * PI) - (slim ? .06 : .13) * smooth(wind); far = W.near + (mix(11, 6.5, wind) + 7 * sin(wind * PI) + (slim ? 7 : 1)) * S; /* away over the field, and back towards you: its body lies behind its face when it stops */ }
    { const high = span(t, STILL - .3, STILL + .3), rear = span(t, DIVE - .2, DIVE); far += (10 * high + 3 * rear) * S; y += (slim ? .16 : .12) * high + .05 * rear; } /* it hangs high over the field and draws back before it comes */ seen(x, y + .02 * sin(t * 3), far, goal); if (!on.out) { on.out = true; b.copy(goal).sub(kit.camera.position).setY(0).normalize(); W.size = 2.9 * S; W.thick = 1.75 * S; W.long = 58 * S; W.begin(goal, b); W.look.copy(b).negate(); from.copy(b); }
    b.copy(W.at); W.go(goal, 1 - exp(-(wind > 0 ? 11 : 7) * dt)); b.subVectors(W.at, b); const fast = b.length() / max(dt, .001); if (fast > .01) b.normalize();
    // it looks at you while it rises, along its way while it winds, and down at them in the silence
    c.copy(kit.camera.position).lerp(a.set(kit.p.x, kit.p.y + 1, kit.p.z), mix(.5, .12, hush)).sub(W.at).normalize(); const free = clamp(wind * 5) * (1 - span(wind, .62, .95)) * clamp(fast / 9); c.lerp(b, free * .8); if (hush > 0 && on.marked) c.lerp(b.copy(mark).sub(W.at).normalize(), .85 * span(t, STILL + .06, DIVE - .1)); /* it has seen its prey */ W.look.lerp(c.normalize(), 1 - exp(-9 * dt)).normalize();
    shine(t, dt);
  }
  function shine(t, dt) { const hush = span(t, STILL - .1, STILL + .06);
    W.eyes = span(t, 1.28, 1.42); const crack = .75 + .25 * noise(Math.floor(t * 11)); W.k = span(t, 1.42, 1.72); W.lit = span(t, 1.46, 1.7) * mix(crack, .55, hush) + .8 * span(t, STILL + .12, DIVE); W.hot = .5 * max(0, 1 - Math.abs(t - 1.62) / .22) + .7 * span(t, STILL + .15, DIVE) + .4 * span(t, DIVE, HIT);
    W.jaw = .62 * span(t, 1.55, 1.72) * (1 - span(t, 2.0, 2.3)) + .035 * sin(t * 43) * span(t, 1.6, 1.7) * (1 - span(t, 1.95, 2.1)) + .75 * span(t, DIVE - .12, DIVE + .12) * (1 - span(t, HIT - .08, HIT)); W.step(dt);
  }
  // Its prey: the giant, or who stands most in the middle of all it saw in the silence; as long as that one lives it follows. Nobody left: the open field before you.
  function hunt(dt) {
    const p = kit.p; if (!prey.e || !(prey.e.hp > 0)) { const l = on.seen.map(kit.byId).filter(e => e && e.hp > 0), m = l.reduce((s, e) => { s.x += e.x / l.length; s.z += e.z / l.length; return s; }, { x: 0, z: 0 }); prey.e = l.find(e => e.boss) || l.sort((q, r) => hypot(q.x - m.x, q.z - m.z) - hypot(r.x - m.x, r.z - m.z))[0] || null; }
    const e = prey.e; if (e?.boss) { const l = hypot(p.x - e.x, p.z - e.z) || 1, k = min(l * .5, (e.r || 2) * .9 + .8); a.set(e.x + (p.x - e.x) / l * k, 0, e.z + (p.z - e.z) / l * k); /* before a giant, not hidden behind it */ } else if (e) a.set(e.x, 0, e.z); else if (!on.marked) a.set(p.x + sin(on.yaw) * 3.2, 0, p.z + cos(on.yaw) * 3.2); else return;
    a.y = kit.ground(a.x, a.z, e ? e.y || 0 : p.y); if (on.marked) mark.lerp(a, 1 - exp(-16 * dt)); else mark.copy(a); on.marked = true;
  }
  // Seconds after it began to come down. Its place is one in the world from here on, no longer one in the picture: you see it fall.
  function dive(t, dt) {
    if (body !== 'dive') { body = 'dive'; W.aim(); far0 = W.near; } const u = clamp((t - DIVE) / (HIT - DIVE)); W.fall(u, mark); const lens = kit.camera.position; W.near = mix(far0, prey.e?.boss ? lens.distanceTo(a.set(kit.p.x, kit.p.y + 1, kit.p.z)) + .3 /* over the giant, not behind its head; you stay before it */ : max(far0 * .6, lens.distanceTo(mark) + .4), smooth(u * 2.5)); if (u > .3) wake(u);
  }
  function wake(k) { // air that cannot get out of its way
    for (let i = 0; i < (kit.low ? 2 : 4) && kit.dt; i++) { const h = noise(on.t * 91 + i * 7) * TAU; a.copy(W.at).addScaledVector(W.look, -.4 * W.size); a.x += sin(h) * .7 * W.size; a.z += cos(h) * .7 * W.size; if (W.pull(a, -.2)) kit.fly({ cell: 'streak', at: a, v: b.copy(W.look).multiplyScalar(-9), life: .28, size: .09 * W.size, to: .02, edge: BLUE, core: WHITE, add: .85, alpha: .8 * k, long: .07 }); }
  }
  function under(dt) { // the rest of it goes the way of its head; what the hole throws out as long as it lasts
    if (!body) return; if (body === 'flee') { W.near = max(W.near, 6); W.jaw = .3; if (W.flee(dt)) { body = ''; W.clear(); return; } W.step(dt); return; }
    if (body !== 'sink') return; const t = blow ? blow.t : 9; if (t < (kit.reduced ? .02 : .06)) { W.step(0); return; } /* one short halt on the blow */ if (W.sink(dt, 132 * (W.long / 58))) { body = ''; W.clear(); return; } W.lit = 1.5; W.hot = 1; W.jaw = 0; W.step(dt);
    if (blow && kit.dt) for (let i = 0; i < (kit.low ? 1 : 3); i++) { const h = noise(blow.t * 77 + i * 5) * TAU, r = W.thick * .7; a.set(blow.at.x + sin(h) * r, blow.at.y + .15, blow.at.z + cos(h) * r); spark(a, b.set(sin(h) * 5, 4 + 5 * noise(i + blow.t * 31), cos(h) * 5), .16, .45, 12); if (!i) kit.fly({ cell: 'puff', at: a, v: b.set(sin(h) * 3, 1.2, cos(h) * 3), life: .9, size: 1.1 * blow.size, to: 2.8 * blow.size, edge: 0x1b2230, core: 0x7f8fa8, add: .1, alpha: .4, drag: 1.8, spin: .5 }); }
  }
  function call(F, dt, H) {
    const act = H.action?.skill === 58 ? H.action : null; on.t = act ? act.t : on.t + dt; if (act) on.yaw = act.yaw; const t = on.t, dark = span(t, .5, 1.12); if (t > END + .6) { on = null; if (body !== 'sink' && body !== 'flee') W.clear(); return; }
    if (!on.out) from.copy(kit.p).sub(kit.camera.position).setY(0).normalize(); on.x = kit.p.x; on.z = kit.p.z;
    const far = kit.reduced ? 0 : .5 * max(0, 1 - Math.abs(t - .86) / .13), roar = (kit.reduced ? .25 : .6) * max(0, 1 - Math.abs(t - 1.63) / .2), after = blow ? on.after = blow.t : on.after ?? -1, /* once struck the day stays back, also when the strike itself is over */ open = after < 0 ? 1 : 1 - span(after, .75, 1.75); on.hotAt = t < 1.2 ? -.65 : .1;
    const white = after < 0 ? 0 : exp(-after * (kit.reduced ? 5 : 8.5)) * (kit.reduced ? .3 : 1), k = dark * open; kit.look?.eclipse?.(k, max(far * .35, roar * .4, white * .9)); if (!kit.look?.eclipse) air(k, 0x05070f, 0x03050a, kit.p.x, kit.p.y, kit.p.z, 3);
    if (k > .02) clouds(t, k, max(far, roar, white)); if (kit.dt && dark > .1 && t < STILL && !kit.low) { const h = noise(t * 31) * TAU; a.set(kit.p.x + sin(h) * 3.4, kit.p.y + .2 + 1.5 * noise(t * 17), kit.p.z + cos(h) * 3.4); kit.fly({ cell: 'streak', at: a, v: b.set(from.z * -7, .4, from.x * 7), life: .4, size: .05, to: .03, edge: 0x5c7ba8, core: 0xa8c4e8, add: .5, alpha: .5, long: .09 }); }
    gather(t); if (!blow) dragon(t, dt); if (after >= 0) sleeve(t);
  }
  function sleeve(t) { // it still runs over his arm
    const k = 1 - span(t, END - .5, END); if (k < .02) return; const beat = Math.floor(t * 14); kit.bone(a, 'forearm_r'); kit.palm(hand, 'r'); if (noise(beat * 3) > .35) { crook(fork, 6, a, hand, beat, 1.4); kit.style(BLUE, WHITE, .9 * k, .8).ribbon('line', fork, 6, () => .028); } kit.light(0x5cb4ff, .4 * k * noise(beat), hand, 0);
  }
  function strike(ev, F) {
    const p = kit.p, S = (on?.size || 1) * (ev.targets.some(i => kit.byId(i)?.boss) ? 1.3 : 1), foes = ev.targets.map(kit.byId).filter(Boolean), boss = foes.find(e => e.boss); if (on) hunt(1); else mark.set(p.x + sin(p.yaw) * 3.2, p.y, p.z + cos(p.yaw) * 3.2); const x = mark.x, z = mark.z;
    const y = kit.ground(x, z, ev.at.y), top = V().copy(W.at); if (!W.ready || !on?.out) top.set(x, y + 14 * S, z); else { if (body !== 'dive') { body = 'dive'; W.aim(); } W.fall(1, mark); W.floor = y - .05; body = 'sink'; /* its nose is on it, at this very moment */ }
    blow = { t: 0, at: V().set(x, y, z), top, me: V().set(ev.at.x, ev.at.y, ev.at.z), reach: ev.reach, size: S, foes: foes.map(e => ({ e, x: e.x, z: e.z, y: kit.ground(e.x, e.z, e.y || 0) })), n: 0, since: 9, seed: F.t * 7 % 50, arcs: [] };
    if (!kit.reduced) kit.cam?.kick?.(30); kit.input?.tick?.(45);
    for (let i = 0; i < (kit.low ? 12 : 22); i++) { const h = i * 2.399, f = .6 + noise(i); a.set(x + sin(h) * .8, y + .2, z + cos(h) * .8); kit.fly({ cell: 'b_rock', at: a, v: b.set(sin(h) * 4.5 * f, 4 + 6 * noise(i + 9), cos(h) * 4.5 * f), life: 1 + .5 * noise(i), size: .16 + .3 * noise(i + 3), to: .12, edge: 0x1a212e, core: 0x6f86a8, add: 0, g: 13, spin: 5, floor: y + .06 }); }
    for (let i = 0; i < (kit.low ? 8 : 14); i++) { const h = i * 2.399; a.set(x + sin(h) * .5, y + .3, z + cos(h) * .5); spark(a, b.set(sin(h) * 7, 3 + 6 * noise(i), cos(h) * 7), .2, .6, 9); }
    for (let i = 0; i < (kit.low ? 6 : 10); i++) { const h = i / 10 * TAU; a.set(x + sin(h) * 1.4, y + .5, z + cos(h) * 1.4); kit.fly({ cell: 'puff', at: a, v: b.set(sin(h) * 2.2, .7 + noise(i), cos(h) * 2.2), life: 1.5 + .5 * noise(i), size: 1.6 * S, to: 3.6 * S, edge: 0x1b2230, core: 0x6f7f98, add: .05, alpha: .36, drag: 1.6, wait: .12, spin: .4 }); }
  }
  function storm(F, dt) {
    const q = blow, t = q.t += dt, S = q.size, soft = kit.reduced ? .4 : 1, fall = exp(-t * 6.5), beat = Math.floor(t * 15) + q.seed; q.since += dt; if (t > 2.4) { blow = null; return; }
    // the way it came is still lightning for a blink, beside its body
    const come = clamp(t / .07); c.lerpVectors(q.top, q.at, come); a.copy(q.at); a.x += (q.top.x - q.at.x) * .25; a.z += (q.top.z - q.at.z) * .25; a.y += 34 * S;
    if (t < .5) { const k = min(1, fall * 2.2); kit.style(BLUE, SKY, .34 * k * soft, .85).beam('shaft', q.at, a, 4 * S, 6 * S, 0, .98); bolt(a, q.at, beat, .1 * S, k, 4, 1.8); if (!kit.low) bolt(a, q.at, beat + 31, .07 * S, k, 2, 2.6); }
    // nearly white in the middle for a blink, never the whole picture
    const white = exp(-t * 15) * soft; if (white > .02) { b.copy(q.at).setY(q.at.y + 1.6 * S); kit.style(0xbfe6ff, WHITE, .85 * white, .75).board('glow', b, (kit.camera.aspect < 1 ? 8 : 11) * S * (.7 + .5 * come)); } if (t < .4) { b.copy(q.at).setY(q.at.y + .7 * S); kit.style(SKY, WHITE, exp(-t * 7) * soft, .85).board('star', b, 7.5 * S * (.8 + t), undefined, .4); }
    // the ring over the whole field, and the cracks
    const o = clamp(t / .42), r = q.reach * (1 - (1 - o) * (1 - o)) + .3; if (o < 1) { kit.style(BLUE, WHITE, (1 - o) * .95, .75).hoop('wave', q.me.x, q.me.y, q.me.z, max(.1, r - 1.6), r, { h0: .06, h1: .5 * (1 - o) + .06, times: 7, from: t }); kit.style(SKY, WHITE, (1 - o) * .8, .85).hoop('line', q.me.x, q.me.y, q.me.z, max(.05, r - .3), r + .1, { times: 5 }); }
    const grown = smooth(t / .12), cold = max(0, 1 - max(0, t - .35) / 1.35), gone = 1 - span(t, .75, 1.35), glow = cold * (.75 + .25 * noise(beat)), big = 5.4 * S * (.35 + .65 * grown);
    kit.style(0x020306, 0x05070c, .95 * gone, 0).flat('t_crack', q.at.x, q.at.y, q.at.z, big, q.seed, .06); kit.style(BLUE, 0xc8f4ff, .95 * glow, .8, .34).flat('t_crack', q.at.x, q.at.y, q.at.z, big, q.seed, .08); kit.style(0x05070c, 0x05070c, .5 * gone, 0).flat('glow', q.at.x, q.at.y, q.at.z, 2.6 * S, 0, .04); kit.style(BLUE, SKY, .55 * glow, .8).flat('glow', q.at.x, q.at.y, q.at.z, 4.6 * S);
    // everybody at the same instant, each with a bolt of his own
    q.foes.forEach((f, i) => { const e = f.e; if (t < .5) { b.set(f.x + (noise(i) - .5) * 3, f.y + 22 * S, f.z + (noise(i + 4) - .5) * 3); c.set(f.x, f.y + .1, f.z); bolt(b.clone(), c.clone(), beat + i * 13, .075 * S, min(1, exp(-t * 7) * 1.6), kit.low ? 1 : 2, 1.2); kit.style(SKY, WHITE, exp(-t * 9) * soft, .85).board('star', a.set(f.x, f.y + .7, f.z), 2.6 * S, undefined, i); }
      if (i < 6) { kit.style(0x020306, 0x05070c, .85 * gone, 0).flat('t_crack', f.x, f.y, f.z, 1.05 * grown, i, .065); kit.style(BLUE, 0xc8f4ff, .85 * glow, .8, .34).flat('t_crack', f.x, f.y, f.z, 1.05 * grown, i, .085); }
      if (e.hp > 0 || t < .3) kit.tint(e, 0xcdeeff, max(.85 * exp(-t * 7) * soft, .5 * exp(-q.since * 9))); });
    // what still jumps: from one to the other, and over the ground
    if (q.n && q.since < .22) { const k = 1 - q.since / .22, list = q.foes.filter(f => f.e.hp > 0); let was = null; for (const f of list.slice(0, 7)) { kit.chest(a, f.e); if (was) bolt(was, a.clone(), beat + f.x, .05 * S, k, 1, 1.4); else { b.set(q.at.x, q.at.y + .3, q.at.z); if (b.distanceTo(a) > .8) bolt(b.clone(), a.clone(), beat + 3, .05 * S, k, 1, 1.3); } was = a.clone(); kit.style(SKY, WHITE, .8 * k, .85).board('star', a, 1.1, undefined, beat); } }
    for (let i = 0; i < (kit.low ? 2 : 4) && t > .1 && t < 1.25; i++) { const s = Math.floor(t * 9 + i * .4) * 3.1 + i * 7 + q.seed; if (noise(s) < .3) continue; const h = noise(s * 2) * TAU, l = q.reach * (.25 + .4 * noise(s * 3)) * S; a.set(q.at.x + sin(h) * 1.2, 0, q.at.z + cos(h) * 1.2); b.set(a.x + sin(h + .3) * l, 0, a.z + cos(h + .3) * l); a.y = kit.ground(a.x, a.z, q.at.y) + .18; b.y = kit.ground(b.x, b.z, q.at.y) + .18; bolt(a.clone(), b.clone(), s, .032 * S, (1 - t / 1.3) * .9, 1, 1.2); }
  }
  function off() { if (on?.out && W.ready && W.k > .05 && body !== 'sink' && body !== 'flee') { body = 'flee'; W.aim(); } else if (!body) W.clear(); }
  return {
    event(ev, F) {
      if (ev.skill !== 58) return; const s = ev.stage;
      if (s === 'start') { W.clear(); body = ''; prey.e = null; blow = null; on = { t: K * R.wind, yaw: ev.yaw ?? F.player.yaw, size: F.stage ? .42 : 1 /* the little stage of the skill page */, page: !!F.stage, out: false, x: ev.at.x, z: ev.at.z, hotAt: 0, seen: [], marked: false }; }
      if (s === 'pulse' && !ev.n && on) on.seen = ev.targets;
      if (s === 'peak') strike(ev, F);
      if (s === 'pulse' && ev.n && blow) { blow.n = ev.n; blow.since = 0; for (const id of ev.targets.slice(0, 5)) { const e = kit.byId(id); if (!e) continue; kit.chest(a, e); for (let i = 0; i < (kit.low ? 2 : 5); i++) { const h = i * 2.4 + ev.n; spark(a, b.set(sin(h) * 3, 1.5 + 2 * noise(i), cos(h) * 3), .1, .35); } } }
      if (s === 'break') { off(); on = blow = null; }
    },
    step(F, dt, H) { if (!W.meshes && F.stats.skills?.includes(58)) W.load(); /* long before it is needed, and its paint is made ready while nobody sees it */ if (on) call(F, dt, H); if (blow) storm(F, dt); under(dt); },
    get busy() { return !!body && W.ready; }, after(dt) { under(dt); }, // the fight is over: it is not gone in the air, it goes on into the ground or up and away
    clear() { off(); on = blow = null; }, dispose() { W.dispose(); }, get wyrm() { return W; }, get on() { return on; },
  };
} };
