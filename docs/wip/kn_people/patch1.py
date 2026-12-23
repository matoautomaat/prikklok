import re
R='/home/user/prikklok-kin/web/sky/echo/'
def sub(f,l):
    s=open(R+f).read()
    for a,b in l:
        assert s.count(a)==1,(f,s.count(a),a[:70]); s=s.replace(a,b)
    open(R+f,'w').write(s)
sub('village_things.js',[
 ("  book: g => {", "  box: g => { const W = '#F6EAD0'; g.rod([-0.066, -0.115, 0], [0, 0, 0], 0.004, 0.004, DARKW, 1, 4).rod([0.066, -0.115, 0], [0, 0, 0], 0.004, 0.004, DARKW, 1, 4).box(0, -0.185, 0, 0.072, 0.060, 0.058, W).box(0, -0.120, 0, 0.078, 0.008, 0.064, '#E9D6AE'); for (const s of [-1, 1]) g.box(0, -0.187, 0.0585 * s, 0.034, 0.034, 0.0015, RED).box(0.0725 * s, -0.187, 0, 0.0015, 0.020, 0.040, RED); return g; },\n  book: g => {"),
 (" basket: { at: [0.085, 0.030, 0], up: [-1, 0, 0], to: [0, 1, 0] },", " basket: { at: [0.085, 0.030, 0], up: [-1, 0, 0], to: [0, 1, 0] }, box: { at: [0.085, 0.030, 0], up: [-1, 0, 0], to: [0, 1, 0] },"),
 ("basket: 34, rod", "basket: 34, box: 34, rod"),
])
sub('village_who.js',[
 ("v07: P(grown, ['mug', 'umbrella'],","v07: P(grown, ['mug', 'umbrella', 'lantern', 'box'],"),
 ("v08: P(grown, ['mug', 'umbrella'],","v08: P(grown, ['mug', 'umbrella', 'box'],"),
 ("v09: P(old, ['umbrella']),","v09: P(old, ['umbrella', 'lantern', 'box']),"),
 ("v17: P(old, ['umbrella'],","v17: P(old, ['umbrella', 'lantern', 'box'],"),
 ("v18: P(grown, ['umbrella', 'lantern'])","v18: P(grown, ['umbrella', 'lantern', 'box'])"),
 ("v19: P(grown, ['lantern', 'umbrella'],","v19: P(grown, ['lantern', 'umbrella', 'box'],"),
 ("['basket', 'umbrella', 'lantern']","['basket', 'umbrella', 'lantern', 'box']"),
 ("['staff', 'umbrella', 'lantern']","['staff', 'umbrella', 'lantern', 'box']"),
 ("v23: P(grown, ['umbrella', 'lantern'],","v23: P(grown, ['umbrella', 'lantern', 'box'],"),
 ("v07: ['roam', 'sit wall 0', 'sit wall 0', 'sit logN 0'], v08: ['with v07', 'sit wall 1', 'sit wall 1', 'sit logN 1'], v09: ['roam', 'sit bench 0', 'sit bench 0', 'sit logS 0'], v10: ['with v09', 'sit bench 1', 'sit bench 1', 'sit logS 1']",
  "v07: ['roam', 'eat wall 0', 'eat wall 0', 'sit logN 0'], v08: ['with v07', 'with v07', 'with v07', 'sit logN 1'], v09: ['roam', 'eat bench 0', 'sit bench 0', 'sit logS 0'], v10: ['with v09', 'with v09', 'sit bench 1', 'sit logS 1']"),
 ("'paint easel', 'paint easel', 'paint easel', 'roam'","'paint easel', 'paint easel', 'paint easel', 'eat view 5'"),
 ("v17: ['slow 0', 'sit seat2 0', 'sit seat2 0', 'sit seat2 0'], v18: ['slow 1', 'sit seat2 1', 'sit seat2 1', 'sit seat2 1']","v17: ['slow 0', 'sit seat2 0', 'eat seat2 0', 'eat seat2 0'], v18: ['slow 1', 'sit seat2 1', 'with v17', 'with v17']"),
 ("v19: ['roam', 'sit bench3 0', 'roam', 'roam']","v19: ['roam', 'eat bench3 0', 'eat bench3 0', 'eat bench3 0']"),
 ("v21: ['roam', 'roam', 'roam', 'roam'], v22: ['roam', 'roam', 'roam', 'roam'], v23: ['roam', 'roam', 'roam', 'fire E0'], v24: ['with v23', 'with v23', 'with v23', 'fire E2']",
  "v21: ['eat view 11', 'eat view 11', 'eat view 11', 'eat view 11'], v22: ['roam', 'eat view 4', 'eat view 4', 'eat view 4'], v23: ['eat view 7', 'eat view 7', 'eat view 7', 'fire E0'], v24: ['with v23', 'with v23', 'with v23', 'fire E2']"),
 ("// the places round the fire on the grass","""// ------------------------------------------------------------------ to the restaurant
// 'eat <where from> <seat>': from where you live over the roads to the door, a look at the sign on the way, in, a while later out again, content, and home with what was left.
// Metres of the site (resto_plan.js). look: where they stop to look at the sign; step: before the door; lane: who goes in keeps to the right, who comes out too
export const EAT = { look: [15.2, -13.5], sign: [-0.3, 4.2, 1.6], step: [3.3, 1.5], lane: 0.42, door: [0, 0.5, 2.5], spots: [[-4.55, 2.35], [-3.75, 2.2], [-4.6, 1.45], [-2.75, 2.3]], glass: [[-9.69, -0.62, 1.05, 3.1], [3.1, 10.75, 1.05, 3.1], [0.5, 2.5, 0, 2.85]] };
// does the wall of the front hide this point (site metres) from the lens? Only when the lens is outside on the street
export function behindWall(e, p) { if (!(e[0] > 0.2 && p[0] < -0.3)) return false; const k = e[0] / (e[0] - p[0]), y = e[1] + (p[1] - e[1]) * k, z = e[2] + (p[2] - e[2]) * k; return !EAT.glass.some(([a, b, c, d]) => z > a - 0.45 && z < b + 0.45 && y > c - 0.9 && y < d + 0.9); }
// the places round the fire on the grass"""),
])
sub('village.js',[
 ("PEOPLE, IDS, PLACES, VIEWS, ROUND, FIRESIDE, dayOf, createRoads }","PEOPLE, IDS, PLACES, VIEWS, ROUND, FIRESIDE, EAT, behindWall, dayOf, createRoads }"),
 ("import { sight } from './wild.js';","import { sight } from './wild.js';\nimport { AT } from '../places/resto_plan.js';"),
 ("Q.has.has('basket')) { P.put('basket', 'R');","Q.box && Q.has.has('box')) { P.put('box', right === 'R' ? null : 'R'); if (right !== 'R') Q.free = right === 'L' || dark ? null : 'L'; } else if (Q.has.has('basket')) { P.put('basket', 'R');"),
 ("      while (!Q.out) { calm(Q); q += Q.dt; lap(Q); const P = Q.P, g = P.g; if ((turnT","      while (!Q.out && !(Q.till && T > Q.till)) { calm(Q); q += Q.dt; lap(Q); const P = Q.P, g = P.g; if ((turnT"),
 ("while (!Q.out) { wait -= Q.dt; const c = cos(O.b.yaw)","while (!Q.out) { if (O.plan?.[0] !== Q.plan[0] && O.in) { yield* along(Q, O); continue; } if (O.plan?.[0] === 'sit' && O.seat && O.till) { const l = Q.plan; Q.plan = ['sit', O.plan[1], '1']; Q.till = O.till + 1; P.put('umbrella', null); yield* DO.sit(Q, O.plan[1], 1); Q.plan = l; Q.till = 0; continue; } wait -= Q.dt; const c = cos(O.b.yaw)"),
 ("    * warm(Q) {","""    * eat(Q, k, n) { // everybody wants to eat at Chen's Garden: there over the roads, in, and home again, content
      const b = Q.b, P = Q.P, [sx, sz] = site(...EAT.look), home = () => { const q = spotOf[k]; if (q) { const s = seatAt(k, +n); return [s.x + sin(s.yaw) * 0.6, s.z + cos(s.yaw) * 0.6, s.y]; } const v = VIEWS[Q.view ?? +n]; return [v[0], v[1], null]; }, [dx, dz] = site(...EAT.step), mate = () => folk.find(o => o.plan?.[0] === 'with' && o.plan[1] === Q.id);
      const chat = () => { const O = mate(); if (!O) { if (sin(T * 0.21 + Q.i) > 0.8) smile(Q); return; } const s = sin(T * 0.7 + Q.i); if (s > 0.1 && hypot(O.P.x - P.x, O.P.z - P.z) < 1.6) { eyesOn(Q, O); smile(Q); if (s > 0.6 && Q.free === 'R' && b.v < 2) { H(Q, 'R', 0.20, 0.27 + 0.03 * sin(T * 5), 0.25, 'tell'); Q.free = null; } } };
      let leg = 0; if (Q.view == null && k === 'view') Q.view = +n;
      if (Q.fast) { // the world is already going: some are on their way there, some on their way back, some at home
        const u = ((Q.i * 0.618 + 0.11) % 1), h = home(), y = h[2] ?? spotOf_(h[0], h[1]); if (u < 0.88) { const back = u > 0.52, w = back ? (u - 0.52) / 0.36 : u / 0.52, l = [[h[0], y, h[1]], ...roads.route(h[0], h[1], dx, dz, y, AT.y)]; let len = 0; for (let i = 1; i < l.length; i++) len += hypot(l[i][0] - l[i - 1][0], l[i][2] - l[i - 1][2]); let d = len * (back ? 1 - w : w), i = 1; while (i < l.length - 1) { const m = hypot(l[i][0] - l[i - 1][0], l[i][2] - l[i - 1][2]); if (d <= m) break; d -= m; i++; } const p_ = l[i - 1], q = l[i], m = hypot(q[0] - p_[0], q[2] - p_[2]) || 1, f = clamp(d / m); put(Q, p_[0] + (q[0] - p_[0]) * f, p_[2] + (q[2] - p_[2]) * f, atan2(q[0] - p_[0], q[2] - p_[2]) + (back ? PI : 0), null); leg = back ? 2 : 0; Q.box = back; } else { put(Q, h[0], h[1], 0, h[2]); leg = 3; } calm(Q); carry(Q); yield; }
      while (!Q.out) {
        if (leg === 0) { // there. Where the road bends to the house the sign comes in sight: a moment to look at it
          if (!(yield* walk(Q, sx, sz, { near: 0.8, y: AT.y, f: chat }))) break; const [lx, lz] = site(EAT.sign[0], EAT.sign[2]), O = mate(), long = rnd(2.5, 5); yield* turn(Q, atan2(lx - b.x, lz - b.z)); let q = 0; while (q < long && !Q.out) { q += Q.dt; step(Q, Q.dt); calm(Q); carry(Q); eyesAt(Q, lx, AT.y + EAT.sign[1], lz); smile(Q, 1.4); if (Q.free === 'R' && O && q > 0.6 && q < long - 0.8) { H(Q, 'R', 0.12, 0.52, 0.42, 'reach'); if (q > 1.6) eyesOn(Q, O); } yield; } if (Q.out) break;
          const all = 1 + (mate() ? 1 : 0); if (!(yield* walk(Q, dx + rnd(0, 0.5), dz - EAT.lane, { near: 0.5, y: AT.y, f: chat }))) break; Q.lamp = 0; let w8 = 0; // room inside? Then in
          while (!Q.out && (w8 < 1.1 || EAT.spots.length - full.size < all) && w8 < 40) { w8 += Q.dt; nav.stop(b); nav.turn(b, ...site(0, 1.5)); step(Q, Q.dt); calm(Q); carry(Q); chat(); yield; } if (Q.out) break; Q.in = true; yield* inside(Q); leg = 1; if (Q.out && !Q.gone) break;
        } else if (leg === 1) { // a while at the table; what you see of it is that they come out content
          const T0 = T + rnd(35, 80); while (T < T0 && !(Q.out && T > T0 - 30)) yield; Q.box = Q.has.has('box') && R() < 0.75; if (!Q.box && !mate()) Q.box = Q.has.has('box'); yield* outside(Q); Q.in = false; Q.lamp = 1; yield* turn(Q, PI / 2 + rnd(-0.5, 0.5)); let q = 0; const long = rnd(2, 3.6); while (q < long) { q += Q.dt; step(Q, Q.dt); calm(Q); carry(Q); glad(Q, q / long); yield; } leg = 2;
        } else if (leg === 2) { const h = home(); if (!(yield* walk(Q, h[0], h[1], { near: 0.6, y: h[2], f: () => { chat(); if (sin(T * 0.4 + Q.i) > 0) smile(Q, 1.3); } }))) break; leg = 3;
        } else { const long = rnd(18, 45); if (spotOf[k]) { const l = Q.plan; P.put('box', null); P.put('lantern', null); Q.box = false; Q.plan = ['sit', k, n]; Q.till = T + long; yield* DO.sit(Q, k, n); Q.plan = l; Q.till = 0; } else { Q.box = false; P.put('box', null); const v = VIEWS[Q.view]; yield* turn(Q, atan2(v[2] - v[0], v[3] - v[1])); let q = 0; while (q < long * 0.5 && !Q.out) { q += Q.dt; step(Q, Q.dt); calm(Q); carry(Q); yield; } } leg = 0; }
      }
      Q.box = false; P.put('box', null); Q.lamp = 1; Q.in = false; Q.view = null;
    },
    * warm(Q) {"""),
 ("  // a stool at a table: you come from the side","""  // ---------------------------------------------------------------- in and out of the restaurant. Nobody goes up in smoke before your eyes: they are gone when the wall hides them, or when you look away
  const site = (x, z) => [AT.x + x, AT.z + z], full = new Set(), eye = w.camera.position, hid = Q => !Q.P.seen || Q.P.d > 26 || [0.4, 1.5].every(y => behindWall([eye.x - AT.x, eye.y - AT.y, eye.z - AT.z], [Q.b.x - AT.x, Q.b.y - AT.y + y, Q.b.z - AT.z]));
  function glad(Q, u) { smile(Q, 1.6); if (u < 0.55) laugh(Q, 0.7); if (Q.free && u < 0.8) H(Q, Q.free, 0.04, 0.12 + 0.02 * sin(T * 6), 0.20, 'fold'); Q.P.g[G.lean] -= 0.05; Q.P.g[G.down] = -0.05; } // a hand on the belly
  function* inside(Q) {
    const b = Q.b, i = EAT.spots.findIndex((_, k) => !full.has(k)), k = i < 0 ? 0 : i; full.add(k); Q.spot = k; bare(Q); const [ax, az] = site(-1.1, EAT.step[1] - EAT.lane), [x, z] = site(...EAT.spots[k]); let q = 0; Q.key_ = Q.out;
    yield* walk(Q, ax, az, { near: 0.35, firm: true, route: false, y: b.y, pace: 1.1 }); yield* walk(Q, x, z, { near: 0.35, firm: true, route: false, y: b.y, pace: 1 }); while (!hid(Q)) { q += Q.dt; nav.stop(b); step(Q, Q.dt); calm(Q); if (q % 9 < 4) smile(Q); yield; } Q.P.on = false; b.off = true; Q.gone = true; full.delete(k);
  }
  function* outside(Q) {
    const b = Q.b; let q = 0; while (full.size >= EAT.spots.length && q < 30) { q += Q.dt; yield; } const i = EAT.spots.findIndex((_, k) => !full.has(k)), k = i < 0 ? 0 : i, [x, z] = site(...EAT.spots[k]); full.add(k); nav.put(b, x, AT.y + 0.2, z, PI / 2); b.off = false; same(Q); while (!hid({ b, P: { seen: seen(x, b.y + 0.9, z, 1.2), d: hypot(x - eye.x, z - eye.z) } })) yield; Q.P.on = true; Q.gone = false; calm(Q); Q.P.snap(); yield; full.delete(k);
    const [ax, az] = site(-1.1, EAT.step[1] + EAT.lane), [dx, dz] = site(EAT.step[0] + rnd(0.2, 1), EAT.step[1] + EAT.lane + 0.2); yield* walk(Q, ax, az, { near: 0.35, firm: true, route: false, y: b.y, pace: 1 }); yield* walk(Q, dx, dz, { near: 0.4, firm: true, route: false, y: b.y, pace: 1.05 });
  }
  function* along(Q, O) { // who came with somebody goes in after him, and comes out after him
    const b = Q.b, [dx, dz] = site(EAT.step[0] - 0.4, EAT.step[1] - EAT.lane); P0(Q); yield* walk(Q, dx, dz, { near: 0.5, firm: true, route: false, y: b.y }); yield* during(Q, 0.5); yield* inside(Q); while (O.gone) yield; yield* during(Q, 1.1); yield* outside(Q); Q.lamp = 1; let q = 0; while (O.in && q < 6) { q += Q.dt; nav.stop(b); step(Q, Q.dt); calm(Q); eyesOn(Q, O); smile(Q, 1.4); yield; } }
  const P0 = Q => { for (const n of Q.has) if (n !== 'umbrella') Q.P.put(n, null); };
  // a stool at a table: you come from the side"""),
 ("if (Q.fast) { bare(Q); Q.seat = null;","if (Q.fast) { if (Q.gone) { Q.gone = false; Q.P.on = true; Q.b.off = false; } Q.in = false; Q.till = 0; Q.box = false; bare(Q); Q.seat = null;"),
 ("folk.filter(q => q.seat && q.plan?.[1] === k","folk.filter(q => q.seat && q.plan?.[1] === k") if False else ("  const want = Q =>","  const want = Q =>"),
])
