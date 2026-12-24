// 45 Mistvos: a print of a paw, three rings, first a dark shape and then a fox that stays with you. 46 Hartlied: two ribbons
// of rose silk that close round an animal, six points of gold, and a small crest above its head when it fights for you.
import './view_spell_3_marks.js';
import { clamp, smooth, mix, noise } from './spell_kit.js';
import { createFox, SIZE, TAILS } from './view_spell_3_fox.js';
import { createSkin } from './view_spell_3_rim.js';
const { sin, cos, PI, min, max, exp, random } = Math, TAU = PI * 2;
const VIOLET = 0x6d63ff, DEEP = 0x35309e, MIST = 0xc4d4ff, ROSE = 0xff5f93, SILK = 0xffd3dc, GOLD = 0xffbe3a, CREAM = 0xfff6d6;

export function fox(kit) {
  const { V, style } = kit, A = V(), B = V(), C = V(), D = V(), body = createFox(kit.scene), skin = createSkin(kit.scene, 'spell-form'), trail = [0, 1, 2].map(() => []);
  let coming = null, last = null, leaving = null, cuts = [], form = null, burst = null, hurt = 0;
  const puff = (at, n, k, col = VIOLET) => { for (let i = 0; i < n; i++) { const q = random() * TAU; kit.fly({ cell: 'puff', at: A.set(at.x + sin(q) * .25 * k, at.y + .1 + random() * .5 * k, at.z + cos(q) * .25 * k), v: B.set(sin(q) * 1.1, .5 + random() * .9, cos(q) * 1.1), drag: 2.5, life: .32 + random() * .22, size: .22 * k, to: .7 * k, edge: VIOLET, core: MIST, add: .7, alpha: .2, cut: .5, spin: 1 }); } };
  function rings(at, t, rank) { // t: seconds since the press
    const y = kit.ground(at.x, at.z, at.y), u = t / .4, paw = smooth(t / .16) * (1 - smooth((t - .62) / .3)), size = .42 * SIZE[rank]; if (t > 1) return;
    style(VIOLET, 0xffffff, paw, .75); kit.flat('paw', at.x, y, at.z, size * 1.15, kit.H ? at.yaw + PI : 0, .05); style(DEEP, VIOLET, .8 * paw, .6); kit.flat('glow', at.x, y, at.z, size * 3.2, 0, .04);
    for (let i = 0; i < 3; i++) { const v = (t - .15 - i * .055) / .42; if (v <= 0 || v >= 1) continue; const up = smooth(v * 1.35), high = (.18 + i * .42) * size * 2.5 * up, r = size * (1.75 - i * .28) * (.55 + .45 * smooth(v * 3)) * (1 + .7 * smooth((v - .7) / .3)), o = min(1, v * 6) * (1 - smooth((v - .6) / .4));
      style(VIOLET, 0xffffff, .95 * o, .8); kit.hoop('line', at.x, y + high, at.z, r, r, { h0: -.05, h1: .07, times: 3, from: t * 5 }); style(DEEP, VIOLET, .55 * o, .55); kit.hoop('wave', at.x, y + high, at.z, r, r * .96, { h0: -.42 * size * 2, h1: .04, times: 3, from: -t * 4 + i }); }
    if (!kit.reduced && t < .55) for (let i = 0; i < 2; i++) { const q = random() * TAU, r = size * 1.6 * random(); kit.fly({ cell: random() < .3 ? 'star3' : 'dot', at: A.set(at.x + sin(q) * r, y + .05, at.z + cos(q) * r), v: B.set(0, 1.6 + random() * 1.8, 0), life: .5, size: .1, to: .02, edge: VIOLET, core: 0xffffff }); }
  }
  function other(q, dt) { // the form of the one that fell, in mist: its own body, moved by its own legs
    const e = q.shape; if (!form || form.e !== e) { drop(); const G = kit.beast(e); if (!G?.body) return false; let M = null; try { M = new G.constructor(G.id, G.stage, 'plain', false); } catch { return false; } if (!M.body) return false; form = { e, M, was: { x: q.x, z: q.z }, act: 9 }; skin.on(M.body.mesh, M.body.form); }
    const M = form.M, d = Math.hypot(q.x - form.was.x, q.z - form.was.z) / max(dt, 1e-3); form.was = { x: q.x, z: q.z }; if (q.act < form.act) { M.do?.('attack'); } form.act = q.act; if (dt > 0) { M.place(q.x, q.y + .06 + .03 * sin(kit.age * 3), q.z, q.yaw); M.walk(min(5, d)); M.tick(dt, false, false); M.root.updateMatrixWorld(true); }
    skin.follow(); skin.mesh.visible = true; const U = skin.u; U.base.value = q.y; U.tall.value = kit.tall(e); U.time.value = kit.age; U.edge.value.set(0x7f8cff); U.core.value.setRGB(.1, .1, .36); U.cover.value = .82; U.strength.value = 1.15 + hurt; U.power.value = 1.7; U.push.value = .004; U.fill.value = 3; skin.mesh.material.depthWrite = true; skin.mesh.renderOrder = 4; return true;
  }
  function drop() { if (!form) return; skin.on(null); const o = form.M.body; if (o) { o.mesh.removeFromParent(); o.mat.dispose(); o.frame.dispose(); } form = null; }
  function follow(q, dt, here = 1, dark = 0) {
    const g = { x: q.x, y: kit.ground(q.x, q.z, q.y), z: q.z, yaw: q.yaw, rank: q.rank, born: q.age ?? (kit.F.t - q.born), act: q.act ?? 9, here, dark, time: kit.age };
    if (q.shape && other(q, dt)) body.hide(); else { skin.mesh.visible = false; body.pose(g, dt); }
    const n = q.shape ? 0 : TAILS[q.rank], s = SIZE[q.rank], o = here; style(DEEP, VIOLET, .55 * o, .3); kit.flat('glow', g.x, g.y, g.z, .75 * s); // its light on the ground, and mist round its feet
    for (let i = 0; i < 4; i++) { const u = (kit.age * .7 + i / 4) % 1, w = i * 1.9 + kit.age * .4; style(DEEP, MIST, .34 * o * sin(u * PI), .3); kit.board('puff', A.set(g.x + sin(w) * .26 * s, g.y + .08 + .16 * u, g.z + cos(w) * .3 * s), (.3 + .35 * u) * s, (.2 + .2 * u) * s, w); }
    for (let k = 0; k < 3; k++) { const l = trail[k]; if (k >= n || q.rank < 3) { l.length = 0; continue; } const m = q.rank > 3 ? 13 : 7; l.unshift((l.length >= m ? l.pop() : V()).copy(body.tail(k))); if (l.length > 2) { style(DEEP, MIST, .75 * o, .5); kit.ribbon('silk', l, l.length, u => .2 * s * (1 - u), u => (1 - u) * .8); } if (!kit.reduced && random() < dt * 7) kit.fly({ cell: 'star3', at: l[0], v: B.set(random() - .5, .3, random() - .5), life: .6, size: .13, to: .02, edge: VIOLET, core: 0xffffff }); }
  }
  return {
    event(e) {
      if (e.stage === 'wind') coming = { x: e.at.x, y: e.at.y, z: e.at.z, yaw: e.yaw, t: 0, rank: e.rank, act: 9 };
      if (e.stage === 'break') coming = null;
      if (e.stage === 'start') { burst = { x: e.at.x, y: e.at.y, z: e.at.z, t: 0, rank: e.rank }; if (!coming) coming = { ...e.at, yaw: e.yaw, t: .4, rank: e.rank, act: 9 }; leaving = null; }
      if (e.stage === 'pulse') { const v = kit.byId(e.targets[0]); if (v) cuts.push({ e: v, t: 0, yaw: e.yaw, turn: (random() - .5) * .9, r: e.rank }); }
      if (e.stage === 'land') { hurt = 1; puff(e.at, 6, 1); } if (e.stage === 'peak') { puff(last || e.at, 14, 1.4); burst = { ...(last || e.at), t: 0, rank: e.rank }; }
      if (e.stage === 'end') { if (last) { leaving = { ...last, t: 0 }; puff(last, 12, 1.2 * SIZE[last.rank]); } last = null; }
    },
    step(dt) {
      hurt = max(0, hurt - dt * 4); const q = kit.F?.aids?.find(o => o.kind === 'fox'); if (coming) { coming.t += dt; rings(coming, coming.t, coming.rank); if (coming.t > 1 && q) coming = null; }
      if (q) { last = q; const t = kit.F.t - q.born; follow(q, dt, 1, 1 - smooth(t / .22)); if (t < .3) kit.light(0x8f8cff, 1.1 * (1 - t / .3), A.set(q.x, q.y + .7, q.z)); }
      else if (coming && coming.t > .2 && coming.t < .5) { coming.age = 0; follow(coming, dt, smooth((coming.t - .2) / .2), 1); }
      else if (leaving) { leaving.t += dt; const u = leaving.t / .55; if (u < 1) { leaving.x -= sin(leaving.yaw) * dt * .8; leaving.z -= cos(leaving.yaw) * dt * .8; leaving.age = 9; follow(leaving, dt, 1 - u); if (leaving.shape) skin.u.fill.value = 1.2 * (1 - u); } else { leaving = null; body.hide(); drop(); skin.mesh.visible = false; } }
      else { body.hide(); skin.mesh.visible = false; if (form) drop(); }
      if (coming && coming.t < .4) kit.light(0x7a74ff, .75 * coming.t / .4, A.set(coming.x, coming.y + .3, coming.z));
      if (burst) { burst.t += dt; const u = burst.t / .32; if (u >= 1) burst = null; else { const s = SIZE[burst.rank]; style(0x4a42d8, MIST, .85 * (1 - u) ** 1.3, .3); kit.hoop('wave', burst.x, burst.y, burst.z, .3 * s + 1.1 * s * smooth(u), (.6 + 1.5 * smooth(u)) * s, { times: 4, h0: .04, h1: .25 * (1 - u) }); style(DEEP, MIST, .3 * (1 - u), .9); kit.board('glow', A.set(burst.x, burst.y + .4 * s, burst.z), 1.5 * s * (1 - u)); } }
      for (const c of cuts) { c.t += dt; const u = c.t / .2, y = c.e.y + (c.e.lift || 0) + kit.tall(c.e) * .55, r = (.95 + .14 * c.r); if (u >= 1) continue; A.set(c.e.x, y, c.e.z).addScaledVector(kit.back, .35); const o = 1 - u * u, w = r * (.55 + .5 * smooth(u * 3)); style(VIOLET, 0xffffff, o, .8, u * .5); kit.board('claw', A, w * 1.25, w * .62, -.6 + c.turn); if (u < .3) kit.tint(c.e, 0xa7a4ff, .5); } cuts = cuts.filter(c => c.t < .2);
    },
    clear() { coming = last = leaving = burst = null; cuts = []; body.hide(); drop(); skin.mesh.visible = false; for (const l of trail) l.length = 0; },
    dispose() { drop(); body.dispose(); skin.on(null); skin.dispose(); },
  };
}

