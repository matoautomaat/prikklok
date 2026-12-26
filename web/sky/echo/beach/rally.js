// Coral Beach: the game over the net. Only numbers, so a test can play it. Two pairs; the ball always goes to somebody, and somebody always gets there, now and then with a dive.
// You join by walking onto the court: then the ball comes softly to you when it is on your side. Tap when it is there. You miss: your partner saves it. Nobody counts who wins,
// only how long the ball stays up while you play: "12 in a row!".
//   const G = createRally({ court, ground })   G.players G.ball G.row    G.update(dt, me, mates)    G.mine 0..1 how near the ball is to you, or -1    G.hit() your tap    G.on = { touch, row, drop, join }
const { sin, abs, min, max, hypot, atan2, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const ROOM = .95, LATE = .24, WINDOW = .5, REACH = 1.9, HEAD = 1.5; // seconds before the ball is there in which a tap counts; metres you may stand off; how high it is hit
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export function createRally({ court: K, ground = () => 0, seed = 4711 }) {
  const R = dice(seed), home = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [K.x + a * K.hx * .55, K.z + b * K.hz * .5]), players = home.map(([x, z], i) => ({ i, side: i < 2 ? -1 : 1, x, z, yaw: i < 2 ? PI / 2 : -PI / 2, act: '', dive: 0, cheer: 0, five: 0 }));
  const ball = { x: K.x, y: 2, z: K.z, held: 0 }, f = { on: false, t: 0, T: 1, a: [0, 0, 0], b: [0, 0, 0], up: 1, to: 0, kind: '' }, on = { touch() {}, row() {}, drop() {}, join() {} };
  let touches = 0, side = -1, row = 0, best = 0, wait = 1, tapped = 0, inside = false, mySide = 0, guests = [], rolled = 0;
  const y0 = (x, z) => ground(x, z), on_ = q => abs(q.x - K.x) < K.hx + .4 && abs(q.z - K.z) < K.hz + .5, sideOf = q => (q.x < K.x ? -1 : 1);
  // the ball goes from where it is to somebody: 'me', a guest, or the number of a player
  function send(to, x, z, up, T, kind) { f.on = true; f.t = 0; f.T = T; f.a = [ball.x, ball.y, ball.z]; f.b = [x, y0(x, z) + HEAD * (kind === 'low' ? .55 : 1), z]; f.up = up; f.to = to; f.kind = kind; tapped = 0; }
  const spot = s => [K.x + s * K.hx * (.32 + .5 * R()), K.z + (R() * 2 - 1) * K.hz * .72];
  function whom(s, last) { // who of this side gets it: you in every second touch, else the nearer one who did not touch it last
    if (inside && mySide === s && last !== 'me' && touches < 2) return 'me'; const v = guests.findIndex(q => q.side === s); if (v >= 0 && last !== 'g' + v && R() < .5) return 'g' + v; const two = players.filter(p => p.side === s && p.i !== last); return two.length > 1 ? two[R() < .5 ? 0 : 1].i : two[0].i;
  }
  function pass(last) { // after a touch: again on this side, or over the net
    touches++; const over = touches >= 3 || touches === 2 && R() < .5 || touches === 1 && last === 'me' && R() < .35; if (over) { side = -side; touches = 0; const to = whom(side, null), hard = R() < .28 && to !== 'me' && last !== 'me'; if (hard && !inside && typeof last === 'number') { players[last].five = players[last ^ 1].five = 2.6; } /* a good one: the two give each other a high five */ go(to, hard ? 'low' : 'over', hard ? 1.25 : 1.75); } else go(whom(side, last), 'set', 1.55);
  }
  function go(to, kind, T) { let x, z; if (to === 'me') { x = guest0.x; z = guest0.z; T += .45; } else if (typeof to === 'string') { const q = guests[+to.slice(1)]; x = q.x; z = q.z; } else { [x, z] = spot(side); if (kind === 'low') { x = K.x + side * K.hx * .85; } } send(to, x, z, kind === 'low' ? 1.2 : kind === 'over' ? 2.6 : 2.2, T, kind); }
  let guest0 = { x: 0, z: 0 };
  function touched(to) { // the ball is where it had to be
    ball.x = f.b[0]; ball.y = f.b[1]; ball.z = f.b[2]; f.on = false;
    if (to === 'me') { const near = hypot(guest0.x - f.b[0], guest0.z - f.b[2]); if (tapped && near < REACH + .6) { on.touch('me', ball); count(); return pass('me'); } // your partner saves it, low and just in time
      const p = players.filter(q => q.side === side).sort((a, b) => hypot(a.x - ball.x, a.z - ball.z) - hypot(b.x - ball.x, b.z - ball.z))[0]; if (row) on.drop(row); row = 0; p.act = 'bdive'; p.dive = 1.4; { const z = p.z < ball.z ? -1 : 1; p.x = ball.x + side * .5; p.z = ball.z + z * 1.25; p.yaw = atan2(ball.x - p.x, ball.z - p.z); } on.touch('save', ball); return pass(p.i); }
    if (typeof to === 'string') { on.touch(to, ball); count(); return pass(to); }
    const p = players[to], far = hypot(p.x - ball.x, p.z - ball.z), d = f.kind === 'low' || far > 1.1; p.act = d ? 'bdive' : touches >= 2 ? 'bspike' : touches === 1 ? 'bset' : 'bbump'; if (d) p.dive = 1.4; on.touch(p.act, ball); count(); pass(to);
  }
  function count() { if (!inside) { row = 0; return; } row++; if (row > best) best = row; if (row === 6 || row === 12 || row > 12 && row % 10 === 0) { on.row(row); for (const p of players) p.cheer = 1; } }
  const G = {
    players, ball, flight: f, on, get row() { return row; }, get best() { return best; }, get inside() { return inside; }, get mine() { return f.on && f.to === 'me' ? f.t / f.T : -1; }, get dir() { return atan2(ball.x - guest0.x, ball.z - guest0.z); }, get left() { return f.on && f.to === 'me' ? f.T - f.t : 9; }, get spot() { return f.b; },
    hit() { if (!f.on || f.to !== 'me' || f.T - f.t > WINDOW + .35) return false; tapped = 1; return true; }, // a little early is fine: the ball decides when
    update(dt, me = { x: 1e6, z: 1e6 }, mates = []) {
      const was = inside; inside = on_(me) && abs((me.y ?? 0) - y0(me.x, me.z)) < 1.4; guest0 = me; mySide = sideOf(me); if (inside !== was) { row = 0; on.join(inside); if (!inside && f.on && f.to === 'me') f.to = players.find(p => p.side === side).i; }
      guests = mates.filter(on_).map(q => ({ ...q, side: sideOf(q) }));
      if (!f.on) { if ((wait -= dt) > 0) { ball.y = max(ball.y - dt * 3, y0(ball.x, ball.z) + .13); } else { wait = 0; const p = players[side < 0 ? 0 : 2]; ball.x = p.x; ball.z = p.z; ball.y = 1.4; p.act = 'bspike'; side = -side; touches = 0; go(whom(side, null), 'over', 1.9); } }
      else {
        f.t += dt; if (f.to === 'me') { const k = .5; if (f.t < f.T - k) { const u = min(1, dt * 1.6), dx = me.x - f.b[0], dz = me.z - f.b[2]; if (hypot(dx, dz) < 3.2) { f.b[0] += dx * u; f.b[2] += dz * u; f.b[1] = y0(f.b[0], f.b[2]) + HEAD; } } } // it comes softly to you, also when you walk
        if (typeof f.to === 'string' && f.to !== 'me' && !guests[+f.to.slice(1)]) f.to = players.find(p => p.side === side).i;
        if (f.t >= f.T && (f.to !== 'me' || tapped || f.t > f.T + LATE)) touched(f.to); else { const k = min(1, f.t / f.T); if (f.t > f.T) { f.b[1] = max(y0(f.b[0], f.b[2]) + .2, f.b[1] - dt * 4); } ball.x = f.a[0] + (f.b[0] - f.a[0]) * k; ball.z = f.a[2] + (f.b[2] - f.a[2]) * k; ball.y = f.a[1] + (f.b[1] - f.a[1]) * k + 4 * f.up * k * (1 - k); }
      }
      // everybody walks to where he has to be; the partner makes room for you
      for (const p of players) {
        if (p.dive > 0) { p.dive -= dt; p.five = 0; continue; } let [x, z] = home[p.i], v = 2.4; const pal = players[p.i ^ 1]; if (p.five > 0 && (inside || f.on && (f.to === p.i || f.to === pal.i) || pal.dive > 0)) p.five = pal.five = 0; if (f.on && f.to === p.i) { x = f.b[0] - p.side * -.35; z = f.b[2]; v = max(3, hypot(x - p.x, z - p.z) / max(.12, f.T - f.t - .25)); v = min(v, 5.2); } else if (inside && p.side === mySide) { const q = players[p.i ^ 1], d = home[p.i], e = home[q.i], first = hypot(me.x - d[0], me.z - d[1]) < hypot(me.x - e[0], me.z - e[1]); if (first) { x = K.x + p.side * K.hx * .9; z = d[1] < K.z ? K.z - K.hz * .85 : K.z + K.hz * .85; } }
        x = p.side < 0 ? min(x, K.x - .7) : max(x, K.x + .7); if (p.five > 0) { x = (p.x + pal.x) / 2 + (p.x < pal.x ? -.1 : .1); z = (p.z + pal.z) / 2 + (p.z < pal.z ? -.48 : .48); v = 3; } if (p.rest > 0) { p.rest -= dt; if (f.on && f.to === p.i) p.rest = 0; else { x = p.x; z = p.z; } } const dx = x - p.x, dz = z - p.z, l = hypot(dx, dz), s = min(l, v * dt); if (l > .03) { p.x += dx / l * s; p.z += dz / l * s; } const to = p.five > 0 || p.rest > 0 ? pal : ball, want = atan2(to.x - p.x, to.z - p.z), d = atan2(sin(want - p.yaw), Math.cos(want - p.yaw)); p.yaw += d * min(1, dt * 6); if (p.cheer) { p.cheer = 0; if (f.to !== p.i) p.act = 'cheer'; }
      }
      for (const p of players) if (p.five > 0) { const pal = players[p.i ^ 1]; p.five -= dt; if (p.i < pal.i && p.five > 0 && hypot(p.x - pal.x, p.z - pal.z) < 1.12 && hypot(p.x - pal.x, p.z - pal.z) > .8) { p.act = pal.act = 'mhigh'; p.five = pal.five = 0; p.rest = pal.rest = .9; } }
      // nobody walks or dives through a guest
      for (const p of players) for (const q of [me, ...guests]) { const dx = p.x - q.x, dz = p.z - q.z, l = hypot(dx, dz); if (l < ROOM) { const u = l > .01 ? dx / l : 0, v = l > .01 ? dz / l : 1; p.x = q.x + u * ROOM; p.z = q.z + v * ROOM; p.x = p.side < 0 ? min(p.x, K.x - .4) : max(p.x, K.x + .4); } }
    },
  };
  return G;
}
