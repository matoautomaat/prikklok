// 61 Summon Enlightenment in the picture. You join your palms, slowly, and the world gets quiet and violet; a cloud opens behind you and a great calm figure of gold sits there; its arms unfold pair by
// pair into a wheel; one breath without a sound; one heavy palm, and then a storm of palms of light; every arm open, gold over everything, and it is gone. It is a holy figure to many: it never gets angry,
// is never struck, never a joke. When: palms_when.js · the figure: palm_figure.js · the rules: rt_does_palms.js · the lens: FILM in spell_scene.js, for the finale palms_film.js · sound: sound_more_palms.js.
import { cell, blob, clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE, BONES } from './spell_pose.js';
import { reach } from './view_more_thunder.js';
import { createFigure, turnWheel, pressPalm } from './palm_figure.js';
import { short, LONG, state, span, landsAt, palms, PALMS } from './palms_when.js';
import { at as lens, film } from './palms_film.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, PI, min, max, exp, hypot, atan2 } = Math, TAU = PI * 2, K = 1 / 60, R = SPELLS[61], B = short(R), FREE = R.free * K, END = R.busy * K;
const GOLD = 0xffa62e, PALE = 0xffe9b0, DEEP = 0x8a3d0c, VIOLET = 0x2a1648, TALL = 21, BACK = 15; // metres high, metres behind you

// ------------------------------------------------------------ marks
cell('p_crater', 160, 160, (g, w) => { g.translate(w / 2, w / 2); blob(g, 0, 0, w * .40, .62, .35); // pressed ground: a round floor, a broken edge, crooked cracks that run out of it
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, r = w * (.31 + .05 * noise(i + 9)); blob(g, sin(a) * r, cos(a) * r, w * (.03 + .06 * noise(i + 50)), .16); }
  for (let i = 0; i < 15; i++) { let a = (i + noise(i) * .7) / 15 * TAU, r = w * (.12 + .16 * noise(i + 70)); const e = w * (.37 + .11 * noise(i + 30)); while (r < e) { const q = a + (noise(i * 7 + r) - .5) * .28, l = r + w * .045; g.lineWidth = max(.5, 1.3 * (1 - r / e) + .5); g.beginPath(); g.moveTo(sin(a) * r, cos(a) * r); g.lineTo(sin(q) * l, cos(q) * l); g.stroke(); a = q; r = l; } } });
cell('p_lotus', 160, 160, (g, w) => { g.translate(w / 2, w / 2); g.lineWidth = 1.6; for (const [n, a, b, o] of [[8, .10, .24, 0], [12, .22, .37, .5], [16, .34, .47, 0]]) for (let i = 0; i < n; i++) { g.save(); g.rotate((i + o) / n * TAU); const p = w * a, q = w * b, s = w * .5 * PI * (a + b) / n; g.beginPath(); g.moveTo(0, p); g.quadraticCurveTo(s, (p + q) / 2, 0, q); g.quadraticCurveTo(-s, (p + q) / 2, 0, p); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, w * .085, 0, TAU); g.stroke(); });

// ------------------------------------------------------------ the body
export const CALM = [0, .3, .1, -.2, .3, 0, .02, 0, 0, .02, 0, -.1, -.2, .3];
const HOME = [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26], set = (row, l, k) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); };
export const PRESS = [0, .1, -.05, -.55, .85, .1, .12, 0, 0, .12, .04, -.1, -.2, .3];
POSE[61] = (row, a, t) => { set(row, CALM, span(t, 0, .3)); row[7] += .012 * sin(t * 1.7); set(row, PRESS, span(t, B.first - .26, B.first + .02)); set(row, HOME, span(t, END - .3, END)); };
let v1, v2, v3;
export const handsAt = (Q, t, w, q, B, END) => { // both hands before the breast, very slowly; the head bows a little. For the first palm the right hand goes down, flat and calm, the left one stays
  v1 ||= q.V.clone(); v2 ||= q.V.clone(); v3 ||= q.V.clone(); const k = w * span(t, 0, .32) * (1 - span(t, END - .32, END - .04)), press = span(t, B.first - .26, B.first + .02); if (k < .01) return; const open = .30 * (1 - span(t, .1, B.join + .45));
  v1.set(0, 0, 0); for (let b = Q.chest; b?.isBone; b = b.parent) v1.applyQuaternion(b.quaternion).add(b.position); const y = v1.y + .10, z = v1.z + .27;
  reach(Q, 'l', v2.set(v1.x + .032 + open, y - open * .3, z), k, q, v3.set(-.10 - open * .5, .98, .10)); reach(Q, 'r', v2.set(v1.x - .032 - open - .10 * press, y - open * .3 - .22 * press, z + .20 * press), k, q, v3.set(.10 + open * .5 - .1 * press, mix(.98, .15, press), mix(.10, .98, press))); q.turn(Q.head, q.X, (.16 - .10 * press) * k);
};
BONES[61] = (Q, a, t, w, q) => handsAt(Q, t, w, q, B, END);

