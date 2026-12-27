// CHEN'S GARDEN: a guest at the table. The chair is drawn back, you step in front of it, sit down with your feet where they are and hop in to the table
// with the chair. Then one thing after the other: a real piece from the plate to the mouth, a sip that makes the glass emptier, the napkin, a story for
// who sits next to you, and a laugh about it. At the end the chair goes back, you stand up, step out and push it in again.
// Who the guests are, the parties, the servers and the kitchen are in crowd.js; how a body moves is in crowd_body.js; the pieces of a dish in table_food.js.
// Nobody talks aloud (the owner): you see it at hands, heads and how they lean to each other.
//
//   const T = createGuests({ …the small helpers of crowd.js, solids, chairs, inn, pull(id, m), morsel(id), server(P) })
//   T.sitDown(P, id), T.standUp(P)      for a list of things to do      T.settle(P, seat, now)      T.dine(P, dt)      every picture at the table
//   T.start(P, name, steps, soft), T.act(P, dt)      a step: [how long, what (q: seconds, k: 0..1), 'R' = and until that hand is there]; a function alone is done at once
import { G } from './crowd_body.js';
import { biteOf, spoons } from './table_food.js';
const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z), { sin, cos, max, min, abs, PI, atan2, floor } = Math, TAU = PI * 2, R = Math.random, some = l => l[floor(R() * l.length)], wrap = a => a - TAU * Math.round(a / TAU), clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)), rnd = (a, b) => a + R() * (b - a), bump = k => sin(clamp(k, 0, 1) * PI);
// what somebody has at the table, for the dishes his party likes
export const tableOf = (w, likes) => [...new Set([w.fork ? 'fork' : 'sticks', w.drink, ...(w.drink === 'beer' ? ['fill'] : w.drink === 'juice' ? ['fillred'] : []), 'napkin', 'bite', ...(w.bowl ? ['bowl', 'rice'] : []), ...(w.pot ? ['teapot', 'tea'] : []), ...likes.flatMap(k => [biteOf(k), ...(spoons(k) ? ['spoon'] : [])])])];

