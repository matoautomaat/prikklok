// Coral Beach: a match over the net, two against two, first to seven and two ahead. Only numbers: no picture, no sound, so a robot can play it (tests/sky/volley.test.mjs).
// One idea: the ball comes to one of a few places (SPOTS), you walk there, and you tap when it is there. Every ball for a person can be reached with a normal walk from where he stands (ease). You walk yourself, always: nothing here moves a seat 'me'
// but the stick; close to the place the feet stop exactly on it (settle). The one tap is the pass, the dive, the set, the smash (the jump comes by itself: the moment is the take-off), the block or the serve; a swipe also says where to.
//   pass, set and smash all well done: the ball burns. The figures (partner and the other side) walk by themselves; level .3 .. .9 is rank 1 .. 5.
//   const V = createVolley({ court, ground, seed })    V.sit(i, who) V.stand(i)    who: 'bot', 'me' or the name of a friend's phone    V.swing({ dir, power, lift }, i)    V.update(dt, stick)
//     V.seats V.ball V.flight V.score V.phase V.need(i) V.left(i) V.next(i) what comes for him, V.spot(i) where his feet should be, V.off(i) how far he is from there    V.on = { touch, point, over, judge, tell }    V.hear(word) a word of another phone (volley_net.js)    V.host: this phone plays the figures
// Places in a half: d metres from the net, u metres to the right of who looks at the net.
const { sin, cos, abs, min, max, hypot, atan2, sqrt, PI, sign } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const TO = 5, AHEAD = 2, PERFECT = .12, GOOD = .26, NEARLY = .42, SOON = .7, NET = 2.42; // seconds round the ball; SOON: the first tap within this time before the ball is THE tap (too early: it is remembered and played poorly), so tapping blindly never helps; what comes earlier does no harm
export const RUN = 4.6, SWIFT = 2.7, REACH = 1.2, ARM = .85, UNDER = .55, DIVE = 2.4, RISE = .28, NEAR = .75, LUNGE = .26, LIE = .8, JUMP = .34, HIGH = .62; // metres a second; metres an arm reaches (a person; ARM and SWIFT: a figure, and how much of its running counts); so near is under it; so far with a dive; from the tap to the smash; so near the feet settle; seconds the dive takes, and on the ground; seconds to the top of a jump; how high
export const RANKS = 5, rankOf = l => max(1, min(RANKS, 1 + Math.round((l - .3) / .15)));
export const SPOTS = { over: [[2.7, -1.9], [2.7, 1.9], [4.2, 0], [5.5, -1.9], [5.5, 1.9]], pass: [[1.9, -1.6], [1.9, 0], [1.9, 1.6]], set: [[1.25, -2], [1.25, 0], [1.25, 2]] }; // where a ball for people comes down: over the net, a pass, a set. Few, so you learn them
export const stretch = l => l <= UNDER ? 1 : l <= REACH ? 1 - .55 * (l - UNDER) / (REACH - UNDER) : 0; // how good it can be, so many metres from the right spot
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647, KINDS = ['serve', 'dig', 'set', 'spike', 'over', 'stuff', 'free', 'net'];
export const judge = e => { const a = abs(e); return a <= PERFECT ? 'perfect' : a <= GOOD ? 'good' : a <= NEARLY ? (e < 0 ? 'early' : 'late') : 'miss'; };
const SLOPE = .44, WELL = { perfect: 1, good: .86, early: .6, late: .6, miss: 0 }, WELLDONE = .92, SOFT = .35, BACK = 5.6; // so well is well done: the right moment and under the ball; a swipe softer than this is a tip; you serve from behind here

