import { createRace, newRunner, floorAt, DT } from './sim.js'; import { poseCourse } from './kit.js'; import { makeCourse } from './places/castle.js';
export function maker() { const C = makeCourse({ level: 2 }); C.late(); const p = newRunner('me'), W = createRace({ seed: 1, level: 1, runners: [p], countdown: 0, course: C }), I = { x: 0, z: 0, jump: false, slide: false, use: false }; let rec = [];
const step = () => { rec.push([I.x, I.z, !!I.jump]); W.step({ me: I }); W.ev.length = 0; C.tend(p); };
const keep = () => ({ p: { ...p, last: p.last && { ...p.last } }, t: W.t, clock: W.clock }), back = s => { for (const k in p) delete p[k]; Object.assign(p, s.p, { last: s.p.last && { ...s.p.last } }); W.t = s.t; W.clock = s.clock; poseCourse(C, W.t - DT); poseCourse(C, W.t); };
const place = (x, y, z) => { Object.assign(p, newRunner('me')); p.x = x; p.y = y; p.z = z; Object.assign(I, { x: 0, z: 0, jump: false }); for (let i = 0; i < 30; i++) step(); };
const run = (dx, dz, m = 1) => { const l = Math.hypot(dx, dz) || 1; I.x = dx / l * m; I.z = dz / l * m; };
const mid = s => (s.ang ? (a => [s.x, s.y - Math.cos(a) * (s.L - 1) - 1, s.z - Math.sin(a) * (s.L - 1)])(s.ang(W.t)) : s.v ? [s.x, p.y, s.z] : s.kind === 'ramp' ? [s.cx, (s.y0 + s.y1) / 2, s.cz] : [s.cx, s.cy, s.cz]);

// One try at a jump: wait, run, jump at the edge, perhaps once more, perhaps the umbrella; steer for the middle. q: { wait, edge, j2, glide, off }
function leap(goal, q) {
  const G = [].concat(goal.s), from = p.ground, deadline = 9 + q.wait; let t = 0, up = 0, pressed = false, floorY = p.y, on = 0, best = null; I.jump = false;
  const pick = () => { let b = null, bd = 1e9; for (const s of G) { const [x, y, z] = mid(s), d = Math.hypot(x - p.x, z - p.z) + Math.max(0, y - p.y - 2.5) * 3; if (d < bd) { bd = d; b = s; } } return b; };
  while (t < deadline) {
    if (t < q.wait) { I.x = I.z = 0; best = null; step(); t += DT; if (p.dead > 0) return false; floorY = p.y; continue; }
    best ||= pick(); const v = best.ang ? [0, (-Math.sin(best.ang(W.t + 0.05)) + Math.sin(best.ang(W.t))) * (best.L - 1) / 0.05] : best.v ? [0, 0] : [(best.cx - best.px) / DT, (best.cz - best.pz) / DT], left = up ? Math.max(0, 0.5 - up * 0.5) : 0.7; let [x, , z] = mid(best); if (goal.aim) [x, z] = goal.aim; x += v[0] * left; z += v[1] * left;
    let dx = x - p.x, dz = z - p.z; const d = Math.hypot(dx, dz), a = q.off, c = Math.cos(a), s = Math.sin(a); if (!up || up < 0.5) [dx, dz] = [dx * c + dz * s, dz * c - dx * s]; run(dx, dz, Math.min(1, up > 0.3 ? d / 0.7 : 1));
    if (!up) { const l = d || 1, e = q.edge + 0.12, f = floorAt(C, p.x + dx / l * e, p.z + dz / l * e, p.y); const wide = best.r || Math.min(best.hx, best.hz) || 0; I.jump = !(f > p.y - 0.6) || !p.ground || best.cy > p.y + 0.4 && d - wide < 1.2 + q.edge; if (I.jump) up = DT; }
    else { up += DT; if (q.j2 && !pressed && up > q.j2) { if (I.jump) I.jump = false; else { I.jump = true; pressed = true; } } else if (pressed) I.jump = q.glide || up < q.j2 + 0.3; else I.jump = up < 0.3 && !(q.j2 && up > q.j2 - 0.05); }
    step(); t += DT; if (p.dead > 0 || p.y < floorY - 9) return false;
    if (goal.vine && p.vine) return true; if (goal.lift && p.lift === goal.s) return true;
    if (goal.climb && p.climb > 0) { for (let i = 0; i < 300; i++) { const [x2, , z2] = mid(best); run(x2 - p.x, z2 - p.z); I.jump = false; step(); if (p.ground === best) return true; if (p.dead > 0) return false; } return false; }
    if (p.ground && G.includes(p.ground)) { if (++on > 12) return true; I.jump = false; } else if (up > 0.2 && p.ground && !G.includes(p.ground)) return false; else on = 0;
  }
  return false;
}
// off a rope or out of the wind: at the moment `wait` let go and fly
function fly(goal, q) {
  const G = [].concat(goal.s), t0 = W.t; let up = 0, pressed = false, on = 0; const floorY = Math.min(...G.map(s => mid(s)[1]));
  for (let t = 0; t < 12; t += DT) {
    const [x, , z] = mid(G[0]), d = Math.hypot(x - p.x, z - p.z); let dx = x - p.x, dz = z - p.z; const c = Math.cos(q.off), s = Math.sin(q.off); if (up < 0.5) [dx, dz] = [dx * c + dz * s, dz * c - dx * s];
    if (!up) { if (p.vine) { run(dx, dz, 1); I.jump = W.t - t0 > q.wait; if (I.jump) up = DT; } else { const L = p.lift; if (L && p.y < L.y1 - q.edge) { run(L.x - p.x, L.z - p.z, Math.min(1, Math.hypot(L.x - p.x, L.z - p.z))); I.jump = false; } else { up = DT; run(dx, dz); } } }
    else { up += DT; run(dx, dz, Math.min(1, d / 0.8)); if (q.j2 && !pressed) { if (up > q.j2) { I.jump = true; pressed = true; } else I.jump = false; } else I.jump = pressed && q.glide && d > 1; }
    step(); if (p.dead > 0 || p.y < floorY - 6) return false; if (up && p.ground) { if (!G.includes(p.ground)) return false; if (++on > 12) return true; }
  }
  return false;
}
// up between two walls: a jump, and then every time you touch a wall one more
function shaft(goal, q) {
  const [a, b] = goal.walls, [gx, gy, gz] = mid(goal.s), zm = a.z; let side = q.first, on = 0, wait = 0; I.jump = false; for (let i = 0; i < 12; i++) { run(a.x + (b.x - a.x) / 2 - p.x, zm - p.z, 0.4); step(); }
  for (let t = 0; t < 14; t += DT) {
    const w = side ? b : a, over = p.y > gy - 0.1;
    if (p.ground === goal.s || p.ground === b) { run(gx - p.x, gz - p.z, 1); if (p.ground === goal.s && ++on > 12) return true; I.jump = false; }
    else if (over) { run(gx - p.x, gz - p.z); I.jump = false; }
    else { run(w.x - p.x, (zm - p.z) * 0.6); if (p.ground) { I.jump = !I.jump; if (I.jump) wait = 0; } else if (p.wallT > 0 && Math.abs(p.x - w.x) < 1.4) { if ((wait += DT) > q.j2 && !I.jump) { I.jump = true; wait = 0; side = side ? 0 : 1; } else I.jump = false; } else { wait = 0; if (I.jump && p.vy < 3) I.jump = false; } }
    step(); if (p.dead > 0) return false;
  }
  return false;
}
// onto a cushion, up, and to the stone up there. q: { steer: from when, j2: when the second jump }
function spring(goal, q) {
  const a = goal.pad, b = goal.s; let up = 0, on = 0; p.sprung = null; I.jump = false;
  for (let t = 0; t < 9; t += DT) {
    if (!up) { const d = Math.hypot(a.x - p.x, a.z - p.z); run(a.x - p.x, a.z - p.z, Math.min(1, d + 0.3)); I.jump = !!p.ground && p.ground !== a && d < a.r + 1; if (p.sprung === a.id && p.vy > 3) { up = DT; I.jump = false; } }
    else { up += DT; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), c = Math.cos(q.off || 0), s = Math.sin(q.off || 0); if (up > q.steer) run(dx * c + dz * s, dz * c - dx * s, Math.min(1, d / 0.8)); else I.x = I.z = 0; I.jump = q.j2 > 0 && up > q.j2 && up < q.j2 + 0.3; }
    step(); if (p.dead > 0) return false; if (p.ground === b) { if (++on > 12) return true; } else on = 0;
  }
  return false;
}