export function createGuests({ B, seat, chairs, used, dishOf, old = new Set(), solids, way, plan, me, food, plateAt, local, eyesAt, eyesOn, eyesMe, calm, carry, arms, pull, morsel, server }) {
  const { TABLE_H, SEAT_H } = plan;
  // ---------------------------------------------------------------- on a chair
  const high = P => (P.r.kid ? 0.10 : 0.012); // a cushion for who is small
  function sit(P, k = 1) { // hips on the seat, back against the chair, feet on the floor
    const g = P.g, s = P.size; g[G.sit] = 1; g[G.hy] = (P.seat / s + P.sitH - P.hip0) * k; g[G.hz] = (-(0.21 / s - 0.128)) * k; g[G.hf] = -0.06 * k; g[G.lean] = 0.055; P.dangle = !!P.r.kid; P.knees = P.who?.skirt ? -0.022 : P.r.kid ? 0 : 0.012;
  }
  function settle(P, s, now) { P.at = s; used.set(s.id, P); P.x = s.x; P.z = s.z; P.y = s.y; P.yaw = s.yaw; P.seat = (s.h ?? SEAT_H) + high(P); P.toes = (P.r.kid ? 0.3 : 0.30 + (P.i % 3) * 0.02); P.slide = ((P.i * 7) % 5 - 2) * 0.022; lay(P); P.act = null; if (now) { dine(P, 0); P.snap(); } }
  function lay(P) { // glass and sticks beside the plate, the pot in between, the napkin on the lap
    const s = P.at, y = s.y + TABLE_H + 0.004, p = (r, f, a = 0, ...l) => [s.x + sin(s.yaw) * f - cos(s.yaw) * r, y, s.z + cos(s.yaw) * f + sin(s.yaw) * r, s.yaw + a, ...l]; plateAt(s); const f = s.far, k = P.r.kid ? 0.85 : 1; P.spot = { drink: p(0.205 * k, f + 0.075), tool: p(0.150 * k, f - 0.085 * k, 0.06, PI / 2), spoon: p(0.182 * k, f - 0.072 * k, 0.02, PI / 2), bowl: p(-0.175 * k, f + 0.02), pot: p(-0.09, f + 0.215, -0.9), cloth: p(-0.165 * k, f - 0.11, 0.3) }; P.spot.tool[1] += 0.008; P.spot.spoon[1] += 0.012;
    { const l = p(-0.015, 0.205 * P.size, 0.12); l[1] = s.y + P.seat + 0.125 * P.size; P.spot.lap = l; }
    P.main = P.r.fork ? 'fork' : 'sticks'; if (P.tool !== 'spoon' || !P.things.spoon) P.tool = P.main; P.put(P.r.drink, P.spot.drink); P.put(P.main, P.spot.tool); P.put('spoon', P.spot.spoon); P.put('bowl', P.spot.bowl); P.put('teapot', P.spot.pot); P.put('napkin', P.spot.lap); P.put('tea', null); noBite(P); P.pinch = 1; P.level ??= rnd(0.45, 1); glass(P);
  }
  const FILL = { beer: 'fill', juice: 'fillred' }, glass = P => { const n = FILL[P.r.drink], e = n && P.things[n]; if (!e) return; e.ky = max(0.02, P.level); P.put(n, P.level > 0.03 && P.has.has(P.r.drink) ? ['on', P.r.drink, 0] : null); }; // how full it is
  const BITS = ['bite', 'strand', 'shrimp', 'dumpling', 'slice', 'rice', 'broth'], noBite = P => { for (const n of BITS) P.put(n, null); };
  const strip = P => { for (const n of ['sticks', 'fork', 'spoon', 'beer', 'fill', 'fillred', 'cup', 'juice', 'bowl', 'teapot', 'tea', 'napkin']) P.put(n, null); noBite(P); P.level = null; };
  // The chair. a: metres to the left of who sits there, f: metres towards the table; q: how far the chair stands back now
  const onto = (s, a, f) => [s.x + cos(s.yaw) * a + sin(s.yaw) * f, s.z - sin(s.yaw) * a + cos(s.yaw) * f], BACK = 0.34, seatY = s => s.h ?? SEAT_H;
  const inside = (q, x, z) => { const c = cos(q.yaw || 0), n = sin(q.yaw || 0), dx = x - q.x, dz = z - q.z; return q.kind === 'cyl' ? hypot(dx, dz) < q.r : abs(dx * c - dz * n) < q.hx && abs(dx * n + dz * c) < q.hz; };
  function room(s) { // how far this chair can go back: a wall or somebody else's chair stands behind some of them
    if (s.back != null) return s.back; if (!pull(s.id, 0)) return 0; // a sofa, or not there yet
    let d = 0; for (; d < BACK; d += 0.02) if ([-0.22, 0, 0.22].some(a => { const [x, z] = onto(s, a, -0.30 - d); return solids.some(q => q.kind !== 'ramp' && (q.y ?? 0) > 0.2 && (q.y ?? 0) - (q.h ?? 1) < 1 && inside(q, x, z)) || chairs.some(o => o !== s && hypot(o.x - x, o.z - z) < 0.25); })) break; return (s.back = min(BACK, d));
  }
  const chain = l => dt => { for (let n = 0; l.length && n < 3; n++) { if (!l[0](dt)) return false; l.shift(); dt = 0.001; } return !l.length; };
  const put = (P, s, a, f) => { [P.x, P.z] = onto(s, a, f); P.y += (s.y - P.y) * 0.2; }, reachAt = (P, side, x, y, z, grip) => { const [a, b, c] = local(P, x, y, z); P.hand(side, side === 'R' ? -a : a, b, c, grip); return [a, b, c]; };
  // where you stand beside the chair, on which side, and where you stand between the chair and the table
  function places_(P, s) { const b = way.beside(s), dx = b[0] - s.x, dz = b[1] - s.z, a = dx * cos(s.yaw) - dz * sin(s.yaw), f = dx * sin(s.yaw) + dz * cos(s.yaw), p = room(s), side = a < 0 ? -1 : 1; return { a, f, side, p, tight: f < -0.3 && abs(a) < 0.7, f0: 0.02 + (BACK - p) * 0.5, hand: side > 0 ? 'R' : 'L' }; }
  const holdBack = (P, s, o, q) => { const [x, z] = onto(s, o.side * 0.165, -0.245 - q), [a, , c] = reachAt(P, o.hand, x, s.y + 0.955 + (seatY(s) - 0.5), z, 'chair'); P.g[G.yaw] = clamp(atan2(a, c), -1, 1); P.g[G.down] = 0.42; };
  // on the seat: q = how far the chair stands back, low: 0 standing .. 1 sitting
  function lower(P, s, f, low) { P.at = s; sit(P, low); P.at = null; if (low <= 0.02) P.g[G.sit] = 0; put(P, s, 0, f); P.yaw = s.yaw; }
  const onSeat = (P, k = 1) => { const y = P.seat / P.size; for (const h of ['L', 'R']) P.hand(h, 0.205, y + 0.02 + 0.05 * (1 - k), 0.045, 'seat'); };
  // sitting down: a hand on the back of the chair, draw it out, step in front of it, down (the feet stay where they are), and in to the table with the chair in two small hops
  const sitDown = (P, id) => {
    const s = seat.get(id), sp = P.r.kid ? 1.15 : P.r.tempo; let o = null, x0, z0, y0, q = 0; const step = (T, f) => { let u = 0; return dt => { if (!o) { o = places_(P, s); P.seat = seatY(s) + high(P); P.toes = 0.30; P.knees = P.dangle = 0; } if (!u) { x0 = P.x; z0 = P.z; y0 = P.yaw; } u += dt * sp / T; const k = min(1, u); calm(P); f(k, dt); return u >= 1; }; };
    return chain([
      step(0.55, k => { if (!o.p) return; P.yaw = y0 + wrap(s.yaw - o.side * 0.75 - y0) * ease(k); holdBack(P, s, o, 0); }), // the hand on the chair
      step(0.62, k => { if (!o.p) return; q = o.p * ease(k); pull(id, q); P.g[G.lean] = 0.10; P.quick = 1.6; const m = 0.45 * q; P.x = x0 - sin(s.yaw) * m; P.z = z0 - cos(s.yaw) * m; holdBack(P, s, o, q); }), // out it comes
      step(0.95, k => { // in front of it; between two chairs sideways, with the side ahead
        const u = ease(k), mid = [o.side * (o.tight ? 0.33 : 0.40), o.f0], [mx, mz] = onto(s, ...mid), [ex, ez] = onto(s, 0, o.f0), A = (1 - u) * (1 - u), M = 2 * u * (1 - u), E = u * u; P.x = x0 * A + mx * M + ex * E; P.z = z0 * A + mz * M + ez * E; P.y += (s.y - P.y) * 0.2;
        P.yaw = y0 + wrap(s.yaw - (o.tight ? o.side * 1.1 * bump(k) : 0) - y0) * ease(k / 0.85); P.g[G.lean] = 0.05; P.g[G.down] = 0.35; if (k > 0.45) for (const h of ['L', 'R']) P.hand(h, 0.17, TABLE_H / P.size + 0.03, (s.far - 0.16 - o.f0) / P.size, 'table'); else if (k < 0.3 && o.p) holdBack(P, s, o, q); }),
      step(1.0, k => { // down. First the hips go back, then they sink; the feet stay
        P.glued = true; const back = ease((k - 0.05) / 0.62), low = ease((k - 0.20) / 0.62); lower(P, s, o.f0 + (-q - o.f0) * back, low); P.g[G.lean] = 0.055 + 0.50 * bump((k - 0.02) / 0.92); P.g[G.hf] += 0.16 * bump(k); P.g[G.down] = 0.42 * bump(k * 0.9); if (k > 0.35) onSeat(P, ease((k - 0.35) / 0.4)); else for (const h of ['L', 'R']) P.hand(h, 0.17, TABLE_H / P.size + 0.03, (s.far - 0.16 - o.f0) / P.size, 'table'); }),
      step(0.95, k => { P.glued = false; if (!o.p) k = 1; const h = k * 2 % 1, n = k < 0.5 ? 0 : 1, m = k >= 1 ? 1 : (n + ease(h / 0.75)) / 2, lift = o.p && k < 1 ? bump(h / 0.75) : 0; const now = q * (1 - m); pull(id, now); lower(P, s, -now, 1); P.g[G.hy] += 0.014 * lift; P.g[G.lean] = 0.10 + 0.10 * lift; P.g[G.down] = 0.25; onSeat(P); }), // in to the table
      dt => { settle(P, s); P.busy = false; pull(id, 0); return true; },
    ]);
  };
  const standUp = P => {
    let s = null, o = null, x0, z0, y0, q = 0; const sp = P.r.kid ? 1.15 : P.r.tempo, step = (T, f) => { let u = 0; return dt => { if (!u) { x0 = P.x; z0 = P.z; y0 = P.yaw; } u += dt * sp / T; const k = min(1, u); calm(P); f(k, dt); return u >= 1; }; }, edge = (y = 0.03) => { for (const h of ['L', 'R']) P.hand(h, 0.17, TABLE_H / P.size + y, (local(P, ...plateAt(s))[2] - 0.155 / P.size), 'edge'); };
    return chain([
      dt => { if (!P.at) return true; s = P.at; P.act = P.steps = null; P.busy = true; o = places_(P, s); const nap = P.spot?.cloth; strip(P); if (nap && P.things.napkin) P.put('napkin', nap); return true; }, // the napkin stays beside the plate
      step(0.62, k => { if (!s) return; q = o.p * ease(k); pull(s.id, q); P.glued = k < 0.55; lower(P, s, -q, 1); P.g[G.lean] = 0.16; P.g[G.down] = 0.3; edge(); }), // a push at the table: back goes the chair
      step(0.95, k => { if (!s) return; P.toes = 0.30; P.glued = k > 0.28; const up = ease((k - 0.30) / 0.52), on = ease((k - 0.34) / 0.6); lower(P, s, -q + (o.f0 + q) * on, 1 - up); if (up > 0.6) P.g[G.sit] = 0; P.g[G.lean] = 0.10 + 0.52 * bump((k - 0.05) / 0.85); P.g[G.hf] += 0.16 * bump(k); P.g[G.down] = 0.35 * bump(k); if (k < 0.75) edge(); }),
      step(0.90, k => { if (!s) return; P.glued = false; const u = ease(k), [mx, mz] = onto(s, o.side * (o.tight ? 0.33 : 0.40), o.f0), b = way.beside(s), A = (1 - u) * (1 - u), M = 2 * u * (1 - u), E = u * u; P.x = x0 * A + mx * M + b[0] * E; P.z = z0 * A + mz * M + b[1] * E; P.yaw = s.yaw - o.side * (o.tight ? 1.1 * bump(k) + 0.75 * ease((k - 0.4) / 0.6) : 0.75 * ease((k - 0.3) / 0.7)); P.g[G.down] = 0.2; if (k > 0.62 && o.p) holdBack(P, s, o, q); }),
      step(0.62, k => { if (!s || !o.p) return; const now = q * (1 - ease((k - 0.15) / 0.75)); pull(s.id, now); P.quick = 1.6; P.g[G.lean] = 0.09; holdBack(P, s, o, now); }), // and in it goes again
      dt => { if (s) pull(s.id, 0); P.put('napkin', null); return true; },
    ]);
  };

  // ---------------------------------------------------------------- at the table: acts. A step: [how long, what (q: seconds, k: 0..1), 'R' = and until that hand is there]; a function alone is done at once
  const start = (P, name, steps, soft = false) => { P.act = name; P.steps = steps; P.sn = 0; P.q = 0; P.soft = soft; };
  function act(P, dt) { if (!P.steps) return true; let s = P.steps[P.sn]; while (typeof s === 'function') { s(); s = P.steps[++P.sn]; P.q = 0; } if (!s) return true; P.dt = dt; P.q += dt * (P.even ? 1 : P.r.tempo); s[1](P.q, min(1, P.q / s[0]), dt); if (P.q >= s[0] && (!s[2] || P.there(s[2], s[3] || 0.02) || P.q > s[0] + 0.7)) { P.sn++; P.q = 0; } return false; }
  const TY = P => TABLE_H / P.size, EDGE = P => (P.at.far - 0.195) / P.size; // the table, in his own metres: how high, and where it begins
  const holds = P => (P.has.has(P.tool) && P.things[P.tool].at === 'R' ? P.tool : null), lies = (P, n = P.tool) => (n === 'spoon' ? P.spot.spoon : P.spot.tool);
  function home(P, side) { // where an idle hand lies
    const m = P.rests[side === 'L' ? 0 : 1], ty = TY(P), e = EDGE(P), k = P.r.kid ? 0.8 : 1; if (side === 'R' && holds(P)) { P.hand('R', 0.13 * k, ty + 0.075, e + 0.06, 'sticks'); return; }
    if (m === 'lap') P.hand(side, 0.075, (P.seat / P.size) + 0.175, 0.20, 'lap'); else if (m === 'fold') P.hand(side, side === 'L' ? -0.02 : -0.05, ty + (side === 'L' ? 0.032 : 0.062), e + (side === 'L' ? 0.10 : 0.075), 'fold'); else if (m === 'edge') P.hand(side, 0.17 * k, ty + 0.028, e + 0.005, 'edge'); else P.hand(side, 0.145 * k, ty + 0.030, e + 0.075, 'table');
  }
  const RESTS = [['table', 'table'], ['edge', 'table'], ['lap', 'table'], ['fold', 'fold'], ['table', 'edge'], ['lap', 'lap']];
  function gaze(P, dt) { // whom he looks at when he does nothing special with his eyes
    P.gz -= dt; const q = P.party, talks = q.talker; if (P.gz < 0) { P.gz = rnd(1.3, 3.8); const o = q.who.filter(O => O !== P && O.at), r = R(); P.eye = talks && talks !== P && r < 0.78 ? talks : o.length && r < 0.72 ? some(o) : r < 0.85 ? 'dish' : 'round'; if (P.eye === 'round') P.wander = [rnd(-1, 1), rnd(-0.12, 0.1)]; if (me.close(P) < 3.2 && R() < 0.3 && abs(me.y - P.y) < 1.5) P.eye = 'you'; }
    const e = P.eye; if (e === 'you') eyesMe(P); else if (e && typeof e === 'object') eyesOn(P, e); else if (e === 'dish') { P.g[G.yaw] = 0; P.g[G.down] = 0.5; } else { P.g[G.yaw] = P.wander?.[0] || 0; P.g[G.down] = P.wander?.[1] || 0; P.g[G.twist] += P.g[G.yaw] * 0.2; }
  }
  const smile = (P, k = 1) => { P.g[G.sx] = 1 + 0.25 * k; P.g[G.sy] = 1 + 0.1 * k; };
  const nodding = (P, w = 5) => { P.g[G.down] += max(0, sin(P.age * w + P.i)) * 0.13 * (sin(P.age * 0.8 + P.i * 2) > 0.1 ? 1 : 0); };
  const mouthAt = (P, dx = 0, dy = 0, dz = 0) => [P.mouth[0] + dx, P.mouth[1] + dy, P.mouth[2] + dz];
  // take something from the table into the right hand; put it back where it stood
  const take = (P, n, where, grip, up = 0) => [[0.42, () => { const [a, b, c] = local(P, ...where); P.grasp('R', n, a, b + up, c, grip); gazeDish(P, a, c); }, 'R'], () => P.put(n, 'R')];
  const back = (P, n, where, grip, up = 0) => [[0.48, () => { const [a, b, c] = local(P, ...where); P.grasp('R', n, a, b + up + 0.004, c, grip); gazeDish(P, a, c); }, 'R', 0.012], () => P.put(n, where)];
  const gazeDish = (P, a, c) => { P.g[G.yaw] = clamp(atan2(a, c) * 0.7, -0.6, 0.6); P.g[G.down] = 0.46; };
  const lift = (P, n, grip, x, y, z) => [0.34, () => { P.grasp('R', n, x, y, z, grip); gaze(P, 0); }];
  const toTool = (P, n) => () => { const [a, b, c] = local(P, ...lies(P, n)); P.tip(a + 0.01, b + 0.012, c + 0.09, 'sticks', n); gazeDish(P, a, c); };
  const downTool = P => { const n = holds(P); return n ? [[0.42, toTool(P, n), 'R', 0.03], () => P.put(n, lies(P, n))] : []; };
  const upTool = (P, n = P.tool) => (P.things[n]?.at === 'R' ? [] : [...downTool(P), () => { P.tool = n; }, [0.40, toTool(P, n), 'R', 0.03], () => P.put(n, 'R')]);

  // A mouthful. The tool goes to a real piece on the plate; from the moment it is lifted that piece is no longer on the plate but between the sticks,
  // and the mouth closes over it. Noodles hang and are drawn in, soup is a level spoon you blow on, rice comes out of the little bowl in the left hand.
  const BITE = 0.030; // how much of the plate goes at a time: they eat calmly, so most guests have something before them
  const lower_ = P => { const d = dishOf.get(P.at.id); if (d) { d[1] = max(0, d[1] - BITE); food(P.at, d[0], d[1]); } };
  function eat(P) {
    const g = P.g, ty = TY(P), e = EDGE(P), s = P.size, d0 = dishOf.get(P.at.id), kind = d0?.[0] || '', wet = spoons(kind) && !!P.things.spoon, tool = wet ? 'spoon' : P.main, noodle = kind === 'noodles' && tool === 'sticks' && !!P.things.strand, bowl = !wet && P.has.has('bowl') && R() < 0.7, n = P.r.kid ? 2 : R() < 0.5 ? 3 : 2, l = [...upTool(P, tool)], far = P.at.far / s, kid = P.r.kid ? 0.8 : 1, hold = wet ? 'spoon' : 'sticks', up = u => { const m = P.mouth; return [0.05 - 0.02 * u, ty + 0.10 + (m[1] - 0.165 - ty - 0.10) * u, e + 0.07 + (m[2] + 0.115 - e - 0.07) * u]; }; let hi = 0, from = [0, ty + 0.04, far], rice = false, bit = 'bite', str = 0;
    if (bowl) l.push([0.40, () => { const [a, b, c] = local(P, ...P.spot.bowl); P.hand('L', a - 0.05, b + 0.02, c - 0.07, 'palm'); P.hand('R', 0.12, ty + 0.10, e + 0.08, 'sticks'); gazeDish(P, a, c); }, 'L', 0.03], () => P.put('bowl', 'L'));
    const lean = bowl ? 0.10 : wet ? 0.23 : 0.19, left = (u = 1) => { if (bowl) { hi += (u - hi) * min(1, P.dt * 5.6); const b = up(hi); P.grasp('L', 'bowl', ...b, 'palm'); if (rice) from = [b[0] - 0.01, b[1] + 0.066, b[2] + 0.005]; } else home(P, 'L'); };
    const hung = k => { if (!noodle || rice) return; const p = B.spout(P, tool, 0, 0, 0); if (p) { P.things.strand.ky = max(0.12, k); P.put('strand', [p[0], p[1], p[2], P.yaw]); } }; // noodles hang straight down from the sticks
    for (let i = 0; i < n; i++) {
      l.push(() => { const d = dishOf.get(P.at.id); rice = bowl && (i % 2 === 1 || !d || d[1] <= 0.03); if (rice) return; const m = morsel(P.at.id); if (!m) { from = [rnd(-0.02, 0.02), ty + 0.03, far]; return; } from = local(P, ...m); from[1] = max(ty + 0.012, from[1]); },
        [0.40, () => { g[G.lean] = lean; left(rice ? 1 : 0.35); P.tip(from[0], from[1] + 0.055, from[2], rice ? 'bite' : hold, tool); gazeDish(P, from[0], from[2]); g[G.down] = 0.52; P.pinch = 1.5; }], // over the piece
        [wet ? 0.42 : 0.40, (q, k) => { g[G.lean] = lean + 0.02; left(rice ? 1 : 0.35); P.quick = 1.4; if (wet) P.tip(from[0], from[1] - 0.012 + 0.018 * k, from[2] - 0.035 + 0.05 * ease(k), hold, tool); else P.tip(from[0] + sin(q * 15) * 0.006 * (1 - k), from[1] + 0.004 + 0.012 * abs(sin(q * 9)) * (1 - k), from[2], rice ? 'bite' : hold, tool); P.pinch = 1.5 - ease(k) * (rice ? 0.7 : 0.6); gazeDish(P, from[0], from[2]); g[G.down] = 0.55; }, 'R', 0.02], // down to it, and the sticks close
        () => { bit = rice ? 'rice' : biteOf(kind); if (!P.things[bit]) bit = 'bite'; P.pinch = bit === 'dumpling' || bit === 'shrimp' ? 1.15 : 0.9; if (bit !== 'strand' || !noodle) { if (P.things[bit]) P.things[bit].ky = undefined; P.put(bit, ['on', tool, wet ? 0.003 : 0.004]); } else hung(0.4); if (!rice) lower_(P); }, // now it is no longer on the plate
        ...(noodle && !rice ? [[0.45, (q, k) => { g[G.lean] = lean + 0.03; left(0.35); P.tip(from[0], from[1] + 0.03 + 0.09 * ease(k), from[2], hold, tool); hung(0.4 + 0.75 * ease(k)); g[G.down] = 0.5; }]] : []), // drawn up out of the heap
        [wet ? 0.62 : 0.44, (q, k) => { g[G.lean] = lean + 0.06; left(rice ? 1 : 0.35); P.arc = 0.4; const m = mouthAt(P, -0.02, 0.0, 0.10), u = ease(k), h = wet || !noodle || rice ? 0.05 : 0.12; P.tip(from[0] + (m[0] - from[0]) * u, from[1] + h + (m[1] - from[1] - h) * u, from[2] + (m[2] - from[2]) * u, rice || k > (wet ? 0.6 : 0.4) ? 'bite' : hold, tool); hung(1.1); g[G.yaw] = 0; g[G.down] = 0.42; }], // up
        ...(wet || i === 0 && !rice && R() < 0.35 ? [[wet && i ? 0.35 : 0.75, q => { g[G.lean] = lean + 0.05; left(); P.tip(...mouthAt(P, -0.012, -0.012, 0.085), 'bite', tool); hung(1.1); g[G.yaw] = 0; g[G.down] = 0.34; g[G.sx] = 0.42; g[G.sy] = 1.25 + 0.1 * sin(q * 20); g[G.brow] = 0.5; }]] : []), // hot: a breath over it
        [0.34, (q, k) => { g[G.lean] = lean + 0.09; left(); P.tip(...mouthAt(P, 0, wet ? -0.008 : -0.002, 0.020 - 0.016 * k), 'bite', tool); hung(1.05); P.quick = 1.4; g[G.yaw] = 0; g[G.down] = 0.22; g[G.tx] = 0.5; g[G.ty] = q > 0.05 ? 0.85 : 0; }, 'R', 0.03], // the mouth opens and it goes in
        ...(noodle ? [[0.55, (q, k) => { if (rice) return; g[G.lean] = lean + 0.08; left(); P.tip(...mouthAt(P, 0, -0.004, 0.010), 'bite', tool); hung(1.05 * (1 - k)); g[G.yaw] = 0; g[G.down] = 0.26; g[G.sx] = 0.45; g[G.sy] = 1.3; g[G.brow] = 0.4; }]] : []), // drawn in, the lips round
        () => { noBite(P); P.pinch = 1; },
        [0.36, () => { g[G.lean] = lean * 0.8; left(); P.tip(...mouthAt(P, -0.06, -0.08, 0.13), 'bite', tool); g[G.sx] = 0.6; g[G.sy] = 1.2; g[G.down] = 0.15; }],
        [i === n - 1 ? rnd(1.3, 2.2) : rnd(0.7, 1.4), q => { g[G.lean] = lean * 0.45 + 0.04; left(0.25); P.hand('R', 0.13 * kid, ty + 0.10, e + 0.08, 'sticks'); const c = sin(q * 9.5); g[G.sx] = 0.72 + 0.12 * c; g[G.sy] = 1.1 + 0.18 * c; if (q < 0.7 && i === 0) { g[G.joy] = P.r.gay > 0.5 ? 1 : 0; g[G.brow] = 0.7; g[G.down] = 0.1; } else gaze(P, 0.016); if (P.eye && P.party.talker === P.eye) nodding(P); }]); // chewing: good! and then he looks at who tells something
    }
    if (bowl) l.push([0.44, () => { const [a, b, c] = local(P, ...P.spot.bowl); P.hand('L', a - 0.05, b + 0.014, c - 0.07, 'palm'); P.hand('R', 0.13, ty + 0.10, e + 0.08, 'sticks'); gazeDish(P, a, c); }, 'L', 0.016], () => P.put('bowl', P.spot.bowl)); if (R() < 0.45) l.push(() => { if (P.steps) P.steps.splice(P.sn + 1, 0, ...downTool(P)); }); l.push([0.05, () => { home(P, 'L'); home(P, 'R'); }]); return l;
  }
  // the napkin from the lap to the mouth, left, right, and back
  function wipe(P) {
    const g = P.g, at_ = (dx, k = 0) => P.grasp('R', 'napkin', dx, P.mouth[1] - 0.012, P.mouth[2] + 0.030 + 0.03 * k, 'mouth'), lap = up => { const [a, b, c] = local(P, ...P.spot.lap); P.grasp('R', 'napkin', a, b + up, c, 'table'); g[G.down] = 0.5; home(P, 'L'); };
    return [...downTool(P), [0.42, () => lap(0.01), 'R', 0.03], () => P.put('napkin', 'R'), [0.45, () => { home(P, 'L'); at_(-0.01, 1); g[G.down] = 0.12; }, 'R', 0.04], [0.85, q => { home(P, 'L'); at_(0.026 * sin(q * 9)); P.quick = 1.4; g[G.down] = 0.16; g[G.over] = 0.05 * sin(q * 9); g[G.sx] = 0.6; g[G.joy] = q > 0.2 && q < 0.7 ? 1 : 0; }], [0.45, () => lap(0.02), 'R', 0.03], () => P.put('napkin', P.spot.lap), [0.4, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); smile(P, 1.3); }]];
  }
  // the plate is empty: down with the sticks, the napkin, and back in the chair, full and content
  const full = P => { const g = P.g; return [...wipe(P), [2.4, (q, k) => { P.hand('L', -0.01, P.seat / P.size + 0.30, 0.165, 'fold'); P.hand('R', -0.03, P.seat / P.size + 0.33 + 0.012 * sin(q * 4), 0.185, 'fold'); g[G.lean] = -0.05; g[G.hf] = -0.10; g[G.down] = 0.05 - 0.1 * bump(k); g[G.joy] = k > 0.15 && k < 0.6 ? 1 : 0; smile(P, 1.5); g[G.R + 12] = g[G.L + 12] = -0.3 + 0.7 * bump(k * 1.2); if (k > 0.6) gaze(P, 0.016); }]]; };
  function sip(P, from) { // the glass is in the hand: to the mouth, head back, and down again
    const g = P.g, n = P.r.drink, ty = TY(P), e = EDGE(P), top = n === 'cup' ? 0.056 : n === 'juice' ? 0.150 : 0.106, was = P.level, dry = max(0, was - (n === 'juice' ? 0.17 : 0.2)), both = P.r.kid || n === 'cup' && R() < 0.5, L = () => { if (both) { const q = P.c; P.hand('L', q[G.R] + 0.115, q[G.R + 1] + 0.005, q[G.R + 2] + 0.005, 'sip'); } else home(P, 'L'); };
    return [[0.46, (q, k) => { const m = mouthAt(P, -0.004, -top * 0.80 - 0.05 * (1 - k), 0.062 + 0.05 * (1 - k)); P.grasp('R', n, ...m, 'sip'); L(); g[G.lean] = 0.07; g[G.yaw] *= 0.3; g[G.down] = 0.12; }], [n === 'juice' ? 1.2 : 0.95, (q, k) => { const b = bump(k); P.grasp('R', n, ...mouthAt(P, -0.004, -top * 0.80 + 0.012 * b, 0.058 + 0.012 * b), 'sip'); L(); g[G.lean] = 0.06 - (n === 'juice' ? -0.06 : 0.05) * b; g[G.down] = n === 'juice' ? 0.3 : 0.02 - 0.24 * b; g[G.yaw] = 0; g[G.sx] = 0.55; g[G.sy] = 1.15; P.level = was + (dry - was) * ease(k); glass(P); }],
      [0.40, () => { P.grasp('R', n, ...mouthAt(P, -0.05, -0.20, 0.17), 'lift'); g[G.lean] = 0.05; gaze(P, 0); smile(P); home(P, 'L'); }]];
  }
  const drink = P => { const w = P.spot.drink, n = P.r.drink, up = 0; return [...downTool(P), ...take(P, n, w, 'glass', up), ...sip(P), ...(R() < 0.35 ? [[rnd(0.8, 1.8), q => { P.grasp('R', n, -0.10, TY(P) + 0.13 + 0.006 * sin(q * 2), EDGE(P) + 0.10, 'lift'); home(P, 'L'); gaze(P, 0.016); smile(P); nodding(P); }]] : []), ...back(P, n, w, 'glass', up), [0.35, () => { home(P, 'R'); home(P, 'L'); gaze(P, 0.016); smile(P); }]]; };
  // telling something: only with hands, head and shoulders. Every sentence is one gesture: a small wind up, the stroke, a hold with two small beats, back
  // The elbows stay bent and near the body: nobody talks with a stretched arm
  const NEAR = P => min(EDGE(P), 0.25 * (P.r.kid ? 0.85 : 1)), SAY = {
    open: (P, k, b) => { P.hand('R', 0.19, TY(P) + 0.10 + 0.08 * k + b, NEAR(P) + 0.05 * k, 'open'); }, two: (P, k, b) => { for (const h of ['R', 'L']) P.hand(h, 0.17 + 0.05 * k, TY(P) + 0.10 + 0.08 * k + b, NEAR(P) + 0.04 * k, 'open'); },
    large: (P, k, b) => { const w = 0.08 + 0.17 * k * P.r.big; for (const h of ['R', 'L']) P.hand(h, w, TY(P) + 0.19 + b, NEAR(P) + 0.03, 'tell'); }, heart: (P, k, b) => { P.hand('R', -0.055, P.rest[2][1] + P.c[G.hy] + 0.02 + b * 0.4, 0.155, 'heart'); }, left: (P, k, b) => { P.hand('L', 0.19, TY(P) + 0.10 + 0.08 * k + b, NEAR(P) + 0.05 * k, 'open'); },
    roll: (P, k, b, q) => { const a = q * 6; P.hand('R', 0.11 + 0.045 * cos(a), TY(P) + 0.17 + 0.045 * sin(a), NEAR(P) + 0.03, 'tell'); }, there: (P, k, b) => { P.hand('R', 0.27, TY(P) + 0.10 + 0.14 * k + b, NEAR(P) + 0.05, 'open'); },
  };
  function tell(P) {
    const g = P.g, n = floor(rnd(2, 4.4)), l = [...(R() < 0.6 ? downTool(P) : [])], names = Object.keys(SAY); let was = '';
    for (let i = 0; i < n; i++) { const free = !holds(P) || l.length, w = some(names.filter(x => x !== was && (free || x === 'left'))), T = rnd(1.1, 1.9), side = rnd(-1, 1), who_ = some(P.party.who.filter(o => o !== P && o.at)); was = w; l.push(() => { P.eye = who_; P.gz = T + 0.4; }, [T, (q, k) => { home(P, 'L'); home(P, 'R'); const s = ease(k / 0.22), b = 0.036 * P.r.big * sin(q * 9.5) * s; SAY[w](P, s, b, q); gaze(P, 0); g[G.lean] = 0.07 + 0.07 * s; g[G.over] = 0.07 * side * s; if (P.eye?.at) { const [a] = local(P, P.eye.x, 0, P.eye.z), c = local(P, P.eye.x, 0, P.eye.z)[2], t = clamp(atan2(a, c), -0.9, 0.9); g[G.twist] += 0.22 * t * s; g[G.side] -= 0.05 * t * s; } /* he turns to who sits beside him */ g[G.side] += 0.03 * side; g[G.brow] = 0.7 * bump(k * 1.4); g[G.down] += 0.05 * sin(q * 9.5 - 0.6) * s; P.calm = 1.1; smile(P, 0.8); P.g[G.R + 12] = P.g[G.L + 12] = w === 'two' || w === 'large' ? 0.5 * s : 0; }]); }
    // to whom he told it: that one nods, or both laugh about it
    l.push(() => { const Q = P.eye; if (!Q?.at || !Q.soft && Q.steps || Q.busy || Q.act === 'laugh') return; Q.eye = P; Q.gz = 2.4; if (R() < 0.25 + 0.6 * max(P.r.gay, Q.r.gay)) { const T = rnd(1.1, 1.7); start(Q, 'laugh', laugh(Q, T), true); P.after = p => start(p, 'laugh', laugh(p, T * 0.8), true); } }, [0.4, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0); smile(P); }]); return l;
  }
  function rest(P) { // listening, looking round, chin in the hand, leaning back
    const g = P.g, T = rnd(2.2, 4.8), how = P.r.kid ? some(['look', 'sway']) : some(['look', 'lean', 'chin', 'listen', 'listen', 'back', 'wipe']); if (R() < 0.6) P.rests = some(RESTS);
    if (how === 'chin' && !holds(P)) return [[T, () => { home(P, 'L'); const m = P.mouth; P.hand('R', 0.035, m[1] - 0.105, m[2] - 0.045, 'chin'); g[G.lean] = 0.19; g[G.side] = -0.05; gaze(P, 0.016); g[G.over] = -0.09; g[G.R + 12] = 0.8; nodding(P, 3.5); }]];
    if (how === 'wipe') return wipe(P);
    if (how === 'back') { P.rests = some([['lap', 'lap'], ['edge', 'edge'], ['lap', 'table']]); return [...downTool(P), [T, () => { home(P, 'L'); home(P, 'R'); g[G.lean] = -0.02; g[G.hf] = -0.09; gaze(P, 0.016); smile(P, 0.6); g[G.R + 12] = g[G.L + 12] = -0.4; }]]; }
    return [[T, q => { home(P, 'L'); home(P, 'R'); g[G.lean] = how === 'listen' || how === 'lean' ? 0.17 : 0.06; gaze(P, 0.016); g[G.side] = (how === 'lean' ? 0.09 : 0.025) * sin(P.i * 2.1 + floor(P.age / 7)); g[G.over] = 0.08 * sin(P.age * 0.55 + P.i); if (how === 'listen') { nodding(P); smile(P, 0.7); g[G.brow] = 0.4; } if (how === 'sway') { g[G.side] = 0.09 * sin(q * 2.6); g[G.over] = -0.10 * sin(q * 2.6 - 0.5); smile(P); } }]];
  }
  function wave(P, sits) { // look up, eyes wide, a smile, and then the hand
    const g = P.g, L = sits ? holds(P) || P.act === 'drink' : carry(P) ? false : false, side = L ? 'L' : 'R', hi = P.rest[3][1] + (P.r.kid ? 0.16 : 0.10), other = side === 'L' ? 'R' : 'L', idle = () => { if (sits) { home(P, 'L'); home(P, 'R'); g[G.lean] = 0.03; } else arms(P); eyesMe(P); smile(P, 1.6); };
    const o = side === 'R' ? G.R : G.L, m = side === 'R' ? -1 : 1, T = P.r.kid ? 1.9 : 1.35;
    return [[0.32, () => { idle(); g[G.brow] = 1; P.wide_ = 1.12; }], [0.36, () => { idle(); g[G.brow] = 1; P.hand(side, 0.33, hi + P.c[G.hy] - 0.03, 0.09, 'wave'); g[o + 12] = 0.7; g[G.over] = -0.05 * m; }],
      [T, q => { idle(); P.wide_ = 1; const w = sin(q * 13.5 * (0.9 + 0.1 * P.r.tempo)); P.hand(side, 0.335 + 0.035 * w, hi + P.c[G.hy], 0.09, 'wave'); g[o + 3] += m * 0.42 * w; g[o + 12] = 0.7; P.quick = 1.75; g[G.over] = -0.09 * m; g[G.side] = -0.035 * m; g[G.joy] = P.r.gay > 0.55 && q > 0.35 && q < 1 ? 1 : 0; if (P.r.gay > 0.7) { g[G.tx] = 0.8; g[G.ty] = 0.6; } }], [0.5, () => { idle(); g[G.lean] += 0.06; P.g[G.down] += 0.06; }]];
  }
  function laugh(P, T) { const g = P.g, how = some(['mouth', 'back', 'table', 'side']), shut = how === 'mouth' || R() < 0.75, away = rnd(0, 0.35), s = R() < 0.5 ? 1 : -1; return [[away + 0.05, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0); smile(P, 1.5); }], [T, (q, k) => { home(P, 'L'); home(P, 'R'); gaze(P, 0); const e = 1 - ease((k - 0.72) / 0.28), sh = sin(q * 17) * e; P.calm = 2.2; P.quick = 1.9; g[G.joy] = shut && k > 0.12 && k < 0.78 ? 1 : 0; g[G.tx] = 0.95; g[G.ty] = k < 0.85 ? 0.72 + 0.22 * sin(q * 10.5) : 0; g[G.brow] = 0.8; g[G.lean] = (how === 'back' ? -0.17 : how === 'table' ? 0.30 : how === 'side' ? 0.16 : 0.12) * e + 0.05 + sh * 0.05; g[G.down] += (how === 'back' ? -0.40 : how === 'table' ? 0.26 : -0.18) * e + sh * 0.075; g[G.side] = (how === 'side' ? 0.20 : 0.05) * s * e; g[G.over] = 0.11 * s * e; g[G.R + 12] = g[G.L + 12] = 0.6 * e + sh * 1.1; if (how === 'mouth' && !holds(P)) P.hand('R', -0.012, P.mouth[1] - 0.055, P.mouth[2] + 0.075, 'mouth'); if (how === 'table') P.hand('L', 0.13, TY(P) + 0.03 + 0.05 * max(0, sin(q * 12)) * e, EDGE(P) + 0.10, 'table'); }], [0.5, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); smile(P, 1.4); }]]; }
  // all glasses to the middle: everybody at the same moment
  function toast(P, c) {
    const g = P.g, n = P.r.drink, w = P.spot.drink, dx = c.x - P.x, dz = c.z - P.z, d = hypot(dx, dz) || 1, far = clamp(d - 0.045, 0.3, 0.70), p = [P.x + dx / d * far - cos(P.yaw) * 0.02, P.at.y + TABLE_H + 0.27, P.z + dz / d * far + sin(P.yaw) * 0.02], up = (k, more = 0) => { const [a, b, z] = local(P, ...p); P.grasp('R', n, a, b - 0.05 + more, z - 0.10 * (1 - k), 'toast'); g[G.lean] = 0.10 + 0.10 * k; home(P, 'L'); gaze(P, 0.016); smile(P, 1.4); g[G.brow] = 0.7; };
    return [...take(P, n, w, 'glass'), [0.55, () => { P.grasp('R', n, -0.11, TY(P) + 0.20, EDGE(P) + 0.05, 'lift'); home(P, 'L'); gaze(P, 0.016); smile(P, 1.4); }], [0.50, (q, k) => { up(ease(k)); }], [0.42, (q, k) => { up(1.15 - 0.3 * ease(k), 0.02 * bump(k)); P.quick = 1.3; }], [0.35, () => { up(0.2); }], ...sip(P), ...back(P, n, w, 'glass'), [0.5, () => { home(P, 'R'); home(P, 'L'); gaze(P, 0.016); smile(P, 1.4); g[G.down] += 0.05; }]];
  }
  function pour(P, Q) { // tea for the neighbour, or for himself
    const g = P.g, w = P.spot.pot, cup = Q.spot.drink, pot = P.things.teapot, tea = P.things.tea; let y0 = 0; const over = (k, h) => { const [a, b, c] = local(P, ...cup), dx = a - 0.0, dz = c, l = hypot(dx, dz) || 1; P.grasp('R', 'teapot', a - 0.175 + 0.03 * k, b + 0.135 + h, c - 0.075, k > 0.5 ? 'pour' : 'pot'); g[G.lean] = 0.16; P.g[G.yaw] = clamp(atan2(a, c), -0.8, 0.8); P.g[G.down] = 0.42; P.hand('L', 0.10, TY(P) + 0.03, EDGE(P) + 0.05, 'edge'); };
    const from = () => { const [a, b, c] = local(P, ...w); P.grasp('R', 'teapot', a, b, c, 'pot'); gazeDish(P, a, c); home(P, 'L'); }; return [...downTool(P), [0.5, from, 'R'], () => P.put('teapot', 'R'), [0.62, () => { over(0, 0.05); P.arc = 1; }, 'R', 0.05], [0.45, () => over(1, 0.02)], [1.35, q => { over(1, 0.02 + 0.04 * bump(q / 1.35)); if (q > 0.18 && q < 1.2) stream(P, cup); else P.put('tea', null); if (q > 0.3 && Q !== P && Q.soft) { Q.eye = P; Q.gz = 1; } }], () => P.put('tea', null), [0.4, () => { over(0, 0.06); smile(P); }], [0.55, () => { from(); P.arc = 1; }, 'R', 0.014], () => P.put('teapot', w), [0.4, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); smile(P, 1.2); }]];
  }
  function stream(P, cup) { const e = B.spout(P, 'teapot', 0, 0.092, 0.122); if (!e) return; const [x, y, z] = e, h = max(0.02, y - cup[1] - 0.045); P.put('tea', [x + (cup[0] - x) * 0.15, y, z + (cup[2] - z) * 0.15, 0]); P.things.tea.ky = h; }
  function pick(P) { // what now?
    const q = P.party, dish_ = old.has(P.at.id) ? null : dishOf.get(P.at.id) /* never from the plate of who sat here before */, left = dish_?.[1] || 0; if (P.after) { const f = P.after; P.after = null; f(P); return; } if (P.gift) { const f = P.gift; P.gift = null; f(P); if (P.steps) return; } if (P.want) { const f = P.want; P.want = null; if (f(P)) return; } if (left > 0.03) P.hungry = true; else if (P.hungry && dish_) { P.hungry = false; return start(P, 'full', full(P), true); } const mine = q.talker === P;
    if (mine) return start(P, 'tell', tell(P), true); const r = R(); if (q.talker && r < 0.35) return start(P, 'rest', rest(P), true); if (left > 0.03 && r < (q.stay < 60 ? 0.9 : 0.72)) return start(P, 'eat', eat(P)); if (r < 0.86 && !(P.level < 0.06)) return start(P, 'drink', drink(P)); start(P, 'rest', rest(P), true);
  }
  function dine(P, dt) {
    P.rests ||= some(RESTS); P.gz ??= 0; calm(P); P.arc = 1; P.wide_ = 1; { const S = P.soft && server?.(P); if (S) { P.act = P.steps = null; P.rests = RESTS[2]; home(P, 'L'); home(P, 'R'); P.hand('R', 0.10, P.seat / P.size + 0.175, 0.20, 'lap'); eyesOn(P, S); P.g[G.lean] = -0.03; P.g[G.brow] = 0.6; smile(P, 1.4); P.g[G.down] += 0.12 * max(0, sin(P.age * 4)); return; } } /* he makes room for the plate */ if (!P.act || !P.steps) pick(P); if (act(P, dt)) { pick(P); act(P, 0.001); } const g = P.g;
    if (P.r.kid) { const v = P.act === 'eat' ? 0.10 : 0.34, w = P.age * 4.3; P.kick = (P.kick || 0) + (v - (P.kick || 0)) * min(1, dt * 1.5); P.legs[0] = sin(w) * P.kick; P.legs[1] = sin(w + 2.6 + sin(P.age * 0.3)) * P.kick; g[G.ho] += 0.02 * sin(w); }
  }
  const soon = (P, f) => { if (P.soft || !P.steps) { f(P); } else P.want = q => { f(q); return true; }; }; // now, if he does nothing that must be finished first; otherwise right after it
  const around = q => { const s = seat.get(q.id) || q; plateAt(s); return places_(null, s); }; // for who sits down by hand: table_me.js
  return { around, sit, settle, lay, strip, sitDown, standUp, start, act, home, gaze, smile, nodding, mouthAt, eat, drink, tell, rest, wave, laugh, toast, pour, pick, dine, soon, wipe, full };
}
