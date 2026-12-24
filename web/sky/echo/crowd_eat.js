// CHEN'S GARDEN: what the guests do at the table: eating with chopsticks, a spoon or a fork, drinking, telling, laughing, pouring tea.
// Out of crowd.js, which says who sits where and hands over its helpers.
//   const T = createTable({ B, G, me, seat, dishOf, food, local, eyesAt, eyesOn, eyesMe, calm, carry, arms, TABLE_H })      T.dine(P, dt)      T.start(P, name, steps, soft)
import { G } from './crowd_body.js';
import { SPOON } from './crowd_things.js';

const { sin, cos, max, min, abs, PI, hypot, atan2, floor } = Math, R = Math.random, some = l => l[floor(R() * l.length)], clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)), rnd = (a, b) => a + R() * (b - a), bump = k => sin(clamp(k, 0, 1) * PI);

// ------------------------------------------------------------------ the table of times of one mouthful, in seconds: guests and you
export const EAT = { look: 0.22, reach: 0.7, pick: 0.45, up: 1.05, in: 0.3, down: 0.6, swallow: 0.5 };
// what is on the plate: how high it lies on a full plate and how far from the middle you take it (metres), and what then hangs on the sticks
const FOOD = { rice: [0.054, 0.045, 'bite', 'bite', 'bite_curl', 'bite_green'], noodles: [0.054, 0.045, 'bite_strand'], curry: [0.052, 0.045, 'bite_slice', 'bite_green', 'bite_green'], babi: [0.040, 0.050, 'bite_slice'], dumplings: [0.050, 0.056, 'bite_half'], duck: [0.042, 0.040, 'bite_slice'], scampi: [0.042, 0.050, 'bite_curl', 'bite_green'], rolls: [0.046, 0.030, 'bite_half', 'bite_green'], soup: [0.050, 0.030, 'bite_soup'], drink: [0.110, 0, 'bite_soup'] };
export const toolOf = kind => (kind === 'soup' || kind === 'drink' ? 'spoon' : 'sticks'); // a child has a fork where others have sticks
export const foodOf = kind => FOOD[kind] || FOOD.curry;
export const biteOf = (kind, i = 0) => { const f = foodOf(kind); return f[2 + i % (f.length - 2)]; };
// where the handle goes, seen from the point: az round (0 = straight back to you, + = to your right), el up, roll: how far the palm turns up to your face
export const HOLDS = { rest: [0.62, 0.24, 0.1], plate: [0.50, 0.66, 0], bowl: [0.75, 0.62, 0.25], mouth: [1.95, -0.30, 0.75], spoon: [0.55, SPOON, 0], sip: [1.55, SPOON, 0], lie: [0.02, 0.10, 0] };
const TV = [0, 0, 0], UV = [0, 0, 0];
export function axes([az, el, roll], T = TV, U = UV) { const c = cos(el), x = -sin(az) * c, y = sin(el), z = -cos(az) * c, a = -cos(az), b = -sin(az), k = cos(roll), n = sin(roll), ux = -a, uz = b, vx = y * uz, vy = z * ux - x * uz, vz = -y * ux; T[0] = x; T[1] = y; T[2] = z; U[0] = ux * k - vx * n; U[1] = -vy * n; U[2] = uz * k - vz * n; return [T, U]; }
export const soft = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * k * (10 - 15 * k + 6 * k * k)); // as a hand goes: slow, fast, slow