return { C, p, W, plan(goal, gp, t) { const c = {}; for (const k in gp) if (typeof gp[k] !== 'object' && typeof gp[k] !== 'function') c[k] = gp[k]; for (const k in p) delete p[k]; Object.assign(p, newRunner('me'), c, { id: 'me', ground: null, last: gp.last && { ...gp.last } }); if (gp.lift) { p.lift = C.lifts?.[gp.liftN] ?? null; } if (gp.vine) p.vine = C.vines[gp.vineN]; W.t = t; W.clock = 0; const S0 = keep(); back(S0);
  const s0 = [].concat(goal.s)[0], moving = [].concat(goal.s).some(s => s.move) || gp.ground?.move || goal.vine, waits = p.vine ? Array.from({ length: 60 }, (_, i) => i * 0.08) : p.lift ? [0] : moving ? Array.from({ length: 80 }, (_, i) => i * 0.25) : [0], list = []; if (goal.walls) for (const first of [0, 1]) for (const j2 of [0.05, 0, 0.1, 0.16]) list.push({ first, j2 }); else for (const wait of waits) for (const j2 of p.vine ? [0, 0.3] : p.lift ? [0.05, 0.25] : [0, 0.32, 0.5]) for (const glide of j2 ? [false, true] : [false]) list.push({ wait, j2, glide, edge: p.lift ? 0.8 : 0.25, off: 0 });
  let n = 0; for (const q of list) { back(S0); rec = []; n++; if (goal.walls ? shaft(goal, q) : S0.p.vine || S0.p.lift ? fly(goal, q) : leap(goal, q)) { const m = mid(s0); return { rec, q, n, end: { ...p }, aim: [m[0], m[2]] }; } } return { n, rec: null }; } }; }
