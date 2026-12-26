// 60 Hot Lines in the picture. You stand still; the lines do the travelling. Ticks: 0 the point of the blade sinks to the ground, it glows from dark to white · 14 one pull along the ground,
// a burning seam runs away from you · 52 eight curved strokes, drawn by hand in molten light, one after another, each from another side; they hang as glowing wire · 116 silence ·
// the blade goes home, standing · 128 its click: they tighten to white · then snap one after another, every 3 ticks, the last one (149) heavy · cracks cool white, red, black.
// When and where: rt_does_hotlines.js; the lens: FILM in spell_scene.js; dusk: eclipse() in look.js with an orange glow round the horizon (dome); sound: sound_more_hotlines.js.
import { cell, clamp, smooth, mix, noise } from './spell_kit.js';
import { POSE, BONES } from './spell_pose.js';
import { createBurst } from './spell_burst.js';
import { createSheet } from './view_sheet.js';
import { beats } from './hotlines_when.js';
import { SPELLS } from '../echo/rules/spells.js';
const { sin, cos, PI, min, max, hypot, floor } = Math, K = 1 / 60, R = SPELLS[60], { over: OVER, clench: CLENCH, peak: PEAK } = beats(R);
const DARK = 0x1c0703, RED = 0xb01c04, EDGE = 0xf0480a, HOT = 0xffa030, WHITE = 0xfff4d8, SOOT = 0x0c0605;
const set = (row, l, k = 1) => { for (let i = 0; i < 14; i++) row[i + 1] = mix(row[i + 1], l[i], k); }, span = (n, a, b) => smooth((n - a) / (b - a));
export const snapAt = i => (CLENCH + i * R.snap) * K; // seconds from the first tick
const blend = (a, b, k) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.round(mix(a >> s & 255, b >> s & 255, clamp(k))) << s; return o; };

// ------------------------------------------------------------ the body: upright, a painter, not a runner
//            blade       right arm      chest          weight         left arm
const HOME = [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26];
const LOW = [-1.9, -.95, -1.35, -.85, .95, -.62, .3, .06, .03, .2, -.05, .5, -.3, .55], PULLED = [.9, -.75, .75, -.62, 1, .5, .26, -.04, -.03, .16, .1, .9, -.5, .5];
const WAIT = [-1.2, -.3, -1, -.45, .9, -.25, -.02, .02, .01, .05, 0, .5, -.4, .6], OPEN = [2.4, -.25, 1.1, -.3, .72, .34, .04, 0, 0, .07, 0, .95, -.72, .4], SHUT = [2.6, -.45, 1.18, -.52, .34, .4, .1, 0, 0, .09, 0, .88, -.72, .33];
POSE[60] = (row, a, t) => {
  const n = t / K; set(row, LOW, span(n, 0, 13)); set(row, PULLED, span(n, 17, 38)); // the point on the ground, and one long pull past your feet
  if (n >= R.draw - 6 && n < OVER + 4) { const q = max(0, n - R.draw + 4), i = min(R.strokes - 1, floor(q / R.each)), u = smooth((q - i * R.each) / 6), s = i % 2 ? 1 : -1, up = .25 + .75 * noise(i * 3 + 1);
    set(row, [mix(1.25, -1.35, u) * s, mix(.1, up, u), mix(.85, -.95, u) * s, mix(-.25, up * .7, u), .96, mix(.32, -.36, u) * s, -.04, .03 * s, 0, .07, .03, .5, -.15, .75], span(n, R.draw - 6, R.draw)); }
  set(row, WAIT, span(n, OVER - 2, OVER + 5)); set(row, OPEN, span(n, OVER + 4, OVER + 11)); set(row, SHUT, span(n, OVER + 11, CLENCH)); // the point finds the sheath, and home it goes: click
  if (n > CLENCH && n < PEAK) row[7] += .012 * sin(n * 2.1); row[7] -= .16 * span(n, PEAK - 1, PEAK + 3) * (1 - span(n, PEAK + 8, PEAK + 24)); /* the last one is felt in the back */ set(row, HOME, span(n, R.busy - 20, R.busy));
};
BONES[60] = (B, a, t, w, q) => { // eyes on the seam; and at the click the head goes down
  const n = t / K, look = w * span(n, 6, 14) * (1 - span(n, 34, 46)), nod = w * span(n, OVER + 8, CLENCH) * (1 - span(n, PEAK + 10, PEAK + 28)); q.turn(B.head, q.X, .24 * look + .2 * nod);
};