export default { ids: [61], make(kit) {
  const V = (...l) => new kit.T.Vector3(...l), a = V(), b = V(), c = V(), d = V(), X = V(), up = V(0, 1, 0); let G = null, on = null, step0 = 0, steps = 0;
  const figure = () => G ||= createFigure(kit);
  const pull = (p, more = .2) => { const e = kit.camera.position, l = max(.5, (p.x - e.x) * -kit.back.x + (p.y - e.y) * -kit.back.y + (p.z - e.z) * -kit.back.z), n = G.near; /* depth, as the shader counts it */ const u = l <= n ? (more > 0 ? 1 + 5 * on.size / l : 1) : (n + (l - n) * .012 + more) / l; p.sub(e).multiplyScalar(u).add(e); return u; }; // what glows round the figure lies as near as the figure seems to
  // o: { t, B, me, foe, yaw, reach, size, big } : who calls, what it comes down on, the way from one to the other
  const press = (at, L, lean, turn, y, solid, k, heat = 0) => pressPalm(G, at, on.yaw + turn, L, lean, y, solid, k, heat);
  function empty() { for (const n of ['hand_l', 'hand_r']) for (const m of kit.you?.bones?.[n]?.children || []) if (!m.isBone) m.visible = false; } // nobody prays with a blade in the hand; view_carry.js shows it again in the next picture
  function hands(s, t, B) { // round your own hands: slow gold that stays behind them
    const k = max(0, s.join * .6 + .4 * span(t, B.join - .1, B.join)) * (1 - s.gone) * (1 - span(t, B.first - .2, B.first + .5)); kit.palm(a, 'r'); kit.palm(b, 'l'); c.copy(a).lerp(b, .5); if (kit.dt && (on.mark = (on.mark || 0) - kit.dt) <= 0 && t < B.open + .4) { on.mark = .045; for (const p of [a, b]) kit.fly({ cell: 'glow', at: p, v: d.set(0, .05, 0), life: .7, size: .22, to: .05, edge: GOLD, core: PALE, add: .8, alpha: .55 }); }
    if (k < .02) return; const beat = 1 + .06 * sin(t * 2.2); kit.style(GOLD, PALE, .55 * k, .85).board('glow', c, .95 * beat); kit.style(GOLD, PALE, .5 * k * span(t, B.join + .3, B.join + .6), .9).board('star', c, .5 * beat, undefined, 0); kit.light(0xffc766, .8 * k, d.copy(c).addScaledVector(up, .2), .05);
  }
  function ground(s, t, o) {
    const S = o.size, k = s.sky * (1 - s.gone); if (k > .02) { kit.style(GOLD, PALE, .62 * k * span(t, on.B.join + .2, on.B.open), .8).flat('p_lotus', o.me.x, o.me.y, o.me.z, 2.5 * S * (.7 + .3 * span(t, on.B.join, on.B.open)), t * .12, .05); }
    if (s.crater <= 0) return; const r = o.reach * (.62 + .48 * s.crater), stay = 1 - span(t, on.B.end - .1, on.B.end + 1.2), hot = s.all * .4 + max(0, 1 - s.hit / .5) + .35 * span(t, on.B.rain[0], on.B.rain[1]) * (1 - s.gone), x = o.foe.x, y = o.foe.y, z = o.foe.z;
    kit.style(0x1c100c, 0x3a2519, .68 * stay, 0).flat('p_crater', x, y, z, r * 1.25, .4, .055); kit.style(GOLD, PALE, .5 * hot * stay, .8, .3).flat('p_crater', x, y, z, r * 1.25, .4, .075); kit.style(GOLD, PALE, .3 * hot * stay, .85).flat('glow', x, y, z, r * 1.3, 0, .09);
    const u = s.hit / .55; if (u < 1) { const w = 1 - (1 - u) ** 2, q = o.reach * (.3 + 1.7 * w); kit.style(0xc9a06a, 0xfff0cc, .8 * (1 - u), .5).hoop('wave', x, y, z, max(.1, q - 1.5), q, { h0: .06, h1: .9 * (1 - u) + .06, times: 7, from: t }); }
    if (s.all > .02) { const A = s.all * clamp(1 - 1.3 * Math.abs(kit.back.y)); for (let i = 0; i < 3; i++) kit.style(GOLD, PALE, (o.long ? .13 : .28) * A, .9).beam('line', c.set(x, y, z), d.set(x, y + 26 * S, z), o.reach * (1.5 - i * .45), o.reach * (2.1 - i * .6), 0, 1, .9, 0); }
  }
  function halo(s, t) { // a ring of light behind the head, and rays that turn very slowly
    const k = s.k * (.45 + .55 * s.lit); if (k < .02) return; const S = G.size; G.spot(c, 0, .815, -.10); const u = pull(c, .12); kit.style(GOLD, PALE, .5 * k, .85).board('glow', c, S * .62 * u); kit.style(GOLD, PALE, .8 * k, .85); for (const [r, w] of [[.135, .012], [.155, .004]]) for (let i = 0, n = 26; i < n; i++) { const p = i / n * TAU, q = (i + 1.04) / n * TAU, e = S * r * u; a.copy(c).addScaledVector(kit.right, sin(p) * e).addScaledVector(kit.up, cos(p) * e); b.copy(c).addScaledVector(kit.right, sin(q) * e).addScaledVector(kit.up, cos(q) * e); kit.beam('line', a, b, S * w * u * 2.6); }
    G.spot(c, G.chest.x, G.chest.y, G.chest.z - .12); const w = pull(c, .16), n = kit.low ? 14 : 22, open = span(t, on.B.arms[0], on.B.arms[1]) * s.k; for (let i = 0; i < n; i++) { const p = i / n * TAU + t * .05, l = S * (.62 + .16 * noise(i) + .35 * s.all) * w; a.copy(c).addScaledVector(kit.right, sin(p) * l).addScaledVector(kit.up, cos(p) * l); kit.style(GOLD, PALE, (.13 + .3 * s.all) * open, .95).beam('line', c, a, l * .12, l * .26, 0, 1, 1, 0); }
  }
  function clouds(s, t) { // a bank that parts to both sides, and what stays lying round the lotus
    const S = G.size, n = kit.low ? 12 : 18, bank = max(s.cloud, s.k); if (bank < .02) return; X.set(on.dz, 0, -on.dx);
    for (let i = 0; i < n; i++) { const m = i % 2 ? 1 : -1, r = (i >> 1) / (n / 2 - 1), low = i % 3 === 0, x = m * (.08 + .42 * r) * S + m * s.part * (low ? .10 : .75) * S, y = low ? -.02 + .05 * noise(i) : .10 + .62 * noise(i * 3.1), k = low ? bank : s.cloud * (1 - .6 * s.part); if (k < .02) continue; G.spot(c, 0, y, low ? .30 : .34).addScaledVector(X, x + .3 * sin(t * .5 + i)); const u = pull(c, -.06 - .004 * i), w = S * (low ? .34 : .50) * (.8 + .4 * noise(i + 7)) * u; kit.style(low ? 0x5a3a63 : VIOLET, low ? 0xe0b080 : 0x7d5a9c, .6 * k, low ? .3 : .15).board('puff', c, w * 1.45, w * .78, .2 * sin(i * 2.1)); }
  }
  function storm(s, t, o) {
    const B = on.B, L0 = o.reach * 1.9 * o.size * (o.size < 1 ? 1 : 1); for (let i = 0; i < PALMS; i++) { const q = palms[i], h = t - landsAt(B, i); if (h < -B.fall || h > B.gone || o.long && kit.low && i % 3 === 2) continue; const y = h < 0 ? (-h / B.fall) ** 1.7 * 17 * o.size : 0, k = h < 0 ? min(1, (h + B.fall) / (B.fall * .3)) : 1 - h / B.gone, L = L0 * q.size; c.set(o.foe.x + q.x * o.reach * .92, 0, o.foe.z + q.z * o.reach * .92); c.y = kit.ground(c.x, c.z, o.foe.y) + .05 + .015 * i % .3 + (hypot(q.x, q.z) < .6 ? o.top : 0); press(c, L, q.lean, q.turn, y, false, k * (o.long ? .62 : .8), .5 * max(0, 1 - Math.abs(h) / .07));
      if (h >= 0 && h < .12 && !(kit.low && i % 2)) kit.style(GOLD, PALE, .55 * (1 - h / .12), .9).board('glow', d.copy(c).setY(c.y + .3), L * .42); }
    const n = max(0, Math.floor(PALMS * (t - B.rain[0]) / (B.rain[1] - B.rain[0]))); if (kit.dt && t >= B.rain[0] && t < B.rain[1] + .1) for (let i = 0; i < (kit.low ? 1 : 2); i++) { const h = noise(t * 41 + i) * TAU, r = o.reach * .9; dust(c.set(o.foe.x + sin(h) * r, o.foe.y + .3, o.foe.z + cos(h) * r), h, 1.1, o.size); }
    if (s.first && s.first.k > .02) press(c.copy(o.foe).setY(o.foe.y + max(o.long ? .06 : .4, o.top)), o.reach * 4.5, .16, 0, s.first.y * 24 * o.size, true, s.first.k);
  }
  const ring = o => { for (let i = 0, n = kit.low ? 26 : 40; i < n; i++) { const h = i / n * TAU, r = o.reach * (1.12 + .3 * noise(i + 5)); kit.fly({ cell: 'puff', at: c.set(o.foe.x + sin(h) * r, o.foe.y + .9 * o.size, o.foe.z + cos(h) * r), v: b.set(sin(h) * 2.4, .45, cos(h) * 2.4), life: 2.6, size: 2.6 * o.size, to: 5.6 * o.size, edge: 0x7a6858, core: 0xeed9b8, add: .1, alpha: .30, drag: 1.1, spin: .2 }); } }; // what is left at the end, seen from the air
  const dust = (p, h, w, S) => kit.fly({ cell: 'puff', at: p, v: b.set(sin(h) * 4.2 * S, .9 + noise(h * 9), cos(h) * 4.2 * S), life: 1.3, size: 1.1 * w * S, to: 3.2 * w * S, edge: 0x8a6a40, core: 0xf2d9a8, add: .06, alpha: .38, drag: 2.2, spin: .4 });
  function struck(o) { // the one heavy palm comes to rest: soft dust goes out, light goes up
    on.struck = true; const S = o.size; if (!kit.reduced) kit.cam?.kick?.(11); kit.input?.tick?.(45); for (let i = 0; i < (kit.low ? 10 : 18); i++) { const h = i * 2.399, r = o.reach * .8; dust(c.set(o.foe.x + sin(h) * r, o.foe.y + .3, o.foe.z + cos(h) * r), h, 1.3, S); if (i % 2) kit.fly({ cell: 'dot', at: c, v: b.set(sin(h) * 1.2 * S, (1.2 + 1.8 * noise(i)) * S, cos(h) * 1.2 * S), life: 1.8, size: (.16 + .2 * noise(i + 3)) * S, to: .02, edge: GOLD, core: PALE, add: .8, alpha: .8, drag: .6 }); } }
  function draw(dt) {
    const o = on, B = o.B, t = o.t, s = o.s = state(t, B); figure(); o.dx = sin(o.yaw); o.dz = cos(o.yaw); const E = kit.camera.position, S = o.size, away = p => hypot(E.x - p.x, E.y - p.y, E.z - p.z);
    G.near = o.near || max(away(o.me), away(o.foe) + (o.big ? 4 : 1)) + 1.6 * S; G.show({ x: o.me.x - o.dx * BACK * S, y: o.me.y - .9 * S, z: o.me.z - o.dz * BACK * S, yaw: o.yaw, size: TALL * S, k: s.k, lit: s.lit, sky: s.sky, slim: !!o.long, plain: t > (o.long ? B.hush - .1 : B.first - .2) && t < (o.long ? B.all - .15 : 1e9), glow: s.k * (.35 + .65 * s.lit) + .5 * s.cloud, time: t });
    kit.look?.eclipse?.(.72 * s.sky * (1 - .55 * s.all), 0); kit.as(0); clouds(s, t); halo(s, t); turnWheel(G, s, t, B, on.yaw, kit.low ? 4 : 2); if (t >= B.first && !o.struck) struck(o); if (t >= B.all && !o.ring) { o.ring = true; ring(o); } storm(s, t, o); ground(s, t, o); kit.as(61); if (t < B.end - .3) empty(); hands(s, t, B); G.done();
    if (s.all > .02 && o.big !== null) for (const e of o.list || []) if (e.hp > 0) kit.tint(e, 0xffdf9a, .4 * s.all);
  }
  const place = p => V(p.x, p.y || 0, p.z);
  return {
    event(ev, F) {
      if (ev.skill !== 61 || on?.long) return;
      if (ev.stage === 'start') { const e = ev.targets.map(kit.byId).find(Boolean), S = F.stage ? .42 : 1, yaw = ev.yaw ?? F.player.yaw, foe = V(e ? e.x : ev.at.x + sin(yaw) * 4, 0, e ? e.z : ev.at.z + cos(yaw) * 4); foe.y = kit.ground(foe.x, foe.z, ev.at.y); on = { B, t: R.wind * K, me: place(ev.at), foe, yaw, reach: ev.reach, size: S, big: !!e?.boss, top: e?.boss ? kit.tall(e) * .72 : 0, prey: e, list: [] }; }
      if (!on) return; if (ev.stage === 'pulse' || ev.stage === 'peak') { on.list = ev.targets.map(kit.byId).filter(Boolean); if (ev.stage === 'peak') on.t = max(on.t, B.first); }
      if (ev.stage === 'break') { on = null; G?.hide(); }
    },
    step(F, dt, H) {
      if (F.stats.skills?.includes(61)) figure().load(); if (!on) return; const act = !on.long && H?.action?.skill === 61 ? H.action : null; on.t = act ? max(act.t, on.t) : on.t + dt;
      if (on.prey?.hp > 0 && !on.long) { const k = 1 - exp(-10 * dt), p = on.prey; on.foe.x += (p.x - on.foe.x) * k; on.foe.z += (p.z - on.foe.z) * k; on.foe.y = kit.ground(on.foe.x, on.foe.z, on.me.y); }
      if (on.t > on.B.end + (on.long ? .2 : 1.3)) { on = null; G.hide(); return; } draw(dt);
    },
    // THE FINALE: from here the scene has a clock of its own. o: { me: who called it, foe: where the fallen one lies, yaw, reach, size, big }
    finale(o) { const yaw = o.yaw ?? atan2(o.foe.x - o.me.x, o.foe.z - o.me.z); on = { long: true, B: LONG, t: 0, me: place(o.me), foe: place(o.foe), yaw, reach: o.reach || 6, size: o.size || 1, big: !!o.big, top: o.top || 0, list: o.list || [] }; return film.length; },
    seek(t) { if (on) { on.t = t; on.struck = t > on.B.first + .05; } }, lens(eye, look) { return on?.long ? lens(on.t, { ...on.me, yaw: on.yaw, far: hypot(on.foe.x - on.me.x, on.foe.z - on.me.z) }, kit.camera.aspect, eye, look) : -1; },
    clear() { on = null; G?.hide(); }, dispose() { G?.dispose(); G = null; on = null; }, get figure() { return figure(); }, get on() { return on; },
  };
} };
