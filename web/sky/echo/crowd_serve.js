// CHEN'S GARDEN: the servers. Four of them: who comes to you, who brings it, where it comes from. What they do with their hands is here too.
//   crowd.call(seatId)  -> promise 'greeted': somebody is there with a bow, and pours tea (called while you pull your chair)
//   crowd.order(seatId, kind) -> promise true: the dish stands before you      crowd.done(seatId): you go; it is cleared
// One of them (the host) stays near you as long as you walk about, with a pot of tea on the tray; when you sit down another one goes at once to
// the nearest place where dishes are kept warm (resto_station.js), so that he only has to take it and come. Guests wait for you, never the other
// way round. Nobody is ever put somewhere: they walk, all of it. A net (14 s) lets a dish appear when all else fails; S.late counts it.
import { G } from './crowd_body.js';
import { STATIONS } from './resto_station.js';

const { sin, cos, max, min, abs, PI, hypot, atan2, floor } = Math, R = Math.random, some = l => l[floor(R() * l.length)], wrap = a => a - PI * 2 * Math.round(a / (PI * 2)), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)), rnd = (a, b) => a + R() * (b - a), bump = k => sin(clamp(k, 0, 1) * PI);
// open floor, off the ways of who serves: from one of these every chair is near
const WAITS = [[-3.0, 6.4], [-2.6, -6.4], [-13.0, 8.4], [-9.0, 3.2], [-8.6, -2.0], [-15.4, 15.2], [-8.6, 9.2], [-10.6, 15.2], [-10.6, -6.0], [-2.6, -10.0], [-3.0, 10.0], [-3.0, -1.6], [-13.8, 4.4], [-7.4, 14.0], [-14.2, 17.6], [-7.4, 0.0], [-14.2, 19.8], [-11.6, 21.4]];
export const FAST = 1.95, NET = 14; // m/s; s

