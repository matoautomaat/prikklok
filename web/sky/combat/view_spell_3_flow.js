// 43 Maanader (wine red cloth, everything runs towards you) and 29 Krachtveld (air, blue-green, everything runs away).
import './view_spell_3_marks.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
const { sin, cos, PI, min, max, exp, atan2, random } = Math, TAU = PI * 2;
const WINE = 0x8c1034, RED = 0xe02a52, ROSE = 0xffc2c4, AIR = 0x7fe9d3, PALE = 0xf1fffb, DUST = 0xd9cba6;

export function drain(kit) {
  const { V, style } = kit, A = V(), B = V(), C = V(), D = V(), P = Array.from({ length: 25 }, V), Q = Array.from({ length: 25 }, V);
  let ties = [], beads = [], on = false, bound = 0, warm = 0, fill = 0, rank = 1;
  function curve(tie, out, k, off = 0) { // from the breast of the animal to your palm: a slack arc that sways like cloth
    if (tie.e) kit.chest(tie.from, tie.e); kit.palm(B); A.copy(tie.from); const long = A.distanceTo(B), side = tie.side, x = (B.z - A.z) / (long || 1), z = -(B.x - A.x) / (long || 1);
    for (let i = 0; i < out.length; i++) { const u = i / (out.length - 1), s = sin(u * PI), t = kit.age; out[i].lerpVectors(A, B, u * k + (1 - k));
      const w = side * .34 * s * (.7 + .3 * sin(t * 1.3 + side)) + .11 * s * sin(u * 9 + t * 4.2 + side * 2) + off * s * sin(u * 13 + t * 5 + off * 20);
      out[i].x += x * w; out[i].z += z * w; out[i].y += s * (.3 + .13 * long * .4) * (side ? .75 : 1) + .09 * s * sin(u * 7 + t * 3.1 + side) + off * .8 * s * cos(u * 13 + t * 5); }
    return out;
  }
  const point = (out, line, u) => { const i = clamp(u) * (line.length - 1), a = Math.floor(i), b = min(a + 1, line.length - 1); return out.lerpVectors(line[a], line[b], i - a); };
  return {
    event(e) {
      rank = e.rank;
      if (e.stage === 'start' || e.stage === 'pulse') {
        on = true; const ids = e.targets || [];
        ids.forEach((id, i) => { if (!ties.some(t => t.id === id && !t.loose)) ties.push({ id, e: kit.byId(id), side: [0, -1, 1][i % 3], from: V(), age: 0, loose: 0 }); });
        for (const t of ties) if (!ids.includes(t.id) && !t.loose) t.loose = .001;
        if (e.stage === 'pulse') for (const t of ties) if (!t.loose) beads.push({ t, u: 0 });
      }
      if (e.stage === 'end' || e.stage === 'break') { on = false; for (const t of ties) t.loose ||= .001; if (e.stage === 'break' && ties.length) kit.fly({ cell: 'star3', at: point(D, curve(ties[0], P, 1), .5).clone(), life: .2, size: .5, to: .1, edge: RED, core: 0xffffff }); }
    },
    step(dt) {
      const a = kit.H?.action, reaching = a?.skill === 43; bound = mix(bound, on ? 1 : 0, 1 - exp(-dt * 16)); warm = max(0, warm - dt * 4); fill = max(0, fill - dt * 1.4);
      if (reaching || bound > .05) { kit.palm(B); style(WINE, RED, .75, .5); kit.board('glow', B, .5 + .25 * warm); style(RED, ROSE, .9, .8); kit.board('dot', B, .13 + .13 * warm); kit.light(0xff3d5e, .3 + .65 * warm, B, .08); }
      for (const t of ties) {
        t.age += dt; const e = t.e; if (!t.loose && (!e || !(e.hp > 0))) t.loose = .001; if (t.loose) t.loose += dt; const gone = t.loose ? clamp(t.loose / .2) : 0, k = smooth(t.age / .12); if (gone >= 1) continue;
        const line = curve(t, P, t.loose ? 1 - smooth(gone) : k), thick = (rank > 1 ? 1.2 : 1) * (t.side ? .72 : 1) * (1 - gone);
        const swell = u => { let s = 0; for (const b of beads) if (b.t === t) s += exp(-(((u - b.u) * 9) ** 2)); return s; };
        style(0x5e0823, 0xd42450, .95 * (1 - gone * .6), .06); kit.ribbon('silk', line, line.length, u => (.07 + .1 * sin(u * PI) * (.8 + .35 * sin(u * 11 - kit.age * 3)) + .08 * swell(u)) * thick, u => min(1, u * 9, (1 - u) * 9 + .4));
        style(RED, ROSE, .95 * (1 - gone), .75); kit.ribbon('line', line, line.length, u => (.022 + .09 * swell(u)) * thick);
        if (rank > 1) { style(0xb81c46, ROSE, .8 * (1 - gone), .4); kit.ribbon('silk', curve(t, Q, t.loose ? 1 - smooth(gone) : k, .1), Q.length, u => .04 * thick + .03 * sin(u * PI), u => sin(u * PI)); }
        if (!e || t.loose) continue; // round the animal: a band that has closed, its light sinking with every beat
        const r = kit.broad(e) * mix(1.9, 1.12, k), high = kit.tall(e), y = e.y + (e.lift || 0), n = kit.low ? 13 : 19, beat = clamp(1 - (kit.age - (t.beat || 0)) / .2);
        for (let j = 0; j < (rank > 2 ? 3 : 2); j++) { const turn = -kit.age * (1.7 + j * .5) + j * PI, arc = 4.3; for (let i = 0; i < n; i++) { const u = i / (n - 1), q = turn + u * arc; Q[i].set(e.x + sin(q) * r * (1 - .06 * beat), y + high * (.3 + j * .2) + .1 * sin(q * 2 + j * 2), e.z + cos(q) * r * (1 - .06 * beat)); }
          style(WINE, RED, .95, .1); kit.ribbon('silk', Q, n, u => .13 * sin(u * PI) ** .5 * (1 - .15 * j), u => sin(u * PI) ** .4); style(RED, ROSE, .5 + .5 * beat, .8); kit.ribbon('line', Q, n, u => .045 * sin(u * PI)); }
        kit.tint(e, 0xa3163c, .16 + .24 * beat); style(0x6b0a26, WINE, .5, .15); kit.flat('glow', e.x, e.y, e.z, r * 1.7);
        if (!kit.reduced && random() < dt * 14) { const q = random() * TAU; kit.fly({ at: C.set(e.x + sin(q) * r, y + high * (.2 + random() * .6), e.z + cos(q) * r), v: D.set(t.from.x - C.x, .9, t.from.z - C.z).multiplyScalar(1.4), life: .45, size: .07, to: .01, edge: RED, core: ROSE }); }
      }
      for (const b of beads) { b.u += dt / .27; if (b.u < .05) b.t.beat = kit.age; const line = curve(b.t, P, 1), s = b.t.side ? .8 : 1; point(C, line, b.u); point(D, line, b.u - .16);
        style(RED, 0xffffff, 1, .9); kit.beam('streak', C, D, .2 * s, .02); kit.board('dot', C, (.24 + .04 * rank) * s); style(RED, ROSE, .6, .8); kit.board('glow', C, .62 * s);
        if (b.u >= 1) { warm = 1; fill = 1; if (!kit.reduced) for (let i = 0; i < 3 + rank; i++) { const q = random() * TAU; kit.fly({ at: C, v: D.set(sin(q) * .9, 1.2 + random(), cos(q) * .9), life: .32, size: .07, to: 0, g: 4, edge: RED, core: 0xffffff }); } } }
      beads = beads.filter(b => b.u < 1); ties = ties.filter(t => !t.loose || t.loose < .2);
      if (fill > 0) { // what you got runs up your arm to your heart
        kit.palm(A); kit.bone(B, 'forearm_l'); kit.chest(C); const u = 1 - fill; if (u < .5) D.lerpVectors(A, B, u * 2); else D.lerpVectors(B, C, u * 2 - 1); style(RED, ROSE, fill, .8); kit.board('dot', D, .2); kit.board('glow', D, .5);
        if (u > .5) kit.light(0xff5a6e, 1.1 * sin((u - .5) * TAU), C); }
    },
    clear() { ties = []; beads = []; on = false; bound = fill = warm = 0; },
  };
}