// one after another with the thumb. from: which step
export async function climb(from, to, { real = 40000, show = null } = {}) { const g = window.__sky, M = window.MK ||= maker(), out = [], r0 = VT.R.now(), way = M.C.way; let i = from, fails = 0; const L = { min: 9, jerk: 0 };
  while (i < to && VT.R.now() - r0 < real) { const goal = way[i], gp = g.p; if (!gp.vine && !gp.lift) { await VT.run(4, () => { BOT.stick(0, 0); return gp.ground && Math.hypot(gp.vx, gp.vz) < 0.3 && !g.scene; }); } gp.vineN = gp.vine ? g.C.vines.indexOf(gp.vine) : -1; gp.liftN = gp.lift ? g.C.lifts.indexOf(gp.lift) : -1;
    const T0 = g.W.t, P = M.plan(goal, gp, T0); if (!P.rec) { out.push([i, 'NO PLAN', BOT.at(), P.n]); if (++fails > 4) break; await VT.run(1.3); continue; }
    if (!gp.vine && !gp.lift) g.cam.yaw = Math.atan2(P.aim[0] - gp.x, P.aim[1] - gp.z); let dead = false, end = 0; await VT.run(30, () => { const k = Math.round((g.W.t - T0) / DT); if (gp.dead > 0) { dead = true; } if (dead) { BOT.stick(0, 0); BOT.jump(false); return ++end > 100; } if (k >= P.rec.length) return true; const [x, z, j] = P.rec[k]; BOT.world(x, z); BOT.jump(j); BOT.lens(L); });
    BOT.jump(false); const e = P.end, near = Math.hypot(e.x - gp.x, e.y - gp.y, e.z - gp.z), ok = !dead && near < 1.6; if (!goal.vine && !goal.lift) { BOT.stick(0, 0); } if (ok) { out.push([i, 'ok', +(P.rec.length / 60).toFixed(1), gp.cp]); i++; fails = 0; if (goal.rest) { const s0 = [].concat(goal.s)[0]; await VT.run(1.5, () => { const dx = s0.cx - gp.x, dz = s0.cz - gp.z, d = Math.hypot(dx, dz); if (d < 0.4) return BOT.stick(0, 0); BOT.world(dx / d * Math.min(1, d / 2), dz / d * Math.min(1, d / 2)); }); BOT.stick(0, 0); } } else { out.push([i, dead ? 'FELL' : 'missed', +near.toFixed(1), BOT.at(), 'cp ' + gp.cp]); if (++fails > 6) break; if (dead) { await VT.run(3, () => !(gp.dead > 0) && gp.ground); // back on the last resting place: from there again
        i = way.findIndex((q, k) => k > 0 && k <= i && false) ; const cps = way.map((q, k) => q.rest ? k + 1 : -1).filter(k => k > 0); i = gp.cp > 0 ? cps[gp.cp - 1] : 0; } } }
  BOT.stick(0, 0); window.NX = i; return { next: i, out: out.map(o => o.join(' ')).join(' | '), lens: +L.min.toFixed(2), jerk: L.jerk, at: BOT.at() }; }