// A stroke of a dry brush: full where it is pressed down, bristles apart where it is lifted. Bottom: where it begins.
cell('hl_brush', 64, 256, (g, w, h) => {
  for (let i = 0; i < 40; i++) { const u = (i + .5) / 40, mid = 1 - Math.abs(u - .5) * 2, end = h * (.02 + .3 * noise(i * 7.1) * (1 - mid * .6)), from = h * (1 - .03 * noise(i * 3.3) - .05 * (1 - mid)), x = u * w, k = min(1, mid * 3.4) * (.62 + .38 * noise(i * 1.7));
    const q = g.createLinearGradient(0, from, 0, end); q.addColorStop(0, `rgba(255,255,255,${k * .7})`); q.addColorStop(.06, `rgba(255,255,255,${k})`); q.addColorStop(.62, `rgba(255,255,255,${k * (.82 + .18 * noise(i * 5.9))})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - w / 80 - .4, end, w / 40 + .8, from - end); }
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 22; i++) { const x = w * noise(i * 9.3), y = h * (.02 + .62 * noise(i * 4.7) ** 1.4), l = h * (.08 + .3 * noise(i * 2.9)); g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(x, y, .8 + 1.6 * noise(i), l); } g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
});
const PTS = 22, WAY = [-.32, .62, -1.05, .14, 1.22, -.62, .95, -.06], BEND = [.16, -.14, .12, -.2, .13, .17, -.13, .1], ASIDE = [.2, -.12, .16, -.26, -.18, .1, .24, 0]; // where each stroke goes on the picture (0: to the right), how far it bends, how far beside the middle it passes
const NIGHT = 0x05040a, DUSK = 0x1a1220; // the sheet and its middle
export default { ids: [60], make(kit) {
  const V = kit.V, a = V(), b = V(), c = V(), d = V(), grip = V(), tip = V(), X = V(), Y = V(), show = createBurst(kit), sheet = createSheet(kit);
  const free = [], line = () => free.pop() || { hold: [], at: Array.from({ length: PTS }, V) }, from = { x: .5, y: .5 };
  let lines = [], on = null, dusk = 0;
  const shake = k => { if (!kit.reduced) kit.cam?.kick?.(13 + k); };
  const spark = (p, x, y, z, size = .07, life = .45, g = 9) => kit.fly({ cell: 'dot', at: p, v: c.set(x, y, z), life, size, to: .02, edge: EDGE, core: WHITE, add: .85, g, long: .045 });
  const E0 = V(), lens = () => E0.setFromMatrixPosition(kit.camera.matrixWorld), fresh = () => kit.camera.updateMatrixWorld(); // lookAt() leaves the matrix half done until the picture is drawn
  const on2 = (p, out) => { out.copy(p).project(kit.camera); return [out.x * .5 + .5, out.y * .5 + .5]; };

  function begin(ev, F) {
    const i = ev.n - 1, l = line(); l.i = i; l.t = 0; l.gone = -1; l.hold.length = 0; l.seed = i * 7.3 + 1;
    for (const id of ev.targets) { const e = kit.byId(id); if (e) l.hold.push({ id, e }); } if (!l.hold.length) { free.push(l); return; }
    // It is drawn on the picture: straight before the lens, towards the one it is for, never outside, also when that one is.
    fresh(); const cam = kit.camera, Z = c.setFromMatrixColumn(cam.matrixWorld, 2), eye = lens(); kit.chest(a, l.hold[0].e); X.setFromMatrixColumn(cam.matrixWorld, 0); Y.setFromMatrixColumn(cam.matrixWorld, 1); const deep = -b.copy(a).sub(eye).dot(Z), far = clamp(deep, 4, 11), up = far * Math.tan((cam.fov || 50) * PI / 360), side = up * (cam.aspect || 1), seen = deep > .5;
    d.copy(a).project(cam); const mx = (seen ? clamp(d.x, -.8, .8) * .6 : (i % 3 - 1) * .3) * side, my = (seen ? clamp(d.y, -.6, .7) * .6 + .08 : .1) * up; b.copy(eye).addScaledVector(Z, -far).addScaledVector(X, mx).addScaledVector(Y, my);
    const tall = min(1, side / up), w0 = WAY[i] + (noise(l.seed) - .5) * .16, w = Math.atan2(sin(w0), cos(w0) * (.45 + .55 * tall)), long = max(up * .62, min(up * 1.02 / max(.2, Math.abs(sin(w))), side * .95 / max(.2, Math.abs(cos(w))), up * 1.25)); // on a phone held upright they stand steeper, and run out of the picture
    const dir = i % 2 ? -1 : 1, bend = BEND[i] * long, aside = ASIDE[i] * up * (.5 + .5 * tall); l.big = up * (i === R.strokes - 1 ? .19 : .13) * (.6 + .4 * tall);
    for (let j = 0; j < PTS; j++) { const u = (j / (PTS - 1) * 2 - 1) * dir, k = bend * (1 - u * u) + aside; l.at[j].copy(b).addScaledVector(X, cos(w) * u * long - sin(w) * k).addScaledVector(Y, sin(w) * u * long + cos(w) * k); }
    lines.push(l);
  }
  const wideAt = u => (.04 + .96 * smooth(u / .14) ** .55) * (1 - .7 * smooth((u - .5) / .5)); // pressed down, drawn on, lifted
  function band(name, l, seen, w, soft = 0) { // so much of it as is drawn already; soft: its ends fade
    const cam = lens(); let was = -1, had = 0;
    for (let j = 0; j < PTS; j++) { const u = min(seen, (j / (PTS - 1)) ** 1.5), q = u * (PTS - 1), i = min(PTS - 2, floor(q)); a.copy(l.at[i]).lerp(l.at[i + 1], q - i); b.copy(l.at[i + 1]).sub(l.at[i]).cross(c.copy(cam).sub(a)).normalize(); const h = w * wideAt(u) / 2, f = soft ? smooth(u / .1) * smooth((1 - u) / .25) : 1; c.copy(a).addScaledVector(b, h); d.copy(a).addScaledVector(b, -h);
      if (was >= 0) kit.quad(name, L0, R0, V2.copy(d), V3.copy(c), was, u, had, f); L0.copy(c); R0.copy(d); was = u; had = f; if (u >= seen) break; }
  }
  const V2 = V(), V3 = V(), L0 = V(), R0 = V();
  function stroke(l, dt) {
    l.t += dt; const now = on ? on.n : PEAK, at = CLENCH + l.i * R.snap, heavy = l.i === R.strokes - 1; if ((on ? now >= at : l.gone >= 0) && l.gone < 0) { l.gone = 0; broke(l, heavy); } if (l.gone >= 0) l.gone += dt; const long = heavy ? .2 : .13; if (l.gone > long) return false;
    const seen = smooth(l.t / .11), cool = clamp((l.t - .1) / .4), coal = on ? span(now, OVER - 6, OVER + 6) : 1, o = l.gone < 0 ? 0 : l.gone / long, w = l.big * (1 + .35 * (1 - clamp(l.t / .16)) + o * 1.5), f = 1 - o * o;
    const heat = l.gone < 0 ? 1 - cool : 1; kit.style(EDGE, EDGE, (.3 * (1 - coal) + .4 * heat) * f, 1); band('line', l, seen, w * 2.3, 1);
    kit.style(blend(blend(EDGE, HOT, heat), RED, coal * (1 - heat)), blend(blend(0xffc860, WHITE, heat), EDGE, coal * (1 - heat)), f * (l.gone < 0 ? 1 : .8), .3 + .4 * heat * (l.gone < 0 ? 1 : .4), .12 * coal * (1 - heat)); band('hl_brush', l, seen, w * (1 - .45 * coal * (1 - heat)));
    if (seen < 1) { const q = seen * (PTS - 1), i = min(PTS - 2, floor(q)); a.copy(l.at[i]).lerp(l.at[i + 1], q - i); d.copy(a); kit.style(HOT, WHITE, .9, .9).board('dot', d, w * 1.1); for (let j = 0; j < (kit.low ? 1 : 2); j++) spark(d, (noise(kit.age * 71 + j) - .5) * 5, noise(kit.age * 37 + j) * 3, (noise(kit.age * 53 + j) - .5) * 5, .09); }
    return true;
  }
  function broke(l, heavy) {
    shake(heavy ? 9 : 1.2 + .25 * l.i); for (let j = 0; j < (kit.low ? 2 : 4) * (heavy ? 2 : 1); j++) { const p = l.at[floor(noise(l.seed + j * 3) * PTS)]; kit.fly({ cell: 'dot', at: p, v: c.set((noise(j + l.seed) - .5) * 2, .6 + noise(j * 5) * 1.6, (noise(j * 7) - .5) * 2), life: .9, size: .11, to: .02, edge: EDGE, core: WHITE, add: .8, g: -.8 }); }
    const list = heavy ? (on?.hit?.length ? on.hit : l.hold.map(h => h.id)) : [l.hold[0].id]; for (const id of list) { const e = kit.byId(id); if (!e) continue; kit.chest(a, e); const g = 1 + .4 * min(3, kit.broad(e)); kit.fly({ cell: 'star', at: a, life: heavy ? .3 : .14, size: (heavy ? 2.4 : .9) * g, to: (heavy ? 3.4 : 1.3) * g, edge: EDGE, core: WHITE, add: .75 }); if (heavy) show.mark(60, e, 1); }
  }
  function fire() { const S = kit.camera, l = [], at = []; for (const q of lines) { const p = []; for (let j = 0; j < PTS; j += 3) p.push(...on2(q.at[j], d)); l.push(p); at.push(q.i * R.snap * K); } if (l.length) sheet.fire(l, at, 1.15); on.lit = true; }
  function blade(n) { // dark, red, orange, white; at the end it cools again
    const heat = span(n, 2, 24) * (1 - span(n, OVER + 8, CLENCH)); if (heat < .02) return; const has = kit.blade(grip, tip); if (!has) { kit.palm(grip, 'r'); tip.copy(grip); }
    if (has) kit.style(blend(DARK, EDGE, heat * 1.5), blend(RED, WHITE, heat), min(1, heat * 1.6), .7).beam('line', grip, tip, .1 + .1 * heat, .13 + .12 * heat);
    kit.style(EDGE, HOT, .7 * heat, .85).board('glow', tip, .55 + .35 * heat); if (n < 34) { const q = on2(tip, d); from.x = clamp(q[0], .05, .95); from.y = clamp(q[1], .05, .95); }
  }
  const ON = new Set(['spell-marks', 'spell-body']), dim = new Map(), close = e => hypot(e.x - lens().x, e.z - E0.z) < kit.broad(e) * 1.6 + 1.1;
  const stand = hold => { hold(kit.you.root || kit.you); for (const e of kit.F.enemies) if (!close(e)) hold(kit.beast(e)?.body?.mesh); for (const o of kit.scene.children) if (ON.has(o.name)) hold(o); }; // whoever is right before the lens stays behind the sheet
  const lit = v => .11 * ((v & 255) / 255) ** 2;
  function shade(F, k) { // the ones you fight: dark, with the night
    if (k > .02) for (const e of F.enemies) { const B = kit.beast?.(e), u = B?.body?.mat?.eb?.ebFlash?.value; if (!u || B.dark) continue; if (!dim.has(B)) { if (B.white) continue; dim.set(B, u); } const v = kit.dye?.(0xff5a10) ?? 0xff5a10; u.x = lit(v >> 16); u.y = lit(v >> 8); u.z = lit(v); u.w = B.white = .8 * k; }
    else if (dim.size) { for (const B of dim.keys()) { B.white = 0; B.ink?.(); } dim.clear(); }
  }
  return {
    event(ev, F) {
      if (ev.skill !== 60) return; const s = ev.stage;
      if (s === 'start') { for (const l of lines) free.push(l); lines = []; on = { n: R.wind, yaw: ev.yaw, reach: ev.reach || R.reach[0], hit: null, lit: false, act: F.hero.action }; }
      if (s === 'pulse') begin(ev, F); if (s === 'peak' && on) on.hit = ev.targets;
      if (s === 'break') { on = null; for (const l of lines) free.push(l); lines = []; }
    },
    step(F, dt, H) {
      const act = H.action?.skill === 60 ? H.action : null; kit.as(60); if (on) { fresh(); if (act) on.n = act.t / K; else on.n += dt / K; if (on.n > R.busy + 30) on = null; }
      const n = act ? act.t / K : on ? on.n : 0, cover = on ? span(n, 13, 44) : 0; dusk = on ? cover * (1 - span(n, CLENCH - 4, CLENCH + 6)) : 0; if (dusk > .01) kit.look?.eclipse?.(.95 * dusk, 0);
      if (act) blade(n); if (on && n >= CLENCH - 1 && !on.lit) fire(); const burn = on && n >= CLENCH ? (n - CLENCH) * K : -1, open = burn < 0 ? 0 : clamp(burn / .6), k = cover * (1 - open);
      if (on && cover > 0 && burn < .9) { sheet.step({ cover, burn, from, look: { deep: NIGHT, high: DUSK, rim: kit.dye?.(0xff5a10) ?? 0xff5a10, hot: kit.dye?.(HOT) ?? HOT, white: WHITE } }, stand);
        a.set(kit.p.x, kit.p.y + 1.6, kit.p.z).addScaledVector(X.setFromMatrixColumn(kit.camera.matrixWorld, 0), 1.2); if (k > .02) kit.light(HOT, 1.1 * k, a, .72 * k); shade(F, k); }
      else { sheet.step(null); shade(F, 0); }
      for (let i = lines.length; i--;) if (!stroke(lines[i], dt)) free.push(lines.splice(i, 1)[0]); kit.as(60); show.step(dt);
    },
    get on() { return on; }, get lines() { return lines; },
    clear() { for (const l of lines) free.push(l); lines = []; on = null; dusk = 0; shade(null, 0); sheet.clear(); show.clear(); }, dispose() { sheet.dispose(); },
  };
} };