export function gust(kit) {
  const { V, style } = kit, A = V(), B = V(), C = V(), P = Array.from({ length: 14 }, V);
  let waves = [], blown = [];
  function thump(x, y, z, k, wall) { const n = kit.low ? 6 : 10; for (let i = 0; i < n; i++) { const q = i / n * TAU + random(); kit.fly({ cell: 'puff', at: A.set(x + sin(q) * .25, y + .12, z + cos(q) * .25), v: B.set(sin(q) * 2.6 * k, .5 + random() * .6, cos(q) * 2.6 * k), drag: 4, life: .5, size: .25, to: .75 * k, edge: DUST, core: 0xf4ecd6, add: .05, alpha: .34, cut: .5 }); if (wall) kit.fly({ cell: 'shard', at: A, v: B.set(sin(q) * 2.4, 2 + random() * 2, cos(q) * 2.4), g: 9, life: .5, size: .12, to: .06, spin: 9, edge: 0x9a917f, core: 0xe9e2cf, add: 0 }); } waves.push({ small: true, x, y, z, t: 0, reach: .9 * k, rank: 1, life: .3 }); }
  return {
    event(e) {
      const at = e.at;
      if (e.stage === 'start') { const n = (kit.low ? 26 : 46) + e.rank * 8, w = { x: at.x, y: at.y, z: at.z, t: 0, reach: e.reach, rank: e.rank, life: .85, grass: Array.from({ length: n }, (_, i) => ({ q: i * 2.399 + noise(i) * .3, r: Math.sqrt((i + 1.5) / n), l: .35 + noise(i + 7) * .5, c: i % 3 })) }; waves.push(w);
        if (e.rank > 2) waves.push({ ...w, t: -.1, grass: null, second: true });
        const leaves = kit.reduced ? 5 : (kit.low ? 9 : 15) + e.rank * 4; for (let i = 0; i < leaves; i++) { const q = i * 2.399, r = .6 + noise(i + 3) * 1.6, v = e.reach * (1.7 + noise(i + 11) * 1.5);
          kit.fly({ cell: 'leaf', at: A.set(at.x + sin(q) * r, at.y + .1 + noise(i + 5) * .5, at.z + cos(q) * r), v: B.set(sin(q + .3) * v, 1.6 + noise(i + 23) * 2.6, cos(q + .3) * v), drag: 2.3, g: 2.6, swirl: 1.3, wait: r / e.reach * .12, life: .75 + noise(i) * .5, size: .24 + noise(i + 2) * .12, to: .15, spin: 8 + noise(i) * 9, edge: [0x4f9c4a, 0x86bf4f, 0x2f8f78][i % 3], core: 0xe4f5b4, add: .02 }); }
        for (let i = 0; i < (kit.low ? 7 : 12); i++) { const q = i * .63 + .2, v = e.reach * 3.4; kit.fly({ cell: 'puff', at: A.set(at.x + sin(q) * .5, at.y + .12, at.z + cos(q) * .5), v: B.set(sin(q) * v, .5, cos(q) * v), drag: 3.6, life: .6, size: .3, to: 1.1, edge: DUST, core: 0xfaf5e4, add: .05, alpha: .2, cut: .55 }); } }
      if (e.stage === 'pulse') { const v = kit.byId(e.targets[0]); if (v) blown.push({ e: v, t: 0, yaw: e.yaw, trail: [] }); }
      if (e.stage === 'land') { const v = blown.find(b => b.e.id === e.targets[0]); if (v) v.over = .001; thump(at.x, at.y, at.z, e.wall ? 1.3 : .9, e.wall); }
    },
    step(dt) {
      const a = kit.H?.action; // while your arms are crossed the air is drawn in to you
      if (a?.skill === 29 && a.t < a.contact) { const u = a.t / a.contact, p = kit.p; for (let i = 0; i < 9; i++) { const q = i * .7 + u, r = 1.7 * (1 - u) + .35; A.set(p.x + sin(q) * r, p.y + .25 + i % 3 * .35, p.z + cos(q) * r); B.set(p.x + sin(q - .5) * (r + .5), A.y, p.z + cos(q - .5) * (r + .5)); style(AIR, PALE, .7 * u, .3); kit.beam('streak', A, B, .07, .02); } }
      for (const w of waves) {
        w.t += dt; if (w.t <= 0) continue; const u = clamp(w.t / w.life), run = w.t / (8 / 60), r = w.small ? w.reach * smooth(u * 1.2) : w.reach * (run < 1 ? run : 1 + .2 * (1 - exp(-(run - 1) * .5))), o = w.small ? 1 - u : run < 1 ? 1 : max(0, 1 - (run - 1) / 2.6) ** 1.3;
        if (w.small) { style(DUST, 0xffffff, .6 * o, .1); kit.hoop('air', w.x, w.y, w.z, max(.05, r - .4), r, { h0: .03, h1: .1, times: 3 }); continue; }
        const high = (.5 + .13 * w.rank) * (w.second ? .7 : 1) * (.45 + .55 * o), spin = w.t * 2.2;
        if (o > .01) { // the front: air that stands up, bends over and rolls on
          const thin = .72 + .28 * o; style(AIR, PALE, .95 * o, .22); kit.hoop('air', w.x, w.y, w.z, r * .78, r, { h0: .03, h1: high * .62, times: 5, from: spin, fine: 1.2 });
          kit.hoop('air', w.x, w.y, w.z, r, r * .93, { h0: high * .55, h1: high, times: 4, from: -spin, fine: 1.2 }); style(0x3fbfa6, AIR, .55 * o * thin, .1); kit.hoop('air', w.x, w.y, w.z, r * .3, r * .86, { h0: .04, h1: .06, times: 6, from: spin * .5 });
          style(0xc6fff0, 0xffffff, .85 * o, .35); kit.hoop('water', w.x, w.y, w.z, r - .32, r + .06, { h0: .06, h1: .06, times: 1 }); }
        if (w.grass) for (const g of w.grass) { const q = g.r * w.reach * 1.02; if (q > r) continue; const age = w.t - g.r * 8 / 60, k = min(1, age * 14) * max(0, 1 - age / .75); if (k <= 0) continue; const tw = g.q + .25, l = g.l * (.6 + .6 * k); A.set(w.x + sin(g.q) * q, 0, w.z + cos(g.q) * q); A.y = kit.ground(A.x, A.z, w.y) + .04; B.set(A.x + sin(tw) * l, A.y + .05 + .2 * (1 - k), A.z + cos(tw) * l);
          style([0x2f7a4a, 0xa9d873, 0x57a65a][g.c], [0x57a65a, 0xe9ffc0, 0x9fd07a][g.c], .8 * k, .02); kit.beam('blade3', A, B, .11, .1); }
      }
      for (const b of blown) { b.t += dt; if (b.over) b.over += dt; const e = b.e, y = e.y + (e.lift || 0) + kit.tall(e) * .45; if (!b.over) { const l = b.trail; if (l.length === P.length) l.push(l.shift().set(e.x, y, e.z)); else l.push(V().set(e.x, y, e.z)); } else if (b.trail.length > 1) b.trail.shift();
        const m = b.trail.length, o = b.over ? max(0, 1 - b.over / .2) : 1; if (m < 2) continue; for (const s of [-1, 0, 1]) { const x = cos(b.yaw) * s * .26, z = -sin(b.yaw) * s * .26; for (let i = 0; i < m; i++) P[i].copy(b.trail[i]).add(C.set(x, s ? -.08 : .22, z)); style(AIR, PALE, .8 * o, .3); kit.ribbon('line', P, m, u => .02 + .1 * u, u => u); } }
      waves = waves.filter(w => w.t < w.life); blown = blown.filter(b => b.t < 1.4 && !(b.over > .2));
    },
    clear() { waves = []; blown = []; },
  };
}
