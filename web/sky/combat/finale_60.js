// The long film of 60 Hot Lines, 12.2 s: ink runs out of the point of your blade until the world is gone; he stands in the night as a black shape; eight strokes of a burning brush are written
// through him, faster and faster; silence, the blade goes home: click. Then the seams light up one after another, he slides apart along them, and the night itself burns open along the same
// eight lines with the bright day behind it. What was left of him goes up as ash. Night and fire: view_sheet.js (the spell's own); strokes, cuts and ash: finale_lines.js. In your own colour.
// Sound: CUES says what is heard when. One recording for the whole film: put its address in `files: { film: address }`; then only that is played, from the first moment.
// A blow that comes while the strokes hang already starts the film at `late` (6.25 s): `files: { late: address }` is the recording from there; without it that short way keeps the sounds of CUES.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { createStrokes, createCuts } from './finale_lines.js';
import { createSheet } from './view_sheet.js'; import { keeper } from './finale_spare.js';
import own from './sound_more_hotlines.js';
import { wave, air, grain, fall } from './sound_wave.js';
const { sin, cos, PI, min, max, exp, abs, sqrt } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
export const INK = .55, NIGHT = 1.7, STROKES = [3.3, 3.85, 4.32, 4.72, 5.06, 5.35, 5.6, 5.98], WRITE = 3.05, SIDE = 4.55, ALL = 5.48, STILL = 6.6, CLICK = 7.7, BACK = 7.98, SEAM = .07, OPEN = 8.65, LAST = 10.55, LONG = 12.2;
export const WAY = [-.32, .62, -1.05, .14, 1.22, -.62, .95, -.06], BESIDE = [1.7, -1.5, 1.1, -2.3, -1.4, 1.9, 2.2, 0], LEAN = [.16, -.2, .1, .26, -.14, .2, -.1, .08]; // where each stroke goes, how far it passes beside his middle, how it leans
export const CUES = [[.1, 'drag', .6], [INK, 'ink', .7], [NIGHT, 'night', .5], ...STROKES.map((t, i) => [t, i < 7 ? 'stroke' : 'heavy', .5 + .04 * i]), [STILL - .1, 'hang', .4], [CLICK, 'click', .9], ...STROKES.map((_, i) => [BACK + .08 + i * SEAM, 'snap', .4 + .03 * i]), [OPEN, 'last', 1], [OPEN + .1, 'open', .8], [LAST - .3, 'cool', .5]];
const EDGE = 0xf0480a, HOT = 0xffa030, WHITE = 0xfff4d8, DEEP = 0x040308, HIGH = 0x2c1614;
//            blade       right arm      chest          weight         left arm
const HOME = [0, .5, .3, -.5, .25, -.19, .14, .02, .012, .06, 0, .4, -.4, .26], LOW = [-1.9, -.95, -1.35, -.85, .95, -.62, .3, .06, .03, .2, -.05, .5, -.3, .55], UP = [.3, 1.1, .5, .35, .8, .1, -.1, 0, 0, .04, 0, .5, -.3, .5];
const WAIT = [-1.2, -.3, -1, -.45, .9, -.25, -.02, .02, .01, .05, 0, .5, -.4, .6], SHEATHE = [2.4, -.25, 1.1, -.3, .72, .34, .04, 0, 0, .07, 0, .95, -.72, .4], SHUT = [2.6, -.45, 1.18, -.52, .34, .4, .1, 0, 0, .09, 0, .88, -.72, .33];

const calm = v => { const p = [v >> 16, v >> 8 & 255, v & 255], k = min(1, 46 / max(...p)); return p.reduce((o, c) => o << 8 | c * k, 0); }; // the night stays night, whatever your colour

const deepOf = v => { const p = [v >> 16, v >> 8 & 255, v & 255], k = min(1, 40 / max(...p)); return p.reduce((o, c) => o << 8 | c * k, 0); }; // a blow makes the picture dark for a moment, in your colour, never light