export function createServe(X) {
  const { B, me, plan, way, seat, used, held, jobs, dishOf, dish, hot, local, plateAt, eyesAt, eyesOn, eyesMe, smile, calm, carry, laden, arms, during, call, face, walk, nodStep, run, soon, start, home, leave, parties, servers, junior, TABLE_H, TRAY, ENTRY, station, seen, inn, group } = X;
  const { FLOOR, BAR, DOORS } = plan, { stand } = way;
  const H = plan.INNER?.hatch, PASS = H ? [...(way.near(H[0] + 1.25, H[3] - 0.45, 1.2) || [-13.9, -1]), -PI / 2] : [...(way.near(BAR.box[2] + 0.45, DOORS.service[1] + 0.45) || [-9.4, 0.4]), -PI / 2];
  const HATCH = H ? [H[0] + 0.55, FLOOR + 0.925, H[3] - 0.45] : null, SHELF = H ? [H[0] - 0.16, H[4] + 0.004, H[3] - 0.455] : null; // where a full plate stands: on the steel top behind the bar; on the kitchen's side of the hatch, between the bell and the plate that is there
  const spots = STATIONS.map(s => { const p = way.near(s.at[0], s.at[1], 0.6) || s.at; return { ...s, at: [p[0], p[1], s.at[2]] }; }).filter(s => !s.out || X.garden), waits = WAITS.filter(p => way.free(...p));
  // where they stand when there is nothing to do: two at a trolley, one at the buffet, one near the kitchen
  const posts = [spots[0].at, spots[1].at, spots[2].at, [...(way.near(-13.4, 8.6, 1) || [-13, 8.4]), PI * 0.6]]; servers.forEach((P, i) => { P.post = posts[i % posts.length]; [P.x, P.z, P.yaw] = P.post; P.y = way.height(P.x, P.z); P.rest_ = rnd(1, 6); });
  let mine = null, mineT = 0; const WAIT = way.near(DOORS.service[0] + 1.3, DOORS.service[3] - 0.35, 1.5) || PASS; // behind the bar is room for one: the other waits before the door until he is back
  const queue = P => { const go = walk(P, WAIT, 1.2); let there = false; return dt => { if (mine === P) return true; if (!mine) { mine = P; mineT = 0; return true; } if (!there) { there = go(dt); return false; } rest(P); P.g[G.yaw] = 0.3 * sin(P.age * 0.5); return false; }; }, passed = P => call(() => { if (mine === P) mineT = 100; });
  const hatchFree = dt => { if (!mine) return; mineT += dt; if (mineT > 100 && hypot(mine.x - PASS[0], mine.z - PASS[1]) > 2.6 || mineT > 160 || !mine.busy) mine = null; };
  const loaded = P => { P.put('tray', 'L'); P.put('dish', ['on', 'tray', 0.006]); }, empty = P => { P.load = false; for (const n of ['tray', 'dish', 'plate', 'teapot', 'tea', 'cup', 'menu']) P.put(n, null); if (P.real) P.real = null; };
  const until = (P, T, f, near = 0.02, more = 0.6) => { let q = 0; return dt => { q += dt; f(q, min(1, q / T)); return q >= T && (P.there('R', near) || q > T + more); }; }; // and until the hand is there

  // ---------------------------------------------------------------- how they stand
  const pot = P => P.things.teapot?.at?.[0] === 'on', POT = ['on', 'tray', 0.006, -0.030, -0.040], CUP = ['on', 'tray', 0.006, 0.085, 0.045];
  function rest(P) { // the right hand holds the left wrist before the apron; or the tray is on the hand and the other arm hangs. Never one hand through the other
    calm(P); arms(P); if (carry(P)) return; if (P.easy) { P.hang('L'); P.hang('R'); return; } P.hand('L', 0.035, 0.885, 0.165, 'wrist'); P.hand('R', 0.030, 0.925, 0.205, 'clasp');
  }
  { const a = seat.get('b6.3'), b = seat.get('b6.2'); if (a && b) a.stand = way.stand(b); } // no floor beside that chair on this side of the wall: served from her neighbour's side
  { const P = servers[3]; if (P) { P.put('tray', 'L'); P.put('teapot', POT); P.put('cup', CUP); } } // far from the trolleys: he has the tea with him from the start
  function idle(P, dt) { // an eye on the guests; the weight goes from leg to leg
    if (P.steps && P.act === 'wave') { calm(P); if (!X.act(P, dt)) return; P.steps = P.act = null; } rest(P); P.shiftT = (P.shiftT ?? rnd(1, 5)) - dt; if (P.shiftT < 0) { P.shiftT = rnd(6, 12); P.weight = some([-1, 1, 0.5, -0.5]); P.easy = R() < 0.35; P.wander = [rnd(-0.8, 0.8), rnd(-0.05, 0.12)]; }
    P.g[G.over] = 0.05 * sin(P.age * 0.4); if (me.close(P) < 3.4) { eyesMe(P); smile(P, 1.2); } else { P.g[G.yaw] = P.wander?.[0] || 0; P.g[G.down] = P.wander?.[1] || 0; P.g[G.twist] = P.g[G.yaw] * 0.15; }
  }

  // ---------------------------------------------------------------- a dish in the hand
  // a plate between the tray (u = 0) and a place on the table or a shelf (u = 1), h above it: from the side of the tray it goes out over the rim, never through it. deep: the knees go along
  function plateTo(P, name, to, u, h, deep = 0) { const [ax, ay, az] = local(P, to[0], to[1], to[2]), l = hypot(ax, az) || 1, f = min(l, 0.86), a = ax / l * f, c = az / l * f; P.grasp('R', name, TRAY[0] + (a - TRAY[0]) * u, TRAY[1] + (ay - TRAY[1]) * u + h, TRAY[2] + (c - TRAY[2]) * u, u < 0.35 ? 'rim' : 'give'); P.arc = 0; const g = P.g; g[G.lean] = 0.04 + (0.26 + 0.06 * deep) * u; g[G.hf] = 0.16 * u; g[G.hz] = -0.05 * u; g[G.hy] = -0.045 * deep * u; if (u < 0.35) { g[G.down] = 0.50; g[G.yaw] = 0.34; } else eyesAt(P, ...to); }
  const work1 = P => { calm(P); arms(P); };
  function takeUp(P) { return [call(() => { P.put('tray', 'L'); P.load = true; P.put('dish', [HATCH[0], HATCH[1], HATCH[2], 0]); if (junior.things.dish.at && junior.things.dish.at[0] < -15) junior.put('dish', null); }), until(P, 0.70, () => { work1(P); plateTo(P, 'dish', HATCH, 1, 0.008); }), call(() => P.put('dish', 'R')), during(P, 0.30, () => { work1(P); plateTo(P, 'dish', HATCH, 1, 0.10); }), during(P, 0.62, (q, k) => { work1(P); plateTo(P, 'dish', HATCH, 1 - ease(k), 0.13); }), until(P, 0.36, () => { work1(P); plateTo(P, 'dish', HATCH, 0, 0.002); }), call(() => loaded(P)), during(P, 0.35, (q, k) => { work1(P); plateTo(P, 'dish', HATCH, 0, 0.03 * k); P.g[G.down] = 0.3; })]; }
  function quickUp(P, s, kind) { // from a warm trolley: one round movement, 1.2 s
    const p = s.pick; return [call(() => { P.put('teapot', null); P.put('cup', null); P.put('tray', 'L'); P.load = true; P.put('dish', [...p, P.yaw]); P.real = kind; }), until(P, 0.32, () => { work1(P); P.quick = 1.5; plateTo(P, 'dish', p, 1, 0.006); }, 0.035), call(() => P.put('dish', 'R')), during(P, 0.62, (q, k) => { work1(P); P.quick = 1.5; plateTo(P, 'dish', p, 1 - ease((k - 0.15) / 0.85), 0.10 * bump(min(1, k * 1.15)) + 0.02); }), until(P, 0.16, () => { work1(P); P.quick = 1.5; plateTo(P, 'dish', p, 0, 0.002); }, 0.03), call(() => loaded(P))];
  }
  function setDown(P, s, name, does, from = false, v = 1) { // from: takes the empty plate away instead. v: how brisk
    const p = plateAt(s), at_ = (u, h) => { work1(P); P.quick = v > 1 ? 1.45 : 1; plateTo(P, name, p, u, h, v > 1 ? 1 : 0.4); }, on = call(() => { P.load = true; }), off = call(() => { P.load = false; });
    if (!from) return [on, until(P, 0.46 / v / v, () => at_(0, 0.002), 0.03), call(() => P.put(name, 'R')), during(P, 0.30 / v / v, () => at_(0, 0.10)), during(P, 0.66 / v, (q, k) => at_(ease(k), 0.12 * (1 - 0.5 * k) + 0.03 * bump(k))), until(P, 0.40 / v, () => at_(1, 0.010), 0.016), call(() => { P.put(name, null); P.real = null; does(); }), during(P, 0.20, () => at_(1, 0.022)), during(P, 0.50, (q, k) => at_(1 - 0.6 * ease(k), 0.09)), off];
    return [on, during(P, 0.62, () => at_(1, 0.10)), until(P, 0.38, () => at_(1, 0.010), 0.016), call(() => { P.put(name, 'R'); does(); }), during(P, 0.32, () => at_(1, 0.14)), during(P, 0.66, (q, k) => at_(1 - ease(k), 0.14)), until(P, 0.36, () => at_(0, 0.002)), call(() => P.put(name, ['on', 'tray', 0.006])), during(P, 0.28, (q, k) => at_(0, 0.05 * k)), off];
  }
  const towards = (P, x, z) => () => atan2(x() - P.x, z() - P.z), freeUp = (P, a = 1, b = 4) => call(() => { P.busy = false; P.job = null; P.rest_ = rnd(a, b); }), toPlate = (P, s) => { const p = plateAt(s); return towards(P, () => p[0], () => p[2]); }, toPost = P => (hypot(P.x - P.post[0], P.z - P.post[1]) > 0.5 ? [walk(P, P.post, 1.25), face(P, P.post[2])] : [face(P, P.post[2])]);

  // ---------------------------------------------------------------- the guests
  function bring(P, job) {
    const s = seat.get(job.id), sits = used.get(job.id); P.job = job; P.busy = true; empty(P); const done = () => { dish(job.id, job.kind); job.ok?.(true); if (sits?.party && sits.soft) { sits.eye = P; sits.gz = 1.6; } };
    P.todo = [queue(P), walk(P, PASS, 1.3), face(P, PASS[2]), ...takeUp(P), passed(P), walk(P, stand(s), 1.3), face(P, toPlate(P, s)), ...setDown(P, s, 'dish', done), nodStep(P, 1.15, 0.9, () => sits), call(() => empty(P)), freeUp(P)];
  }
  function clear(P, job) { const s = seat.get(job.id); empty(P); P.busy = true; P.job = job; P.todo = [call(() => P.put('tray', 'L')), walk(P, stand(s), job.mine ? 1.8 : 1.35, { quick: !!job.mine }), face(P, toPlate(P, s)), ...setDown(P, s, 'plate', () => { dish(job.id, null); if (job.cup) station.cup(null); }, true), nodStep(P, 0.8, 0.6, () => used.get(job.id)), queue(P), walk(P, PASS, 1.3), face(P, PASS[2]), until(P, 0.5, () => { P.load = true; work1(P); plateTo(P, 'plate', HATCH || PASS, 0, 0.002); }), call(() => P.put('plate', 'R')), during(P, 0.7, (q, k) => { work1(P); plateTo(P, 'plate', HATCH || PASS, ease(k), 0.11); }), until(P, 0.4, () => { work1(P); plateTo(P, 'plate', HATCH || PASS, 1, 0.004); }), call(() => { P.load = false; empty(P); const g = used.get(job.id); if (g?.at && g.party.state === 'here') jobs.push({ id: job.id, kind: some(g.party.likes), age: -rnd(4, 14) }); }), passed(P), ...toPost(P), freeUp(P)]; }
  function lead(P, q) { // to the door, a bow, the way to the table, "please"
    const s = seat.get(q.seats[0]), first = q.who[0], spot = () => stand(s), show = (T, yaw) => during(P, T, (k_, k) => { calm(P); const b = ease(k / 0.3) * (1 - ease((k - 0.75) / 0.25)); P.hand('R', 0.18 + 0.14 * b, 0.86 + 0.18 * b, 0.20 + 0.10 * b, 'open'); if (b < 0.05) P.hang('R'); P.g[G.lean] = 0.10 * b; eyesOn(P, first); smile(P, 1.3); if (yaw) P.yaw += clamp(wrap(yaw() - P.yaw), -0.02, 0.02); });
    empty(P); P.busy = true; P.job = { lead: q }; P.todo = [walk(P, ENTRY, 1.3), face(P, towards(P, () => first.x, () => first.z)), call(() => { q.lead = P; }), nodStep(P, 1.2, 1, () => first), show(1.1), call(() => { q.led = true; }), walk(P, spot, 0.98, { wait: () => hypot(P.x - first.x, P.z - first.z) > 3.2 && first.sp > 0.05 }), face(P, towards(P, () => s.x, () => s.z)), show(1.6), nodStep(P, 1.0, 0.8, () => first), freeUp(P)];
  }
  function bill(P, q) { const g = q.who.find(p => p.at) || q.who[0], s = g.at; if (!s) { P.rest_ = 1; q.bill = false; return; } P.busy = true; P.job = { bill: q }; P.todo = [call(() => { empty(P); P.put('menu', 'L'); }), walk(P, stand(s), 1.15), face(P, towards(P, () => s.x, () => s.z)), during(P, 0.9, (_, k) => { calm(P); arms(P); P.hand('L', 0.03, 0.98, 0.20 + 0.16 * ease(k), 'palm'); P.g[G.lean] = 0.12 * ease(k); eyesOn(P, g); smile(P); }), call(() => { soon(g, p => start(p, 'pay', [[0.4, () => { home(p, 'L'); home(p, 'R'); eyesOn(p, P); smile(p, 1.4); }], [0.9, (_, k) => { home(p, 'L'); home(p, 'R'); eyesOn(p, P); p.g[G.down] += 0.32 * bump(k); p.g[G.lean] = 0.05 + 0.08 * bump(k); smile(p, 1.5); }], [0.4, () => { home(p, 'L'); home(p, 'R'); eyesOn(p, P); smile(p, 1.4); }]], true)); }), during(P, 1.5, () => { calm(P); arms(P); eyesOn(P, g); smile(P); }), nodStep(P, 1.3, 1.1, () => g), call(() => { P.put('menu', null); if (q.state === 'here') leave(q); }), freeUp(P, 0.5, 2)]; }
  function visit(P) { const q = some(parties.filter(o => o.state === 'here')), g = q?.who[0], s = g?.at; if (!s) return; P.busy = true; P.job = { visit: true }; P.todo = [walk(P, stand(s), 1.15), face(P, towards(P, () => s.x, () => s.z)), nodStep(P, 1.1, 0.7, () => g), call(() => { for (const o of q.who) if (o.soft && o.at) { o.eye = P; o.gz = 2; } }), during(P, 1.6, q_ => { calm(P); const b = ease(q_ / 0.4); P.hand('R', 0.14, 0.96 + 0.08 * b, 0.22 + 0.06 * b, 'open'); eyesOn(P, q.who[floor(q_ / 0.9) % q.who.length]); P.g[G.lean] = 0.10; P.g[G.over] = 0.06; smile(P, 1.3); }), nodStep(P, 0.9, 0.7, () => g), freeUp(P, 3, 8)]; }

  // ---------------------------------------------------------------- you
  let host = null, hostT = 0, V = null, spare = null; // host: near you with the tea. V: your table { id, s, greet, run, kind, ... }
  const S = { late: 0, get host() { return host; }, get visit() { return V; } }, about = () => abs(me.y) < 2.4 && me.x > -21 && me.x < 1.5 && me.z > -12.5 && me.z < 24, eye = P => () => { if (V) { const s = V.s; eyesAt(P, s.x, s.y + 1.18, s.z); smile(P, 1.3); } };
  const long = l => { let d = 0; for (let i = 2; i < l.length; i += 2) d += hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]); return d; };
  const tied = P => P.rival || P.job?.lead || P.job?.you, load = P => (laden(P) || P.things.dish.at || P.things.plate.at) && !pot(P);
  function release(P) { // out of what he does; what he did goes back on the list
    const j = P.job; if (j?.id && !j.you) jobs.push({ ...j, age: 0 }); if (j?.bill) j.bill.bill = false; if (P.act === 'wave') P.steps = P.act = null; if (load(P)) empty(P); P.put('menu', null); P.put('tea', null); P.todo = []; P.load = false; P.busy = false; P.job = null; P.toW = null; P.first = false; if (mine === P) mineT = 100;
  }
  // who is there first: a few by the crow, then their real ways (worked out in slices, way.step), and the shortest of those
  function race(list, to, then) { const asks = list.map(([P, bad, from]) => ({ P, bad, from, a: way.ask(from ? from[0] : P.x, from ? from[1] : P.z, to[0], to[1]) })); let T = 0; return dt => { T += dt; if (!asks.every(q => q.a.done) && T < 1.5) return false; const l = asks.filter(q => q.a.path).map(q => ({ ...q, path: q.a.path, d: long(q.a.path) + q.bad })).sort((a, b) => a.d - b.d); then(l[0] || null, l); return true; }; }
  const crow = (P, to) => hypot(P.x - to[0], P.z - to[1]) + (plan.inRoom(P.x, P.z) === plan.inRoom(to[0], to[1]) ? 0 : 2);
  const hurry = []; // what is worked out for you now
  function callFor(id) { // you pull your chair
    const s = seat.get(id); if (!s) return Promise.resolve(false); if (V?.id === id) return V.hello; if (V) end(V.id);
    const v = V = { id, s, T: 0, greet: null, run: null, kind: null, ok: [], greeted: false }; v.hello = new Promise(ok => { v.hi = ok; }); const to = stand(s), tea_ = s.table ? aside(s) : to;
    const l = servers.filter(P => !tied(P)).map(P => [P, (load(P) ? 30 : 0) + (P === host ? -0.6 : 0)]).sort((a, b) => crow(a[0], to) + a[1] - crow(b[0], to) - b[1]).slice(0, 3);
    hurry.push(race(l, tea_, w => { if (V !== v) return; if (!w) { v.hi(false); return; } greet(w.P, v, w.path); })); if (s.table) hurry.push(race([...spots].sort((a, b) => crow({ x: a.at[0], z: a.at[1] }, to) - crow({ x: b.at[0], z: b.at[1] }, to)).slice(0, 2).map(q => [q, 0, q.at]), to, (w, all) => { if (V !== v) return; v.from = all; }));
    return v.hello;
  }
  // where the one with the tea stands: not on the spot of the one who brings the dish, or they get in each other's way
  const aside = s => (s.tea ??= (() => { const c = cupAt(s), at = stand(s), f = [sin(s.yaw), cos(s.yaw)], r = [f[1], -f[0]]; let best = null, k = 9; for (const m of [-1, 1]) for (const [a, b] of [[0.62, 0.15], [0.6, -0.15], [0.55, -0.45], [0.85, 0.05], [0.95, 0.3], [0.3, -0.75], [0.62, 0.5], [0.75, -0.55], [0.35, -0.95], [0.95, -0.2], [1.1, 0.1]]) { const x = s.x + r[0] * a * m + f[0] * b, z = s.z + r[1] * a * m + f[1] * b, d = hypot(x - c[0], z - c[2]); if (d > 1.15 || !way.free(x, z) || plan.inRoom(x, z) !== plan.inRoom(s.x, s.z) || hypot(x - at[0], z - at[1]) < 0.5) continue; if (d < k) { k = d; best = [x, z]; } } return best || at; })());
  function greet(P, v, path) { // quick to your side, a bow, and tea
    release(P); P.busy = true; P.first = true; v.greet = P; P.job = { you: true, id: v.id }; const s = v.s, to = aside(s), look = eye(P), hi = call(() => { if (!v.greeted) { v.greeted = true; v.hi('greeted'); } }), tea = pot(P) && s.table;
    P.todo = [walk(P, to, FAST, { path, quick: true, eye: look }), face(P, towards(P, () => s.x, () => s.z), look, 1.7), hi, nodStep(P, 0.75, 1, () => null, look), ...(tea ? pourTea(P, s) : []), call(() => { v.poured = true; }), nodStep(P, 0.35, 0.4, () => null, look), ...(s.table ? [walk(P, back(P, s), 1.5, { quick: true }), face(P, towards(P, () => me.x, () => me.z), null, 1.3)] : []), call(() => { P.job = null; P.first = false; P.busy = false; P.rest_ = 0.2; hostT = 0; })];
  }
  // and then out of the way: an open place a few steps off, never where the dish comes
  const back = (P, s) => { const at = stand(s), from = V?.path || [], room = plan.inRoom(s.x, s.z); let best = null, k = 99; for (const p of waits) { const d = hypot(p[0] - at[0], p[1] - at[1]), w = hypot(p[0] - P.x, p[1] - P.z); if (d < 1.3 || plan.inRoom(...p) !== room) continue; let c = w; for (let i = 0; i < from.length; i += 2) if (hypot(from[i] - p[0], from[i + 1] - p[1]) < 0.8) c += 2; if (servers.some(Q => Q !== P && hypot(Q.x - p[0], Q.z - p[1]) < 0.8)) c += 3; if (c < k) { k = c; best = p; } } return best || P.post; };
  const cupAt = s => { const p = plateAt(s), a = 0.215, b = 0.045; return [p[0] - cos(s.yaw) * a + sin(s.yaw) * b, p[1] + 0.004, p[2] + sin(s.yaw) * a + cos(s.yaw) * b]; };
  function pourTea(P, s) { // the cup from the tray to your right hand's side, the pot over it, and back on the tray
    const c = cupAt(s), g = P.g, base = () => { work1(P); P.load = true; P.quick = 1.8; g[G.lean] = 0.24; g[G.hf] = 0.12; g[G.hy] = -0.03; eyesAt(P, ...c); }, at_ = (h, u = 1) => { const [a, b, z] = local(P, ...c); P.grasp('R', 'cup', TRAY[0] - 0.02 + (a - TRAY[0] + 0.02) * u, TRAY[1] + (b - TRAY[1]) * u + h, TRAY[2] + (z - TRAY[2]) * u, 'glass'); };
    const over = (k, h) => { const [a, b, z] = local(P, ...c); P.grasp('R', 'teapot', a - 0.175 + 0.03 * k, b + 0.135 + h, z - 0.075, k > 0.5 ? 'pour' : 'pot'); }, rack = h => { P.grasp('R', 'teapot', TRAY[0] - 0.02, TRAY[1] + h, TRAY[2] - 0.03, 'pot'); };
    return [call(() => { P.load = true; }), until(P, 0.18, () => { base(); g[G.lean] = 0.08; at_(0.004, 0); }, 0.06, 0.1), call(() => P.put('cup', 'R')), during(P, 0.36, (q, k) => { base(); at_(0.05 * bump(k) + 0.03 * (1 - k), ease(k)); }), until(P, 0.08, () => { base(); at_(0.004); }, 0.03, 0.12), call(() => { P.put('cup', null); station.cup(c); }), 
      until(P, 0.26, () => { base(); g[G.lean] = 0.10; rack(0.004); }, 0.07, 0.1), call(() => P.put('teapot', 'R')), during(P, 0.34, (q, k) => { base(); over(0, 0.10 - 0.05 * k); }), during(P, 0.16, () => { base(); over(1, 0.02); }), during(P, 0.85, (q, k) => { base(); over(1, 0.02 + 0.05 * bump(k)); const e = k > 0.14 && k < 0.92 && B.spout(P, 'teapot', 0, 0.092, 0.122); if (e) { P.put('tea', [e[0] + (c[0] - e[0]) * 0.15, e[1], e[2] + (c[2] - e[2]) * 0.15, 0]); P.things.tea.ky = max(0.02, e[1] - c[1] - 0.045); } else P.put('tea', null); }), call(() => P.put('tea', null)),
      during(P, 0.30, (q, k) => { base(); g[G.lean] = 0.24 - 0.14 * ease(k); over(0, 0.10); if (k > 0.3) rack(0.08); }), until(P, 0.14, () => { base(); g[G.lean] = 0.08; rack(0.003); }, 0.03, 0.15), call(() => { P.put('teapot', POT); P.load = false; })];
  }
  // who brings it: he goes to where the dishes are as soon as you sit down, and waits there with his hand on it
  function fetch_(v) {
    if (v.run || !v.from?.length) return; let best = null; for (const w of v.from) { const q = w.P; for (const P of servers) { if (P === v.greet && !v.poured || P !== v.greet && tied(P)) continue; const c = 1.15 * crow(P, q.at) + w.d + (load(P) ? 30 : 0); if (!best || c < best.c) best = { c, P, q, path: w.path }; } } if (!best) return;
    const { P, q } = best; if (P.job?.you && P !== v.greet) return; release(P); v.run = P; v.q = q; v.path = best.path; P.busy = true; P.job = { you: true, run: true, id: v.id }; P.first = true;
    const near_ = hypot(P.x - q.at[0], P.z - q.at[1]) < 0.45; P.todo = [...(near_ ? [] : [walk(P, q.at, FAST, { quick: true })]), face(P, q.at[2], null, 1.6), dt => { if (V !== v) return true; rest(P); if (v.kind) return true; P.g[G.yaw] = clamp(wrap(atan2(v.s.x - P.x, v.s.z - P.z) - P.yaw), -1.1, 1.1); P.g[G.twist] = P.g[G.yaw] * 0.3; P.hang('L'); P.hand('R', 0.14, 0.96, 0.27, 'table'); smile(P); return (v.T > 40); }, call(() => { if (V === v && v.kind) carryTo(P, v); else { P.job = null; P.busy = false; P.rest_ = 1; if (V === v) v.run = null; } })];
  }
  function carryTo(P, v) {
    const s = v.s, look = eye(P), rest_ = P.todo; P.todo = [rest_[0], face(P, v.q.at[2], null, 1.6), ...quickUp(P, v.q, v.kind), walk(P, stand(s), FAST, { path: v.path, quick: true, eye: look }), face(P, toPlate(P, s), look, 1.7), ...setDown(P, s, 'dish', () => { if (V === v) { dish(v.id, v.kind); v.stands = true; v.out(true); } }, false, 1.55), nodStep(P, 0.9, 0.9, () => null, look), call(() => { empty(P); v.run = null; v.kind = null; P.first = false; P.job = null; P.busy = false; P.rest_ = 0.1; })];
  }
  function order(id, kind) {
    const s = seat.get(id); if (!s) return Promise.resolve(false); if (V?.id !== id) callFor(id); const v = V; v.kind = kind; v.stands = false; return new Promise(ok => { let open = true; v.out = r => { if (open) { open = false; clearTimeout(v.net); ok(r); } }; v.netT = 0; });
  }
  function end(id) { // you go: what is left is cleared, who was on his way does something else
    const v = V; if (!v || v.id !== id) { if (dishOf.has(id) && !used.has(id)) jobs.unshift({ clear: true, id, age: 0 }); return; } V = null; v.hi(false); v.out?.(false); for (const P of [v.greet, v.run]) if (P?.job?.you && P.job.id === id) { release(P); if (!pot(P)) empty(P); P.rest_ = 0.4; } v.left = 0; spare = v; if (dishOf.has(id)) tidy(id); else spare = v;
  }
  function tidy(id) { // you are done: somebody comes for the plate (also while you still sit). After a while it is gone anyway
    if (!dishOf.has(id)) return false; if (!jobs.some(j => j.id === id) && !servers.some(P => P.job?.id === id && P.job.clear)) { const j = { clear: true, id, age: 0, cup: true, mine: true, q: 1 }, at = stand(seat.get(id)), P = servers.filter(Q => !tied(Q) && !load(Q)).sort((a, b) => crow(a, at) + (pot(a) ? 2.5 : 0) - crow(b, at) - (pot(b) ? 2.5 : 0))[0]; if (P) { release(P); clear(P, j); } else jobs.unshift(j); } left_.set(id, 0); return true;
  }
  const left_ = new Map();
  let guard = null, gq = null, guardT = 0; function watch(dt) { // and another one stands at the warm dishes nearest to you: he brings it when you order
    if (!about()) { guard = null; return; } if ((guardT -= dt) > 0) return; guardT = 0.6; if (V && !V.stands) return; const d = q => crow({ x: q.at[0], z: q.at[1] }, [me.x, me.z]), q = spots.reduce((a, b) => (d(b) < d(a) - 0.01 ? b : a)); if (!gq || d(q) < d(gq) - 1.5) gq = q;
    if (guard && (tied(guard) || guard === host || load(guard))) guard = null; if (!guard) guard = servers.filter(P => !tied(P) && P !== host && !load(P)).sort((a, b) => crow(a, gq.at) - crow(b, gq.at))[0] || null; const P = guard; if (!P) return; if (hypot(P.x - gq.at[0], P.z - gq.at[1]) < 0.5 || P.job?.guard === gq) { if (P.busy && !P.job?.guard) release(P); return; }
    release(P); empty(P); P.busy = true; P.job = { guard: gq }; P.todo = [walk(P, gq.at, 1.75, { quick: true }), face(P, gq.at[2], null, 1.3), call(() => { P.job = null; P.busy = false; P.rest_ = 1; })];
  }
  function near(dt) { // the host: one of them is always a few steps from you
    if (!about()) { host = null; return; } if ((hostT -= dt) > 0) return; hostT = 0.5;
    if (host && (host.rival || host.job?.lead || host.job?.run)) host = null; if (!host) { const l = servers.filter(P => !tied(P) && !load(P)).sort((a, b) => crow(a, [me.x, me.z]) - crow(b, [me.x, me.z])); host = l[0] || null; if (!host) return; }
    const P = host; if (P.busy && (tied(P) || load(P))) return; const room = plan.inRoom(me.x, me.z), cost = p => { const d = hypot(p[0] - me.x, p[1] - me.z); return abs(d - 2.4) + (d < 1.5 ? 3 : 0) + (plan.inRoom(...p) === room ? 0 : 3); }, w = waits.reduce((a, b) => (cost(b) < cost(a) ? b : a)), here = cost([P.x, P.z]);
    if (P.todo.length && P.toW && cost(P.toW) < cost(w) + 0.6) return; if (!pot(P)) { const st = spots.reduce((a, b) => (hypot(b.at[0] - P.x, b.at[1] - P.z) < hypot(a.at[0] - P.x, a.at[1] - P.z) ? b : a)); if (P.busy && !P.job?.pot) release(P); if (P.job?.pot) return; const far = hypot(st.at[0] - P.x, st.at[1] - P.z); if (far < 3 || !V && far < 6.5) { P.busy = true; P.job = { pot: true }; P.toW = null; P.todo = [walk(P, st.at, 1.7, { quick: true }), face(P, st.at[2], null, 1.4), ...takePot(P, st), call(() => { P.job = null; P.busy = false; P.rest_ = 0; hostT = 0; })]; return; } }
    if (cost(w) + 0.9 > here && hypot(P.x - me.x, P.z - me.z) > 1.15) { if (P.busy && P.job && !P.job.host) release(P); return; } release(P); P.busy = true; P.job = { host: true }; P.toW = w; P.todo = [walk(P, w, clamp(0.9 + hypot(P.x - w[0], P.z - w[1]) * 0.25, 1.1, FAST), { quick: true }), face(P, towards(P, () => me.x, () => me.z)), call(() => { P.job = null; P.busy = false; P.rest_ = 1; P.toW = null; })];
  }
  function takePot(P, st) { const p = st.pick, near_ = () => { work1(P); const [a, b, c] = local(P, p[0], p[1] + 0.02, p[2]); P.grasp('R', 'teapot', a, b, c, 'pot'); P.g[G.lean] = 0.16; eyesAt(P, ...p); }; return [call(() => { empty(P); P.put('tray', 'L'); P.load = true; P.put('teapot', [...p, P.yaw]); P.put('cup', CUP); }), until(P, 0.4, near_, 0.04), call(() => P.put('teapot', 'R')), during(P, 0.45, (q, k) => { work1(P); P.grasp('R', 'teapot', TRAY[0] - 0.02, TRAY[1] + 0.10 * (1 - k) + 0.02, TRAY[2] - 0.03, 'pot'); }), until(P, 0.25, () => { work1(P); P.grasp('R', 'teapot', TRAY[0] - 0.02, TRAY[1] + 0.003, TRAY[2] - 0.03, 'pot'); }, 0.03), call(() => { P.put('teapot', POT); P.load = false; })]; }

  // ---------------------------------------------------------------- every picture
  function work(dt) {
    hatchFree(dt); for (let i = hurry.length - 1; i >= 0; i--) if (hurry[i](dt)) hurry.splice(i, 1);
    if (V) { const v = V; v.T += dt; if (!v.greeted && v.T > 9) { v.greeted = true; v.hi('late'); } if (!v.run && !v.stands) fetch_(v); if (v.kind) { if (!v.stands && (v.netT += dt) > NET) { S.late++; const P = v.run; if (P) { empty(P); P.todo = []; P.busy = false; P.job = null; v.run = null; } dish(v.id, v.kind); v.stands = true; v.kind = null; v.out(true); } } if (v.greet && !v.greet.job?.you && !v.greeted && !hurry.length) { v.hi('greeted'); v.greeted = true; } }
    else if (spare && (spare.left += dt) > 25) { station.cup(null); spare = null; } // nobody came for the cup: it is taken along with something else
    for (const [id, t] of left_) { if (!dishOf.has(id)) left_.delete(id); else if (t > 25 && !servers.some(P => P.job?.id === id)) { dish(id, null); left_.delete(id); } else left_.set(id, t + dt); }
    near(dt); watch(dt); for (const j of jobs) j.age += dt; const away = 0;
    for (const P of servers) {
      if (P.rival) { P.rest_ = 2; continue; } if (P.busy) continue; if ((P.rest_ -= dt) > 0 || P === host || P === guard) { idle(P, dt); continue; }
      const i = jobs.findIndex(j => j.age > 0 && (j.lead || seat.has(j.id))), others = servers.filter(Q => Q !== P && Q !== host && Q !== guard && !Q.busy).length; if (i >= 0 && (others >= away || jobs[i].lead)) { const [j] = jobs.splice(i, 1), o = used.get(j.id); if (j.lead) lead(P, j.lead); else if (j.bill) bill(P, j.bill); else if (j.clear) { if (j.mine || j.id !== V?.id) clear(P, j); } else if (o && o.at) bring(P, j); continue; }
      for (const [id, d] of dishOf) if (d[1] <= 0.03 && used.get(id)?.party && !servers.some(o => o.job?.id === id)) { clear(P, { id, clear: true }); break; } if (P.busy) continue;
      if (R() < 0.25 && others > 1) visit(P); else if (hypot(P.x - P.post[0], P.z - P.post[1]) > 0.5) { P.busy = true; P.job = { post: true }; P.todo = [call(() => { if (!pot(P)) empty(P); }), ...toPost(P), freeUp(P, 3, 9)]; } else { idle(P, dt); P.rest_ = rnd(2, 6); }
    }
  }
  // the real dish of the house on the tray: the same picture that will stand on the table (resto_in.js), two at most, for who serves you
  const plates = []; function show() {
    for (const P of servers) P.form?.('dish', P.real && inn?.carry ? 'dish_none' : 'dish'); if (!inn?.carry) return; let n = 0; for (const P of servers) { if (!P.real || !P.things.dish.at || !P.on) continue; const o = plates[n] ||= inn.carry(group); if (!o) return; const p = B.spout(P, 'dish', 0, 0.004, 0); if (!p || !P.seen) continue; n++; o.wear(P.real); const to = V?.s && P.job?.you ? wrap(V.s.yaw + PI - P.yaw) : 0, d = V?.s ? hypot(p[0] - plateAt(V.s)[0], p[2] - plateAt(V.s)[2]) : 9; o.mesh.visible = true; o.mesh.position.set(...p); o.mesh.rotation.y = P.yaw + to * ease(1.3 - d * 1.6); if (n > 1) break; } for (let i = n; i < plates.length; i++) if (plates[i]) plates[i].mesh.visible = false;
  }
  return Object.assign(S, { call: callFor, order, done: end, tidy, serve: (id, kind) => order(id, kind), work, idle, show, empty, release, rest, spots, waits, PASS, HATCH, SHELF, aside, get busy() { return hurry.length > 0 || !!V && !V.stands; } });
}
