// Coral Beach: a match over the net, two against two, first to seven and two ahead. Only numbers: no picture, no sound, so a robot can play it (tests/sky/volley.test.mjs).
// Your figure runs to the ball by itself. What you do is the stroke: when you swipe says how well it goes, sideways says where, how fast says how hard.
//   dig (it comes low: tap or swipe)   set (swipe to where your partner should jump)   spike (swipe up: jump; down: smash)   block (up, at the net, when they smash)   dive (sideways to it, when it is out of reach)   serve
//   const V = createVolley({ court, ground, seed })    V.sit(i, who) V.stand(i)    who: 'bot', 'me' or the name of a friend's phone    V.swing({ dir, power, lift }, i)    V.update(dt, stick)
//     V.seats V.ball V.flight V.score V.phase V.need(i) V.left(i)    V.on = { touch, point, over, judge, tell }    V.hear(word) a word of another phone (volley_net.js)    V.host: this phone plays the figures
// Places in a half: d metres from the net, u metres to the right of who looks at the net.
const { sin, cos, abs, min, max, hypot, atan2, sqrt, PI, sign } = Math, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const TO = 7, AHEAD = 2, PERFECT = .07, GOOD = .16, NEARLY = .28, SOON = .8, NET = 2.42; // seconds round the ball; SOON: the first swipe within this time before the ball is THE swipe, so tapping blindly never helps
export const RUN = 4.5, SWIFT = 2.7, REACH = .85, DIVE = 1.5, JUMP = .34, HIGH = .62; // metres a second; metres an arm reaches (SWIFT: how much of the running counts); and lying down; seconds to the top of a jump; how high
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647, KINDS = ['serve', 'dig', 'set', 'spike', 'over', 'stuff', 'free', 'net'];
export const judge = e => { const a = abs(e); return a <= PERFECT ? 'perfect' : a <= GOOD ? 'good' : a <= NEARLY ? (e < 0 ? 'early' : 'late') : 'miss'; };
const WELL = { perfect: 1, good: .78, early: .42, late: .42, miss: 0 };