// What the film paints with, made unseen during the fight as well: the strokes in the air and on the ground, and what he comes apart in. The number of strokes is in the paint, so all eight
const keep = keeper(), paints = () => { const lines = WAY.map(() => [V(), V(1)]), C = { edge: new T.Color(), hot: new T.Color(), white: new T.Color() }, cuts = createCuts(WAY.map(() => [V(), V()]), C); // the body has no shape yet when the film begins, and three.js keeps the paint it made then: so none here either
  return [createStrokes(lines, 1, C, false, 1).mesh, createStrokes(lines, 1, C, true).mesh, cuts.mesh, cuts.ash]; };
export default { id: 60, slow: [[7.7, 7.77, .3], [8.65, 8.81, .35]], long: LONG, late: STILL - .35, files: {},
  sounds: { ...own.make[60],
    ink: () => { const r = grain(6001); return wave(1.6, (t, s) => { const u = t / 1.6; return min(1, t / .3) * (1 - u) ** .7 * (1.1 * air(s, r, .5 * (1 - u) ** 2 + .02, .03) + .55 * sin(TAU * (74 - 30 * u) * t)); }, .75, .12); },
    night: () => wave(2.4, t => { const e = min(1, t / .7) * min(1, (2.4 - t) / .8); return e * (.6 * sin(TAU * 41 * t) + .35 * sin(TAU * 61.5 * t + .6 * sin(TAU * .8 * t)) + .12 * sin(TAU * 123 * t + 2 * sin(TAU * 3 * t))); }, .6, .1),
    heavy: () => { const r = grain(6003); return wave(.9, (t, s) => 1.5 * air(s, r, .75 * exp(-t * 5) + .05, .1) * min(1, t / .008) * exp(-t * 6) + .8 * fall(260, 60, 12, t) * exp(-t * 5), .85, .06); },
    click: () => { const r = grain(6004); return wave(.9, (t, s) => { const q = t - .055; return .8 * air(s, r, .95, .3) * exp(-t * 170) + (q > 0 ? 1.1 * air(s, r, .9, .3) * exp(-q * 120) + .4 * (sin(TAU * 2310 * q) + .6 * sin(TAU * 3470 * q)) * exp(-q * 9) + .7 * sin(TAU * 170 * q) * exp(-q * 45) : 0); }, .85, .04); },
    open: () => { const r = grain(6005), r2 = grain(6006); return wave(2.4, (t, s) => { const u = t / 2.4, e = min(1, t / .06) * (1 - u) ** 1.4; if ((r2() + 1) / 2 < .004) s.q = r2(); s.q = (s.q || 0) * .97; return e * (1.2 * air(s, r, .3 + .3 * sin(PI * u), .04) * (.75 + .25 * sin(TAU * 17 * t)) + 1.3 * s.q) + .3 * sin(TAU * 293.7 * t) * min(1, t / .6) * (1 - u) + .24 * sin(TAU * 440 * t) * min(1, t / .9) * (1 - u); }, .85, .12); } },
  shots: [
    { from: 0, to: NIGHT, on: 'me', hide: 'foe', ease: 'soft', keys: [[0, [2.1, .75, 2.9], [0, 1.05, 0], 46, .03], [NIGHT, [1.5, .4, 2.5], [-.05, 1.05, 0], 42, -.02]] },
    { from: NIGHT, to: WRITE, on: 'foe', ease: 'soft', keys: [[NIGHT, [8.5, 1.1, 17.5], [0, 4.6, 1.5], 56, .02], [WRITE, [7, .9, 15.5], [0, 4.5, 1], 54, 0]] },
    { from: WRITE, to: SIDE, on: 'me', ease: 'line', keys: [[WRITE, [1.7, 1.5, -3.7], [0, 3, 6], 66, -.03], [SIDE, [1.2, 1.3, -3.2], [0, 3.2, 6], 64, .02]] },
    { from: SIDE, to: ALL, on: 'foe', ease: 'line', keys: [[SIDE, [-7.5, 1.6, 10.5], [0, 4, 0], 62, .1], [ALL, [-5, 1.3, 11.5], [0, 4, 0], 62, .03]] },
    { from: ALL, to: STILL, on: 'foe', ease: 'out', keys: [[ALL, [0, 3.6, 14], [0, 3.9, 0], 60, -.04], [STILL, [0, 3.4, 17.5], [0, 3.9, 0], 58, 0]] },
    { from: STILL, to: BACK, on: 'me', ease: 'soft', keys: [[STILL, [1.35, 1.35, 1.7], [-.05, 1.12, 0], 40, 0], [CLICK, [1, 1.15, 1.45], [.14, .98, 0], 38, .02], [BACK, [1, 1.15, 1.45], [.14, .98, 0], 38, .02]] },
    { from: BACK, to: LAST, on: 'foe', ease: 'soft', keys: [[BACK, [1.2, 2.6, 18], [0, 4, 0], 58, 0], [OPEN, [1.8, 2.6, 16.5], [0, 4, 0], 56, 0], [LAST, [3.2, 3.4, 17.5], [0, 3.8, 0], 58, .02]] },
    { from: LAST, to: LONG, on: 'me', ease: 'soft', keys: [[LAST, [1.2, 1.75, -2.3], [-.35, .8, 1.6], 50, .02], [LONG, [.85, 1.62, -1.6], [-.42, .86, 1.6], 46, 0]] }, // you turn your back on it: what you wrote glows behind you
  ],
  pose(row, t, set, S) {
    const k = S.span; set(row, HOME); set(row, LOW, k(.05, .4) * (1 - k(NIGHT, NIGHT + .5))); set(row, UP, k(NIGHT + .7, WRITE + .1)); let i = -1; while (i < 7 && t >= STROKES[i + 1] - .1) i++;
    if (i >= 0 && t < STILL - .1) { const u = smooth((t - STROKES[i] + .1) / .17), s = i % 2 ? 1 : -1, up = -.2 + .7 * abs(WAY[i]) / 1.22, heavy = i === 7 ? 1.25 : 1; set(row, [mix(1.25, -1.45, u) * s * heavy, mix(.35, up, u), mix(.9, -1, u) * s, mix(-.2, up * .7, u), .96, mix(.34, -.4, u) * s * heavy, -.04, .03 * s, 0, .07 + .04 * u, .03, .5, -.15, .75], k(WRITE, WRITE + .15)); }
    set(row, WAIT, k(STILL - .35, STILL)); set(row, SHEATHE, k(STILL + .15, STILL + .55)); set(row, SHUT, smooth(clamp((t - STILL - .6) / (CLICK - STILL - .6)) ** 3)); // and the hand stays on the hilt
  },
  spare: space => keep.make(space, paints),
  make(S) {
    const early = keep.take(), f = S.foe, u = f.k, K = S.kit, scene = S.w.scene, a = V(), b = V(), c = V(), d = V(), n = V(); K.as?.(60); const dye = v => K.dye ? K.dye(v) : v, col = v => new T.Color(dye(v)), C = { edge: col(EDGE), hot: col(HOT), white: col(WHITE) }, look = { deep: DEEP, high: calm(dye(HIGH)), rim: dye(EDGE), hot: dye(HOT), white: WHITE };
    const O = S.to('foe', 0, 0, 0, V()), X = S.to('foe', 1, 0, 0, V()).sub(O).normalize(), Z = S.to('foe', 0, 0, 1, V()).sub(O).normalize(), Y = V(0, 1, 0), track = S.late ? this?.files?.late && 'late' : this?.files?.film && 'film'; let begun = false;
    const planes = [], lines = WAY.map((w, i) => { // each stroke lies in a flat plane that also goes through him: there he will come apart
      const along = V().addScaledVector(X, cos(w)).addScaledVector(Y, sin(w)); n.copy(X).multiplyScalar(-sin(w)).addScaledVector(Y, cos(w)).addScaledVector(Z, LEAN[i]).normalize(); const mid = S.to('foe', -sin(w) * BESIDE[i], 3.8 + cos(w) * BESIDE[i], 0, V()), to = V().copy(Z).addScaledVector(n, -Z.dot(n)).normalize(), on = V().copy(along).addScaledVector(n, -along.dot(n)).normalize(); planes.push([n.clone(), mid]);
      const R = (i === 7 ? 10.5 : 8.6) * u, way = i % 2 ? -1 : 1; return Array.from({ length: 13 }, (_, j) => { const q = j / 6 - 1; return V().copy(mid).addScaledVector(on, q * way * R).addScaledVector(to, (1.2 + 3.6 * sqrt(max(0, 1 - q * q))) * u); }); });
    const scars = WAY.map((_, i) => Array.from({ length: 7 }, (_, j) => { const g = i / 8 * PI + .2 * sin(i * 5), q = (j / 3 - 1) * (4.2 + 1.4 * sin(i * 3.7)) * (i % 2 ? 1 : -1); S.to('foe', cos(g) * q + .5 * sin(i * 2.2), 0, sin(g) * q * .8, a); a.y = S.ground(a.x, a.z) + .07; return a.clone(); }));
    const brush = createStrokes(lines, .46 * u, C, false, 3.4 * u), ground = createStrokes(scars, .3 * u, C, true), cuts = createCuts(planes, C), sheet = createSheet(K); if (sheet.mesh) sheet.mesh.userData.always = true; /* in a cave too, where the lens stands outside the room you are in */ S.near.add(brush.mesh, ground.mesh, cuts.mesh, cuts.ash); const from = new T.Vector2(.5, .4); let fire = 0, hid = null;
    const hold = h => { const B = f.body; h(K.you.root || K.you); if (!f.gone) h(B?.body?.mesh); for (const m of [S.brush, brush.mesh, cuts.mesh]) h(m); }, skin = () => f.body?.body?.mat?.eb, tint = deepOf(dye(EDGE)), blink = k => { if (!S.reduced) S.flash(k, tint); }, me = K.you.root, turned = me?.rotation?.y;
    let struck = 0; const ember = new T.Color(dye(EDGE)); const dark = (k, rim) => { const B = f.body, q = skin(), l = q?.ebFlash?.value; if (!l || !B) return; if (rim > .01 && q.ebSoak) { // black, and your light round his edge
      q.ebSoak.value.set(.012, .009, .016, k); l.set(ember.r, ember.g, ember.b, B.white = (.07 * rim + .25 * struck) * k); if (q.ebEdge) q.ebEdge.value = 1; return; }
      if (q.ebSoak) q.ebSoak.value.w = 0; l.x = .012 + ember.r * .5 * struck; l.y = .009 + ember.g * .5 * struck; l.z = .016 + ember.b * .5 * struck; l.w = B.white = .93 * k; };
    const away = () => { const m = f.body?.body?.mesh; if (!hid && m?.layers) { hid = [m, m.layers.mask]; m.layers.mask = 0; } }; // he is ash: his own body does not come back while the fight is wound up
    const m4 = new T.Matrix4(), m5 = new T.Matrix4(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), s0 = V(), s1 = V(), mouth = V(); let home = false; // the blade itself goes into what hangs on the hip (view_carry.js); without one the hands do it alone
    const sheathe = t => { const m = K.weapon, h = K.you.bones?.hips?.children?.find(o => o.name === 'combat-scabbard'); home = !!(m?.parent && h); if (!home || t < STILL + .3) return; h.updateWorldMatrix(true, false); m.updateWorldMatrix(true, false); const k = S.span(STILL + .3, STILL + .62), out = (1 - smooth(clamp((t - STILL - .6) / (CLICK - STILL - .6)) ** 2)) * (m.userData.length || 1) * .5;
      m4.copy(h.matrixWorld).multiply(m5.makeTranslation(0, -out, 0)).decompose(d, q1, s1); mouth.setFromMatrixPosition(h.matrixWorld); m.matrixWorld.decompose(a, q0, s0); a.lerp(d, k); q0.slerp(q1, k); m4.compose(a, q0, s0.lerp(s1, k)); m5.copy(m.parent.matrixWorld).invert().multiply(m4).decompose(m.position, m.quaternion, m.scale); m.updateMatrixWorld(true); };
    return { step(t, dt) {
      K.weapon = K.you.bones?.hand_r?.children?.find(o => o.isMesh && o.userData.length) || null; sheathe(t);
      const lite = S.low, cover = t < INK ? 0 : smooth((t - INK) / (NIGHT - .12 - INK)) * .999 + (t >= NIGHT - .12 ? .001 : 0), night = t >= NIGHT - .12 && t < OPEN; f.mood(t < STROKES[0] ? 'stand' : 'hit');
      if (track) { if (!begun) { begun = true; S.play(track, 1); } } else for (const [at, name, loud] of CUES) if (S.at(at)) S.play(name, loud);
      struck *= Math.exp(-(dt || 0) * 9); dark(t < BACK ? smooth((t - INK - .2) / .6) : 0, S.span(INK + .3, NIGHT + .2)); brush.time(t); ground.time(t); if (t >= STILL + .1 && !cuts.ready) { const B = K.beast(f.e)?.body; if (B) { if (cuts.work(B, u, O.y, lite)); else if (t > BACK - .15) while (!cuts.work(B, u, O.y, lite)); } }
      if (t >= BACK && cuts.ready) { f.gone = true; away(); } else if (t >= STILL && t < BACK) f.gone = true;

      // ---- the blade: dark, red, white
      const heat = S.span(0, INK + .1) * (1 - S.span(STILL + .2, CLICK - .2)); if (heat > .02) { const has = K.blade(a, b); if (!has) { S.me.hand(a, 'r'); b.copy(a); } if (has) K.style(EDGE, heat > .7 ? WHITE : HOT, min(1, heat * 1.4), .7).beam('line', a, b, .06 + .05 * heat, .05 + .04 * heat); K.style(EDGE, HOT, .7 * heat, .85).board('glow', b, .5 + .3 * heat); K.light(EDGE, .6 * heat, b, .2);
        if (t < NIGHT) { K.camera.updateMatrixWorld(); c.copy(b).project(K.camera); if (abs(c.x) < 1 && abs(c.y) < 1) from.set(c.x * .5 + .5, c.y * .5 + .5); if (dt) S.sparks(b, lite ? 1 : 2, 1.6, HOT, .4, .05); } }
      if (t >= NIGHT && t < STILL) { K.style(EDGE, HOT, .62 * S.span(NIGHT, NIGHT + .9) * (1 - .45 * S.span(STROKES[0], STROKES[4])), .55).board('glow', S.to('foe', 0, 3.6, -5, c), 15 * u); // embers far behind him: he stands black before them
        // the seam that ran from your blade to him, and the ring under him
        const q = S.span(NIGHT, NIGHT + .7), k = 1 - .55 * S.span(NIGHT + .7, WRITE + .3); S.to('foe', 0, .05, 1.5, c); d.set(S.me.p.x, S.me.p.y + .05, S.me.p.z); c.lerpVectors(d, c, q); S.beam(d, c, .1 * u, .8 * k, [EDGE, EDGE, HOT]); K.style(EDGE, HOT, k * S.span(NIGHT + .55, NIGHT + .9), .7).hoop('line', O.x, O.y, O.z, 4.6 * u, 4.85 * u, { times: 3, from: t * .2 });
      }
      // ---- eight strokes
      for (let i = 0; i < 8; i++) {
        const q = t - STROKES[i], big = i === 7; if (q <= 0 || t >= STILL && t < BACK) { brush.set(i, 0, 0, 0); continue; } const seen = smooth(q / (big ? .2 : .15)); let hot = .22 + .78 * exp(-max(0, q - .16) * 1.5), k = 1, wide = big ? .5 : 0; const s = BACK + .08 + i * SEAM;
        if (t >= BACK) { const g = t - s; hot = g > 0 ? 1 : .22; k = g > 0 ? max(0, 1 - g / .3) : .85; wide += g > 0 ? g * 3 : 0; } brush.set(i, seen >= 1 ? 1.01 : seen, hot, k, wide);
        if (S.at(STROKES[i] + .1)) { struck = big ? 1 : .6; S.shake((big ? .4 : .1 + .015 * i) * u); if (big) blink(.45); S.to('foe', 0, 3.8, 2, c); S.sparks(c, lite ? 6 : 14, 6 * u, HOT, .6, .16 * u); }
        if (seen < 1 && dt) { const l = lines[i]; c.copy(l[min(12, Math.round(seen * 12))]); S.glow(c, 1.3 * u, HOT, .9); S.sparks(c, lite ? 1 : 3, 4 * u, HOT, .5, .12 * u); }
        const g = t - s; cuts.hot(i, t < BACK ? 0 : g < 0 ? .12 : t < OPEN ? 1 : exp(-(t - OPEN) * 1.1)); if (S.at(s)) S.shake(.05 * u);
      }
      // what is hot gives off embers, and they go up
      if (dt && t > STROKES[0] && (t < STILL || t >= BACK && t < OPEN + .3)) for (let j = lite ? 2 : 5; j--;) { const i = min(7, Math.floor(Math.random() * 8)); if (t < STROKES[i] + .2) continue; const l = lines[i], q = Math.random() * 11.9, m = Math.floor(q); c.copy(l[m]).lerp(l[m + 1], q - m); d.copy(K.camera.position).sub(c).normalize(); c.addScaledVector(d, 3.2 * u); K.fly({ cell: 'dot', at: c, v: d.set((Math.random() - .5) * 1.6 * u, (.8 + Math.random() * 1.8) * u, (Math.random() - .5) * u), life: .6 + Math.random() * .8, size: (.09 + .13 * Math.random()) * u, to: .02, edge: EDGE, core: WHITE, add: .9, g: -1.5 * u, long: .03 }); }
      if (S.at(CLICK)) { if (home) a.copy(mouth); else S.me.hand(a, 'l'); K.fly({ cell: 'star', at: a, life: .22, size: .5, to: .9, edge: EDGE, core: WHITE, add: .8 }); blink(.2); } if (t > CLICK && t < CLICK + .07) S.slow(.3);

      // ---- the night burns open, and he with it
      if (t >= OPEN && !fire) { fire = t; const l = lines.map(q => q.filter((_, j) => j % 2 === 0).flatMap(p => { c.copy(p).project(K.camera); return [c.x * .5 + .5, c.y * .5 + .5]; })); sheet.fire(l, l.map((_, i) => .02 * i), .95, .95); blink(.5); S.shake(.35 * u); }
      const burning = fire ? t - fire : -1; if (fire && t < OPEN + .16) S.slow(.35); cuts.look.go = burning < 0 ? 0 : burning; cuts.look.burn = burning < 0 ? 0 : 1.5 * smooth((burning - .62) / 1.4); cuts.look.day = smooth((burning - .1) / .6); cuts.step((S.w.renderer?.domElement?.height || 700) * .9); if (t < BACK) cuts.mesh.visible = false;
      if (burning > .3 && burning < .34 + (dt || 0)) S.dust(O, 12, 3 * u, 0x6a5a52);
      const cool = fire ? smooth((burning - .5) / .4) : 0; for (let i = 0; i < 8; i++) ground.set(i, cool ? 1.01 : 0, .34 + .5 * exp(-max(0, burning - .7) * .7), cool);
      if (cool && dt) for (let j = lite ? 1 : 3; j--;) { const l = scars[Math.floor(Math.random() * 8)], q = Math.random() * 5.9, m = Math.floor(q); c.copy(l[m]).lerp(l[m + 1], q - m); K.fly({ cell: 'dot', at: c, v: d.set((Math.random() - .5) * .5, .7 + Math.random() * 1.1, (Math.random() - .5) * .5), life: 1 + Math.random(), size: .06 + .07 * Math.random(), to: .015, edge: EDGE, core: WHITE, add: .9, g: -.5 }); }
      if (cool) K.style(EDGE, EDGE, .4 * cool, .9).board('glow', S.to('foe', 0, .4, 0, c), 8 * u);
      if (t >= LAST && me?.rotation) me.rotation.y = S.me.yaw + PI * .94 * S.sideways * smooth((t - LAST) / .95);
      if (cover > 0 && (burning < 0 || burning < 1.1)) sheet.step({ cover: night || fire ? 1 : cover * .995, burn: burning, look, from }, hold); else sheet.step(null);
      if (t > OPEN) K.light(HOT, .5 * exp(-(t - OPEN)), S.to('foe', 0, 3, 0, c), 0); if (t > 2 && t < OPEN) S.wind(.1, .1, -1, .15);
    }, dispose() {
      sheet.clear(); sheet.dispose(); brush.dispose(); ground.dispose(); cuts.dispose(); const B = f.body; if (B) { B.white = 0; const q = skin(); if (q?.ebSoak) q.ebSoak.value.w = 0; if (q?.ebEdge) q.ebEdge.value = 0; B.ink?.(); } if (me?.rotation) me.rotation.y = turned; early?.();
      if (hid) { const [m, mask] = hid, back = () => { m.layers.mask = mask; }; if (S.t < OPEN || !K.F || S.lives) back(); /* a friend's film: your own giant still stands */ else setTimeout(back, 5200); } // skipped before he fell: he falls in his own way
    } };
  } };