export function createTable({ B, me, dishOf, food, local, eyesAt, eyesOn, eyesMe, calm, carry, arms, lay, TABLE_H, staff = () => [] }) {
  // ---------------------------------------------------------------- at the table: acts. A step: [how long, what (q: seconds, k: 0..1), 'R' = and until that hand is there]; a function alone is done at once
  const start = (P, name, steps, soft = false) => { P.act = name; P.steps = steps; P.sn = 0; P.q = 0; P.soft = soft; };
  function act(P, dt) { if (!P.steps) return true; let s = P.steps[P.sn]; while (typeof s === 'function') { s(); s = P.steps[++P.sn]; P.q = 0; } if (!s) return true; P.dt = dt; P.q += dt * (P.even ? 1 : P.r.tempo); s[1](P.q, min(1, P.q / s[0]), dt); if (P.q >= s[0] && (!s[2] || P.there(s[2], s[3] || 0.02) || P.q > s[0] + 0.7)) { P.sn++; P.q = 0; } return false; }
  const TY = P => TABLE_H / P.size, EDGE = P => (P.at.far - 0.195) / P.size; // the table, in his own metres: how high, and where it begins
  const holds = P => (P.has.has(P.tool) && P.things[P.tool].at === 'R' ? P.tool : null);
  // the point of what he eats with, and how he holds it. It is kept, so the next movement starts where this one stopped
  function aim(P, p, h, elbow = -0.05, curl = 1) { const o = P.tp ||= { p: [0, 0, 0], h: [0, 0, 0] }; for (let i = 0; i < 3; i++) { o.p[i] = p[i]; o.h[i] = h[i]; } axes(h); P.point(P.tool, p[0], p[1], p[2], TV, UV, curl, elbow); P.age_ = P.age; }
  // a movement of the point from where it is to a place that may move itself (the mouth): arc = how much higher it goes on the way
  const glide = (P, T, to, hold, o = {}) => { let a = null; const p = [0, 0, 0], h = [0, 0, 0]; return [T, (q, k, dt) => { a ||= { p: [...P.tp.p], h: [...P.tp.h] }; const b = to(q, k), u = soft(k), v = ease((k - 0.05) / 0.95); for (let i = 0; i < 3; i++) { p[i] = a.p[i] + (b[i] - a.p[i]) * u; h[i] = a.h[i] + (hold[i] - a.h[i]) * v; } p[1] += (o.arc || 0) * bump(u); o.each?.(q, k, dt); P.quick = o.quick || 1.75; aim(P, p, h, o.elbow); }, o.wait ? 'R' : 0, o.wait]; };
  function home(P, side) { // where an idle hand lies
    const m = P.rests[side === 'L' ? 0 : 1], ty = TY(P), e = EDGE(P), k = P.r.kid ? 0.8 : 1; if (side === 'R' && holds(P)) { aim(P, [-0.125 * k, ty + 0.024, e + 0.205 * k], P.things[P.tool].name === 'spoon' ? HOLDS.spoon : HOLDS.rest, 0.02); return; }
    if (m === 'lap') P.hand(side, 0.075, (P.seat / P.size) + 0.175, 0.20, 'lap'); else if (m === 'fold') P.hand(side, side === 'L' ? -0.02 : -0.05, ty + (side === 'L' ? 0.032 : 0.062), e + (side === 'L' ? 0.10 : 0.075), 'fold'); else if (m === 'edge') P.hand(side, 0.17 * k, ty + 0.028, e + 0.005, 'edge'); else P.hand(side, 0.145 * k, ty + 0.030, e + 0.075, 'table');
  }
  const RESTS = [['table', 'table'], ['edge', 'table'], ['lap', 'table'], ['fold', 'fold'], ['table', 'edge'], ['lap', 'lap']];
  const coming = P => { const l = P.party.seats; if (l) for (const S of staff()) if (S.job?.kind && l.includes(S.job.id) && !dishOf.has(S.job.id) && hypot(S.x - P.x, S.z - P.z) < 3.2) return S; return null; }; // somebody brings a dish to this table
  function gaze(P, dt) { // whom he looks at when he does nothing special with his eyes
    const d = dishOf.get(P.at.id); if (d && P.saw !== d) { P.saw = d; if (d[1] > 0.95) { P.yum = P.age; P.eye = 'dish'; P.gz = 1.5; } } else if (!d) P.saw = null; // it stands before him: he looks at it and is glad
    if (P.age - (P.yum ?? -9) < 1.8) { smile(P, 1.2); P.g[G.brow] = 0.5; } else { const S = coming(P); if (S) { P.eye = S; P.gz = 0.4; smile(P, 0.8); eyesOn(P, S); P.g[G.down] += 0.10; return; } }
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
  const lieAt = (P, up) => { const [a, b, c] = local(P, ...P.spot.tool); gazeDish(P, a, c); return [a, b + up, c]; }, LIE = P => (P.things[P.tool].name === 'spoon' ? [0.02, SPOON, 0] : HOLDS.lie);
  const downTool = P => (holds(P) ? [glide(P, 0.5, () => lieAt(P, 0.001), LIE(P), { arc: 0.03, wait: 0.012, quick: 1.4 }), () => P.put(P.tool, P.spot.tool)] : []);
  const upTool = P => (holds(P) ? [] : [() => right(P), [0.42, () => { P.quick = 1.2; aim(P, lieAt(P, 0.002), LIE(P)); }, 'R', 0.014], () => P.put(P.tool, 'R')]);
  const right = P => { const d = dishOf.get(P.at.id), n = d && toolOf(d[0]) === 'spoon' ? 'spoon' : P.tool; if (P.things[P.tool].name !== n) { P.form(P.tool, n); lay(P, true); } }; // soup comes with a spoon


  // everybody eats in a way of his own: how often he chews and how fast, whether he stops above the plate, how far he bends
  const hash = (i, n) => { const x = sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - floor(x); }, way = P => (P.way ||= { chews: P.r.kid ? 4 : P.r.old ? 8 : 4 + floor(hash(P.i, 1) * 5), beat: (P.r.old ? 0.92 : 0.75) + 0.18 * hash(P.i, 2), stop: 0.15 + 0.4 * hash(P.i, 3), bend: 0.8 + 0.5 * hash(P.i, 4), chat: hash(P.i, 5) });
  const clock = P => P.age - P.i * 3.1, apart = (P, n, s) => (q, k, dt) => { // two at one table never do the same at the same moment: the second one waits a little
    if (!s.free) { const t = clock(P); if (q < 1.2 + dt && P.party.who.some(O => O !== P && O.mark?.[0] === n && abs(t - O.mark[1]) < 0.42)) { P.q = 0; P.held_ = (P.held_ || 0) + dt; if (P.held_ < 1.3) { s.idle?.(); return; } } P.held_ = 0; s.free = true; (P.mark ||= [0, 0])[0] = n; P.mark[1] = t; } s[1](q, k, dt); };
  const own = (P, n, s, idle) => { s.idle = idle; const f = [...s]; f[1] = apart(P, n, s); return f; };
  function eat(P) { // one mouthful from the plate, or two or three out of the rice bowl in his hand
    const g = P.g, w = way(P), ty = TY(P), z = P.size, far = P.at.far / z, dish = dishOf.get(P.at.id), l = [...upTool(P)], bowl = P.has.has('bowl') && dish?.[0] !== 'soup' && R() < 0.5, n = bowl ? 2 + (R() < 0.4) : 1, soup = !bowl && toolOf(dish?.[0]) === 'spoon', hold = soup ? HOLDS.spoon : bowl ? HOLDS.bowl : HOLDS.plate, atM = soup ? HOLDS.sip : HOLDS.mouth; let hi = 0;
    const lift = u => { const m = P.mouth; return [0.045 - 0.02 * u, ty + 0.10 + (m[1] - 0.175 - ty - 0.10) * u, EDGE(P) + 0.07 + (m[2] + 0.105 - EDGE(P) - 0.07) * u]; }, left = (u = 1) => { if (!bowl) return home(P, 'L'); hi += (u - hi) * min(1, (P.dt || 0) * 3.2); P.grasp('L', 'bowl', ...lift(hi), 'palm'); };
    if (bowl) l.push([0.45, () => { const [a, b, c] = local(P, ...P.spot.bowl); P.hand('L', a - 0.05, b + 0.02, c - 0.07, 'palm'); home(P, 'R'); gazeDish(P, a, c); }, 'L', 0.03], () => P.put('bowl', 'L'));
    for (let i = 0; i < n; i++) {
      const [H, r0] = foodOf(dish?.[0]), a0 = rnd(-1.2, 1.2), k0 = 0.45 + 0.55 * (dish?.[1] ?? 1), x0 = bowl ? rnd(-0.015, 0.015) : sin(a0) * r0 * k0 / z * 0.8, z0 = bowl ? rnd(-0.015, 0.015) : -cos(a0) * r0 * k0 / z * (P.r.kid ? 1.7 : 1) - (P.r.kid ? 0.045 : 0), bend = (P.r.kid ? 0.70 : bowl ? 0.05 : 0.13) * w.bend, shape = bowl ? 'bite' : biteOf(dish?.[0], P.i + (P.bites = (P.bites || 0) + 1)), strand = shape === 'bite_strand', chews = max(3, w.chews + floor(rnd(-1, 2)) - (soup ? 2 : 0));
      const at = up => { if (bowl) { const b = lift(hi); return [b[0] + x0, b[1] + 0.070 + up, b[2] + z0]; } return [x0, ty + 0.006 / z + H * k0 * k0 / z + up, far + z0]; }, over = () => { g[G.yaw] = 0; g[G.down] = 0.50; };
      const body = (u, d = 0) => { g[G.lean] = bend * u + d; };
      l.push(own(P, 'look', [EAT.look, () => { home(P, 'R'); left(); over(); body(0.5); }], () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); }));
      l.push(own(P, 'reach', glide(P, bowl && !i ? 0.85 : bowl ? 0.45 : EAT.reach, () => at(0.040), hold, { arc: 0.012, each: (q, k) => { left(); over(); body(0.5 + 0.5 * soft(k)); } }), () => { home(P, 'R'); left(); over(); body(0.5); }));
      if (R() < w.stop) l.push([rnd(0.3, 0.8), q => { left(); over(); body(1); P.quick = 1.5; const p = at(0.040); p[0] += 0.008 * sin(q * 4); aim(P, p, hold); }]); // he looks which piece
      l.push(own(P, 'pick', [EAT.pick, (q, k) => { left(); over(); body(1); P.quick = 1.9; const p = at(soup ? 0.040 - 0.052 * soft(k / 0.5) + 0.020 * soft((k - 0.65) / 0.35) : 0.040 - 0.044 * soft(k / 0.45)); if (soup) p[2] += 0.016 * (soft(k / 0.8) - 0.5); else if (k > 0.45) p[0] += 0.004 * sin((k - 0.45) * 14); P.pinch = soup ? 1 : 1.5 - 0.95 * soft((k - 0.45) / 0.3); aim(P, p, hold); }, 'R', 0.010]),
        () => { P.form('bite', shape); const b = P.things.bite; b.k = 1; b.ky = 1; P.full_ = true; P.put('bite', soup ? ['on', P.tool, 0.0189, 0, -0.0124, 1] : ['on', P.tool, 0.002, 0, 0, strand || bowl ? 1 : 0]); if (dish && !bowl) { dish[1] = max(0, dish[1] - 0.055); food(P.at, dish[0], dish[1]); } }); // now there is less on the plate
      const lips = (d, y = 0) => mouthAt(P, -0.002, -0.003 + y, d);
      l.push(own(P, 'up', glide(P, bowl ? 0.7 : EAT.up, () => lips(strand ? 0.045 : 0.040, strand ? 0.004 : 0), atM, { arc: bowl ? 0.01 : 0.02, elbow: soup ? -0.30 : -0.02, wait: 0.016, each: (q, k) => { left(); body(1, 0.11 * soft(k)); g[G.yaw] = 0; g[G.down] = 0.50 - (strand ? 0.12 : 0.28) * soft((k - 0.2) / 0.8); const o = clamp((k - 0.70) / 0.25, 0, 1); if (o > 0) { g[G.tx] = strand ? 0.42 : 0.52; g[G.ty] = (strand ? 0.5 : 0.85) * o; } } }), null),
        [strand ? 0.24 : EAT.in, (q, k) => { left(); body(1, 0.12); P.quick = 2.1; aim(P, lips(0.040 - 0.031 * soft(k / 0.65)), atM, soup ? -0.30 : -0.02); g[G.yaw] = 0; g[G.down] = strand ? 0.38 : 0.22 - (soup ? 0.05 * soft(k) : 0); g[G.tx] = strand ? 0.42 : 0.5; g[G.ty] = strand ? 0.45 : 0.8; }, 'R', 0.007],
        () => P.put('bite', ['mouth', 0, strand ? 0 : -0.003, strand ? 0.008 : soup ? 0.006 : 0.004]));
      if (strand) l.push([0.85, (q, k) => { left(); body(1, 0.12); P.quick = 1.8; aim(P, lips(0.012 + 0.02 * k, -0.018 * k), atM); g[G.yaw] = 0; g[G.down] = 0.38 - 0.06 * k; g[G.tx] = 0.34; g[G.ty] = 0.36 + 0.05 * sin(q * 24); P.things.bite.ky = max(0.04, 1 - soft(k) * 0.97); }]); // drawn in
      l.push([0.12, (q, k) => { left(); body(1, 0.11); g[G.yaw] = 0; g[G.down] = 0.2; g[G.sx] = 0.6; g[G.sy] = 1.05; P.things.bite.k = max(0.02, 1 - k * 1.2); P.quick = 1.8; aim(P, lips(0.012), atM, -0.02); }], () => { P.put('bite', null); P.pinch = 1; },
        glide(P, bowl ? 0.4 : EAT.down, () => (bowl ? at(0.05) : [-0.125 * (P.r.kid ? 0.8 : 1), ty + 0.024, EDGE(P) + 0.205 * (P.r.kid ? 0.8 : 1)]), bowl ? hold : soup ? HOLDS.spoon : HOLDS.rest, { arc: 0.01, each: (q, k) => { left(0.6); body(1 - 0.6 * soft((k - 0.3) / 0.7), 0.11 * (1 - soft(k))); g[G.yaw] = 0; g[G.down] = 0.16; chew(P, q, w); } }),
        [chews * w.beat - 0.4, q => { left(0.45); body(0.35); if (bowl) { P.quick = 1; aim(P, at(0.05), hold); } else home(P, 'R'); gaze(P, 0.016); chew(P, q + 0.6, w); if (P.eye && P.party.talker === P.eye) nodding(P); }], // he looks at who tells something
        [EAT.swallow, (q, k) => { left(0.45); body(0.35); if (bowl) aim(P, at(0.05), hold); else home(P, 'R'); gaze(P, 0); g[G.down] += 0.055 * bump(k); g[G.sx] = 0.85; if (q < 0.05) P.blink = min(P.blink, 0.13); }], () => { P.full_ = false; });
    }
    if (bowl) l.push([0.5, () => { const [a, b, c] = local(P, ...P.spot.bowl); P.hand('L', a - 0.05, b + 0.014, c - 0.07, 'palm'); home(P, 'R'); gazeDish(P, a, c); }, 'L', 0.016], () => P.put('bowl', P.spot.bowl)); return l;
  }
  // chewing with the mouth shut: down fast, up slow, a little to one side; now and then a short rest
  function chew(P, q, w) { const c = q / w.beat, u = c - floor(c), o = u < 0.35 ? soft(u / 0.35) : 1 - soft((u - 0.35) / 0.55), g = P.g, m = floor(c) % 5 === 4 ? 0.35 : 1; g[G.jaw] = 0.0048 * o * m; g[G.sx] = 0.74 - 0.05 * o * m; g[G.sy] = 1.05; g[G.over] += 0.010 * (floor(c) % 2 ? 1 : -1) * o; }
  function wipe(P) { // the napkin from the lap: two dabs, and back; the left hand, the other one keeps the sticks
    const g = P.g, lap = [0.07, P.seat / P.size + 0.19, 0.19], m = () => { const q = mouthAt(P, 0.034, -0.030, 0.050); P.hand('L', ...q, 'mouth', 0.75); }, r = () => { home(P, 'R'); g[G.yaw] = 0; };
    return [[0.40, () => { r(); P.hand('L', ...lap, 'lap', 0.7); g[G.down] = 0.45; }, 'L', 0.03], () => P.put('cloth', 'L'), [0.55, () => { r(); m(); g[G.down] = 0.22; g[G.lean] = 0.06; }, 'L', 0.018], [0.55, q => { r(); m(); g[G.L + 0] += 0.012 * sin(q * 11.4); g[G.L + 2] -= 0.007 * abs(sin(q * 11.4)); g[G.down] = 0.22; g[G.lean] = 0.06; g[G.sx] = 0.7; P.quick = 1.5; }], [0.55, () => { r(); P.hand('L', ...lap, 'lap', 0.7); g[G.down] = 0.35; }, 'L', 0.03], () => P.put('cloth', null), [0.25, () => { home(P, 'L'); r(); gaze(P, 0.016); smile(P, 0.6); }]];
  }
  function afar(P) { // far away: only the arm, the body and the head, one slow mouthful every twelve seconds
    const g = P.g, k_ = P.r.kid ? 0.8 : 1, ty = TY(P), f = P.at.far / P.size, to = (p, h) => () => p(); return [() => { P.put(P.tool, 'R'); home(P, 'R'); }, glide(P, 1.0, () => [0, ty + 0.05, f - 0.04 * k_], HOLDS.plate, { each: () => { home(P, 'L'); g[G.down] = 0.45; g[G.lean] = 0.12; } }), [0.4, () => { home(P, 'L'); aim(P, [0, ty + 0.05, f - 0.04 * k_], HOLDS.plate); g[G.down] = 0.45; g[G.lean] = 0.14; }], () => { const d = dishOf.get(P.at.id); if (d) { d[1] = max(0, d[1] - 0.055); food(P.at, d[0], d[1]); } },
      glide(P, 1.0, () => mouthAt(P, 0, 0, 0.02), HOLDS.mouth, { each: () => { home(P, 'L'); g[G.down] = 0.22; g[G.lean] = 0.20; } }), [0.3, () => { home(P, 'L'); aim(P, mouthAt(P, 0, 0, 0.015), HOLDS.mouth); g[G.down] = 0.2; g[G.lean] = 0.20; }], [rnd(7.5, 10), () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); g[G.lean] = 0.06; }]];
  }
  function sip(P, from) { // the glass is in the hand: to the mouth, head back, and down again
    const g = P.g, n = P.r.drink, ty = TY(P), e = EDGE(P), top = n === 'cup' ? 0.056 : n === 'juice' ? 0.150 : 0.106, both = P.r.kid || n === 'cup' && (P.r.old || R() < 0.3), L = () => { if (both) { const q = P.c; P.hand('L', q[G.R] + 0.115, q[G.R + 1] + 0.005, q[G.R + 2] + 0.005, 'sip'); } else home(P, 'L'); };
    return [[0.80, (q, k) => { const v = 1 - soft(k), m = mouthAt(P, -0.004 - 0.07 * v, -top * 0.80 - 0.20 * v, 0.062 + 0.10 * v); P.quick = 1.4; P.grasp('R', n, ...m, k > 0.45 ? 'sip' : 'lift'); L(); g[G.lean] = 0.07; g[G.yaw] *= 0.3; g[G.down] = 0.12; }], [n === 'juice' ? 1.2 : 0.9, (q, k) => { const b = bump(k); P.grasp('R', n, ...mouthAt(P, -0.004, -top * 0.80 + 0.012 * b, 0.058 + 0.012 * b), 'sip'); L(); g[G.lean] = 0.06 - (n === 'juice' ? -0.06 : 0.05) * b; g[G.down] = n === 'juice' ? 0.3 : 0.02 - 0.24 * b; g[G.yaw] = 0; g[G.sx] = 0.55; g[G.sy] = 1.15; }],
      [0.12, () => { P.grasp('R', n, ...mouthAt(P, -0.01, -top * 0.8 - 0.01, 0.066), 'sip'); L(); g[G.down] = 0.08; g[G.sx] = 0.8; }], [0.55, () => { P.grasp('R', n, ...mouthAt(P, -0.05, -0.20, 0.17), 'lift'); g[G.lean] = 0.05; gaze(P, 0); smile(P); home(P, 'L'); }]];
  }
  const drink = P => { const w = P.spot.drink, n = P.r.drink, up = 0; return [...downTool(P), ...take(P, n, w, 'glass', up), ...sip(P), ...(R() < 0.35 ? [[rnd(0.8, 1.8), q => { P.grasp('R', n, -0.10, TY(P) + 0.13 + 0.006 * sin(q * 2), EDGE(P) + 0.10, 'lift'); home(P, 'L'); gaze(P, 0.016); smile(P); nodding(P); }]] : []), ...back(P, n, w, 'glass', up), [0.35, () => { home(P, 'R'); home(P, 'L'); gaze(P, 0.016); smile(P); }]]; };
  // telling something: only with hands, head and shoulders. Every sentence is one gesture: a small wind up, the stroke, a hold with two small beats, back
  const SAY = {
    open: (P, k, b) => { P.hand('R', 0.16, TY(P) + 0.17 * k + b, EDGE(P) + 0.11 + 0.05 * k, 'open'); }, two: (P, k, b) => { P.hand('R', 0.20, TY(P) + 0.17 * k + b, EDGE(P) + 0.10 + 0.05 * k, 'open'); P.hand('L', 0.20, TY(P) + 0.17 * k + b, EDGE(P) + 0.10 + 0.05 * k, 'open'); },
    large: (P, k, b) => { const w = 0.10 + 0.19 * k * P.r.big; P.hand('R', w, TY(P) + 0.24 + b, EDGE(P) + 0.08, 'tell'); P.hand('L', w, TY(P) + 0.24 + b, EDGE(P) + 0.08, 'tell'); }, heart: (P, k, b) => { P.hand('R', -0.055, P.rest[2][1] + P.c[G.hy] + 0.02 + b * 0.4, 0.155, 'heart'); }, left: (P, k, b) => { P.hand('L', 0.15, TY(P) + 0.17 * k + b, EDGE(P) + 0.12 + 0.05 * k, 'open'); },
    roll: (P, k, b, q) => { const a = q * 6; P.hand('R', 0.10 + 0.045 * cos(a), TY(P) + 0.22 + 0.045 * sin(a), EDGE(P) + 0.10, 'tell'); }, there: (P, k, b) => { P.hand('R', 0.30, TY(P) + 0.30 * k + b, EDGE(P) + 0.16, 'open'); },
  };
  function tell(P) {
    const g = P.g, n = floor(rnd(2, 4.4)), l = [...(R() < 0.6 ? downTool(P) : [])], names = Object.keys(SAY); let was = '';
    for (let i = 0; i < n; i++) { const free = !holds(P) || l.length, w = some(names.filter(x => x !== was && (free || x === 'left'))), T = rnd(1.1, 1.9), side = rnd(-1, 1), who_ = some(P.party.who.filter(o => o !== P && o.at)); was = w; l.push(() => { P.eye = who_; P.gz = T + 0.4; }, [T, (q, k) => { home(P, 'L'); home(P, 'R'); const s = ease(k / 0.22), b = 0.028 * P.r.big * sin(q * 9.5) * s; SAY[w](P, s, b, q); gaze(P, 0); g[G.lean] = 0.07 + 0.07 * s; g[G.over] = 0.07 * side * s; g[G.side] += 0.03 * side; g[G.brow] = 0.7 * bump(k * 1.4); g[G.down] += 0.05 * sin(q * 9.5 - 0.6) * s; 0; P.calm = 1.1; smile(P, 0.8); P.g[G.R + 12] = P.g[G.L + 12] = w === 'two' || w === 'large' ? 0.5 * s : 0; }]); }
    l.push([0.4, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0); smile(P); }]); return l;
  }
  function rest(P) { // listening, looking round, chin in the hand, leaning back
    const g = P.g, T = rnd(2.2, 4.8), how = P.r.kid ? some(['look', 'sway']) : some(['look', 'lean', 'chin', 'listen', 'listen', 'back', 'wipe']); if (R() < 0.6) P.rests = some(RESTS);
    if (how === 'chin' && !holds(P)) return [[T, () => { home(P, 'L'); const m = P.mouth; P.hand('R', 0.035, m[1] - 0.105, m[2] - 0.045, 'chin'); g[G.lean] = 0.19; g[G.side] = -0.05; gaze(P, 0.016); g[G.over] = -0.09; g[G.R + 12] = 0.8; nodding(P, 3.5); }]];
    if (how === 'wipe' && !holds(P)) return [[0.5, () => { home(P, 'L'); P.hand('R', -0.012, P.mouth[1] - 0.06, P.mouth[2] + 0.055, 'mouth'); g[G.down] = 0.25; }, 'R'], [0.6, q => { home(P, 'L'); P.hand('R', -0.012 + 0.02 * sin(q * 11), P.mouth[1] - 0.06, P.mouth[2] + 0.055, 'mouth'); g[G.down] = 0.25; P.quick = 1.4; }], [0.5, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); smile(P); }]];
    if (how === 'back') { P.rests = some([['lap', 'lap'], ['edge', 'edge'], ['lap', 'table']]); return [...downTool(P), [T, () => { home(P, 'L'); home(P, 'R'); g[G.lean] = -0.02; g[G.hf] = -0.09; gaze(P, 0.016); smile(P, 0.6); g[G.R + 12] = g[G.L + 12] = -0.4; }]]; }
    return [[T, q => { home(P, 'L'); home(P, 'R'); g[G.lean] = how === 'listen' || how === 'lean' ? 0.17 : 0.06; gaze(P, 0.016); g[G.side] = (how === 'lean' ? 0.09 : 0.025) * sin(P.i * 2.1 + floor(P.age / 7)); g[G.over] = 0.08 * sin(P.age * 0.55 + P.i); if (how === 'listen') { nodding(P); smile(P, 0.7); g[G.brow] = 0.4; } if (how === 'sway') { g[G.side] = 0.09 * sin(q * 2.6); g[G.over] = -0.10 * sin(q * 2.6 - 0.5); smile(P); } }]];
  }
  function wave(P, sits) { // look up, eyes wide, a smile, and then the hand
    const g = P.g, L = sits ? holds(P) || P.act === 'drink' : carry(P) ? false : false, side = L ? 'L' : 'R', hi = P.rest[3][1] + (P.r.kid ? 0.16 : 0.10), other = side === 'L' ? 'R' : 'L', idle = () => { if (sits) { home(P, 'L'); home(P, 'R'); g[G.lean] = 0.03; } else arms(P); eyesMe(P); smile(P, 1.6); };
    const o = side === 'R' ? G.R : G.L, m = side === 'R' ? -1 : 1, T = P.r.kid ? 1.9 : 1.35;
    return [[0.32, () => { idle(); g[G.brow] = 1; P.wide_ = 1.12; }], [0.36, () => { idle(); g[G.brow] = 1; P.hand(side, 0.33, hi + P.c[G.hy] - 0.03, 0.09, 'wave'); g[o + 12] = 0.7; g[G.over] = -0.05 * m; }],
      [T, q => { idle(); P.wide_ = 1; const w = sin(q * 13.5 * (0.9 + 0.1 * P.r.tempo)); P.hand(side, 0.335 + 0.035 * w, hi + P.c[G.hy], 0.09, 'wave'); g[o + 3] += m * 0.42 * w; g[o + 12] = 0.7; P.quick = 1.75; g[G.over] = -0.09 * m; g[G.side] = -0.035 * m; g[G.joy] = P.r.gay > 0.55 && q > 0.35 && q < 1 ? 1 : 0; if (P.r.gay > 0.7) { g[G.tx] = 0.8; g[G.ty] = 0.6; } }], [0.5, () => { idle(); g[G.lean] += 0.06; P.g[G.down] += 0.06; }]];
  }
  function laugh(P, T) { const g = P.g, how = some(['mouth', 'back', 'table', 'side']), shut = R() < 0.4, away = rnd(0, 0.35), s = R() < 0.5 ? 1 : -1; return [[away + 0.05, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0); smile(P, 1.5); }], [T, (q, k) => { home(P, 'L'); home(P, 'R'); gaze(P, 0); const e = 1 - ease((k - 0.72) / 0.28), sh = sin(q * 21) * e; P.calm = 1.8; P.quick = 1.5; g[G.joy] = shut && k > 0.2 && k < 0.7 ? 1 : 0; g[G.tx] = 0.95; g[G.ty] = k < 0.85 ? 0.72 + 0.22 * sin(q * 10.5) : 0; g[G.brow] = 0.8; g[G.lean] = (how === 'back' ? -0.07 : how === 'table' ? 0.24 : 0.05) * e + 0.05 + sh * 0.022; g[G.down] += (how === 'back' ? -0.26 : how === 'table' ? 0.22 : -0.08) * e + sh * 0.03; g[G.side] = how === 'side' ? 0.11 * s * e : 0.03 * s; g[G.over] = 0.07 * s * e; g[G.R + 12] = g[G.L + 12] = 0.4 * e + sh * 0.6; if (how === 'mouth' && !holds(P)) P.hand('R', -0.012, P.mouth[1] - 0.055, P.mouth[2] + 0.075, 'mouth'); if (how === 'table') P.hand('L', 0.13, TY(P) + 0.03 + 0.05 * max(0, sin(q * 12)) * e, EDGE(P) + 0.10, 'table'); }], [0.5, () => { home(P, 'L'); home(P, 'R'); gaze(P, 0.016); smile(P, 1.4); }]]; }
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
  function pick(P) { // what now? After every mouthful he may drink, wipe his mouth, tell something or listen
    const q = P.party, left = dishOf.get(P.at.id)?.[1] || 0; P.full_ = false; if (P.want) { const f = P.want; P.want = null; if (f(P)) return; } if (P.d > 14 && left > 0.03) return start(P, 'eat', afar(P)); const last = P.did; P.did = '';
    if (q.talker === P) return start(P, 'tell', tell(P), true); const r = R(), can = left > 0.03; if (last === 'eat' && r < 0.12) return start(P, 'wipe', wipe(P)); if (r < (last === 'drink' ? 0.12 : 0.36)) return (P.did = 'drink', start(P, 'drink', drink(P))); if (r < (q.talker ? 0.56 : 0.46) || !can) return start(P, 'rest', rest(P), true); P.did = 'eat'; start(P, 'eat', eat(P));
  }
  function dine(P, dt) {
    P.rests ||= some(RESTS); P.gz ??= 0; calm(P); P.arc = 1; P.wide_ = 1; if (!P.act || !P.steps) pick(P); if (act(P, dt)) { pick(P); act(P, 0.001); } const g = P.g;
    if (P.r.kid) { g[G.hz] += P.act === 'eat' ? 0.20 : 0.10; const v = P.act === 'eat' ? 0.03 : 0.07, w = P.age * 3.1; P.kick = (P.kick || 0) + (v - (P.kick || 0)) * min(1, dt * 1.5); P.legs[0] = sin(w) * P.kick; P.legs[1] = sin(w + 2.6 + sin(P.age * 0.3)) * P.kick; /* its feet do not reach the floor: they swing a little */ g[G.ho] += 0.02 * sin(w); }
  }
  const soon = (P, f) => { if (P.soft || !P.steps) { f(P); } else P.want = q => { f(q); return true; }; }; // now, if he does nothing that must be finished first; otherwise right after it
  return { wipe, start, act, home, holds, gaze, smile, nodding, eat, drink, tell, rest, wave, laugh, toast, pour, dine, soon };
}