// who is only learning: what your strokes do to `ease` (0..1). The higher it is, the more the other side plays along while you are behind: softer, nearer to you, with more mistakes, and the moment is judged more mildly. Blind tapping (wild) and doing nothing (idle: balls let go, one after the other) get none of it
const SAVE = .85; // so often a beginner's figure still just gets it, badly, while he needs the help
const EASE = { perfect: -.2, good: -.12, early: .16, late: .16, miss: .24 };
export function createVolley({ court: K, ground = () => 0, seed = 4711, level = .5 }) {
  const R = dice(seed), rnd = (a, b) => a + (b - a) * R(), on = { touch() {}, point() {}, over() {}, judge() {}, tell() {}, act() {} };
  const at = (s, d, u) => [K.x + s * d, K.z - s * u], dOf = (s, x) => (x - K.x) * s, uOf = (s, z) => (K.z - z) * s, gy = (x, z) => ground(x, z), other = i => i ^ 1, base = s => (s < 0 ? 0 : 2);
  const seats = [0, 1, 2, 3].map(i => { const side = i < 2 ? -1 : 1, [x, z] = at(side, 3.6, i & 1 ? 1.7 : -1.7); return { i, side, who: 'bot', x, z, y: 0, vx: 0, vz: 0, yaw: -side * PI / 2, act: 'ready', at: 0, busy: 0, air: 0, lean: 0, whiff: 0 }; });
  const ball = { x: K.x, y: 1, z: K.z, held: -1, spin: 0 }, score = [0, 0]; let f = null, phase = 'wait', T = 0, server = 0, turnOf = [0, 0], n = 0, strokes = 0, poss = 0, match = 0, last = null, lvl = level, host = true, best = 0, dived = -9, fall = 0, silent = 0, ease = .4, wild = 0, idle = 0; const slip = [0, 0, 0];
  const say = (s, act, busy = 0) => { s.act = act; s.at = 0; s.busy = busy; on.act(s); }, mine = s => s.who === 'me' || s.who === 'bot' && host, human = s => s.who !== 'bot', pace = () => 1 + min(.38, strokes * .017), sideIx = s => (s < 0 ? 0 : 1);

  const teach = (s, k) => { if (s.who === 'me') { ease = clamp(ease + EASE[k]); wild *= .5; } };
  const help = () => { const o = foe(); if (!o || wild > 1 || idle > 1) return 0; const mine = score[sideIx(-o)], his = score[sideIx(o)]; return clamp((ease - .35) * 3) * (min(mine, his) >= TO - 1 ? .5 : clamp(.7 + .3 * (his - mine))); };

  // ---- the ball goes from here to there: everything about it in one thing, so another phone can play the same flight
  function launch(q) { // { by, kind, to, d, u, h, T, up, hard, touch, side, out, net }
    const [bx, bz] = at(q.side, q.d, q.u), a = [ball.x, ball.y, ball.z], b = [bx, gy(bx, bz) + q.h, bz]; let up = q.up; if (sign(a[0] - K.x) !== sign(bx - K.x) && !q.net) { const k = clamp((K.x - a[0]) / (bx - a[0]), .04, .96), y = mix(a[1], b[1], k) - gy(K.x, K.z); up = max(up, (NET + .22 - y) / (4 * k * (1 - k))); }
    if (q.touch === 0) poss++; f = { by: q.by, kind: q.kind, to: q.to ?? -1, side: q.side, touch: q.touch, a, b, T: q.T, up, t: 0, hard: q.hard ? 1 : 0, out: q.out ? 1 : 0, net: q.net ? 1 : 0, well: q.well ?? 1, dive: 0, swing: null, plan: null, front: q.kind === 'spike' ? base(q.side) + (poss - 1 >> 1 & 1) /* who stands at the net before it */ : base(-q.side) + (poss >> 1 & 1), n: ++n, block: -1 };
    begin(); on.tell({ w: 't', f: pack(f), n, st: strokes, ps: poss }); return f;
  }
  const pack = f => [f.by, KINDS.indexOf(f.kind), f.to, f.side, f.touch, ...f.a, ...f.b, f.T, f.up, f.hard, f.out, f.net, f.well, f.front, f.block].map(v => Math.round(v * 1000) / 1000);
  const unpack = l => ({ by: l[0], kind: KINDS[l[1]], to: l[2], side: l[3], touch: l[4], a: l.slice(5, 8), b: l.slice(8, 11), T: l[11], up: l[12], t: 0, hard: l[13], out: l[14], net: l[15], well: l[16], front: l[17], block: l[18], dive: 0, swing: null, plan: null });
  const lies = (s, p, T) => { const l = hypot(p[0] - s.x, p[2] - s.z), can = SWIFT * max(0, T - .22) + REACH; return l <= can ? 0 : l <= can + DIVE ? 1 : 2; }; // 0: he gets there, 1: only with a dive, 2: never
  function begin() { // who plays it, and how: a figure decides at once, a person when he swipes
    phase = 'rally'; ball.held = -1; fall = 0; silent = 0; const s = seats[f.to]; for (const q of seats) q.whiff = q.leap = 0; if (!s) return; if (f.kind === 'serve' || f.touch === 0) f.dive = lies(s, f.b, f.T); if (human(s) || !host) return;
    const skill = s.side === foe() ? lvl : .62, hard = f.hard ? .20 * f.well : 0; let p = f.touch === 0 ? (f.dive === 0 ? .97 - hard + skill * .06 : f.dive === 1 ? .16 + .42 * skill : 0) : f.kind === 'dig' ? .985 : 1; if (s.side === foe()) p -= (f.touch === 0 ? .7 : .3) * help(); f.plan = { ok: R() < p, q: clamp(.45 + .5 * skill + rnd(-.25, .2), .2, 1) };
  }
  const foe = () => { const a = seats.slice(0, 2).some(human), b = seats.slice(2).some(human); return a && !b ? 1 : b && !a ? -1 : 0; }; // the side without people: they get better as you win
  const who = (s, d, u, T) => { const two = [seats[base(s)], seats[base(s) + 1]], p = at(s, d, u), far = q => hypot(p[0] - q.x, p[1] - q.z) - (human(q) ? .5 : 0); return far(two[0]) <= far(two[1]) ? two[0] : two[1]; };

  // ---- the strokes. q: 0..1 how well, w: { dir, power, lift }
  function told(s, kind, q, extra) { strokes++; best = max(best, strokes); last = { i: s.i, kind, q, ...extra }; on.touch({ i: s.i, kind, q, x: ball.x, y: ball.y, z: ball.z, ...extra }); }
  function dig(s, q, w) { const dv = f.dive === 1; if (dv) { say(s, 'dive', 1.15); dived = n; } else say(s, 'dig', .5); told(s, dv ? 'dive' : 'dig', q); const m = seats[other(s.i)], off = (1 - q) * 1.9, a = R() * 2 * PI; launch({ by: s.i, kind: 'dig', to: m.i, side: s.side, touch: 1, d: clamp(1.7 + off * abs(cos(a)), 1, 5.5), u: clamp(uOf(s.side, m.z) * .45 + w.dir * .9 + off * sin(a), -3.2, 3.2), h: 1.95, T: (dv ? 1.5 : 1.32) / pace(), up: 2.1, well: q }); }
  function set(s, q, w) { say(s, 'set', .45); told(s, 'set', q); const m = seats[other(s.i)], off = (1 - q) * .9; launch({ by: s.i, kind: 'set', to: m.i, side: s.side, touch: 2, d: 1.25 + off, u: clamp(human(s) ? w.dir * 2.7 : w.dir + rnd(-off, off), -3, 3), h: 2.78 - off * .3, T: 1.42 / pace(), up: 1.75, well: q }); }
  function over(s, q, w, how) { // the third one: over the net, as a smash or softly
    const t = -s.side, pw = w.power, late = how === 'late' ? 1 : how === 'early' ? -1 : 0, smash = s.air && w.lift < .35 && pw > .15, net = q < .5 && pw > .9 && R() < .6; say(s, smash ? 'smash' : s.air ? 'tip' : 'dig', smash ? .5 : .45);
    const k = smash ? clamp(.35 + pw * .65) * (.55 + .45 * q) * (.7 + .3 * f.well) : .15 * pw, u = -(w.dir * 3.35 + late * 1.15), d = smash ? mix(4.2, 5.9, pw) : mix(3.4, 5.2, pw), out = abs(u) > K.hz - .02; told(s, smash ? 'smash' : 'over', q, { hard: k, how });
    if (net) return launch({ by: s.i, kind: 'net', side: s.side, touch: 3, d: .22, u: uOf(s.side, s.z), h: 1.5, T: .22, up: 0, net: 1 });
    const time = mix(1.4, .52, k) / (1 + (pace() - 1) * .5), r = who(t, d, u, time), F = { by: s.i, kind: smash ? 'spike' : 'over', to: out ? -1 : r.i, side: t, touch: 0, d, u: clamp(u, -4.6, 4.6), h: smash ? .62 : .8, T: time, up: smash ? .06 : 2.0, hard: smash && k > .5, out, well: k }; launch(F); if (smash) wall(f);
  }
  function wall(g) { // somebody of the other side stands at the net with his hands up
    const b = seats[g.front ?? -1]; if (!b || !mine(b)) return; const s = seats[g.by]; g.block = b.i; if (b.who === 'bot') { const near = abs(b.z - s.z) < 1.1 && dOf(b.side, b.x) < 1.6; if (near && R() < (b.side === foe() ? .05 + .14 * lvl : .10)) { up(b, 'block'); g.stop = { q: R() < .35 ? 1 : .7 }; } }
  }
  function stopped(b, q) { // the hands are there: straight down on their side, or up and over
    say(b, 'block', .5); told(b, 'block', q, { hard: q }); if (q > .95) { const s = b.side, d = rnd(1.6, 3), u = rnd(-1.4, 1.4), r = who(-s, d, u, .5); launch({ by: b.i, kind: 'stuff', to: r.i, side: -s, touch: 0, d, u: -u, h: .5, T: .48, up: .05, hard: 1, well: .9 }); f.dive = max(1, f.dive); if (f.plan) f.plan.ok = R() < .22; return; }
    const m = seats[other(b.i)]; launch({ by: b.i, kind: 'free', to: m.i, side: b.side, touch: 0, d: rnd(3, 4.6), u: clamp(uOf(b.side, m.z) + rnd(-1, 1), -2.8, 2.8), h: .8, T: 1.5, up: 1.7, well: .8 });
  }
  function up(s, act) { if (s.air) return; s.air = 1; s.leap = 0; s.jump = 0; say(s, act, .68); }
  function serve(s, w) { if (phase !== 'serve') return; ball.x = s.x - s.side * .3; ball.z = s.z; ball.y = gy(s.x, s.z) + 2.05; say(s, 'serve', .5); strokes = 0; told(s, 'serve', 1); const t = -s.side, folk = [seats[base(t)], seats[base(t) + 1]].filter(human), k = clamp(w.power); let d = mix(3.6, 5.4, k), u = w.dir * 2.7; if (s.who === 'bot' && folk.length && R() < .7) { const m = folk[floor_(R() * folk.length)]; d = clamp(dOf(t, m.x) + rnd(-1, 1.2), 2.4, 6); u = -clamp(uOf(t, m.z) + rnd(-1.5, 1.5), -3, 3); }
    const T0 = mix(1.75, 1.2, k), r = who(t, d, -u, T0); launch({ by: s.i, kind: 'serve', to: r.i, side: t, touch: 0, d, u: -u, h: .85, T: T0, up: 1.6, well: k }); }
  const floor_ = Math.floor;
  // a figure chooses: away from who stands there, and as the match asks for it
  function choose(s) { const t = -s.side, two = [seats[base(t)], seats[base(t) + 1]], folk = two.filter(human), skill = s.side === foe() ? lvl : .55, back = two[(f.front ^ 1) & 1]; let u = 0; if (folk.length && human(back) && R() < .8) u = uOf(t, back.z) + (R() < .5 ? -1 : 1) * rnd(.6, 1.9 + 1.3 * skill); else { const free = two.map(q => uOf(t, q.z)); u = rnd(-3, 3); for (let i = 0; i < 2; i++) { const v = rnd(-3, 3); if (min(...free.map(a => abs(a - v))) > min(...free.map(a => abs(a - u))) && R() < .4 + skill * .5) u = v; } }
    const h = s.side === foe() ? help() : 0, wide = R() < .15 - .09 * skill + .15 * h; if (h && folk.length && R() < h) u = uOf(t, folk[0].z) + rnd(-.5, .5); return { dir: clamp(-u / 3.35, -.98, .98) * (wide ? 1.3 : 1), power: clamp(.22 + .62 * skill + rnd(-.2, .2) - .35 * h), lift: -1, u }; }
  function play(s, q, w, how) { // the ball is with him
    ball.y = max(ball.y, gy(ball.x, ball.z) + .35); if (f.touch === 0) return dig(s, q, w); if (f.touch === 1) return set(s, q, w); return over(s, q, w, how);
  }

  // ---- what a person has to do now
  function need(i) {
    const s = seats[i]; if (!s) return ''; if (phase === 'serve') return server === i ? 'serve' : ''; if (phase !== 'rally' || !f) return '';
    if (f.to === i) return f.dive === 2 ? '' : f.touch === 0 ? (f.dive ? 'dive' : 'dig') : f.touch === 1 ? 'set' : s.air || s.leap ? 'smash' : 'jump';
    if (f.touch === 2 && f.side === -s.side && f.front === i || f.kind === 'spike' && f.side === s.side && f.front === i && f.t < cross(f) + .1) return 'block'; return '';
  }
  const cross = g => g.T * clamp((K.x - g.a[0]) / (g.b[0] - g.a[0] || 1)), left = i => { const k = need(i); return !f || !k ? 9 : k === 'block' ? (f.kind === 'spike' ? cross(f) - f.t : f.T - f.t + .11) : f.T - f.t; };
  function swing(w, i, { ago = 0, wide = 1 } = {}) { // ago: seconds since the finger did it; wide: a little more time for who begins
    const s = seats[i]; if (!s) return ''; const k = need(i), W = { dir: clamp(w.dir || 0, -1, 1), power: clamp(w.power || 0), lift: clamp(w.lift || 0, -1, 1) }; if (!k) return ''; if (k === 'serve') { serve(s, W); return 'serve'; }
    const e = (-left(i) - ago) / (wide * (1 + .5 * help())); if (e < -SOON) { if (s.who === 'me') wild++; return ''; } if (s.whiff) return '';
    if (k === 'jump' || k === 'smash') { if (k === 'jump' && W.lift > .3 && e < -.08) { s.leap = 1; if (e > -JUMP) { up(s, 'jump'); on.tell({ w: 'j', i, a: 'jump' }); } return 'jump'; } if (W.lift > .3 && (s.air || s.leap)) return ''; }
    const real = judge(e), h = real === 'miss' && k !== 'block' && abs(e) < .6 ? help() : 0, how = h && R() < h * SAVE ? (e < 0 ? 'early' : 'late') : real; if (k === 'block') { if (W.lift < .25) return ''; s.whiff = 1; up(s, 'block'); on.tell({ w: 'j', i, a: 'block' }); on.judge(how, i, k); if (how !== 'miss') { s.wall = { q: how === 'perfect' ? 1 : WELL[how], n }; } return how; }
    if (k === 'dive') { const side = sign(uOf(s.side, f.b[2]) - uOf(s.side, s.z)); if (abs(W.dir) < .3 || sign(W.dir) !== side && abs(uOf(s.side, f.b[2]) - uOf(s.side, s.z)) > .7) { if (e > -NEARLY) { s.whiff = 1; teach(s, 'miss'); on.judge('miss', i, k); } return 'miss'; } }
    s.whiff = 1; if (s.who === 'me') idle = 0; teach(s, real); on.judge(how, i, k); if (how === 'miss') { say(s, 'whiff', .4); return how; } if (e >= 0) play(s, WELL[how], W, how); else f.swing = { q: WELL[how], w: W, how }; return how;
  }

  // ---- a point
  function point(win, why, tell = true) {
    if (phase === 'point' || phase === 'over') return; const ix = sideIx(win); score[ix]++; const long = strokes > 12, big = last?.kind === 'smash' && why === 'floor' || last?.kind === 'block' && why === 'floor' || dived >= n - 2 && dived > 0 || long; const e = { win, why, last, strokes, replay: big, score: [...score] }; phase = 'point'; T = 0; wait = big ? 4.3 : 2.0; turnOf[ix] ^= 1; server = base(win) + turnOf[ix]; if (foe() && host) lvl = clamp(lvl + (win === foe() ? -.02 : .015), .3, .95);
    for (const s of seats) { const g = s.side === win; say(s, g ? (s.i & 1 ? 'joy' : 'joy2') : s.i & 1 ? 'sad' : 'sad2', 1.9); } f = null; if (tell) on.tell({ w: 'm', win, why, sc: [...score], sv: server, n, big: big ? 1 : 0 }); on.point(e); const a = score[ix], b = score[1 - ix]; if (a >= TO && a - b >= AHEAD) { phase = 'over'; T = 0; if (foe() && host) lvl = clamp(lvl + (win === foe() ? -.06 : .08), .3, .95); on.over({ win, score: [...score], match }); }
  }
  let wait = 2; const ready = () => { phase = 'serve'; T = 0; strokes = 0; f = null; dived = -9; last = null; for (const s of seats) { s.air = s.y = 0; s.act = 'ready'; s.busy = 0; } ball.held = server; };
  function begin_(first = 0) { score[0] = score[1] = 0; match++; server = first; turnOf = [first & 1 && first < 2 ? 1 : 0, first > 2 ? 1 : 0]; best = 0; ready(); }

  // ---- where everybody goes
  function goal(s) {
    const S = s.side; if (phase === 'serve') return s.i === server ? [7.25, clamp(uOf(S, s.z), -1.6, 1.6)] : seats[server].side === S ? [2.2, s.i & 1 ? 1.4 : -1.4] : [4.3, s.i & 1 ? 1.75 : -1.75];
    if (!f) { if (phase === 'point' || phase === 'over') { const m = seats[other(s.i)]; return s.act.startsWith('joy') && s.at > .5 ? [(dOf(S, s.x) + dOf(S, m.x)) / 2, (uOf(S, s.z) + uOf(S, m.z)) / 2 + (s.i & 1 ? .42 : -.42)] : null; } return [3.6, s.i & 1 ? 1.7 : -1.7]; }
    if (f.to === s.i) { const d = dOf(S, f.b[0]), u = uOf(S, f.b[2]); if (f.touch === 2) return s.air ? [d + .18, u - .12] : f.T - f.t > .75 ? [d + 1.6, u - .3] : [d + .5, u - .15]; if (f.dive === 1) { const m = dOf(S, s.x), v = uOf(S, s.z), l = hypot(d - m, u - v) || 1, r = f.T - f.t < .3 ? 1.35 : 1.7; return l < r ? [m, v] : [d - (d - m) / l * r, u - (u - v) / l * r]; } return [d + (f.touch ? .12 : .42), u]; }
    if (f.side === S) return f.touch === 0 ? [2.4, s.i & 1 ? 1.2 : -1.2] : f.touch === 1 ? [2.9, uOf(S, s.z) > 0 ? 1.9 : -1.9] : [3.4, -uOf(S, f.b[2]) * .3]; // the partner makes room, then comes for the smash
    const hx = f.touch === 2 ? uOf(S, f.b[2]) : 0; if (s.i === f.front && f.touch >= 1) return [.62, f.touch === 2 ? clamp(hx, -2.8, 2.8) : (s.i & 1 ? .6 : -.6)]; return f.touch >= 1 ? [4.7, -hx * .25] : [3.7, s.i & 1 ? 1.6 : -1.6];
  }
  function walk(s, dt, stick) {
    s.at += dt; if (s.air) { s.jump += dt; const t = s.jump; s.y = max(0, HIGH * (1 - ((t - JUMP) / JUMP) ** 2)); if (t > JUMP * 2) { s.air = 0; s.y = 0; } } if (s.busy > 0 && (s.busy -= dt) <= 0) s.act = 'ready';
    const g = goal(s); let x = s.x, z = s.z, v = 3.4; if (g) [x, z] = at(s.side, max(.45, g[0]), g[1]); if (f?.to === s.i) v = f.touch === 2 ? 4.8 : RUN * 1.08; else if (f && f.front === s.i && f.touch === 2) v = 4.4; if (s.act === 'dive') { v = s.at < .3 ? 4.2 : 0; if (s.at < .3 && s.to) [x, z] = s.to; } else if (s.act.startsWith('sad') || s.act === 'whiff') v = 0; if (s.air) v = min(v, 1.6);
    let dx = x - s.x, dz = z - s.z; const l = hypot(dx, dz), want = min(v, l * 7); if (l > .02) { dx *= want / l; dz *= want / l; } else dx = dz = 0; if (stick && s.act !== 'dive' && !s.air && (stick.x || stick.z)) { const own = !f || f.to !== s.i, h = hypot(stick.x, stick.z); if (own && h > .5) { dx = stick.x * RUN; dz = stick.z * RUN; } else { dx += stick.x * 1.1; dz += stick.z * 1.1; } const m = hypot(dx, dz), c = RUN * 1.2; if (m > c) { dx *= c / m; dz *= c / m; } }
    const k = min(1, dt * 11); s.vx += (dx - s.vx) * k; s.vz += (dz - s.vz) * k; s.x += s.vx * dt; s.z += s.vz * dt; const d = clamp(dOf(s.side, s.x), .42, 8), u = clamp(uOf(s.side, s.z), -4.4, 4.4); [s.x, s.z] = at(s.side, d, u);
    const m = seats[other(s.i)], ex = s.x - m.x, ez = s.z - m.z, e = hypot(ex, ez), room = phase === 'point' || phase === 'over' ? .74 : .95; if (e < room) { const q = (room - e) * .5; s.x += (e > .01 ? ex / e : 0) * q; s.z += (e > .01 ? ez / e : s.i & 1 ? 1 : -1) * q; }
    const far = f?.to === s.i && f.T - f.t > .5 && hypot(s.vx, s.vz) > 2.4, pal = phase === 'point' && s.act.startsWith('joy') && s.at > .5, w = far ? atan2(s.vx, s.vz) : pal ? atan2(m.x - s.x, m.z - s.z) : s.act === 'dive' ? s.yaw : mixYaw(-s.side * PI / 2, atan2(ball.x - s.x, ball.z - s.z), .55), y = atan2(sin(w - s.yaw), cos(w - s.yaw)); s.yaw += y * min(1, dt * 9);
  }
  const mixYaw = (a, b, k) => a + atan2(sin(b - a), cos(b - a)) * k;

  function update(dt, stick = null) {
    dt = min(dt, .1); T += dt; { const k = Math.exp(-dt * 11); slip[0] *= k; slip[1] *= k; slip[2] *= k; } for (const s of seats) walk(s, dt, s.who === 'me' ? stick : null);
    if (phase === 'point' && T > wait) ready();
    if (phase === 'serve') { const s = seats[server], w = cos(s.yaw), v = sin(s.yaw); ball.x = s.x + v * .34 + w * .16; ball.z = s.z + w * .34 - v * .16; ball.y = gy(s.x, s.z) + 1.08; ball.held = server; const there = abs(dOf(s.side, s.x) - 7.25) < .6; if (mine(s) && (s.who === 'bot' ? T > 1.15 && there : T > 6) || !mine(s) && host && T > 9) serve(s, { dir: rnd(-.8, .8), power: s.who === 'bot' ? .25 + .5 * lvl : .1 }); return; }
    if (phase !== 'rally' || !f) { ball.y = max(gy(ball.x, ball.z) + .13, ball.y - dt * 5); return; }
    const s = seats[f.to], slow = f.t > f.T && s && human(s) && f.dive !== 2 ? .5 : 1; f.t += dt; if (f.t > f.T) fall += dt * slow; const t = min(f.t, f.T) + fall, k = t / f.T;
    ball.x = mix(f.a[0], f.b[0], k); ball.z = mix(f.a[2], f.b[2], k); ball.y = mix(f.a[1], f.b[1], k) + 4 * f.up * k * (1 - k); if (f.up < .3 && k > 1) ball.y -= fall * 1.4; if (f.net && k > 1) { ball.x = f.b[0] + f.side * min(.5, fall * .8); ball.z = f.b[2]; ball.y = f.b[1] - 4.9 * fall * fall; } ball.spin += dt * (f.hard ? 16 : 6);
    // the figures jump in time, and throw themselves
    if (s && f.touch === 2 && !s.air && f.t > f.T - JUMP && (s.who === 'bot' || s.leap)) { up(s, 'jump'); if (s.who === 'me') on.tell({ w: 'j', i: s.i, a: 'jump' }); } if (s && f.dive === 1 && s.act !== 'dive' && f.t > f.T - .24 && (f.swing || f.plan?.ok)) { say(s, 'dive', 1.15); lunge(s); }
    if (f.kind === 'spike' && f.t >= cross(f) && !f.past) { f.past = 1; const b = seats[f.front]; if (f.stop && mine(b)) return stopped(b, f.stop.q); if (b && b.wall && b.wall.n >= n - 1 && mine(b)) { const q = b.wall.q; b.wall = null; if (q > .5 && abs(b.z - ball.z) < 1.25) return stopped(b, q); } }
    if (s && f.t >= f.T && mine(s)) { if (f.swing) { const w = f.swing; return play(s, w.q, w.w, w.how); } if (f.plan?.ok) { ball.x = f.b[0]; ball.y = f.b[1]; ball.z = f.b[2]; const w = f.touch === 2 ? choose(s) : { dir: f.touch === 1 ? clamp(uOf(s.side, seats[other(s.i)].z) + rnd(-1.2, 1.2), -2.8, 2.8) : rnd(-.6, .6), power: .4, lift: 0 }; return play(s, f.plan.q, w, 'good'); }
      if (human(s) && f.touch === 2 && s.air && f.t > f.T + .12 && !s.whiff) return play(s, .4, { dir: 0, power: .3, lift: 1 }, 'good'); // you jumped and did nothing: it drops softly over
    }
    if (s && s.who === 'me' && !s.whiff && !f.swing && f.dive < 2 && f.t > f.T + .16 && f.luck == null) { const h = help(); f.luck = h > 0 && R() < h * SAVE; if (f.luck) { idle++; teach(s, 'miss'); return play(s, .38, { dir: 0, power: .2, lift: 1 }, 'late'); } }
    if (ball.y <= gy(ball.x, ball.z) + .13) { ball.y = gy(ball.x, ball.z) + .13; const decide = s ? mine(s) : host; if (s && s.who === 'me' && !s.whiff && f.dive < 2 && !f.shy) { f.shy = 1; idle++; teach(s, 'miss'); } if (decide || host && (silent += dt) > 1.2) return point(f.net ? -f.side : f.out ? f.side : -f.side, f.net ? 'net' : f.out ? 'out' : 'floor'); }
  }
  function lunge(s) { const l = hypot(f.b[0] - s.x, f.b[2] - s.z) || 1, r = max(0, l - 1.5); s.to = [s.x + (f.b[0] - s.x) / l * r, s.z + (f.b[2] - s.z) / l * r]; s.yaw = atan2(f.b[0] - s.x, f.b[2] - s.z); }

  // ---- another phone
  function hear(m, late = 0) { // late: seconds ago
    if (m.w === 't') { if (m.n <= n && phase === 'rally') return false; const was = [ball.x, ball.y, ball.z]; n = m.n; strokes = m.st; poss = m.ps; f = unpack(m.f); f.n = n; const by = seats[f.by]; ball.x = f.a[0]; ball.y = f.a[1]; ball.z = f.a[2]; if (by) { const k = { serve: 'serve', dig: 'dig', set: 'set', spike: 'smash', over: by.air ? 'tip' : 'dig', stuff: 'block', free: 'block', net: 'smash' }[f.kind]; if (by.act !== 'dive') say(by, k, .5); last = { i: by.i, kind: k, q: f.well }; best = max(best, strokes); on.touch({ i: by.i, kind: k, q: f.well, hard: f.hard ? f.well : 0, x: f.a[0], y: f.a[1], z: f.a[2] }); }
      begin(); f.t = min(late, f.T); { const k = f.t / f.T; for (let i = 0; i < 3; i++) slip[i] = was[i] - mix(f.a[i], f.b[i], k); slip[1] -= 4 * f.up * k * (1 - k); } if (f.kind === 'spike') wall(f); return true; }
    if (m.w === 'j') { const s = seats[m.i]; if (s && !mine(s)) up(s, m.a); return true; }
    if (m.w === 'm') { if (phase === 'point' || phase === 'over') { score[0] = m.sc[0]; score[1] = m.sc[1]; server = m.sv; return true; } const a = m.win < 0 ? 0 : 1; score[0] = m.sc[0]; score[1] = m.sc[1]; score[a]--; phase = 'rally'; point(m.win, m.why, false); server = m.sv; return true; }
    if (m.w === 'a') { if (phase === 'over') begin_(m.sv); return true; }
    if (m.w === 's') { if (m.ma === match && m.n < n && silent < 2.5) return false; if (m.ma === match && m.n === n && m.ph === phase && (!f || !m.f || m.f[0] === f.by)) { score[0] = m.sc[0]; score[1] = m.sc[1]; server = m.sv; lvl = m.lv; return true; } score[0] = m.sc[0]; score[1] = m.sc[1]; server = m.sv; n = m.n; match = m.ma; lvl = m.lv; strokes = m.st; poss = m.ps; if (m.ph === 'rally' && m.f) { f = unpack(m.f); f.n = n; begin(); f.t = min(f.T, m.t + late); } else { f = null; phase = m.ph; T = m.t + late; if (phase === 'point') wait = m.t + 2; } return true; }
  }
  const V = {
    seats, ball, slip, score, on, need, left, swing, update, hear, at, dOf, uOf, cross, get flight() { return f; }, get phase() { return phase; }, get T() { return T; }, get server() { return server; }, get strokes() { return strokes; }, get best() { return best; }, get last() { return last; }, get level() { return lvl; }, get ease() { return ease; }, get help() { return help(); }, set level(v) { lvl = clamp(v, .3, .95); }, get host() { return host; }, set host(v) { if (v && !host && f && seats[f.to]?.who === 'bot' && !f.plan) { host = true; f.plan = { ok: f.dive < 2 && R() < .9, q: .7 }; } host = v; }, get n() { return n; }, get match() { return match; }, get wait() { return wait; },
    state: () => ({ w: 's', sc: [...score], sv: server, n, ma: match, lv: Math.round(lvl * 100) / 100, st: strokes, ps: poss, ph: phase, t: Math.round((f ? min(f.t, f.T) : T) * 1000) / 1000, f: f ? pack(f) : 0 }),
    start(first = 0) { begin_(first); }, again() { if (phase !== 'over') return; const s = score[0] > score[1] ? 0 : 2; begin_(s); on.tell({ w: 'a', sv: s }); }, skip() { if (phase === 'point' && T > .5) wait = min(wait, T); },
    sit(i, who) { const s = seats[i]; if (s.who !== who) { s.who = who; s.whiff = 0; s.wall = null; if (f?.to === i) f.plan = null; } return s; }, stand(i) { const s = seats[i]; s.who = 'bot'; s.wall = null; if (f?.to === i && host) f.plan = { ok: f.dive < 2 && R() < .8, q: .6 }; return s; },
  };
  return V;
}