export function createVolley({ court: K, ground = () => 0, seed = 4711, level = .3 }) {
  const R = dice(seed), rnd = (a, b) => a + (b - a) * R(), on = { touch() {}, point() {}, over() {}, judge() {}, tell() {}, act() {} };
  const at = (s, d, u) => [K.x + s * d, K.z - s * u], dOf = (s, x) => (x - K.x) * s, uOf = (s, z) => (K.z - z) * s, gy = (x, z) => ground(x, z), other = i => i ^ 1, base = s => (s < 0 ? 0 : 2);
  const seats = [0, 1, 2, 3].map(i => { const side = i < 2 ? -1 : 1, [x, z] = at(side, 3.6, i & 1 ? 1.7 : -1.7); return { i, side, who: 'bot', x, z, y: 0, vx: 0, vz: 0, yaw: -side * PI / 2, act: 'ready', at: 0, busy: 0, air: 0, lean: 0, whiff: 0, to: null, tx: null, tz: 0, tvx: 0, tvz: 0 }; });
  const ball = { x: K.x, y: 1, z: K.z, held: -1, spin: 0 }, score = [0, 0]; let f = null, phase = 'wait', T = 0, server = 0, turnOf = [0, 0], n = 0, strokes = 0, poss = 0, match = 0, last = null, lvl = level, host = true, best = 0, dived = -9, fall = 0, silent = 0, wall_ = 0; const slip = [0, 0, 0];
  const UP_ = { dig: .13, set: .12, jump: .1, block: .08, serve: .02 }, say = (s, act, busy = 0) => { s.at = s.hold && s.act === act ? s.at : 0; s.hold = 0; s.act = act; s.busy = busy; on.act(s); }, raise = (s, act) => { if (s.air || s.act === 'dive') return; say(s, act, 1.4); s.hold = 1; }, mine = s => s.who === 'me' || s.who === 'bot' && host, human = s => s.who !== 'bot', pace = () => 1 + min(.45, strokes * .022), sideIx = s => (s < 0 ? 0 : 1);

  // ---- the ball goes from here to there: everything about it in one thing, so another phone can play the same flight
  function launch(q) { // { by, kind, to, d, u, h, T, up, hard, touch, side, out, net }
    const [bx, bz] = at(q.side, q.d, q.u), a = [ball.x, ball.y, ball.z], b = [bx, gy(bx, bz) + q.h, bz]; let up = q.up; if (sign(a[0] - K.x) !== sign(bx - K.x) && !q.net) { const k = clamp((K.x - a[0]) / (bx - a[0]), .04, .96), y = mix(a[1], b[1], k) - gy(K.x, K.z); up = max(up, (NET + .22 - y) / (4 * k * (1 - k))); }
    if (q.touch === 0) poss++; f = { by: q.by, kind: q.kind, to: q.to ?? -1, side: q.side, touch: q.touch, a, b, T: q.T, up, t: 0, hard: q.hard ? 1 : 0, out: q.out ? 1 : 0, net: q.net ? 1 : 0, well: q.well ?? 1, dive: 0, swing: null, plan: null, front: front(q), chain: q.chain | 0, n: ++n, block: -1 };
    begin(); on.tell({ w: 't', f: pack(f), n, st: strokes, ps: poss }); return f;
  }
  // who of the other side stands at the net: who is there already; else by turns
  function front(q) { if (q.kind === 'spike') return wall_; const t = -q.side, two = [seats[base(t)], seats[base(t) + 1]], p = two.filter(human), one = base(t) + (poss >> 1 & 1), d = s => dOf(t, s.x); return wall_ = p.length === 2 ? (d(p[0]) <= d(p[1]) ? p[0] : p[1]).i : p.length ? (d(p[0]) < (q.touch === 2 ? 2.6 : 2.2) || q.touch < 2 && one === p[0].i ? p[0].i : other(p[0].i)) : one; }
  const pack = f => [f.by, KINDS.indexOf(f.kind), f.to, f.side, f.touch, ...f.a, ...f.b, f.T, f.up, f.hard, f.out, f.net, f.well, f.front, f.block, f.chain].map(v => Math.round(v * 1000) / 1000);
  const unpack = l => ({ by: l[0], kind: KINDS[l[1]], to: l[2], side: l[3], touch: l[4], a: l.slice(5, 8), b: l.slice(8, 11), T: l[11], up: l[12], t: 0, hard: l[13], out: l[14], net: l[15], well: l[16], front: l[17], block: l[18], chain: l[19] | 0, dive: 0, swing: null, plan: null });
  // a ball for people: to one of the few places, and slow and high enough to walk there and see the rings close. The first opponents give a lot of time, the last ones just enough
  const near_ = (k, d, u) => SPOTS[k].reduce((a, q) => (hypot(q[0] - d, q[1] - u) < hypot(a[0] - d, a[1] - u) ? q : a)), folk = t => human(seats[base(t)]) || human(seats[base(t) + 1]), kind_ = () => (foe() ? (RANKS - rankOf(lvl)) / (RANKS - 1) : .6);
  function ease(r, d, u, T, up, touch = 0) { if (!r || !human(r)) return { T, up }; const e = kind_() ** 1.3, [x, z] = at(r.side, d + (touch === 2 ? .6 : touch ? .1 : .35), u), l = max(0, hypot(x - r.x, z - r.z) - .35), t = max(T, mix(.36, .75, e) + (r.air || r.act === 'dive' ? .35 : 0) + l / (RUN * mix(.9, .68, e)) + (touch === 2 ? RISE : 0), touch ? mix(1.3, 1.6, e) : mix(.62, 1.35, e)); return { T: t, up: t > T + .02 ? max(up, .62 * t * t) : up }; }
  const lies = (s, p, T) => { const l = hypot(p[0] - s.x, p[2] - s.z), can = SWIFT * max(0, T - .22) + ARM; return l <= can ? 0 : l <= can + DIVE ? 1 : 2; }; // 0: he gets there, 1: only with a dive, 2: never
  function begin() { // who plays it, and how: a figure decides at once, a person when he swipes
    phase = 'rally'; ball.held = -1; fall = 0; silent = 0; const s = seats[f.to]; for (const q of seats) { q.whiff = q.leap = 0; q.hold = 0; q.stay = null; } if (!s) return; if (f.kind === 'serve' || f.touch === 0) f.dive = lies(s, f.b, f.T); if (human(s) || !host) return;
    const theirs = s.side === foe(), skill = theirs ? able() : .6, t = theirs ? top() : .7, hard = f.hard ? (.34 - .2 * skill) * f.well * (.55 - .38 * t) + (f.chain > 2 ? .17 - .07 * t : 0) : 0, p = f.touch === 0 ? (f.dive === 0 ? .93 - hard + skill * .08 : f.dive === 1 ? .1 + .45 * skill + .3 * t - hard : 0) : f.kind === 'dig' ? .96 + .035 * skill : .97 + .03 * skill;
    f.plan = { ok: R() < p, q: f.touch === 1 ? clamp(.3 + .68 * f.well + rnd(-.1, .08), .2, 1) /* a good pass makes a good set */ : clamp(.45 + .5 * skill + rnd(-.25, .2), .2, 1) };
  }
  const top = () => clamp((lvl - .3) / .6), tight = () => (foe() ? 1 - .38 * top() : .85); // 0: the first opponents, 1: the last; and how much of the time round the ball is left there
  const able = () => .64 + SLOPE * (lvl - .3); // how good the other side is, 0..1
  const foe = () => { const a = seats.slice(0, 2).some(human), b = seats.slice(2).some(human); return a && !b ? 1 : b && !a ? -1 : 0; }; // the side without people: they get better as you win
  const who = (s, d, u, T) => { const two = [seats[base(s)], seats[base(s) + 1]], p = at(s, d, u), far = q => hypot(p[0] - q.x, p[1] - q.z) - (human(q) ? .7 : 0); return far(two[0]) <= far(two[1]) ? two[0] : two[1]; };

  // ---- the strokes. q: 0..1 how well, w: { dir, power, lift }
  function told(s, kind, q, extra) { strokes++; best = max(best, strokes); last = { i: s.i, kind, q, fire: false, ...extra }; on.touch({ i: s.i, kind, q, x: ball.x, y: ball.y, z: ball.z, ...extra }); }
  function dig(s, q, w) { const dv = human(s) ? s.act === 'dive' : f.dive === 1; if (dv) { if (s.act !== 'dive') say(s, 'dive', LUNGE + LIE); dived = n; } else say(s, 'dig', .5); told(s, dv ? 'dive' : 'dig', q); const m = seats[other(s.i)], off = (1 - q) * 1.9, a = R() * 2 * PI; let d = clamp(1.7 + off * abs(cos(a)), 1, 5.5), u = clamp(uOf(s.side, m.z) * .45 + w.dir * .9 + off * sin(a), -3.2, 3.2); if (human(m)) [d, u] = near_('pass', d, u); launch({ by: s.i, kind: 'dig', to: m.i, side: s.side, touch: 1, d, u, h: 1.95, ...ease(m, d, u, (dv ? 1.62 : 1.42) / pace(), dv ? 2.7 : 2.2, 1), well: q, chain: q >= WELLDONE ? 1 : 0 }); }
  function set(s, q, w) { if (s.act !== 'dive') say(s, 'set', .45); told(s, 'set', q); const m = seats[other(s.i)], off = (1 - q) * .9; let d = 1.25 + off, u = clamp((human(s) ? w.tap ? clamp(uOf(s.side, m.z), -2.4, 2.4) : w.dir * 2.7 : w.dir) + rnd(-off, off), -3, 3); if (human(m)) [d, u] = near_('set', d, u); launch({ by: s.i, kind: 'set', to: m.i, side: s.side, touch: 2, d, u, h: 2.78 - off * .3, ...ease(m, d, u, 1.5 / pace(), 1.85, 2), well: q, chain: f.chain && q >= WELLDONE ? 2 : 0 }); }
  function over(s, q, w, how) { // the third one: over the net, as a smash, a tip just behind the hands, or softly
    const P = human(s); if (P && w.tap) w = { ...w, power: s.air ? .58 : .45, dir: s.air ? open_(s, how) : 0 }; const t = -s.side, pw = w.power, late = P ? 0 : how === 'late' ? 1 : how === 'early' ? -1 : 0, smash = !!s.air && (P || w.lift < .35) && pw >= SOFT, tip = !!s.air && !smash, net = !P && smash && q < .5 && pw > .8 && R() < .55, fire = smash && f.chain > 1 && q >= WELLDONE; if (s.act !== 'dive') say(s, smash ? 'smash' : s.air ? 'tip' : 'dig', smash ? .5 : .45);
    const k = fire ? 1 : smash ? clamp(.35 + pw * .65) * (.5 + .5 * q) * (.7 + .3 * f.well) : .15 * pw, aim = -(w.dir * (P ? 3.2 : 3.35) * (tip ? .8 : 1) + late * 1.15), deep = w.d ?? (smash ? mix(4.2, 5.9, pw) : tip ? 1.9 + pw : mix(3.4, 5.2, pw)), out = abs(aim) > K.hz - .02 || deep > K.hx, [d, u] = folk(t) && !out ? near_('over', deep, aim) : [deep, aim]; told(s, smash ? 'smash' : tip ? 'tip' : 'over', q, { hard: k, how, fire });
    if (net) return launch({ by: s.i, kind: 'net', side: s.side, touch: 3, d: .22, u: uOf(s.side, s.z), h: 1.5, T: .22, up: 0, net: 1 });
    const time = (tip ? 1.02 : mix(1.45, .56, k) * (fire ? .84 : 1)) / (1 + (pace() - 1) * .5), r = who(t, d, u, time), F = { by: s.i, kind: smash ? 'spike' : 'over', to: out ? -1 : r.i, side: t, touch: 0, d, u: clamp(u, -4.6, 4.6), h: smash ? human(r) ? .8 : .62 : .85, ...ease(out ? null : r, d, u, time, smash ? .06 : tip ? .75 : 2.0), hard: smash && k > .5, out, well: k, chain: fire ? 3 : 0 }; launch(F); if (smash) wall(f);
  }
  // a tap smashes to the place that is free; a poor moment goes where it goes
  function open_(s, how) { const l = [-2.7, 0, 2.7].map(u => { const [x, z] = at(-s.side, 5, u); return [min(...seats.filter(q => q.side !== s.side).map(q => hypot(q.x - x, q.z - z))), u]; }).sort((a, b) => b[0] - a[0]); return -(how === 'perfect' || how === 'good' && R() < .7 ? l[0] : l[floor_(R() * 3)])[1] / 3.2; }
  function wall(g) { // somebody of the other side stands at the net with his hands up
    const b = seats[g.front ?? -1]; if (!b || !mine(b)) return; const s = seats[g.by]; g.block = b.i; if (b.who === 'bot') { const near = abs(b.z - s.z) < 1 && dOf(b.side, b.x) < 1.5, sharp = abs(g.b[2] - s.z) > 2.2; if (near) { up(b, 'block'); if (R() < (b.side === foe() ? .12 + .2 * able() + .22 * top() : .14) * (sharp ? .5 : 1) * (g.chain > 2 ? .4 : 1)) g.stop = { q: R() < .35 + .2 * able() ? 1 : .7 }; } }
  }
  function stopped(b, q) { // the hands are there: straight down on their side, or up and over
    say(b, 'block', .5); told(b, 'block', q, { hard: q }); if (q > .95) { const s = b.side, [d, u] = folk(-s) ? near_('over', rnd(1.6, 3), rnd(-1.4, 1.4)) : [rnd(1.6, 3), rnd(-1.4, 1.4)], r = who(-s, d, u, .5); launch({ by: b.i, kind: 'stuff', to: r.i, side: -s, touch: 0, d, u, h: human(r) ? .8 : .5, ...ease(r, d, u, .48, .05), hard: 1, well: .9 }); f.dive = max(1, f.dive); if (f.plan) f.plan.ok = R() < .22; return; }
    const m = seats[other(b.i)]; let d = rnd(3, 4.6), u = clamp(uOf(b.side, m.z) + rnd(-1, 1), -2.8, 2.8); if (human(m)) [d, u] = near_('over', d, u); launch({ by: b.i, kind: 'free', to: m.i, side: b.side, touch: 0, d, u, h: .8, ...ease(m, d, u, 1.5, 1.7), well: .8 });
  }
  function up(s, act) { if (s.air) return; { const v = hypot(s.vx, s.vz), c = v > 2.3 ? 2.3 / v : 1; s.jx = s.vx * c; s.jz = s.vz * c; } s.air = 1; s.jump = 0; say(s, act, .68); }
  function serve(s, w, slow) { if (phase !== 'serve') return; ball.x = s.x - s.side * .3; ball.z = s.z; ball.y = gy(s.x, s.z) + 2.05; say(s, 'serve', .5); strokes = 0; told(s, 'serve', 1); const t = -s.side, them = [seats[base(t)], seats[base(t) + 1]].filter(human), k = clamp(w.power); let d = mix(3.6, 5.4, k), u = w.dir * 2.7; if (s.who === 'bot' && them.length && R() < .7) { const m = them[floor_(R() * them.length)]; d = clamp(dOf(t, m.x) + rnd(-1, 1.2), 2.4, 6); u = -clamp(uOf(t, m.z) + rnd(-1.5, 1.5), -3, 3); }
    u = -u; if (them.length) [d, u] = near_('over', d, u); const T0 = mix(1.85, 1.3, k) - (s.side === foe() ? .25 * able() : 0), r = who(t, d, u, T0); launch({ by: s.i, kind: 'serve', to: r.i, side: t, touch: 0, d, u, h: .85, ...ease(r, d, u, T0, 1.6), well: k }); if (slow && f.plan) f.plan.ok = true; }
  const floor_ = Math.floor;
  // a figure chooses: away from who stands there, and as the match asks for it
  function choose(s) {
    const t = -s.side, two = [seats[base(t)], seats[base(t) + 1]], skill = s.side === foe() ? able() : .5, hands = two.some(q => dOf(t, q.x) < 1.6 && abs(q.z - s.z) < 1.1), deep = two.every(q => dOf(t, q.x) < 1.6 || dOf(t, q.x) > 4); let best = -1, c = null;
    for (let i = 0; i < 2 + Math.round(skill * 6); i++) { const tip = R() < (hands && deep ? .16 + .3 * skill : .06), d = tip ? rnd(1.9, 2.7) : rnd(3.8, 6.1), u = rnd(-3.1, 3.1), [x, z] = at(t, d, u), e = min(...two.map(q => hypot(x - q.x, z - q.z) + (dOf(t, q.x) < 1.4 ? .8 : 0))) - (tip ? .3 : 0); if (e > best) { best = e; c = { tip, d, u }; } }
    const wild = R() < .15 - .1 * skill; return { dir: clamp(-c.u / 3.35 / (c.tip ? .8 : 1), -.98, .98) * (wild ? 1.3 : 1), power: c.tip ? .1 : clamp(.38 + .5 * skill + rnd(-.12, .14), SOFT), lift: -1, d: c.d, u: c.u };
  }
  function play(s, q, w, how) { // the ball is with him
    ball.y = max(ball.y, gy(ball.x, ball.z) + .35); if (f.touch === 0) return dig(s, q, w); if (f.touch === 1) return set(s, q, w); s.leap = 0; return over(s, q, w, how);
  }

  // ---- what a person has to do now
  const cross = g => g.T * clamp((K.x - g.a[0]) / (g.b[0] - g.a[0] || 1));
  function spot(i) { // where his feet should be now: [x, z], or null
    const s = seats[i], S = s?.side; if (!s) return null; if (phase === 'serve') return server === i ? at(S, 7.25, clamp(uOf(S, s.z), -1.6, 1.6)) : null; if (!f || phase !== 'rally') return null;
    if (f.to === i) return at(S, dOf(S, f.b[0]) + (f.touch === 0 ? .35 : f.touch === 1 ? .1 : s.air ? .3 : .6), uOf(S, f.b[2])); if (f.front === i && f.touch === 1 && f.side === -S) return at(S, .9, clamp(uOf(S, s.z), -.8, .8)); if (f.front === i && (f.touch === 2 && f.side === -S || f.kind === 'spike' && f.side === S && f.t < cross(f))) return at(S, .62, clamp(uOf(S, f.touch === 2 ? f.b[2] : f.a[2]), -3.4, 3.4)); return null;
  }
  const off = i => { const p = spot(i), s = seats[i]; return p ? hypot(p[0] - s.x, p[1] - s.z) : 9; }, will = (s, p, t) => hypot(p[0] - s.x - s.vx * t, p[1] - s.z - s.vz * t); // metres from it, now and at the moment of the ball
  function need(i) {
    const s = seats[i]; if (!s) return ''; if (phase === 'serve') return server === i ? 'serve' : ''; if (phase !== 'rally' || !f) return '';
    if (f.to === i) { const l = f.T - f.t, o = off(i); if (f.touch < 2) return o > REACH + RUN * .85 * max(0, l) ? 'dive' : f.touch ? 'set' : 'dig'; return 'smash'; }
    if ((f.front === i || dOf(s.side, s.x) < 1.8) && (f.touch === 2 && f.side === -s.side || f.kind === 'spike' && f.side === s.side && f.t < cross(f) + .1)) return 'block'; return '';
  }
  function next(i) { // what comes for him, said calmly and in time
    const s = seats[i], k = need(i); if (!s || k) return k; if (phase !== 'rally' || !f || f.net) return ''; const pal = f.to === other(i); if (f.side === s.side) return pal && f.touch === 0 ? 'set' : pal && f.touch === 1 ? 'smash' : ''; return f.to < 0 || f.touch > 2 ? '' : f.front === i && f.touch ? 'block' : 'dig';
  }
  const left = i => { const k = need(i); return !f || !k ? 9 : k === 'block' ? (f.kind === 'spike' ? cross(f) - f.t : f.T - f.t + .11) : f.T - f.t - (k === 'smash' ? RISE : 0); }; // seconds until the tap; at a smash until the take-off
  // the one tap. ago: seconds since the finger did it; wide: a little more time for who begins. Something always moves at once: the arms go up, the jump or the dive begins
  function swing(w, i, { ago = 0, wide = 1 } = {}) {
    const s = seats[i]; if (!s) return ''; const k = need(i), W = { dir: clamp(w.dir || 0, -1, 1), power: clamp(w.power || 0), lift: clamp(w.lift || 0, -1, 1), tap: w.tap ?? (!w.dir && !w.lift) }; if (!k || s.act === 'dive') return ''; if (k === 'serve') { if (dOf(s.side, s.x) < BACK) { on.judge('back', i, k); return ''; } serve(s, W); return 'serve'; }
    wide *= tight(); const l = left(i) + ago, e = -l / wide; if (s.whiff || l > max(SOON, NEARLY * wide)) return ''; const j = judge(e), how = j === 'miss' && l > 0 ? 'early' : j; s.whiff = 1; // too early is remembered
    if (k === 'block') { on.judge(how, i, k); if (how === 'miss') return how; s.wall = { q: how === 'perfect' ? 1 : WELL[how], n }; if (l > .22) { raise(s, 'block'); s.leap = 'block'; } else jump(s, 'block');
      if (f.kind === 'spike' && f.past && f.front === i) { const c = cross(f) / f.T, q = s.wall.q, z = mix(f.a[2], f.b[2], c); s.wall = null; if (q > .5 && abs(s.z - z) < .95 && dOf(s.side, s.x) < 1.5) { const was = [ball.x, ball.y, ball.z]; ball.x = mix(f.a[0], f.b[0], c); ball.y = mix(f.a[1], f.b[1], c); ball.z = z; slip[0] += was[0] - ball.x; slip[1] += was[1] - ball.y; slip[2] += was[2] - ball.z; stopped(s, q); } } // a moment late, but well timed: like every other stroke it counts
      return how; }
    if (how === 'miss') { on.judge(how, i, k); say(s, 'whiff', .4); return how; }
    if (k === 'smash') { f.swing = { w: W, how }; if (l <= .04) jump(s, 'jump'); else { raise(s, 'jump'); s.leap = 'jump'; } return how; }
    const p = spot(i), now = hypot(p[0] - s.x, p[1] - s.z); // out of reach, but not far: he dives for it by himself
    if (min(now, will(s, p, clamp(l, 0, .5))) > REACH && now <= DIVE) { const q = WELL[how] * mix(.85, .6, clamp((now - REACH) / (DIVE - REACH))); if (l > LUNGE + .06) { f.swing = { w: W, how, plunge: q }; raise(s, 'dig'); return how; } plunge(s, p, now); on.judge(how, i, 'dive'); if (l <= .02) play(s, q, W, how); else f.swing = { q, w: W, how, dive: 1 }; return how; }
    if (l <= 0) return touch(s, how, W); f.swing = { w: W, how }; raise(s, f.touch ? 'set' : 'dig'); return how;
  }
  const aim = (w, i) => { const g = f?.swing; if (!g || f.to !== i) return false; g.w = { dir: clamp(w.dir || 0, -1, 1), power: clamp(w.power || 0), lift: clamp(w.lift || 0, -1, 1), tap: false }; return true; }; // the finger went on into a swipe: where to
  const lift = i => { const s = seats[i]; if (s && need(i) === 'serve' && s.act !== 'serve') raise(s, 'serve'); };
  function jump(s, act) { s.leap = 0; const p = spot(s.i), was = [s.vx, s.vz]; up(s, act); if (act === 'jump' && p) { const x = p[0] - s.x, z = p[1] - s.z, l = hypot(x, z); if (l < REACH + .2) { const c = min(2.3, l / RISE) / (l || 1); s.jx = x * c; s.jz = z * c; } else [s.jx, s.jz] = was; } on.tell({ w: 'j', i: s.i, a: act }); }
  function touch(s, how, W) { // the moment itself: where do his feet stand?
    const o = off(s.i), air = f.touch === 2 && s.air, far = o > REACH + (air ? .2 : 0); if (far) { f.swing = null; on.judge('far', s.i, need(s.i)); if (!s.air) say(s, 'whiff', .4); return 'far'; }
    const q = WELL[how] * stretch(min(REACH, o)); on.judge(o > UNDER + .2 && how !== 'early' && how !== 'late' ? 'edge' : how, s.i, need(s.i)); play(s, q, W, how); return how;
  }
  function plunge(s, p, l) { say(s, 'dive', LUNGE + LIE); const r = min(max(0, l - 1.45), 1); s.to = [s.x + (p[0] - s.x) / l * r, s.z + (p[1] - s.z) / l * r]; s.yaw = atan2(p[0] - s.x, p[1] - s.z); on.tell({ w: 'j', i: s.i, a: 'dive', x: Math.round(p[0] * 100) / 100, z: Math.round(p[1] * 100) / 100 }); }

  // ---- a point
  function point(win, why, tell = true) {
    if (phase === 'point' || phase === 'over') return; const ix = sideIx(win); score[ix]++; const long = strokes > 14, big = seen_ = !seen_ && (last?.kind === 'smash' && why === 'floor' || last?.kind === 'block' && why === 'floor' || dived >= n - 2 && dived > 0 || long); /* a look back, never twice in a row */ const e = { win, why, last, strokes, replay: big, score: [...score] }; phase = 'point'; T = 0; wait = big ? 4.3 : 2.0; turnOf[ix] ^= 1; server = base(win) + turnOf[ix];
    for (const s of seats) { const g = s.side === win; say(s, g ? (s.i & 1 ? 'joy' : 'joy2') : s.i & 1 ? 'sad' : 'sad2', 1.9); } f = null; if (tell) on.tell({ w: 'm', win, why, sc: [...score], sv: server, n, big: big ? 1 : 0 }); on.point(e); const a = score[ix], b = score[1 - ix]; if (a >= TO && a - b >= AHEAD) { phase = 'over'; T = 0; if (foe() && host) lvl = clamp(lvl + (win === foe() ? -.15 : .08), .3, .9); on.over({ win, score: [...score], match }); }
  }
  let wait = 2, seen_ = false; const ready = () => { phase = 'serve'; T = 0; strokes = 0; f = null; dived = -9; last = null; for (const s of seats) { s.air = s.y = 0; s.act = 'ready'; s.busy = 0; s.hold = 0; s.stay = null; s.leap = 0; s.wall = null; } ball.held = server; const q = seats[server]; if (q.who === 'me') { const p = spot(server); if (p) [q.x, q.z] = p; } }; // between two points you are put on the line for your own serve; from there on you walk yourself
  function begin_(first = 0) { score[0] = score[1] = 0; match++; server = first; turnOf = [first & 1 && first < 2 ? 1 : 0, first > 2 ? 1 : 0]; best = 0; ready(); }

  // ---- where everybody goes
  function goal(s) { // only for the figures: [d, u]
    const S = s.side, m = seats[other(s.i)], pal = human(m) ? uOf(S, m.z) : null, away = pal === null || abs(pal) < .35 ? (s.i & 1 ? 1 : -1) : -sign(pal); // next to a person he takes the half that is free
    if (phase === 'serve') return s.i === server ? [7.25, clamp(uOf(S, s.z), -1.6, 1.6)] : seats[server].side === S ? [2.2, away * 1.4] : [4.3, away * 1.75];
    if (!f) { if (phase === 'point' || phase === 'over') return s.act.startsWith('joy') && s.at > .5 && !human(m) ? [(dOf(S, s.x) + dOf(S, m.x)) / 2, (uOf(S, s.z) + uOf(S, m.z)) / 2 + (s.i & 1 ? .42 : -.42)] : null; return [3.6, away * 1.7]; }
    const skill = S === foe() ? able() : .6; if (f.t < .34 - .18 * skill && f.touch === 0) return null; // he has to see it first
    if (f.to === s.i) { const d = dOf(S, f.b[0]), u = uOf(S, f.b[2]); if (f.touch === 2) { const trick = S === foe() && f.n * 7 % 10 / 10 < able() - .2 && f.t < f.T * .5 ? (u > 0 ? -1.7 : 1.7) : 0; /* he runs as if he comes from somewhere else */ return s.air ? [d + .18, u - .12] : f.T - f.t > .7 ? [d + 1.6, u - .3 + trick] : [d + .5, u - .15]; } if (f.dive === 1) { const a = dOf(S, s.x), v = uOf(S, s.z), l = hypot(d - a, u - v) || 1, r = f.T - f.t < .3 ? 1.35 : 1.7; return l < r ? [a, v] : [d - (d - a) / l * r, u - (u - v) / l * r]; } return [d + (f.touch ? .12 : .42), u]; }
    if (f.side === S) return f.touch === 0 ? [2.4, clamp(pal ?? away * 1.2, -1.2, 1.2)] : f.touch === 1 ? [2.9, uOf(S, s.z) > 0 ? 1.9 : -1.9] : [3.4, -uOf(S, f.b[2]) * .3]; // the partner makes room, then comes for the smash
    const hx = f.touch === 2 ? uOf(S, f.b[2]) : 0; if (s.i === f.front && f.touch >= 1) return [.62, f.touch === 2 ? clamp(hx, -2.8, 2.8) : (s.i & 1 ? .6 : -.6)]; return f.touch >= 1 && m.i === f.front ? [4.7, -hx * .25] : [f.touch ? 4.4 : 3.8, away * 1.6];
  }
  function walk(s, dt, stick) {
    const me = s.who === 'me', bot = s.who === 'bot'; s.at += dt; if (s.hold) s.at = min(s.at, UP_[s.act] ?? 0); if (s.air) { s.jump += dt; const t = s.jump, k = (t - JUMP) / JUMP; s.y = max(0, HIGH * (1 - k * k)); if (t > JUMP * 2) { s.air = 0; s.y = 0; } } if (s.busy > 0 && (s.busy -= dt) <= 0) { s.act = 'ready'; s.hold = 0; s.to = null; }
    let dx = 0, dz = 0; const lying = s.act === 'dive';
    if (lying) { if (s.at < LUNGE && s.to) { const l = hypot(s.to[0] - s.x, s.to[1] - s.z), v = min(5, l / max(dt, LUNGE - s.at)); if (l > .01) { dx = (s.to[0] - s.x) / l * v; dz = (s.to[1] - s.z) / l * v; } } }
    else if (me) { // the stick, and nothing else
      const h = stick ? hypot(stick.x, stick.z) : 0; if (s.air) { dx = s.jx + (h > .2 ? stick.x * .7 : 0); dz = s.jz + (h > .2 ? stick.z * .7 : 0); } else if (h > .12 || s.stay && s.stay.t > 0) { const c = h > .12 ? RUN * min(1, h) / h : 0; dx = h > .12 ? stick.x * c : 0; dz = h > .12 ? stick.z * c : 0; [dx, dz] = settle(s, dx, dz, h > .12, dt); if (s.at > .4 && /^(sad|joy)/.test(s.act)) { s.act = 'ready'; s.busy = 0; } }
    } else if (!bot) { // a friend: where his own phone says he is, carried on a little
      if (s.tx !== null) { s.tx += s.tvx * dt; s.tz += s.tvz * dt; const k = Math.exp(-dt * 2.5); s.tvx *= k; s.tvz *= k; const ex = s.tx - s.x, ez = s.tz - s.z, l = hypot(ex, ez), c = l > .03 ? min(7.5, l * 7) / l : 0; dx = s.tvx + ex * c; dz = s.tvz + ez * c; }
    } else {
      const g = goal(s); let x = s.x, z = s.z, v = 3.4; if (g) [x, z] = at(s.side, max(.45, g[0]), g[1]); if (f?.to === s.i) v = f.touch === 2 ? 4.8 : RUN * 1.06; else if (f && f.front === s.i && f.touch === 2) v = 2.6 + 2.2 * (s.side === foe() ? able() : .5); if (s.act.startsWith('sad') || s.act === 'whiff') v = 0; if (s.air) v = min(v, 1.6); dx = x - s.x; dz = z - s.z; const l = hypot(dx, dz), want = min(v, l * 7); if (l > .02) { dx *= want / l; dz *= want / l; } else dx = dz = 0;
    }
    const k = min(1, dt * (lying ? 30 : me ? 24 : 11)); s.vx += (dx - s.vx) * k; s.vz += (dz - s.vz) * k; s.x += s.vx * dt; s.z += s.vz * dt; const d = clamp(dOf(s.side, s.x), .42, 8), u = clamp(uOf(s.side, s.z), -4.4, 4.4); [s.x, s.z] = at(s.side, d, u);
    const m = seats[other(s.i)], ex = s.x - m.x, ez = s.z - m.z, e = hypot(ex, ez), room = phase === 'point' || phase === 'over' ? .74 : .95; if (bot && e < room) { const q = (room - e) * (human(m) ? 1 : .5); s.x += (e > .01 ? ex / e : 0) * q; s.z += (e > .01 ? ez / e : s.i & 1 ? 1 : -1) * q; } // only a figure steps out of the way
    const run = hypot(s.vx, s.vz), far = run > 2.4 && (bot ? f?.to === s.i && f.T - f.t > .5 : !f || f.to !== s.i || f.T - f.t > .35) && !s.air, pal = bot && phase === 'point' && s.act.startsWith('joy') && s.at > .5, w = far ? atan2(s.vx, s.vz) : pal ? atan2(m.x - s.x, m.z - s.z) : lying ? s.yaw : mixYaw(-s.side * PI / 2, atan2(ball.x - s.x, ball.z - s.z), .55), y = atan2(sin(w - s.yaw), cos(w - s.yaw)); s.yaw += y * min(1, dt * (me ? 12 : 9));
  }
  // near the place the feet stop exactly on it. Only who walks there is held, and only as long as he keeps going that way: another direction, or a new ball, lets go at once
  function settle(s, dx, dz, on_, dt) {
    const p = f && f.to === s.i || f && f.front === s.i ? spot(s.i) : null; if (!p) { s.stay = null; return [dx, dz]; } const x = p[0] - s.x, z = p[1] - s.z, l = hypot(x, z), v = hypot(dx, dz) || 1;
    if (!s.stay) { if (!on_ || l > NEAR || dx * x + dz * z < .35 * v * l) return [dx, dz]; s.stay = { x: dx / v, z: dz / v, t: .35 }; } else if (on_) { if (l > NEAR + .15 || (dx * s.stay.x + dz * s.stay.z) / v < .45) { s.stay = null; return [dx, dz]; } s.stay.t = .35; } else s.stay.t -= dt;
    const c = min(RUN, l * 11) / (l || 1); return [x * c, z * c];
  }
  const mixYaw = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;

  function update(dt, stick = null) {
    dt = min(dt, .1); T += dt; { const k = Math.exp(-dt * 11); slip[0] *= k; slip[1] *= k; slip[2] *= k; } for (const s of seats) walk(s, dt, s.who === 'me' ? stick : null);
    if (phase === 'point' && T > wait) ready();
    if (phase === 'serve') { const s = seats[server], w = cos(s.yaw), v = sin(s.yaw); ball.x = s.x + v * .34 + w * .16; ball.z = s.z + w * .34 - v * .16; ball.y = gy(s.x, s.z) + 1.08; ball.held = server; const there = abs(dOf(s.side, s.x) - 7.25) < .6; if (mine(s) && (s.who === 'bot' ? T > (seats.some(human) ? 1.6 : 1.15) && there : T > 9) || !mine(s) && host && T > 12) serve(s, { dir: rnd(-.8, .8), power: s.who === 'bot' ? .25 + .5 * able() : .1 }, s.who !== 'bot'); /* who forgets to serve gets an easy ball in, no point */ return; }
    if (phase !== 'rally' || !f) { ball.y = max(gy(ball.x, ball.z) + .13, ball.y - dt * 5); return; }
    const s = seats[f.to], slow = f.t > f.T && s && human(s) && off(s.i) <= DIVE ? .22 : 1; f.t += dt; if (f.t > f.T) fall += dt * slow; const t = min(f.t, f.T) + fall, k = t / f.T;
    ball.x = mix(f.a[0], f.b[0], k); ball.z = mix(f.a[2], f.b[2], k); ball.y = mix(f.a[1], f.b[1], k) + 4 * f.up * k * (1 - k); if (f.up < .3 && k > 1) ball.y -= fall * 1.4; if (f.net && k > 1) { ball.x = f.b[0] + f.side * min(.5, fall * .8); ball.z = f.b[2]; ball.y = f.b[1] - 4.9 * fall * fall; } ball.spin += dt * (f.hard ? 16 : 6);
    // the figures jump in time, and throw themselves
    if (s && f.touch === 2 && !s.air) { if (s.who === 'bot') { if (f.t > f.T - JUMP) up(s, 'jump'); } }
    for (const q of seats) if (q.leap && mine(q)) { if (need(q.i) !== (q.leap === 'jump' ? 'smash' : 'block')) { q.leap = 0; if (q.hold) say(q, 'ready'); } else if (left(q.i) <= (q.leap === 'jump' ? 0 : .16)) jump(q, q.leap); }
    if (s && f.swing?.plunge && mine(s) && f.T - f.t <= LUNGE) { const g = f.swing, p = spot(s.i), l = off(s.i); if (l > REACH && l <= DIVE) { plunge(s, p, l); on.judge(g.how, s.i, 'dive'); f.swing = { q: g.plunge, w: g.w, how: g.how, dive: 1 }; } else g.plunge = 0; } // walking on he got there after all: an ordinary pass
    if (s && s.who === 'bot' && f.dive === 1 && s.act !== 'dive' && f.t > f.T - .24 && f.plan?.ok) { say(s, 'dive', LUNGE + LIE); lunge(s); }
    if (f.kind === 'spike' && f.t >= cross(f) && !f.past) { f.past = 1; const b = seats[f.front]; if (f.stop && mine(b)) return stopped(b, f.stop.q); if (b && b.wall && b.wall.n >= n - 1 && mine(b)) { const q = b.wall.q; b.wall = null; if (q > .5 && abs(b.z - ball.z) < .95 && dOf(b.side, b.x) < 1.5) return stopped(b, q); } }
    if (s && f.t >= f.T && mine(s)) { if (f.swing) { const w = f.swing; if (f.touch === 2 && s.air && s.jump < .16) return; f.swing = null; if (w.dive) return play(s, w.q, w.w, w.how); touch(s, w.how, w.w); return; } if (f.plan?.ok) { ball.x = f.b[0]; ball.y = f.b[1]; ball.z = f.b[2]; const w = f.touch === 2 ? choose(s) : { dir: f.touch === 1 ? setTo(s) : rnd(-.6, .6), power: .4, lift: 0 }; return play(s, f.plan.q, w, 'good'); }
    }
    if (ball.y <= gy(ball.x, ball.z) + .13) { ball.y = gy(ball.x, ball.z) + .13; const decide = s ? mine(s) : host; if (decide || host && (silent += dt) > 1.2) return point(f.net ? -f.side : f.out ? f.side : -f.side, f.net ? 'net' : f.out ? 'out' : 'floor'); }
  }
  const setTo = s => { const m = seats[other(s.i)], u = uOf(s.side, m.z); if (human(m)) return clamp(u - s.side * m.vz * .45, -2.9, 2.9); /* where you are running to */ const r = s.side === foe() ? .7 + 2.4 * able() : 1.2; return clamp(u + rnd(-r, r), -2.9, 2.9); };
  function lunge(s) { const l = hypot(f.b[0] - s.x, f.b[2] - s.z) || 1, r = max(0, l - 1.5); s.to = [s.x + (f.b[0] - s.x) / l * r, s.z + (f.b[2] - s.z) / l * r]; s.yaw = atan2(f.b[0] - s.x, f.b[2] - s.z); }

  // ---- another phone
  function hear(m, late = 0) { // late: seconds ago
    if (m.w === 't') { if (m.n <= n && phase === 'rally') return false; const was = [ball.x, ball.y, ball.z]; n = m.n; strokes = m.st; poss = m.ps; f = unpack(m.f); f.n = n; const by = seats[f.by]; ball.x = f.a[0]; ball.y = f.a[1]; ball.z = f.a[2]; if (by) { const k = { serve: 'serve', dig: 'dig', set: 'set', spike: 'smash', over: by.air ? 'tip' : 'over', stuff: 'block', free: 'block', net: 'smash' }[f.kind]; if (by.act !== 'dive') say(by, k === 'over' ? 'dig' : k, .5); last = { i: by.i, kind: k, q: f.kind === 'spike' ? min(1, f.well + .2) : f.well, fire: f.chain > 2 }; best = max(best, strokes); on.touch({ i: by.i, kind: k, q: f.well, hard: f.hard ? f.well : 0, fire: f.chain > 2, x: f.a[0], y: f.a[1], z: f.a[2] }); }
      begin(); f.t = min(late, f.T); { const k = f.t / f.T; for (let i = 0; i < 3; i++) slip[i] = was[i] - mix(f.a[i], f.b[i], k); slip[1] -= 4 * f.up * k * (1 - k); } if (f.kind === 'spike') wall(f); return true; }
    if (m.w === 'j') { const s = seats[m.i]; if (s && !mine(s)) { if (m.a === 'dive') { const l = hypot(m.x - s.x, m.z - s.z) || 1, r = min(max(0, l - 1.45), 1.4); say(s, 'dive', LUNGE + LIE); s.to = [s.x + (m.x - s.x) / l * r, s.z + (m.z - s.z) / l * r]; s.yaw = atan2(m.x - s.x, m.z - s.z); } else up(s, m.a); } return true; }
    if (m.w === 'm') { if (phase === 'point' || phase === 'over') { score[0] = m.sc[0]; score[1] = m.sc[1]; server = m.sv; return true; } const a = m.win < 0 ? 0 : 1; score[0] = m.sc[0]; score[1] = m.sc[1]; score[a]--; phase = 'rally'; point(m.win, m.why, false); server = m.sv; return true; }
    if (m.w === 'a') { if (phase === 'over') begin_(m.sv); return true; }
    if (m.w === 's') { if (m.ma === match && m.n < n && silent < 2.5) return false; if (m.ma === match && m.n === n && m.ph === phase && (!f || !m.f || m.f[0] === f.by)) { score[0] = m.sc[0]; score[1] = m.sc[1]; server = m.sv; lvl = m.lv; return true; } score[0] = m.sc[0]; score[1] = m.sc[1]; server = m.sv; n = m.n; match = m.ma; lvl = m.lv; strokes = m.st; poss = m.ps; if (m.ph === 'rally' && m.f) { f = unpack(m.f); f.n = n; begin(); f.t = min(f.T, m.t + late); } else { f = null; phase = m.ph; T = m.t + late; if (phase === 'point') wait = m.t + 2; } return true; }
  }
  const V = {
    seats, ball, slip, score, on, need, next, left, spot, off, swing, aim, lift, update, hear, at, dOf, uOf, cross, get flight() { return f; }, get phase() { return phase; }, get T() { return T; }, get server() { return server; }, get strokes() { return strokes; }, get best() { return best; }, get last() { return last; }, get level() { return lvl; }, set level(v) { lvl = clamp(v, .3, .9); }, get rank() { return rankOf(lvl); }, get host() { return host; }, set host(v) { if (v && !host && f && seats[f.to]?.who === 'bot' && !f.plan) { host = true; f.plan = { ok: f.dive < 2 && R() < .9, q: .7 }; } host = v; }, get n() { return n; }, get match() { return match; }, get wait() { return wait; },
    state: () => ({ w: 's', sc: [...score], sv: server, n, ma: match, lv: Math.round(lvl * 100) / 100, st: strokes, ps: poss, ph: phase, t: Math.round((f ? min(f.t, f.T) : T) * 1000) / 1000, f: f ? pack(f) : 0 }),
    start(first = 0) { begin_(first); }, again() { if (phase !== 'over') return; const s = score[0] > score[1] ? 0 : 2; begin_(s); on.tell({ w: 'a', sv: s }); }, skip() { if (phase === 'point' && T > .5) wait = min(wait, T); },
    place(i, x, z, vx = 0, vz = 0, late = 0) { const s = seats[i]; s.tx = x + vx * late; s.tz = z + vz * late; s.tvx = vx; s.tvz = vz; }, // a friend's own word where he is
    sit(i, who) { const s = seats[i]; if (s.who !== who) { s.who = who; s.whiff = 0; s.wall = null; s.leap = 0; s.tx = null; if (f?.to === i) f.plan = null; } return s; }, stand(i) { const s = seats[i]; s.who = 'bot'; s.wall = null; if (f?.to === i && host) f.plan = { ok: f.dive < 2 && R() < .8, q: .6 }; return s; },
  };
  return V;
}