export function heart(kit) {
  const { V, style } = kit, A = V(), B = V(), C = V(), D = V(), P = Array.from({ length: 27 }, V);
  let song = null, ends = [], crests = new Map(), rank = 1;
  const head = (e, out) => out.set(e.x, e.y + (e.lift || 0) + kit.tall(e) * 1.12 + .2, e.z);
  // One ribbon: it winds round the animal, waves up and down, and hangs loose at its end.
  function band(e, phase, r, tight, o, { wide = .2, loose = 0, low = .3, tone = ROSE, heartTone = SILK, paint = .12 } = {}) {
    const m = kit.low ? 19 : P.length, high = kit.tall(e), y = e.y + (e.lift || 0); for (let i = 0; i < m; i++) { const u = i / (m - 1), q = phase + u * (4.4 + 1.6 * tight), far = r * (1 + (1 - tight) * .45 * u * u) * (1 + loose * (1 + u)); P[i].set(e.x + sin(q) * far, y + high * (low + .5 * u) + .13 * sin(q * 2 + phase) * (1 - .5 * tight) + loose * (.5 - u * 1.4), e.z + cos(q) * far); }
    style(tone, heartTone, o, paint); kit.ribbon('silk', P, m, u => wide * (.35 + .65 * sin(u * PI)), u => min(1, u * 8, (1 - u) * 5)); if (rank > 2) { for (let i = 0; i < m; i++) P[i].y += wide * .46; style(GOLD, CREAM, o, .6); kit.ribbon('line', P, m, u => .04 * sin(u * PI) + .01, u => min(1, u * 8, (1 - u) * 5)); }
  }
  const petals = (e, n, col, v = 1) => { for (let i = 0; i < (kit.reduced ? n / 3 : n); i++) { const q = i * 2.399, r = kit.broad(e); kit.fly({ cell: 'petalq', at: A.set(e.x + sin(q) * r, e.y + kit.tall(e) * (.3 + .7 * noise(i)), e.z + cos(q) * r), v: B.set(sin(q) * 1.6 * v, (1.2 + noise(i + 5) * 1.3) * v, cos(q) * 1.6 * v), drag: 2, g: 1.9, swirl: 2, life: .9 + noise(i) * .5, size: .17, to: .1, spin: 5, edge: col, core: col === GOLD ? CREAM : SILK, add: .12 }); } };
  return {
    event(e) {
      rank = e.rank; const v = kit.byId(e.targets?.[0]);
      if (e.stage === 'wind') song = v && { e: v, t: 0, lit: 0, k: 0, turn: random() * 6, points: Array(6).fill(0) };
      if (e.stage === 'pulse' && song) song.lit = 6 - e.left;
      if (e.stage === 'break') { if (song) ends.push({ ...song, t: 0, kind: 'loose' }); song = null; }
      if (e.stage === 'peak' && v) { const s = song || { e: v, turn: 0, k: 1 }; ends.push({ ...s, t: 0, kind: e.no ? 'no' : e.calm ? 'calm' : 'yes' }); song = null; if (e.no) { for (let i = 0; i < 8; i++) kit.fly({ cell: 'shard', at: head(v, A), v: B.set((random() - .5) * 4, random() * 2, (random() - .5) * 4), g: 6, life: .5, size: .12, to: .03, spin: 8, edge: 0x9c6f7c, core: SILK, add: .1 }); } else petals(v, e.calm ? 12 : 14 + 4 * rank, e.calm ? ROSE : GOLD, e.calm ? .5 : 1); if (!e.no && !e.calm) crests.set(v, { t: 0, until: e.time }); }
      if (e.stage === 'land' && v) { const by = kit.byId(e.by); ends.push({ e: v, by, t: 0, kind: 'blow', turn: random() }); }
      if (e.stage === 'end' && v) { const c = crests.get(v); if (c) { crests.delete(v); petals(v, 7, GOLD, .7); } }
    },
    step(dt) {
      const a = kit.H?.action, s = song; if (s && a?.skill !== 46) { ends.push({ ...s, t: 0, kind: 'loose' }); song = null; }
      if (song) {
        s.t += dt; const e = s.e, k = clamp(a.charge || 0), near = smooth(k), into = smooth(s.t / .2); s.k = near; s.turn += dt * (2.4 + 5 * k); const b = kit.broad(e), r = mix(b * 1.2 + .62, b * 1.1, near); s.r = r;
        band(e, s.turn, r, near, .95 * into, { wide: .2 + .02 * rank }); band(e, s.turn + PI, r * .97, near, .95 * into, { wide: .2 + .02 * rank, low: .12 }); if (rank > 3) band(e, -s.turn * .8, r * .8, near, .8 * into, { wide: .13, low: .4, tone: GOLD, heartTone: CREAM, paint: .3 });
        for (let i = 0; i < 6; i++) { s.points[i] += ((i < s.lit ? 1 : 0) - s.points[i]) * min(1, dt * 14); const q = (i - 2.5) * .36, on = s.points[i]; head(e, A).addScaledVector(kit.right, sin(q) * .62).addScaledVector(kit.up, cos(q) * .62 - .34); style(on > .1 ? GOLD : 0xb98a86, on > .1 ? 0xffffff : 0xe6cdbf, into * (.5 + .5 * on), .3 + .5 * on); kit.board(on > .1 ? 'star3' : 'dot', A, on > .1 ? .15 + .14 * on + .16 * sin(on * PI) : .06); }
        style(ROSE, SILK, .5 * into, .4); kit.flat('glow', e.x, e.y, e.z, r * 1.5); style(ROSE, SILK, .8 * into, .5); kit.flat('ring', e.x, e.y, e.z, r * 1.15); kit.tint(e, 0xff9ab4, .1 + .14 * k * (.5 + .5 * sin(kit.age * (5 + 9 * k))));
        kit.chest(B).addScaledVector(kit.back, .12); const beat = max(0, sin(kit.age * (5 + 5 * k))) ** 3; style(ROSE, SILK, .75, .7); kit.board('glow', B, .5 + .3 * beat); kit.light(0xff7fa3, .45 + .45 * beat, B); // your heart, and what goes from your open hand to it
        kit.palm(C, 'r'); kit.palm(A); if (A.distanceTo(B) > C.distanceTo(B)) C.copy(A); style(ROSE, 0xffffff, .8, .7); kit.board('glow', C, .42); kit.chest(D, e); for (let i = 0; i < 7; i++) { const u = (kit.age * .85 + i / 7) % 1, w = sin(u * PI); A.lerpVectors(C, D, u); A.y += w * .4 + .06 * sin(u * 14 + i); A.addScaledVector(kit.right, .14 * w * sin(u * 9 + i * 2)); style(ROSE, SILK, w, .3); kit.board('petal3', A, .1 + .05 * w, .15 + .07 * w, u * 8 + i); }
      }
      for (const o of ends) {
        o.t += dt; const e = o.e;
        if (o.kind === 'loose' || o.kind === 'no') { const u = o.t / .34; if (u < 1) for (const j of [0, 1]) band(e, o.turn + j * PI + u * (j ? 1 : -1), o.r || .8, 1 - u, (1 - u) * .9, { wide: .2 * (1 - u * .5), loose: u * (o.kind === 'no' ? 1.3 : .5), tone: o.kind === 'no' ? 0x9c6f7c : ROSE, heartTone: o.kind === 'no' ? 0xd9c6c6 : SILK }); else o.over = true; }
        if (o.kind === 'calm') { const u = o.t / 1.1; if (u < 1) { band(e, o.turn + u * 2, (o.r || .8) * (1 + .4 * u), 1, 1 - u, { low: .3 - .5 * u }); style(SILK, 0xffffff, .8 * (1 - u), .3); kit.hoop('water', e.x, e.y, e.z, .3 + .9 * u, .8 + 1.1 * u, { times: 1 }); } else o.over = true; }
        if (o.kind === 'yes') { const u = o.t / .5; if (u < 1) { const r = kit.broad(e); style(GOLD, CREAM, (1 - u) ** 1.2, .7); kit.hoop('wave', e.x, e.y, e.z, r * .6 + 1.2 * smooth(u), r + 1.7 * smooth(u), { times: 4, h0: .04, h1: .3 * (1 - u) }); kit.board('glow', kit.chest(A, e), 2 * (1 - u)); band(e, o.turn + u * 5, (o.r || .7) * (1 + .8 * smooth(u)), 1, 1 - u, { low: .3 + .5 * u, tone: GOLD, heartTone: CREAM, paint: .4 }); kit.tint(e, 0xffd877, .6 * (1 - u)); } else o.over = true; }
        if (o.kind === 'blow') { const u = o.t / .2; if (u < 1) { kit.chest(A, e).addScaledVector(kit.back, .3); style(GOLD, 0xffffff, 1 - u * u, .7, u * .5); kit.board('claw', A, 1.1 * (.6 + .5 * smooth(u * 3)), .55, -.7 + o.turn); } else o.over = true; }
      }
      ends = ends.filter(o => !o.over);
      for (const e of kit.F?.enemies || []) if (e.side === 'friend' && e.hp > 0 && !crests.has(e)) crests.set(e, { t: 1 });
      for (const [e, c] of crests) { if (e.side !== 'friend' || !(e.hp > 0)) { crests.delete(e); continue; } c.t += dt; const left = e.sideUntil - kit.F.t, pop = smooth(c.t / .16) * (1 + .5 * sin(clamp(c.t / .3) * PI)), blink = left < 1 ? .35 + .65 * (sin(left * 22) > 0) : 1, w = (.44 + .05 * rank) * pop; head(e, A).y += .05 * sin(kit.age * 2.4) - .06;
        style(0xf09a1c, CREAM, blink, .18); kit.board('crest', A, w * 1.33, w); style(GOLD, CREAM, .4 * blink, .7); kit.board('glow', A, w * 1.9); if (rank > 2) { style(GOLD, 0xffffff, .9 * blink, .6); kit.board('star3', B.copy(A).addScaledVector(kit.up, w * .55), .22); }
        style(GOLD, CREAM, .7 * blink, .4); kit.flat('ring', e.x, e.y, e.z, kit.broad(e) * 1.35); style(GOLD, CREAM, .35 * blink, .4); kit.flat('glow', e.x, e.y, e.z, kit.broad(e) * 1.8); kit.tint(e, 0xffd98a, .1); }
    },
    clear() { song = null; ends = []; crests.clear(); },
  };
}
