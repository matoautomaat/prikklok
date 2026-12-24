// CHEN'S GARDEN: what the guests do at the table: eating with chopsticks, a spoon or a fork, drinking, telling, laughing, pouring tea.
// Out of crowd.js, which says who sits where and hands over its helpers.
//   const T = createTable({ B, G, me, seat, dishOf, food, local, eyesAt, eyesOn, eyesMe, calm, carry, arms, TABLE_H })      T.dine(P, dt)      T.start(P, name, steps, soft)
import { G } from './crowd_body.js';

const { sin, cos, max, min, abs, PI, hypot, atan2, floor } = Math, R = Math.random, some = l => l[floor(R() * l.length)], clamp = (x, a, b) => (x < a ? a : x > b ? b : x), ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)), rnd = (a, b) => a + R() * (b - a), bump = k => sin(clamp(k, 0, 1) * PI);

export function createTable({ B, me, dishOf, food, local, eyesAt, eyesOn, eyesMe, calm, carry, arms, TABLE_H }) {
  // ---------------------------------------------------------------- at the table: acts. A step: [how long, what (q: seconds, k: 0..1), 'R' = and until that hand is there]; a function alone is done at once
  const start = (P, name, steps, soft = false) => { P.act = name; P.steps = steps; P.sn = 0; P.q = 0; P.soft = soft; };
  function act(P, dt) { if (!P.steps) return true; let s = P.steps[P.sn]; while (typeof s === 'function') { s(); s = P.steps[++P.sn]; P.q = 0; } if (!s) return true; P.dt = dt; P.q += dt * (P.even ? 1 : P.r.tempo); s[1](P.q, min(1, P.q / s[0]), dt); if (P.q >= s[0] && (!s[2] || P.there(s[2], s[3] || 0.02) || P.q > s[0] + 0.7)) { P.sn++; P.q = 0; } return false; }
  const TY = P => TABLE_H / P.size, EDGE = P => (P.at.far - 0.195) / P.size; // the table, in his own metres: how high, and where it begins
  const holds = P => (P.has.has(P.tool) && P.things[P.tool].at === 'R' ? P.tool : null);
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
  const downTool = P => (holds(P) ? [[0.42, () => { const [a, b, c] = local(P, ...P.spot.tool); P.tip(a + 0.01, b + 0.012, c + 0.09, 'sticks', P.tool); gazeDish(P, a, c); }, 'R', 0.03], () => P.put(P.tool, P.spot.tool)] : []);
  const upTool = P => (holds(P) ? [] : [[0.40, () => { const [a, b, c] = local(P, ...P.spot.tool); P.tip(a + 0.01, b + 0.012, c + 0.09, 'sticks', P.tool); gazeDish(P, a, c); }, 'R', 0.03], () => P.put(P.tool, 'R')]);

  function eat(P) { // from the bowl or the plate to the mouth, two or three times
    const g = P.g, ty = TY(P), e = EDGE(P), s = P.size, bowl = P.has.has('bowl') && R() < 0.65, n = P.r.kid ? 2 : R() < 0.5 ? 3 : 2, l = [...upTool(P)], far = P.at.far / s, kid = P.r.kid ? 0.8 : 1, up = u => { const m = P.mouth; return [0.05 - 0.02 * u, ty + 0.10 + (m[1] - 0.165 - ty - 0.10) * u, e + 0.07 + (m[2] + 0.115 - e - 0.07) * u]; }, was = [0, 0, 0]; let hi = 0;
    if (bowl) l.push([0.40, () => { const [a, b, c] = local(P, ...P.spot.bowl); P.hand('L', a - 0.05, b + 0.02, c - 0.07, 'palm'); P.hand('R', 0.12, ty + 0.10, e + 0.08, 'sticks'); gazeDish(P, a, c); }, 'L', 0.03], () => P.put('bowl', 'L'));
    const from = [0, ty + 0.045, far], lean = bowl ? 0.10 : 0.20, left = (u = 1) => { if (bowl) { hi += (u - hi) * min(1, P.dt * 5.6); const b = up(hi); P.grasp('L', 'bowl', ...b, 'palm'); from[0] = b[0] - 0.01; from[1] = b[1] + 0.068; from[2] = b[2] + 0.005; } else home(P, 'L'); };
    for (let i = 0; i < n; i++) {
      const dx = rnd(-0.03, 0.03) * (bowl ? 0.5 : 1), dz = rnd(-0.03, 0.03) * (bowl ? 0.5 : 1);
      l.push([0.42, () => { g[G.lean] = lean; left(); P.tip(from[0] + dx, from[1] + 0.05, from[2] + dz, bowl ? 'bite' : 'sticks', P.tool); g[G.yaw] = 0; g[G.down] = 0.52; }], // over the food
        [0.44, q => { g[G.lean] = lean + 0.02; left(); P.quick = 1.35; P.tip(from[0] + dx + sin(q * 15) * 0.010, from[1] + 0.004 + abs(sin(q * 10)) * 0.016, from[2] + dz, bowl ? 'bite' : 'sticks', P.tool); P.pinch = 1 - 0.55 * abs(sin(q * 10)); g[G.yaw] = 0; g[G.down] = 0.55; }], // pick
        () => { P.pinch = 0.6; if (P.tool === 'sticks' || P.tool === 'fork') P.put('bite', ['on', P.tool, 0.004]); },
        [0.40, (q, k) => { g[G.lean] = lean + 0.05; left(); P.arc = 0.5; const m = mouthAt(P, -0.02, 0.0, 0.10), u = ease(k); P.tip(from[0] + dx + (m[0] - from[0] - dx) * u, from[1] + 0.07 + (m[1] - from[1] - 0.07) * u, from[2] + dz + (m[2] - from[2] - dz) * u, bowl || k > 0.35 ? 'bite' : 'sticks', P.tool); g[G.yaw] = 0; g[G.down] = 0.42; }], // up
        [0.34, (q, k) => { g[G.lean] = lean + 0.07; left(); const m = mouthAt(P, 0, -0.002, 0.018 - 0.014 * k); P.tip(...m, 'bite', P.tool); P.quick = 1.4; g[G.yaw] = 0; g[G.down] = 0.24; g[G.tx] = 0.5; g[G.ty] = q > 0.05 ? 0.85 : 0; }, 'R', 0.03], // the mouth opens, the bite goes in
        () => { P.put('bite', null); P.pinch = 1; const d = dishOf.get(P.at.id); if (d && !bowl) { d[1] = max(0, d[1] - 0.045); food(P.at, d[0], d[1]); } },
        [0.36, () => { g[G.lean] = lean; left(); P.tip(...mouthAt(P, -0.06, -0.08, 0.13), 'bite', P.tool); g[G.sx] = 0.6; g[G.sy] = 1.2; g[G.down] = 0.15; }],
        [i === n - 1 ? rnd(1.3, 2.2) : rnd(0.7, 1.4), q => { g[G.lean] = lean * 0.45 + 0.04; left(0.25); P.hand('R', 0.13 * kid, ty + 0.10, e + 0.08, 'sticks'); const c = sin(q * 9.5); g[G.sx] = 0.72 + 0.12 * c; g[G.sy] = 1.1 + 0.18 * c; gaze(P, 0.016); if (P.eye && P.party.talker === P.eye) nodding(P); }]); // chewing: he looks at who tells something
    }
    if (bowl) l.push([0.44, () => { const [a, b, c] = local(P, ...P.spot.bowl); P.hand('L', a - 0.05, b + 0.014, c - 0.07, 'palm'); P.hand('R', 0.13, ty + 0.10, e + 0.08, 'sticks'); gazeDish(P, a, c); }, 'L', 0.016], () => P.put('bowl', P.spot.bowl)); if (R() < 0.55) l.push(...downTool(P)); return l;
  }
  function sip(P, from) { // the glass is in the hand: to the mouth, head back, and down again
    const g = P.g, n = P.r.drink, ty = TY(P), e = EDGE(P), top = n === 'cup' ? 0.056 : n === 'juice' ? 0.150 : 0.106, both = P.r.kid || n === 'cup' && R() < 0.5, L = () => { if (both) { const q = P.c; P.hand('L', q[G.R] + 0.115, q[G.R + 1] + 0.005, q[G.R + 2] + 0.005, 'sip'); } else home(P, 'L'); };
    return [[0.46, (q, k) => { const m = mouthAt(P, -0.004, -top * 0.80 - 0.05 * (1 - k), 0.062 + 0.05 * (1 - k)); P.grasp('R', n, ...m, 'sip'); L(); g[G.lean] = 0.07; g[G.yaw] *= 0.3; g[G.down] = 0.12; }], [n === 'juice' ? 1.2 : 0.95, (q, k) => { const b = bump(k); P.grasp('R', n, ...mouthAt(P, -0.004, -top * 0.80 + 0.012 * b, 0.058 + 0.012 * b), 'sip'); L(); g[G.lean] = 0.06 - (n === 'juice' ? -0.06 : 0.05) * b; g[G.down] = n === 'juice' ? 0.3 : 0.02 - 0.24 * b; g[G.yaw] = 0; g[G.sx] = 0.55; g[G.sy] = 1.15; }],
      [0.40, () => { P.grasp('R', n, ...mouthAt(P, -0.05, -0.20, 0.17), 'lift'); g[G.lean] = 0.05; gaze(P, 0); smile(P); home(P, 'L'); }]];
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
  function pick(P) { // what now?
    const q = P.party, left = dishOf.get(P.at.id)?.[1] || 0; if (P.want) { const f = P.want; P.want = null; if (f(P)) return; } const mine = q.talker === P;
    if (mine) return start(P, 'tell', tell(P), true); const r = R(); if (q.talker && r < 0.35) return start(P, 'rest', rest(P), true); if (left > 0.03 && r < 0.72) return start(P, 'eat', eat(P)); if (r < 0.86) return start(P, 'drink', drink(P)); start(P, 'rest', rest(P), true);
  }
  function dine(P, dt) {
    P.rests ||= some(RESTS); P.gz ??= 0; calm(P); P.arc = 1; P.wide_ = 1; if (!P.act || !P.steps) pick(P); if (act(P, dt)) { pick(P); act(P, 0.001); } const g = P.g;
    if (P.r.kid) { const v = P.act === 'eat' ? 0.10 : 0.34, w = P.age * 4.3; P.kick = (P.kick || 0) + (v - (P.kick || 0)) * min(1, dt * 1.5); P.legs[0] = sin(w) * P.kick; P.legs[1] = sin(w + 2.6 + sin(P.age * 0.3)) * P.kick; g[G.ho] += 0.02 * sin(w); }
  }
  const soon = (P, f) => { if (P.soft || !P.steps) { f(P); } else P.want = q => { f(q); return true; }; }; // now, if he does nothing that must be finished first; otherwise right after it
  return { start, act, home, holds, gaze, smile, nodding, eat, drink, tell, rest, wave, laugh, toast, pour, dine, soon };
}
