// Who works in The Dancing Ladle and who sits there: fifteen people in one drawing (echo/village_body.js, made by art/sky/hotpot_staff.py).
//   const S = await createStaff({ w, clock })     S.P.h1 .. h7, q1 .. q8     S.update(dt, { me, inside, night, near })     S.beat now, in beats of the dance
//   S.go(a, b, yaw, then)     the one who serves walks there, then() when there     S.back()     S.hold(side, how)     S.act(who, f)  somebody does something else for a while: f(P, g, t, dt) -> false when done
//   S.palm(P, side, out)      where a hand is now, in the world
import { createBodies, G } from '../village_body.js';
import { breather } from '../crowd_pack.js';
import { beatOf, clear, fresh } from '../dances.js';
import { CHEF, DANCERS, FLOOR, HOST, PLAZA, SEAT, SEATS, YAW, at, back } from '../../places/hotpot_plan.js';
import { LADLE } from './dance.js';
const { sin, cos, PI, hypot, atan2, max, min, abs, floor, sign } = Math, clamp = (v, a, b) => max(a, min(b, v)), wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const CREW = ['h3', 'h4', 'h6', 'h7'], GUESTS = [['q1', 't2.0'], ['q2', 't2.2'], ['q3', 't4.1'], ['q4', 't4.3'], ['q5', 't3.0'], ['q6', 't3.2'], ['q7', 't2.3'], ['q8', 't4.0']], LATE = .13; // LATE: seconds that a body is behind its goals: it asks the dance that much earlier
// the line in the aisle beside a table, the leader in front; s: which side of the house, b: the table's. Free of the desk, the bar and the counter
export const lineAt = (s, b, i) => [s * (2.65 - .3 * i), clamp(b, 5.1, 10.2) + (i - 1.5) * 1.1];
const HOME = at(3.9, 11.4), ROUND = [[3.9, 11.4], [3.6, 7.1], [3.9, 3.6], [3.6, 7.1], [3.9, 11.4], [-3.9, 11.2], [-3.7, 7.3], [-3.9, 11.2]].map(q => at(...q));
// a pose of dances.js on one of these bodies
export function onto(P, D, yaw) {
  const g = P.g; g[G.hx] = D.x; g[G.hy] = D.y; g[G.hz] = D.z; g[G.hf] = D.tip; g[G.ht] = D.turn; g[G.ho] = D.lean; g[G.lean] = D.chest[0]; g[G.twist] = D.chest[1]; g[G.side] = D.chest[2]; g[G.yaw] = D.head[1] + D.turn + D.chest[1]; g[G.down] = D.head[0]; g[G.over] = D.head[2]; P.yaw = yaw + D.spin;
  for (const [s, h, m] of [['L', D.L, 1], ['R', D.R, -1]]) P.hand(s, h[0] * m, h[1] + D.y, h[2], h[1] > 1.3 ? 'open' : 'fist', h[1] > 1.3 ? .2 : .9); [D.l, D.r].forEach((f, i) => { const o = P.foot[i] ||= new Float64Array(8); o[0] = f[0]; o[1] = f[1]; o[2] = f[2]; o[3] = i ? -.14 : .14; o[4] = f[3]; o[5] = i ? -.12 : .12; o[6] = 0; o[7] = 1; });
}
export async function createStaff({ w, clock }) {
  const ids = ['h1', 'h2', 'h5', ...CREW, ...GUESTS.map(q => q[0])], B = await createBodies(w.look, ids.map(id => ({ id, with: [], gait: {} })), { pack: 'hotpot', breath: breather(), ground: (x, z, y) => y - .25 /* asked from a little above: every floor here is flat */ }), P = Object.fromEntries(ids.map((id, i) => [id, B.all[i]])), D = fresh(), acts = {}, away = {};
  let T = 0, walk = null, leg = 0, rest = 2, seen = true, off = 0; B.group.name = 'hotpot people';
  const stand = (p, [x, z], y, yaw) => { p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.on = true; p.hidden = false; p.quick = 1.25; p.goals(); p.snap(); };
  stand(P.h1, at(...HOST), FLOOR, -YAW); stand(P.h2, HOME, FLOOR, YAW); stand(P.h5, at(...CHEF), FLOOR, -YAW); CREW.forEach((id, i) => { stand(P[id], at(...DANCERS[i]), PLAZA.y, -YAW); P[id].quick = 2.1; P[id].calm = 1.7; P[id].arc = 0; });
  for (const [id, s] of GUESTS) { const q = SEATS.find(v => v.id === s), p = P[id]; stand(p, at(q.a, q.b), FLOOR, q.yaw); p.sit = q; }
  const face = (p, dt, x, z, v = 3) => { const to = atan2(x - p.x, z - p.z); p.yaw = wrap(p.yaw + clamp(wrap(to - p.yaw), -v * dt, v * dt)); return abs(wrap(to - p.yaw)); };
  const look = (p, x, y, z) => { const d = hypot(x - p.x, z - p.z), a = clamp(wrap(atan2(x - p.x, z - p.z) - p.yaw), -1.1, 1.1); p.g[G.yaw] = a; p.g[G.down] = clamp(-atan2(y - p.y - 1.45, d), -.4, .45); p.g[G.twist] = a * .2; };
  const talk = (p, dt) => { if (!(p.talk > 0)) return; p.talk -= dt; p.g[G.tx] = .8; p.g[G.ty] = max(0, .45 + .4 * sin(T * 13 + p.i)) * (sin(T * 4.1) > -.6 ? 1 : 0); };
  const basic = p => { p.goals(); p.foot[0] = p.foot[1] = null; p.toes = .3; p.g[G.brow] = .5; p.g[G.sx] = 1.25; p.g[G.lean] = .01; };
  function host(p, dt, me) { basic(p); const d = hypot(me.x - p.x, me.z - p.z); if (d < 9) look(p, me.x, me.y + 1.5, me.z); if (p.wave > 0) { p.wave -= dt; const k = sin(p.wave * 10); p.hand('R', .30 + .05 * k, 1.50, .14, 'wave'); p.g[G.joy] = 1; } else if (p.show > 0) { p.show -= dt; p.hand('L', .42, 1.14, .24, 'open'); p.hand('R', -.02, 1, .2, 'fold'); } else { p.hand('L', -.02, 1.0, .19, 'fold'); p.hand('R', -.03, 1.03, .21, 'fold'); } talk(p, dt); }
  function cook(p, dt) { basic(p); const k = sin(T * 3.1), j = cos(T * 3.1); p.g[G.lean] = .18 + .05 * k; p.g[G.down] = .45; p.hand('L', .13 + .02 * j, 1.05 + .03 * max(0, k), .42 + .07 * k, 'fist'); p.hand('R', .13 - .02 * j, 1.05 + .03 * max(0, -k), .42 + .07 * k, 'fist'); }
  function serve(p, dt, me) {
    basic(p); const go = walk?.to || (rest > 0 ? null : ROUND[leg]); rest -= dt; off -= dt; const d = go ? hypot(go[0] - p.x, go[1] - p.z) : 0;
    if (go && d > (walk?.pass ? .45 : .12)) { const a = face(p, dt, go[0], go[1], 4.5), mx = me.x - p.x, mz = me.z - p.z, md = hypot(mx, mz), stop = md < .95 && (mx * (go[0] - p.x) + mz * (go[1] - p.z)) > 0 && !walk && !(off > 0) /* you stand in the way: first you */, v = stop ? 0 : min(walk ? 2.3 : 1.15, walk?.pass ? 9 : d * 2.4 + .2) * (a > .9 ? .25 : 1) * dt; p.x += (go[0] - p.x) / d * min(v, d); p.z += (go[1] - p.z) / d * min(v, d); p.hand('L', .2, 1.12, .3, 'tray'); p.hand('R', .2, 1.12, .3, 'tray'); return talk(p, dt); }
    if (walk) { if (walk.yaw !== undefined) { const a = wrap(walk.yaw - p.yaw); p.yaw = wrap(p.yaw + clamp(a, -4 * dt, 4 * dt)); } if (walk.then) { const f = walk.then, was = walk; walk.then = null; f(); if (walk !== was) return talk(p, dt); } look(p, me.x, me.y + 1.1, me.z); p.hand('L', .2, 1.02, .3, 'give'); p.hand('R', .2, 1.02, .3, 'give'); return talk(p, dt); }
    if (go) { leg = (leg + 1) % ROUND.length; rest = leg === 0 ? 5 : 1.6; } p.hand('L', -.02, 1.0, .19, 'fold'); p.hand('R', -.03, 1.03, .21, 'fold'); if (hypot(me.x - p.x, me.z - p.z) < 5) look(p, me.x, me.y + 1.4, me.z);
  }
  function guest(p, dt) { // they eat, tell each other something and laugh
    basic(p); const g = p.g, s = p.size, u = T * .25 + p.i * .37, n = floor(u), f = u - n, k = (n * 7 + p.i * 3) % 4; g[G.sit] = 1; g[G.hy] = (SEAT.h + .07) / s + p.sitH - p.hip0; g[G.hz] = -.04; g[G.lean] = .10; g[G.hf] = -.04; p.toes = .36; p.g[G.sx] = 1.35;
    p.hand('L', .17, .86 / s, .34, 'table'); p.hand('R', .17, .88 / s, .36, 'sticks'); if (k < 2) { const m = sm(f * 5 - .6) * (1 - sm(f * 5 - 2.2)), r = p.mouth; p.hand('R', .17 + (-r[0] - .17) * m * .7, (.88 / s) * (1 - m) + (r[1] - .05) * m, .36 + (r[2] + .07 - .36) * m, m > .4 ? 'bite' : 'sticks'); g[G.down] = .3 - .2 * m; } else if (k === 2) { const m = sin(PI * f); g[G.tx] = .8; g[G.ty] = max(0, .5 * sin(T * 12 + p.i)) * (m > .2 ? 1 : 0); p.hand('L', .24, .86 / s + .26 * m, .28, 'tell'); } else { g[G.joy] = 1; g[G.sx] = 1.5; g[G.lean] = .02; g[G.down] = -.12 * sin(PI * f); }
  }
  // the crew: before the door, or in your aisle when you sit (api.line). They dance all the way there and back
  const where = CREW.map(() => ({ way: [], line: null })); function crew(p, i, dt) {
    const o = where[i], L = api.line; if (o.line !== L) { const was = back(p.x, p.z), goal = L ? lineAt(L.s, L.b, i) : DANCERS[i], side = L ? L.s : sign(was[0]) || 1, hall = [[side * 1.25, 3.4], [0, 1], [0, -1.6]]; o.way = L ? [...(was[1] < 2 ? [...hall].reverse() : []), goal] : [...(was[1] > 0 ? hall : []), goal]; o.line = L; if (!L && !seen) o.way = [goal]; }
    const q = o.way[0]; if (q) { const [x, z] = at(...q), d = hypot(x - p.x, z - p.z), last = o.way.length < 2, v = min(2.4 - .18 * i, last ? d * 3 + .1 : 9) * dt; if (d < (last ? .03 : .3)) o.way.shift(); else { p.x += (x - p.x) / d * min(v, d); p.z += (z - p.z) / d * min(v, d); } o.to = d > .5 ? atan2(x - p.x, z - p.z) : null; } else o.to = null;
    const in_ = back(p.x, p.z)[1] > -.6; p.y += ((in_ ? FLOOR : PLAZA.y) - p.y) * min(1, dt * 12); const yaw = o.to ?? (L ? L.s > 0 ? PI : 0 : -YAW); o.yaw = wrap((o.yaw ?? -YAW) + clamp(wrap(yaw - (o.yaw ?? -YAW)), -5 * dt, 5 * dt)); return in_;
  }
  const api = {
    line: null, step: null /* () => beat: another tune than that of the dance */, get lined() { return !!api.line && where.every(o => o.line === api.line && !o.way.length); },
    group: B.group, P, GUESTS, get beat() { return beatOf(LADLE, clock()); }, get walking() { return !!walk; }, talk(id, s) { if (P[id]) P[id].talk = s; },
    way(p, a, b) { const [pa, pb] = back(p.x, p.z), lane = v => (v < 0 ? -3.7 : 3.7), way = []; if ((pa < 0) !== (a < 0)) { const over = pb + b > 15 ? 10.9 : 4.1; way.push([lane(pa), over], [lane(a), over]); } if (Math.abs(pb - b) > 1.2) way.unshift([lane(pa), way[0]?.[1] ?? pb]); if (Math.abs(a) > 4) way.push([lane(a), b]); way.push([a, b]); return way; },
    // anybody of the house goes somewhere along these points and waits there until he has something else to do; home: back to his own place and work
    send(id, pts, yaw, then) { const p = P[id], l = pts.map(q => at(...q)); api.act(id, (q, g, t, dt) => { const go = l[0]; if (go) { const d = hypot(go[0] - p.x, go[1] - p.z); if (d < (l.length > 1 ? .4 : .1)) l.shift(); else { const e = face(p, dt, go[0], go[1], 5), v = min(2.3, l.length > 1 ? 9 : d * 2.6 + .2) * (e > .9 ? .25 : 1) * dt; p.x += (go[0] - p.x) / d * min(v, d); p.z += (go[1] - p.z) / d * min(v, d); } P[id].hang('L'); P[id].hang('R'); return true; } const r = wrap(yaw - p.yaw); p.yaw = wrap(p.yaw + clamp(r, -4.5 * dt, 4.5 * dt)); p.hand('L', -.02, 1, .19, 'fold'); p.hand('R', -.03, 1.03, .21, 'fold'); if (then && Math.abs(r) < .25) { const f = then; then = null; f(); } return true; }); },
    home(id, pts = null) { const q = id === 'h5' ? CHEF : HOST, p = P[id]; p.quick = 1.25; p.calm = 1; p.arc = 1; p.air = 0; p.y = FLOOR; api.send(id, pts ? [...pts, q] : api.way(p, ...q), -YAW, () => api.act(id, null)); },
    // she goes round the sauce bar and the counter: along the lane of her side, over to the other one before or behind the bar. a, b: metres of the house
    go(a, b, yaw, then) { const way = api.way(P.h2, a, b); const step = () => { const q = at(...way.shift()); walk = { to: q, pass: way.length > 0, yaw: way.length ? undefined : yaw, then: way.length ? step : then }; }; step(); }, back() { walk = null; rest = 0; leg = 0; off = 5; /* away from your table, past your knees */ }, act(id, f) { if (f) { acts[id] = f; P[id].actT = 0; } else delete acts[id]; }, acting: id => !!acts[id],
    palm(p, side, o = [0, 0, 0]) { const c = p.c, i = side === 'R' ? G.R : G.L, s = p.size, x = c[i] * s, y = c[i + 1] * s, z = c[i + 2] * s, a = cos(p.yaw), b = sin(p.yaw); o[0] = p.x + x * a + z * b; o[1] = p.y + y; o[2] = p.z - x * b + z * a; return o; },
    show(id, on) { if (on) delete away[id]; else away[id] = 1; },
    update(dt, { me, inside, night = 0 }) {
      T += dt; const eye = w.camera.position, far = hypot(eye.x - P.h3.x, eye.z - P.h3.z); seen = inside || far < 75; B.group.visible = seen; if (!seen) return;
      for (const id of ids) { const p = P[id], out = CREW.includes(id); p.on = !away[id] && (out || inside || far < 30); p.hidden = !p.on || id === 'h5' && !acts.h5 && hypot(eye.x - p.x, eye.z - p.z) < 1.5 /* the lens may come behind the counter: not into his hat */; if (!p.on) continue; p.room = out && !(back(p.x, p.z)[1] > 0) ? 0 : 1;
        if (acts[id]) { p.actT += dt; basic(p); const f = acts[id]; if (f(p, p.g, p.actT, dt) === false && acts[id] === f) delete acts[id]; talk(p, dt); continue; }
        if (out) { const i = CREW.indexOf(id); crew(p, i, dt); const own = api.step?.(), b = own >= 0 ? (own + LATE * 2) % 16 : beatOf(LADLE, clock() + LATE * 1000); clear(D); LADLE.pose(b, D); p.goals(); p.toes = .3; onto(p, D, where[i].yaw); p.g[G.sx] = 1.5; p.g[G.sy] = 1.1; p.g[G.joy] = b > 11 && b < 14 ? 1 : 0; talk(p, dt); } else if (id === 'h1') host(p, dt, me); else if (id === 'h5') cook(p, dt); else if (id === 'h2') serve(p, dt, me); else guest(p, dt); }
      B.light?.(inside ? .35 : night); B.update(dt, eye, () => true, true);
    },
    dispose() { B.group.removeFromParent(); B.dispose(); },
  }; w.scene.add(B.group); return api;
}
